import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import PasswordResetModal from '../modals/PasswordResetModal';

export default function AdminAnalyticsManager({ adminToken, initialSubTab = 'users' }) {
  const { tr } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState(initialSubTab || 'users'); // 'users' | 'activities' | 'chats' | 'devices' | 'profiles'
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [expandedChatId, setExpandedChatId] = useState(null);
  const [chatTopicFilter, setChatTopicFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState('all'); // 'all' | 'frontend' | 'admin' | 'guest'
  const [search, setSearch] = useState('');
  const [selectedDeviceHistory, setSelectedDeviceHistory] = useState(null);
  const [loadingDevice, setLoadingDevice] = useState(false);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load analytics');
      setData(json.analytics);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const openDeviceDetail = async (deviceId) => {
    setLoadingDevice(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/analytics/device/${encodeURIComponent(deviceId)}`, {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load device history');
      setSelectedDeviceHistory(json.history);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingDevice(false);
    }
  };

  const [pwNotice, setPwNotice] = useState('');
  const [pwTargetUser, setPwTargetUser] = useState(null);

  const toggleAppUser = async (u) => {
    try {
      const res = await fetch(`/api/admin/app-users/${u.id}/toggle`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      if (res.ok) loadAnalytics();
    } catch {}
  };

  const resetUserPassword = (u) => {
    setError('');
    setPwNotice('');
    setPwTargetUser(u);
  };

  const handleConfirmUserPasswordReset = async (u, np) => {
    const res = await fetch(`/api/admin/app-users/${u.id}/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken || ''}`,
      },
      body: JSON.stringify({ newPassword: np }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Reset failed');
    setPwNotice(`${tr('পাসওয়ার্ড রিসেট হয়েছে ✓')} (@${u.username})`);
  };

  const summary = (data && data.summary) || {
    totalUsers: 0,
    totalDevices: 0,
    activeTodayDevices: 0,
    totalProfileViews: 0,
    totalEvents: 0,
  };
  const devices = (data && data.devices) || [];
  const profileViews = (data && data.profileViews) || [];
  const users = (data && data.users) || [];
  const adminSubUsers = (data && data.adminSubUsers) || [];
  const recentEvents = ((data && data.recentEvents) || []).slice(0, 100);
  const featureBreakdown = (data && data.featureBreakdown) || [];
  const topPages = (data && data.topPages) || [];
  const topTopics = (data && data.topTopics) || [];
  const chatSummary = (data && data.chatSummary) || {
    totalChats: 0,
    uniqueUsers: 0,
    webGroundedCount: 0,
    externalAiCount: 0,
    topChatTopics: [],
  };
  const chatLogs = (data && data.chatLogs) || [];
  const aiUsage = (data && data.aiUsageSummary) || {
    totalCalls: 0,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    estimatedCostInr: 0,
    byProviderModel: [],
    byFeature: [],
    recentCalls: [],
  };

  const q = search.trim().toLowerCase();
  const filteredDevices = devices.filter(
    (d) =>
      !q ||
      d.deviceId.toLowerCase().includes(q) ||
      (d.platform || '').toLowerCase().includes(q) ||
      (d.linkedUsers || []).some(
        (u) =>
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').includes(q)
      )
  );
  const filteredProfiles = profileViews.filter(
    (p) =>
      !q ||
      (p.profileName || '').toLowerCase().includes(q) ||
      (p.username || '').toLowerCase().includes(q) ||
      (p.deviceId || '').toLowerCase().includes(q) ||
      (p.birthPlace || '').toLowerCase().includes(q)
  );
  const filteredUsers = users.filter(
    (u) =>
      !q ||
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').includes(q) ||
      (u.deviceId || '').toLowerCase().includes(q)
  );

  const filteredActivities = recentEvents.filter((ev) => {
    const uname = String(ev.username || '');
    const isAdminEv = /\((Super Admin|Sub-Admin)\)/.test(uname) || ev.eventType === 'admin_login';
    const isFrontendUser = Boolean(uname) && !isAdminEv;
    if (activityFilter === 'admin' && !isAdminEv) return false;
    if (activityFilter === 'frontend' && !isFrontendUser) return false;
    if (activityFilter === 'guest' && uname) return false;
    if (q) {
      return (
        uname.toLowerCase().includes(q) ||
        String(ev.feature || '').toLowerCase().includes(q) ||
        String(ev.eventType || '').toLowerCase().includes(q) ||
        String(ev.deviceId || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredChats = chatLogs.filter((c) => {
    if (chatTopicFilter !== 'all') {
      const hasTopic = (c.intents || []).includes(chatTopicFilter) || c.topic === chatTopicFilter;
      if (!hasTopic) return false;
    }
    if (!q) return true;
    return (
      String(c.question || '').toLowerCase().includes(q) ||
      String(c.username || '').toLowerCase().includes(q) ||
      String(c.profileName || '').toLowerCase().includes(q) ||
      String(c.topic || '').toLowerCase().includes(q) ||
      String(c.fullAnswer || '').toLowerCase().includes(q) ||
      String(c.deviceId || '').toLowerCase().includes(q)
    );
  });

  const maxFeatureCount = Math.max(1, ...(featureBreakdown.map((f) => f.count) || [1]));
  const maxPageHits = Math.max(1, ...(topPages.map((p) => p.hits) || [1]));
  const maxTopicCount = Math.max(1, ...(topTopics.map((t) => t.count) || [1]));

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            📈 {tr('ইউজার, প্রোফাইল ও ডিভাইস ট্র্যাকিং')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('প্রতিটি ডিভাইসের মাস্টার অ্যাড্রেস, রেজিস্টার্ড ইউজার (ইমেইল ও মোবাইল), দেখা প্রোফাইল এবং অ্যাপ ব্যবহারের সম্পূর্ণ হিস্ট্রি মনিটর করুন।')}
          </p>
        </div>
        <button type="button" onClick={loadAnalytics} className="btn-ghost px-3 py-1.5 text-xs">
          ↻ {tr('রিফ্রেশ')}
        </button>
      </div>

      {pwNotice && (
        <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {pwNotice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-400/60 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-600/50 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* KPI SUMMARY */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('রেজিস্টার্ড ইউজার')}</div>
          <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{summary.totalUsers}</div>
        </div>
        <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('মাস্টার ডিভাইস (মোট / আজ)')}</div>
          <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
            {summary.totalDevices} <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">/ {summary.activeTodayDevices}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('প্রোফাইল দেখা হয়েছে')}</div>
          <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{summary.totalProfileViews}</div>
        </div>
        <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('মোট অ্যাপ ইউজেস অ্যাকশন')}</div>
          <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{summary.totalEvents}</div>
        </div>
        <div
          onClick={() => setSubTab('chats')}
          className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-3.5 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
        >
          <div className={`text-[11px] font-semibold ${MUTED}`}>💬 {tr('Astro-GPT চ্যাট')}</div>
          <div className="mt-1 text-2xl font-extrabold text-saffron-700 dark:text-amber-300">{chatSummary.totalChats}</div>
        </div>
      </div>

      {/* TOP HIT LIST, PAGE VISITS & OBSERVED TOPICS */}
      {(topPages.length > 0 || topTopics.length > 0 || featureBreakdown.length > 0) && (
        <div className="grid gap-3 lg:grid-cols-3">
          {/* Top Frontend Pages */}
          <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
            <h3 className="mb-2.5 text-xs font-bold text-[#2b1c04] dark:text-amber-100">
              🏆 {tr('টপ হিট ও ফ্রন্টএন্ড পেজ ভিজিট')}
            </h3>
            {topPages.length === 0 ? (
              <p className={`text-[11px] ${MUTED}`}>{tr('এখনো কোনো পেজ ভিজিট রেকর্ড হয়নি।')}</p>
            ) : (
              <div className="space-y-2">
                {topPages.slice(0, 6).map((p) => (
                  <div key={p.page} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="truncate text-[#2b1c04] dark:text-amber-100">{p.page}</span>
                      <span className={MUTED}>{p.hits} {tr('হিট')} · {p.uniqueDevices} {tr('ডিভাইস')}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                        style={{ width: `${Math.round((p.hits / maxPageHits) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Observed Topics */}
          <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
            <h3 className="mb-2.5 text-xs font-bold text-[#2b1c04] dark:text-amber-100">
              🎯 {tr('সর্বাধিক আলোচিত বিষয় (Top Topics)')}
            </h3>
            {topTopics.length === 0 ? (
              <p className={`text-[11px] ${MUTED}`}>{tr('এখনো কোনো বিষয় রেকর্ড হয়নি।')}</p>
            ) : (
              <div className="space-y-2">
                {topTopics.slice(0, 6).map((t) => (
                  <div key={t.topic} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="truncate text-[#2b1c04] dark:text-amber-100">{t.topic}</span>
                      <span className={MUTED}>{t.count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                      <div
                        className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
                        style={{ width: `${Math.round((t.count / maxTopicCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Feature Usage Breakdown */}
          <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
            <h3 className="mb-2.5 text-xs font-bold text-[#2b1c04] dark:text-amber-100">
              🔥 {tr('অ্যাপের কোন ফিচার সবচেয়ে বেশি ব্যবহৃত')}
            </h3>
            {featureBreakdown.length === 0 ? (
              <p className={`text-[11px] ${MUTED}`}>{tr('কোনো ফিচার ডেটা নেই।')}</p>
            ) : (
              <div className="space-y-2">
                {featureBreakdown.slice(0, 6).map((f) => (
                  <div key={f.feature} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="truncate text-[#2b1c04] dark:text-amber-100">{f.feature}</span>
                      <span className={MUTED}>{f.count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                      <div
                        className="h-full rounded-full bg-amber-600 dark:bg-amber-400"
                        style={{ width: `${Math.round((f.count / maxFeatureCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TABS & SEARCH */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'users' ? 'tab-active' : ''}`}
          >
            🧾 {tr('ইউজার তালিকা (ফ্রন্টএন্ড ও ব্যাকএন্ড)')} ({users.length + adminSubUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('activities')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'activities' ? 'tab-active' : ''}`}
          >
            📋 {tr('অ্যাক্টিভিটি রিপোর্ট (সর্বোচ্চ ১০০)')} ({recentEvents.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('chats')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'chats' ? 'tab-active' : ''}`}
          >
            💬 {tr('চ্যাট মনিটর (Astro-GPT)')} ({chatLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ai_usage')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'ai_usage' ? 'tab-active' : ''}`}
          >
            🧠 {tr('AI টোকেন ও কস্ট')} ({aiUsage.totalCalls})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('devices')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'devices' ? 'tab-active' : ''}`}
          >
            📱 {tr('ডিভাইস মাস্টার লিস্ট')} ({devices.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('profiles')}
            className={`tab px-3 py-1.5 text-xs font-bold ${subTab === 'profiles' ? 'tab-active' : ''}`}
          >
            👤 {tr('প্রোফাইল ভিউ লগ')} ({profileViews.length})
          </button>
        </div>
        <input
          className="input w-full text-xs sm:w-64"
          placeholder={tr('ডিভাইস আইডি, ইউজার, ইমেইল বা প্রোফাইল খুঁজুন…')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className={`py-8 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</div>
      ) : subTab === 'activities' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['all', tr('সব অ্যাক্টিভিটি')],
              ['frontend', tr('ফ্রন্টএন্ড ইউজার')],
              ['admin', tr('ব্যাকএন্ড অ্যাডমিন')],
              ['guest', tr('অতিথি (Guest)')],
            ].map(([fid, flbl]) => (
              <button
                key={fid}
                type="button"
                onClick={() => setActivityFilter(fid)}
                className={`tab px-2.5 py-1 text-[11px] font-bold ${activityFilter === fid ? 'tab-active' : ''}`}
              >
                {flbl}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/75 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
            <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
              <thead>
                <tr>
                  <th className="th">#</th>
                  <th className="th">{tr('ইউজার ও ধরন')}</th>
                  <th className="th">{tr('অ্যাক্টিভিটি / কী অ্যাক্সেস করেছে')}</th>
                  <th className="th">{tr('ডিভাইস আইডি')}</th>
                  <th className="th text-right">{tr('সময়')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
                {filteredActivities.length === 0 ? (
                  <tr><td colSpan={5} className="td text-center">{tr('কোনো অ্যাক্টিভিটি রেকর্ড নেই।')}</td></tr>
                ) : (
                  filteredActivities.map((ev, idx) => {
                    const isAdminEv = /\((Super Admin|Sub-Admin)\)/.test(ev.username || '') || ev.eventType === 'admin_login';
                    return (
                      <tr key={ev.id}>
                        <td className="td font-mono text-[10px]">{idx + 1}</td>
                        <td className="td font-bold">
                          {ev.username ? (
                            <span className={isAdminEv ? 'text-saffron-800 dark:text-amber-300' : ''}>
                              {ev.username}
                            </span>
                          ) : (
                            <span className={MUTED}>{tr('অতিথি (Guest)')}</span>
                          )}
                        </td>
                        <td className="td">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                            {ev.eventType}
                          </span>{' '}
                          <span className="font-semibold">{ev.feature}</span>
                        </td>
                        <td className="td font-mono text-[10px]">{ev.deviceId}</td>
                        <td className="td text-right text-[11px]">
                          {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === 'chats' ? (
        <div className="space-y-3">
          {/* Chat Summary KPIs */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#d9bd78] bg-white/75 p-3 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('মোট চ্যাট প্রশ্নোত্তর')}</div>
              <div className="mt-0.5 text-lg font-extrabold text-[#2b1c04] dark:text-amber-200">{chatSummary.totalChats}</div>
            </div>
            <div className="rounded-xl border border-[#d9bd78] bg-white/75 p-3 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('সক্রিয় ইউজার / ডিভাইস')}</div>
              <div className="mt-0.5 text-lg font-extrabold text-[#2b1c04] dark:text-amber-200">{chatSummary.uniqueUsers}</div>
            </div>
            <div className="rounded-xl border border-[#d9bd78] bg-white/75 p-3 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('ওয়েব স্যান্ডবক্স গ্রাউন্ডেড')}</div>
              <div className="mt-0.5 text-lg font-extrabold text-sky-700 dark:text-sky-300">{chatSummary.webGroundedCount}</div>
            </div>
            <div className="rounded-xl border border-[#d9bd78] bg-white/75 p-3 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('এক্সটার্নাল AI উত্তর')}</div>
              <div className="mt-0.5 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">{chatSummary.externalAiCount}</div>
            </div>
          </div>

          {/* Topic Filter Pills */}
          {chatSummary.topChatTopics?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChatTopicFilter('all')}
                className={`tab px-2.5 py-1 text-[11px] font-bold ${chatTopicFilter === 'all' ? 'tab-active' : ''}`}
              >
                {tr('সব বিষয়')} ({chatLogs.length})
              </button>
              {chatSummary.topChatTopics.slice(0, 8).map((tp) => (
                <button
                  key={tp.topic}
                  type="button"
                  onClick={() => setChatTopicFilter(tp.topic)}
                  className={`tab px-2.5 py-1 text-[11px] font-bold ${chatTopicFilter === tp.topic ? 'tab-active' : ''}`}
                >
                  {tp.topic} ({tp.count})
                </button>
              ))}
            </div>
          )}

          {/* Chat Conversations List */}
          {filteredChats.length === 0 ? (
            <div className={`rounded-2xl border border-[#d9bd78] bg-white/75 p-6 text-center text-xs ${MUTED} dark:border-amber-800/50 dark:bg-[#2a200a]/75`}>
              {tr('এখনো কোনো Astro-GPT চ্যাট রেকর্ড হয়নি।')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredChats.map((c) => {
                const isExpanded = expandedChatId === c.id;
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-xs shadow-xs dark:border-amber-800/50 dark:bg-[#2a200a]/80"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[#2b1c04] dark:text-amber-100">
                            {c.username ? `@${c.username}` : tr('অতিথি (Guest)')}
                          </span>
                          {c.profileName && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                              👤 {c.profileName}
                            </span>
                          )}
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
                            🎯 {c.topic}
                          </span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                            🤖 {c.provider} · {c.model}
                          </span>
                          {c.usedWeb && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                              🌐 Web ({c.sourcesCount})
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-[#2b1c04] dark:text-amber-100">
                          ❓ {c.question || '—'}
                        </div>
                        <p className={`line-clamp-2 text-[11px] ${MUTED}`}>
                          {c.answerPreview || '—'}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className={`text-[10px] ${MUTED}`}>
                          {c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedChatId(isExpanded ? null : c.id)}
                          className="btn-ghost px-2.5 py-1 text-[11px] font-bold"
                        >
                          {isExpanded ? tr('সংক্ষিপ্ত করুন ▴') : tr('সম্পূর্ণ উত্তর দেখুন ▾')}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-2 rounded-xl border border-[#d9bd78]/60 bg-[#fbf5e6]/80 p-3 text-[11px] dark:border-amber-800/40 dark:bg-[#1a1305]/80">
                        <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
                          <span>📱 Device: <code className="font-mono">{c.deviceId}</code></span>
                          <span>🌐 Lang: {String(c.lang || 'bn').toUpperCase()}</span>
                        </div>
                        <div className="whitespace-pre-wrap break-words leading-relaxed text-[#2b1c04] dark:text-amber-100">
                          {c.fullAnswer}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : subTab === 'ai_usage' ? (
        <div className="space-y-4">
          {/* KPI CARDS */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('মোট AI API কল')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{aiUsage.totalCalls}</div>
            </div>
            <div className="rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('মোট ব্যবহৃত টোকেন')}</div>
              <div className="mt-1 text-2xl font-extrabold text-sky-700 dark:text-sky-300">
                {Number(aiUsage.totalTokens || 0).toLocaleString()}
              </div>
              <div className={`mt-0.5 text-[10px] ${MUTED}`}>
                Prompt: {Number(aiUsage.totalPromptTokens || 0).toLocaleString()} · Completion: {Number(aiUsage.totalCompletionTokens || 0).toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('আনুমানিক খরচ (USD)')}</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                ${Number(aiUsage.estimatedCostUsd || 0).toFixed(4)}
              </div>
            </div>
            <div className="rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('আনুমানিক খরচ (INR)')}</div>
              <div className="mt-1 text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                ₹{Number(aiUsage.estimatedCostInr || 0).toFixed(2)}
              </div>
            </div>
          </div>

          {/* MODEL & FEATURE BREAKDOWN */}
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/80 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <h3 className="mb-2.5 text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                🤖 {tr('প্রোভাইডার ও মডেল অনুযায়ী টোকেন ও খরচ')}
              </h3>
              {aiUsage.byProviderModel.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>{tr('এখনো কোনো AI API কল রেকর্ড হয়নি।')}</p>
              ) : (
                <table className="min-w-full divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  <thead>
                    <tr>
                      <th className="py-1.5 pr-2 text-left text-[11px] font-bold">{tr('প্রোভাইডার / মডেল')}</th>
                      <th className="py-1.5 pr-2 text-right text-[11px] font-bold">{tr('কল')}</th>
                      <th className="py-1.5 pr-2 text-right text-[11px] font-bold">{tr('টোকেন')}</th>
                      <th className="py-1.5 text-right text-[11px] font-bold">{tr('আনুমানিক খরচ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9bd78]/25 dark:divide-amber-800/25">
                    {aiUsage.byProviderModel.map((m) => (
                      <tr key={`${m.provider}-${m.model}`}>
                        <td className="py-1.5 pr-2 font-bold">
                          <div>{m.provider}</div>
                          <div className={`text-[10px] font-normal ${MUTED}`}>{m.model}</div>
                        </td>
                        <td className="py-1.5 pr-2 text-right font-semibold">{m.calls}</td>
                        <td className="py-1.5 pr-2 text-right font-mono text-[11px]">{m.totalTokens.toLocaleString()}</td>
                        <td className="py-1.5 text-right font-bold text-emerald-700 dark:text-emerald-300">
                          {m.isFreeLocal ? tr('ফ্রি (লোকাল)') : `$${m.costUsd.toFixed(4)} (₹${m.costInr.toFixed(2)})`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-2xl border border-[#d9bd78] bg-white/80 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
              <h3 className="mb-2.5 text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                📊 {tr('কোন মডিউলে কত টোকেন ব্যবহৃত হয়েছে')}
              </h3>
              {aiUsage.byFeature.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>{tr('কোনো মডিউল ডেটা নেই।')}</p>
              ) : (
                <div className="space-y-2.5">
                  {aiUsage.byFeature.map((ft) => {
                    const maxFt = Math.max(1, ...aiUsage.byFeature.map((x) => x.totalTokens));
                    return (
                      <div key={ft.feature} className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span>{ft.feature} ({ft.calls} {tr('কল')})</span>
                          <span className={MUTED}>{ft.totalTokens.toLocaleString()} tok · ${ft.costUsd.toFixed(4)}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                          <div
                            className="h-full rounded-full bg-sky-600 dark:bg-sky-400"
                            style={{ width: `${Math.round((ft.totalTokens / maxFt) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* HISTORICAL API CALL LOG */}
          <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/80 dark:border-amber-800/50 dark:bg-[#2a200a]/80">
            <div className="border-b border-[#d9bd78]/50 px-4 py-2.5 text-xs font-extrabold text-[#2b1c04] dark:border-amber-800/40 dark:text-amber-100">
              🕒 {tr('হিস্টোরিক্যাল AI API কল লগ')} ({aiUsage.recentCalls.length})
            </div>
            <table className="min-w-full divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
              <thead>
                <tr>
                  <th className="th">{tr('সময়')}</th>
                  <th className="th">{tr('মডিউল')}</th>
                  <th className="th">{tr('প্রোভাইডার / মডেল')}</th>
                  <th className="th text-right">{tr('টোকেন (In/Out)')}</th>
                  <th className="th text-right">{tr('খরচ (USD/INR)')}</th>
                  <th className="th text-right">{tr('সময়কাল')}</th>
                  <th className="th text-right">{tr('স্ট্যাটাস')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9bd78]/25 dark:divide-amber-800/25">
                {aiUsage.recentCalls.length === 0 ? (
                  <tr><td colSpan={7} className="td text-center">{tr('এখনো কোনো AI API কল রেকর্ড হয়নি।')}</td></tr>
                ) : (
                  aiUsage.recentCalls.map((c) => (
                    <tr key={c.id}>
                      <td className="td text-[11px]">{c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}</td>
                      <td className="td">
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                          {c.feature}
                        </span>
                        {c.label && <div className={`mt-0.5 max-w-[180px] truncate text-[10px] ${MUTED}`}>{c.label}</div>}
                      </td>
                      <td className="td">
                        <div className="font-bold">{c.provider}</div>
                        <div className={`text-[10px] ${MUTED}`}>{c.model}</div>
                      </td>
                      <td className="td text-right font-mono text-[11px]">
                        {c.totalTokens.toLocaleString()}
                        <div className={`text-[10px] ${MUTED}`}>({c.promptTokens}/{c.completionTokens})</div>
                      </td>
                      <td className="td text-right font-semibold text-emerald-700 dark:text-emerald-300">
                        {c.isFreeLocal ? tr('ফ্রি') : `$${c.estimatedCostUsd.toFixed(4)}`}
                        {!c.isFreeLocal && <div className={`text-[10px] ${MUTED}`}>₹{c.estimatedCostInr.toFixed(2)}</div>}
                      </td>
                      <td className="td text-right text-[11px]">{c.durationMs ? `${(c.durationMs / 1000).toFixed(1)}s` : '—'}</td>
                      <td className="td text-right">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.status === 'ok' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'}`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === 'devices' ? (
        <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/75 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
            <thead>
              <tr>
                <th className="th">{tr('ডিভাইস মাস্টার আইডি')}</th>
                <th className="th">{tr('প্ল্যাটফর্ম / IP')}</th>
                <th className="th">{tr('যুক্ত ইউজার')}</th>
                <th className="th text-center">{tr('দেখা প্রোফাইল')}</th>
                <th className="th text-center">{tr('মোট অ্যাকশন')}</th>
                <th className="th">{tr('সর্বশেষ সক্রিয়')}</th>
                <th className="th text-right">{tr('হিস্ট্রি')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
              {filteredDevices.length === 0 ? (
                <tr><td colSpan={7} className="td text-center">{tr('কোনো ডিভাইস ডেটা নেই।')}</td></tr>
              ) : (
                filteredDevices.map((d) => (
                  <tr key={d.deviceId}>
                    <td className="td font-mono text-[11px] font-bold">{d.deviceId}</td>
                    <td className="td">
                      <div>{d.platform || 'Web'}</div>
                      {d.ipAddress && <div className={`text-[10px] ${MUTED}`}>{d.ipAddress}</div>}
                    </td>
                    <td className="td">
                      {d.linkedUsersCount > 0 ? (
                        <div className="space-y-0.5">
                          {d.linkedUsers.map((u) => (
                            <div key={u.id} className="text-[11px] font-semibold">
                              @{u.username} <span className={MUTED}>({u.email})</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className={MUTED}>{tr('অতিথি (Guest)')}</span>
                      )}
                    </td>
                    <td className="td text-center font-bold">
                      {d.profileViewsCount} ({d.uniqueProfilesCount})
                    </td>
                    <td className="td text-center font-bold">{d.totalEvents}</td>
                    <td className="td text-[11px]">
                      {d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : '—'}
                    </td>
                    <td className="td text-right">
                      <button
                        type="button"
                        onClick={() => openDeviceDetail(d.deviceId)}
                        className="btn-ghost px-2.5 py-1 text-[11px] font-bold"
                      >
                        {loadingDevice ? '…' : tr('ডিটেইলস দেখুন')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : subTab === 'profiles' ? (
        <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/75 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
            <thead>
              <tr>
                <th className="th">{tr('প্রোফাইলের নাম')}</th>
                <th className="th">{tr('জন্ম তথ্য')}</th>
                <th className="th">{tr('ধরন / ট্যাব')}</th>
                <th className="th">{tr('ইউজার')}</th>
                <th className="th">{tr('ডিভাইস আইডি')}</th>
                <th className="th">{tr('সময়')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
              {filteredProfiles.length === 0 ? (
                <tr><td colSpan={6} className="td text-center">{tr('কোনো প্রোফাইল ভিউ রেকর্ড নেই।')}</td></tr>
              ) : (
                filteredProfiles.map((p) => (
                  <tr key={p.id}>
                    <td className="td font-bold">{p.profileName}</td>
                    <td className="td text-[11px]">
                      {[p.birthDate, p.birthTime, p.birthPlace].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="td">
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                        {p.viewType} {p.tabId ? `(${p.tabId})` : ''}
                      </span>
                    </td>
                    <td className="td">{p.username ? `@${p.username}` : tr('অতিথি')}</td>
                    <td className="td font-mono text-[10px]">{p.deviceId}</td>
                    <td className="td text-[11px]">{p.createdAt ? new Date(p.createdAt).toLocaleString() : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
        <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
          👤 {tr('ফ্রন্টএন্ড রেজিস্টার্ড ইউজার')} ({users.length})
        </h3>
        <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/75 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
            <thead>
              <tr>
                <th className="th">{tr('ইউজারনেম')}</th>
                <th className="th">{tr('ইমেইল আইডি')}</th>
                <th className="th">{tr('মোবাইল নম্বর')}</th>
                <th className="th">{tr('ডিভাইস আইডি')}</th>
                <th className="th">{tr('সর্বশেষ লগইন')}</th>
                <th className="th text-right">{tr('স্ট্যাটাস')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={6} className="td text-center">{tr('কোনো রেজিস্টার্ড ইউজার নেই।')}</td></tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="td font-bold">
                      <div>{u.displayName}</div>
                      <div className={`text-[10px] font-normal ${MUTED}`}>@{u.username}</div>
                    </td>
                    <td className="td">{u.email}</td>
                    <td className="td">{u.phone}</td>
                    <td className="td font-mono text-[10px]">{u.deviceId || '—'}</td>
                    <td className="td text-[11px]">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : '—'}</td>
                    <td className="td space-x-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => resetUserPassword(u)}
                        className="rounded border border-[#cfa954] bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70"
                      >
                        🔑 {tr('পাসওয়ার্ড রিসেট')}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAppUser(u)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                        }`}
                      >
                        {u.isActive ? tr('সক্রিয়') : tr('নিষ্ক্রিয়')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* BACKEND ADMIN / SUB-ADMIN USERS SECTION */}
        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
            🛡 {tr('ব্যাকএন্ড অ্যাডমিন / সাব-অ্যাডমিন ইউজার')} ({adminSubUsers.length + 1})
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/75 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
            <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
              <thead>
                <tr>
                  <th className="th">{tr('ইউজারনেম')}</th>
                  <th className="th">{tr('ভূমিকা (Role)')}</th>
                  <th className="th">{tr('পারমিশন')}</th>
                  <th className="th text-right">{tr('স্ট্যাটাস')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
                <tr>
                  <td className="td font-bold">admin <span className={`text-[10px] font-normal ${MUTED}`}>(Default)</span></td>
                  <td className="td"><span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">Super Admin</span></td>
                  <td className="td text-[11px]">{tr('সমস্ত পারমিশন (All)')}</td>
                  <td className="td text-right"><span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">{tr('সক্রিয়')}</span></td>
                </tr>
                {adminSubUsers.map((su) => (
                  <tr key={su.id}>
                    <td className="td font-bold">
                      <div>{su.displayName}</div>
                      <div className={`text-[10px] font-normal ${MUTED}`}>@{su.username}</div>
                    </td>
                    <td className="td">{su.role || 'sub_admin'}</td>
                    <td className="td text-[11px]">
                      {Object.entries(su.permissions || {}).filter(([, v]) => v).map(([k]) => k).join(', ') || '—'}
                    </td>
                    <td className="td text-right">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        su.isActive
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                      }`}>
                        {su.isActive ? tr('সক্রিয়') : tr('নিষ্ক্রিয়')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* DEVICE DRILL-DOWN MODAL */}
      {selectedDeviceHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-5 shadow-2xl dark:border-amber-700/50 dark:bg-[#211907]">
            <div className="mb-3 flex items-center justify-between border-b border-[#d9bd78]/60 pb-2 dark:border-amber-800/50">
              <div>
                <h3 className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
                  📱 {tr('ডিভাইস সম্পূর্ণ হিস্ট্রি')}: <code className="font-mono">{selectedDeviceHistory.device.deviceId}</code>
                </h3>
                <p className={`text-[11px] ${MUTED}`}>
                  {selectedDeviceHistory.device.platform} · IP: {selectedDeviceHistory.device.ipAddress || '—'} ·{' '}
                  {tr('মোট অ্যাকশন')}: {selectedDeviceHistory.device.totalEvents}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedDeviceHistory(null)} className="btn-ghost px-2.5 py-1 text-xs">
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1 text-xs">
              <div>
                <h4 className="mb-1.5 font-bold text-[#2b1c04] dark:text-amber-200">
                  {tr('এই ডিভাইসের ইউজার অ্যাকাউন্ট')} ({selectedDeviceHistory.users.length})
                </h4>
                {selectedDeviceHistory.users.length === 0 ? (
                  <p className={MUTED}>{tr('কোনো রেজিস্টার্ড ইউজার যুক্ত নেই (Guest)।')}</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {selectedDeviceHistory.users.map((u) => (
                      <div key={u.id} className="rounded-xl border border-[#d9bd78]/60 bg-white/75 p-2.5 dark:border-amber-800/40 dark:bg-[#2a200a]/75">
                        <div className="font-bold">@{u.username} ({u.displayName})</div>
                        <div className={`text-[11px] ${MUTED}`}>{u.email} · {u.phone}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-1.5 font-bold text-[#2b1c04] dark:text-amber-200">
                  {tr('এই ডিভাইস থেকে দেখা প্রোফাইল')} ({selectedDeviceHistory.profiles.length})
                </h4>
                <div className="max-h-44 overflow-y-auto rounded-xl border border-[#d9bd78]/60 bg-white/75 p-2 dark:border-amber-800/40 dark:bg-[#2a200a]/75">
                  {selectedDeviceHistory.profiles.length === 0 ? (
                    <p className={`p-2 ${MUTED}`}>{tr('কোনো প্রোফাইল দেখা হয়নি।')}</p>
                  ) : (
                    <ul className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
                      {selectedDeviceHistory.profiles.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                          <span>
                            <strong>{p.profileName}</strong> ({p.viewType}) · {[p.birthDate, p.birthPlace].filter(Boolean).join(', ')}
                          </span>
                          <span className={`text-[10px] ${MUTED}`}>
                            {p.createdAt ? new Date(p.createdAt).toLocaleString() : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-1.5 font-bold text-[#2b1c04] dark:text-amber-200">
                  {tr('সম্পূর্ণ অ্যাক্টিভিটি টাইমলাইন')} ({selectedDeviceHistory.events.length})
                </h4>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-[#d9bd78]/60 bg-white/75 p-2 dark:border-amber-800/40 dark:bg-[#2a200a]/75">
                  <ul className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
                    {selectedDeviceHistory.events.map((ev) => (
                      <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                        <span>
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                            {ev.eventType}
                          </span>{' '}
                          <strong>{ev.feature}</strong>
                          {ev.username ? ` · @${ev.username}` : ''}
                        </span>
                        <span className={`text-[10px] ${MUTED}`}>
                          {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <PasswordResetModal
        open={Boolean(pwTargetUser)}
        onClose={() => setPwTargetUser(null)}
        targetUser={pwTargetUser}
        onSubmit={handleConfirmUserPasswordReset}
      />
    </main>
  );
}
