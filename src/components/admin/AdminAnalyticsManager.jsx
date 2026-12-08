import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import PasswordResetModal from '../modals/PasswordResetModal';

export default function AdminAnalyticsManager({ adminToken }) {
  const { tr } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('users'); // 'users' | 'activities' | 'devices' | 'profiles'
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

  const maxFeatureCount = Math.max(1, ...(featureBreakdown.map((f) => f.count) || [1]));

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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
      </div>

      {/* FEATURE USAGE BREAKDOWN */}
      {featureBreakdown.length > 0 && (
        <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
          <h3 className="mb-2.5 text-xs font-bold text-[#2b1c04] dark:text-amber-100">
            🔥 {tr('অ্যাপের কোন ফিচার সবচেয়ে বেশি ব্যবহৃত হচ্ছে')}
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {featureBreakdown.slice(0, 9).map((f) => (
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
