import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import FrontendCmsManager from './FrontendCmsManager';
import PredictionRulesManager from './PredictionRulesManager';
import PdfBookMaker from './PdfBookMaker';
import { getPdfJobState, pausePdfJob, resumePdfJob, stopPdfJob, subscribePdfJob } from '../../utils/pdfJobStore';
import AdminBackupManager from './AdminBackupManager';
import AdminSettingsManager from './AdminSettingsManager';
import AdminUsersManager from './AdminUsersManager';
import AdminBugsManager from './AdminBugsManager';
import AdminBugScanner from './AdminBugScanner';
import AdminAnalyticsManager from './AdminAnalyticsManager';
import AdminDeveloperManager from './AdminDeveloperManager';
import { generateStrongPassword } from '../modals/PasswordResetModal';
import { APP_META } from '../../config/appMeta';
import { adminPathForTab, matchAdminTab } from '../../utils/routes';

const ADMIN_TABS = [
  { id: 'overview', icon: '📊', label: 'ড্যাশবোর্ড' },
  { id: 'pages', icon: '🌐', label: 'ফ্রন্টএন্ড পেজ CMS' },
  { id: 'predictions', icon: '🔮', label: 'প্রেডিকশন ডেটা' },
  { id: 'pdf', icon: '📖', label: 'PDF বুক মেকার' },
  { id: 'backup', icon: '💾', label: 'এক্সপোর্ট / ইমপোর্ট' },
  { id: 'settings', icon: '⚙', label: 'অ্যাপ সেটিংস' },
  { id: 'developer', icon: '🛠️', label: 'ডেভেলপার ও API/MCP' },
  { id: 'bugs', icon: '🐞', label: 'বাগ ট্র্যাকার' },
  { id: 'scanner', icon: '🩺', label: 'AI বাগ স্ক্যানার' },
  { id: 'analytics', icon: '📈', label: 'ইউজার ও ডিভাইস ট্র্যাকিং' },
  { id: 'users', icon: '👥', label: 'ইউজার ও পারমিশন' },
];

export default function AdminDashboard({ adminUser, adminToken, adminRole = 'super_admin', adminPermissions = {}, onExit, onLogout }) {
  const { tr } = useI18n();
  const canUse = (perm) => adminRole === 'super_admin' || Boolean(adminPermissions && (adminPermissions[perm] || (perm === 'scanner' && adminPermissions.bugs)));
  const visibleTabs = ADMIN_TABS.filter((t) => canUse(t.id));
  const resolveInitialTab = () => {
    if (typeof window !== 'undefined') {
      const fromUrl = matchAdminTab(window.location.pathname);
      if (fromUrl && canUse(fromUrl)) return fromUrl;
    }
    return canUse('overview') ? 'overview' : visibleTabs[0]?.id || 'pages';
  };
  const [tab, setTabState] = useState(resolveInitialTab);
  const setTab = useCallback((nextTab, skipHistory = false) => {
    setTabState(nextTab);
    if (!skipHistory && typeof window !== 'undefined') {
      const targetPath = adminPathForTab(nextTab);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPop = () => {
      const fromUrl = matchAdminTab(window.location.pathname);
      if (fromUrl && canUse(fromUrl)) setTabState(fromUrl);
    };
    window.addEventListener('popstate', onPop);
    // Keep URL normalized to exact /admin/<tab> when opening /admin
    const cur = window.location.pathname.replace(/\/+$/, '') || '/';
    if (cur === '/admin') {
      const targetPath = adminPathForTab(tab);
      if (targetPath && targetPath !== '/admin') {
        window.history.replaceState({}, '', targetPath);
      }
    }
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [analyticsSubTab, setAnalyticsSubTab] = useState('users');
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [pdfJob, setPdfJob] = useState(() => getPdfJobState());
  useEffect(() => subscribePdfJob(setPdfJob), []);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwShow, setPwShow] = useState(false);
  const [pwCopied, setPwCopied] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json && json.success && json.overview) {
        setOverview(json.overview);
      }
    } catch {
      // fallback silently
    } finally {
      setLoadingOverview(false);
    }
  }, [adminToken]);

  useEffect(() => {
    if (tab === 'overview') loadOverview();
  }, [tab, loadOverview]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: 'err', text: tr('নতুন পাসওয়ার্ড দুটি মেলেনি।') });
      return;
    }
    setPwBusy(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || tr('পাসওয়ার্ড পরিবর্তন করা যায়নি।'));
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ type: 'ok', text: tr('পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে ✓') });
    } catch (err) {
      setPwMsg({ type: 'err', text: err.message });
    } finally {
      setPwBusy(false);
    }
  };

  const counts = (overview && overview.counts) || {
    pages: 0,
    rules: 0,
    registeredUsers: 0,
    subUsers: 0,
    devices: 0,
    activeTodayDevices: 0,
    profileViews: 0,
    pdfsGenerated: 0,
    totalEvents: 0,
    totalChats: 0,
    totalBugs: 0,
    openBugs: 0,
  };
  const recentPdfs = (overview && overview.recentPdfs) || [];
  const recentBugs = (overview && overview.recentBugs) || [];
  const recentChats = (overview && overview.recentChats) || [];
  const topFeatures = (overview && overview.topFeatures) || [];
  const topPages = (overview && overview.topPages) || [];
  const topTopics = (overview && overview.topTopics) || [];
  const recentActivities = (overview && overview.recentActivities) || [];
  const aiUsage = (overview && overview.aiUsageSummary) || {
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
  const sys = (overview && overview.system) || { smtpConfigured: false, dbDialect: 'sqlite' };
  const maxFeat = Math.max(1, ...(topFeatures.map((f) => f.count) || [1]));
  const maxPageHits = Math.max(1, ...(topPages.map((p) => p.hits) || [1]));
  const maxTopicCount = Math.max(1, ...(topTopics.map((t) => t.count) || [1]));

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-4 p-3 sm:p-4 lg:flex-row">
      {/* ADMIN SIDEBAR */}
      <aside className="no-print flex w-full shrink-0 flex-col gap-3 rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl lg:w-64 lg:self-start dark:border-amber-700/45 dark:bg-[#211907]/85">
        <div className="border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
          <div className="text-[11px] font-bold uppercase tracking-wider text-saffron-700 dark:text-amber-400">
            {tr('অ্যাডমিন কন্ট্রোল প্যানেল')}
          </div>
          <div className="mt-0.5 text-base font-extrabold text-[#2b1c04] dark:text-amber-100">
            {adminUser || 'Admin'}
          </div>
        </div>

        <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`tab flex items-center justify-start gap-2 px-3 py-2 text-xs font-bold ${
                tab === t.id ? 'tab-active' : ''
              }`}
            >
              <span>{t.icon}</span>
              <span>{tr(t.label)}</span>
            </button>
          ))}
        </nav>

        {(pdfJob.status === 'running' || pdfJob.status === 'paused') && (
          <div className="rounded-xl border border-amber-400/80 bg-amber-50/90 p-2.5 text-[11px] text-amber-950 shadow-sm dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-100">
            <div className="flex items-center justify-between gap-1 font-bold">
              <span>{pdfJob.status === 'paused' ? '⏸' : '⏳'} {pdfJob.status === 'paused' ? tr('PDF পজ করা আছে') : tr('PDF তৈরি হচ্ছে…')}</span>
              <span className="font-mono">{pdfJob.progressPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200 dark:bg-amber-900">
              <div className="h-full rounded-full bg-amber-600 transition-all" style={{ width: `${Math.min(100, Math.max(4, pdfJob.progressPct || 4))}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {tab !== 'pdf' && (
                <button
                  type="button"
                  onClick={() => setTab('pdf')}
                  className="rounded bg-amber-700 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-amber-800"
                >
                  {tr('ফিরে যান')}
                </button>
              )}
              {pdfJob.status === 'paused' ? (
                <button
                  type="button"
                  onClick={resumePdfJob}
                  className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                >
                  ▶ {tr('চালু')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pausePdfJob}
                  className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-amber-600"
                >
                  ⏸ {tr('পজ')}
                </button>
              )}
              <button
                type="button"
                onClick={() => stopPdfJob()}
                className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-700"
              >
                ⏹ {tr('স্টপ')}
              </button>
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 border-t border-[#d9bd78]/70 pt-3 dark:border-amber-800/50">
          <button
            type="button"
            onClick={() => { setPwMsg({ type: '', text: '' }); setPwOpen(true); }}
            className="btn-ghost w-full py-1.5 text-xs font-semibold"
          >
            🔐 {tr('পাসওয়ার্ড পরিবর্তন')}
          </button>
          <button type="button" onClick={onExit} className="btn-ghost w-full py-1.5 text-xs">
            ← {tr('মূল ড্যাশবোর্ডে ফিরুন')}
          </button>
          <button type="button" onClick={onLogout} className="btn-ghost w-full py-1.5 text-xs text-rose-700 dark:text-rose-300">
            {tr('লগআউট')}
          </button>
        </div>
      </aside>

      {/* ADMIN WORKSPACE */}
      {tab === 'pages' ? (
        <FrontendCmsManager adminToken={adminToken} />
      ) : tab === 'predictions' ? (
        <PredictionRulesManager adminToken={adminToken} />
      ) : tab === 'pdf' ? (
        <PdfBookMaker adminToken={adminToken} onOpenPredictions={() => setTab('predictions')} />
      ) : tab === 'backup' ? (
        <AdminBackupManager adminToken={adminToken} />
      ) : tab === 'settings' ? (
        <AdminSettingsManager adminToken={adminToken} />
      ) : tab === 'developer' ? (
        <AdminDeveloperManager adminToken={adminToken} />
      ) : tab === 'bugs' ? (
        <AdminBugsManager adminToken={adminToken} />
      ) : tab === 'scanner' ? (
        <AdminBugScanner adminToken={adminToken} />
      ) : tab === 'analytics' ? (
        <AdminAnalyticsManager adminToken={adminToken} initialSubTab={analyticsSubTab} />
      ) : tab === 'users' ? (
        <AdminUsersManager adminToken={adminToken} />
      ) : (
        <main className="flex min-w-0 w-full max-w-full flex-1 flex-col gap-4 overflow-hidden rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-5 dark:border-amber-700/45 dark:bg-[#211907]/85">
          {/* EXECUTIVE HERO HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#2b1c04] dark:text-amber-100">
                  {tr('জ্যোতিষ প্রো — অ্যাডমিন কমান্ড সেন্টার')}
                </h2>
                <button
                  type="button"
                  onClick={() => typeof window !== 'undefined' && window.dispatchEvent(new CustomEvent('jyotish:open-update-modal'))}
                  title={tr('আপডেট চেক করতে ক্লিক করুন')}
                  className="cursor-pointer rounded-full bg-saffron-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white transition hover:bg-saffron-500"
                >
                  v{APP_META.version}
                </button>
              </div>
              <p className={`mt-0.5 text-xs ${MUTED}`}>
                {tr('সম্পূর্ণ অ্যাপের মডিউল, লাইভ ট্রাফিক, Astro-GPT চ্যাট মনিটর, PDF বুক ও সিস্টেম স্ট্যাটাসের কুইক গ্রাফিক্যাল ওভারভিউ।')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
                DB: {String(sys.dbDialect || 'sqlite').toUpperCase()} ✓
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  sys.smtpConfigured
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                }`}
              >
                SMTP: {sys.smtpConfigured ? tr('সক্রিয় ✓') : tr('সেট নেই')}
              </span>
              <button type="button" onClick={loadOverview} className="btn-ghost px-3 py-1.5 text-xs font-bold">
                {loadingOverview ? tr('লোড হচ্ছে…') : `↻ ${tr('রিফ্রেশ')}`}
              </button>
            </div>
          </div>

          {/* ROW 1: ALL APP MODULES QUICK-ACCESS & HIGHLIGHTS GRID */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-saffron-800 dark:text-amber-300">
                ⚡ {tr('অ্যাপ মডিউলস ও দ্রুত অ্যাক্সেস')}
              </h3>
              <span className={`text-[11px] ${MUTED}`}>
                {tr('যেকোনো কার্ডে ক্লিক করে সরাসরি ওই মডিউলে যান')}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  if (canUse('analytics')) {
                    setAnalyticsSubTab('chats');
                    setTab('analytics');
                  }
                }}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-gradient-to-br from-amber-50/90 to-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:from-[#2e220b] dark:to-[#211907]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">💬</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                    {tr('লাইভ')}
                  </span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('Astro-GPT চ্যাট মনিটর')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{counts.totalChats}</div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('প্রশ্নোত্তর ও বিষয় দেখুন')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (canUse('analytics')) {
                    setAnalyticsSubTab('users');
                    setTab('analytics');
                  }
                }}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">📈</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                    {tr('আজ')} {counts.activeTodayDevices}
                  </span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('ডিভাইস ও ট্রাফিক অ্যাকশন')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                    {counts.devices}{' '}
                    <span className={`text-xs font-bold ${MUTED}`}>· {counts.totalEvents} {tr('অ্যাকশন')}</span>
                  </div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('টপ হিট ও ডিভাইস লগ')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('users') && setTab('users')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">👥</span>
                  <span className={`text-[10px] font-bold ${MUTED}`}>{counts.subUsers + 1} {tr('অ্যাডমিন')}</span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('রেজিস্টার্ড ইউজার ও প্রোফাইল')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                    {counts.registeredUsers}{' '}
                    <span className={`text-xs font-bold ${MUTED}`}>· {counts.profileViews} {tr('ভিউ')}</span>
                  </div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('ইউজার ও পারমিশন')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('pdf') && setTab('pdf')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">📖</span>
                  <span className={`text-[10px] font-bold ${MUTED}`}>BN · HI · EN</span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('PDF বুক মেকার')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{counts.pdfsGenerated}</div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('নতুন PDF বুক তৈরি করুন')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('predictions') && setTab('predictions')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🔮</span>
                  <span className={`text-[10px] font-bold ${MUTED}`}>{tr('নলেজ বেস')}</span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('প্রেডিকশন রুলস ও যোগ')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{counts.rules}</div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('গ্রহ/ভাব/নক্ষত্র রুলস এডিট')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('pages') && setTab('pages')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🌐</span>
                  <span className={`text-[10px] font-bold ${MUTED}`}>SSR &amp; SEO</span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('ফ্রন্টএন্ড পেজ CMS')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{counts.pages}</div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('পেজ ও SEO ম্যানেজ করুন')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('developer') && setTab('developer')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🛠️</span>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
                    MCP &amp; AI
                  </span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('ডেভেলপার ও API/MCP')}</div>
                  <div className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-200">
                    {tr('স্যান্ডবক্স · প্রোভাইডার · প্লাগিনস')}
                  </div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('API কী ও MCP সেটআপ')} →
                </div>
              </button>

              <button
                type="button"
                onClick={() => canUse('bugs') && setTab('bugs')}
                className="group flex flex-col justify-between rounded-2xl border border-[#d9bd78] bg-white/80 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/80"
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">🐞</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      counts.openBugs > 0
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                    }`}
                  >
                    {counts.openBugs > 0 ? `${counts.openBugs} ${tr('ওপেন')}` : tr('সব ঠিক ✓')}
                  </span>
                </div>
                <div className="mt-2">
                  <div className={`text-[11px] font-semibold ${MUTED}`}>{tr('বাগ ট্র্যাকার (ওপেন / মোট)')}</div>
                  <div className="text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                    <span className={counts.openBugs > 0 ? 'text-rose-700 dark:text-rose-300' : ''}>{counts.openBugs}</span>{' '}
                    <span className={`text-xs font-bold ${MUTED}`}>/ {counts.totalBugs}</span>
                  </div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-saffron-700 group-hover:underline dark:text-amber-400">
                  {tr('বাগ রিপোর্ট দেখুন')} →
                </div>
              </button>
            </div>
          </div>

          {/* ROW 1.5: AI LLM TOKEN USAGE & ESTIMATED COST OVERVIEW */}
          <div className="rounded-2xl border border-[#cfa954] bg-gradient-to-r from-amber-50/90 via-[#fffcf2]/90 to-sky-50/70 p-4 dark:border-amber-700/60 dark:from-[#2e220b]/90 dark:via-[#211907]/90 dark:to-sky-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-saffron-800 dark:text-amber-300">
                  🧠 {tr('AI টোকেন ব্যবহার ও আনুমানিক API খরচ (LLM ওভারভিউ)')}
                </h3>
                <p className={`mt-0.5 text-[11px] ${MUTED}`}>
                  {tr('সমস্ত AI চ্যাটবট ও PDF রিরাইট API কলের টোকেন ও আনুমানিক খরচ (USD / INR) এক নজরে।')}
                </p>
              </div>
              {canUse('analytics') && (
                <button
                  type="button"
                  onClick={() => {
                    setAnalyticsSubTab('ai_usage');
                    setTab('analytics');
                  }}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  {tr('সম্পূর্ণ টোকেন ও কস্ট রিপোর্ট')} →
                </button>
              )}
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#d9bd78]/70 bg-white/80 p-3 dark:border-amber-800/40 dark:bg-[#1a1305]/80">
                <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('মোট AI API কল')}</div>
                <div className="mt-0.5 text-xl font-extrabold text-[#2b1c04] dark:text-amber-200">{aiUsage.totalCalls}</div>
              </div>
              <div className="rounded-xl border border-[#d9bd78]/70 bg-white/80 p-3 dark:border-amber-800/40 dark:bg-[#1a1305]/80">
                <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('মোট ব্যবহৃত টোকেন')}</div>
                <div className="mt-0.5 text-xl font-extrabold text-sky-700 dark:text-sky-300">
                  {Number(aiUsage.totalTokens || 0).toLocaleString()}
                </div>
                <div className={`text-[10px] ${MUTED}`}>
                  In: {Number(aiUsage.totalPromptTokens || 0).toLocaleString()} · Out: {Number(aiUsage.totalCompletionTokens || 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-[#d9bd78]/70 bg-white/80 p-3 dark:border-amber-800/40 dark:bg-[#1a1305]/80">
                <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('আনুমানিক খরচ (USD)')}</div>
                <div className="mt-0.5 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  ${Number(aiUsage.estimatedCostUsd || 0).toFixed(4)}
                </div>
              </div>
              <div className="rounded-xl border border-[#d9bd78]/70 bg-white/80 p-3 dark:border-amber-800/40 dark:bg-[#1a1305]/80">
                <div className={`text-[10px] font-semibold ${MUTED}`}>{tr('আনুমানিক খরচ (INR)')}</div>
                <div className="mt-0.5 text-xl font-extrabold text-amber-700 dark:text-amber-300">
                  ₹{Number(aiUsage.estimatedCostInr || 0).toFixed(2)}
                </div>
              </div>
            </div>
            {aiUsage.byProviderModel.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {aiUsage.byProviderModel.slice(0, 5).map((m) => (
                  <span
                    key={`${m.provider}-${m.model}`}
                    className="rounded-full border border-[#d9bd78]/70 bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-[#2b1c04] dark:border-amber-700/50 dark:bg-[#2a200a] dark:text-amber-100"
                  >
                    {m.provider} ({m.model}): {m.totalTokens.toLocaleString()} tok · {m.isFreeLocal ? tr('ফ্রি (লোকাল)') : `$${m.costUsd.toFixed(4)}`}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ROW 2: GRAPHICAL ANALYTICS OVERVIEW (TOP PAGES, TOP TOPICS, TOP FEATURES) */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* TOP HIT PAGES */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  🏆 {tr('টপ হিট ও পেজ ভিজিট')}
                </h3>
                {canUse('analytics') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnalyticsSubTab('activities');
                      setTab('analytics');
                    }}
                    className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400"
                  >
                    {tr('বিস্তারিত')}
                  </button>
                )}
              </div>
              {topPages.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('এখনো কোনো পেজ ভিজিট রেকর্ড হয়নি।')}</p>
              ) : (
                <div className="space-y-2">
                  {topPages.map((p) => (
                    <div key={p.page} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="truncate text-[#2b1c04] dark:text-amber-100">{p.page}</span>
                        <span className={MUTED}>{p.hits}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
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

            {/* TOP OBSERVED TOPICS */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  🎯 {tr('সর্বাধিক আলোচিত বিষয়')}
                </h3>
                {canUse('analytics') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnalyticsSubTab('chats');
                      setTab('analytics');
                    }}
                    className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400"
                  >
                    {tr('চ্যাট মনিটর')}
                  </button>
                )}
              </div>
              {topTopics.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('এখনো কোনো বিষয় রেকর্ড হয়নি।')}</p>
              ) : (
                <div className="space-y-2">
                  {topTopics.map((t) => (
                    <div key={t.topic} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="truncate text-[#2b1c04] dark:text-amber-100">{t.topic}</span>
                        <span className={MUTED}>{t.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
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

            {/* TOP APP FEATURES */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  🔥 {tr('সবচেয়ে ব্যবহৃত ফিচার')}
                </h3>
                {canUse('analytics') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnalyticsSubTab('users');
                      setTab('analytics');
                    }}
                    className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400"
                  >
                    {tr('পূর্ণ রিপোর্ট')}
                  </button>
                )}
              </div>
              {topFeatures.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('কোনো ইউজেস ডেটা এখনো রেকর্ড হয়নি।')}</p>
              ) : (
                <div className="space-y-2">
                  {topFeatures.map((f) => (
                    <div key={f.feature} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="truncate text-[#2b1c04] dark:text-amber-100">{f.feature}</span>
                        <span className={MUTED}>{f.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
                        <div
                          className="h-full rounded-full bg-amber-600 dark:bg-amber-400"
                          style={{ width: `${Math.round((f.count / maxFeat) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ROW 3: LIVE CHATS + RECENT PDFS + BUGS */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* RECENT ASTRO-GPT CHATS */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  💬 {tr('সাম্প্রতিক Astro-GPT চ্যাট')}
                </h3>
                {canUse('analytics') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAnalyticsSubTab('chats');
                      setTab('analytics');
                    }}
                    className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400"
                  >
                    {tr('সব দেখুন')} →
                  </button>
                )}
              </div>
              {recentChats.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('এখনো কোনো চ্যাট রেকর্ড হয়নি।')}</p>
              ) : (
                <ul className="divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  {recentChats.map((c) => (
                    <li key={c.id} className="space-y-0.5 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-[#2b1c04] dark:text-amber-100">
                          {c.question || '—'}
                        </span>
                        <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
                          {c.topic}
                        </span>
                      </div>
                      <div className={`flex justify-between text-[10px] ${MUTED}`}>
                        <span>{c.username ? `@${c.username}` : tr('অতিথি')}{c.profileName ? ` · ${c.profileName}` : ''}</span>
                        <span>{c.usedWeb ? '🌐 Web' : c.provider}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* RECENT PDFS */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  📖 {tr('সাম্প্রতিক তৈরি হওয়া PDF বুক')}
                </h3>
                {canUse('pdf') && (
                  <button type="button" onClick={() => setTab('pdf')} className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400">
                    + {tr('নতুন PDF')}
                  </button>
                )}
              </div>
              {recentPdfs.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('এখনো কোনো PDF বুক তৈরি করা হয়নি।')}</p>
              ) : (
                <ul className="divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  {recentPdfs.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-1.5">
                      <div className="min-w-0">
                        <div className="truncate font-bold text-[#2b1c04] dark:text-amber-100">{p.nativeName}</div>
                        <div className={`text-[10px] ${MUTED}`}>
                          {p.createdAt ? new Date(p.createdAt).toLocaleString() : ''}
                        </div>
                      </div>
                      <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                        {p.bookLang}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* RECENT BUGS & SYSTEM HEALTH */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  🐞 {tr('সাম্প্রতিক বাগ রিপোর্ট')}
                </h3>
                {canUse('bugs') && (
                  <button type="button" onClick={() => setTab('bugs')} className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400">
                    {tr('সব দেখুন')} →
                  </button>
                )}
              </div>
              {recentBugs.length === 0 ? (
                <p className={`py-4 text-xs ${MUTED}`}>{tr('কোনো বাগ রিপোর্ট নেই ✓')}</p>
              ) : (
                <ul className="divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  {recentBugs.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="truncate font-semibold text-[#2b1c04] dark:text-amber-100">
                        #{b.id} {b.title}
                      </span>
                      <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-900/50 dark:text-rose-200">
                        {b.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* ROW 4: RECENT ACTIVITY FEED */}
          <div className="rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                📋 {tr('সাম্প্রতিক অ্যাক্টিভিটি ফিড')}
              </h3>
              {canUse('analytics') && (
                <button
                  type="button"
                  onClick={() => {
                    setAnalyticsSubTab('activities');
                    setTab('analytics');
                  }}
                  className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400"
                >
                  {tr('পূর্ণ অ্যাক্টিভিটি রিপোর্ট দেখুন')} →
                </button>
              )}
            </div>
            {recentActivities.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>{tr('কোনো অ্যাক্টিভিটি এখনো রেকর্ড হয়নি।')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  <thead>
                    <tr>
                      <th className="py-1.5 pr-3 text-left text-[11px] font-bold">{tr('ইউজার / ধরন')}</th>
                      <th className="py-1.5 pr-3 text-left text-[11px] font-bold">{tr('অ্যাক্টিভিটি / ফিচার')}</th>
                      <th className="py-1.5 pr-3 text-left text-[11px] font-bold">{tr('ডিভাইস আইডি')}</th>
                      <th className="py-1.5 text-right text-[11px] font-bold">{tr('সময়')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9bd78]/25 dark:divide-amber-800/25">
                    {recentActivities.map((act) => (
                      <tr key={act.id}>
                        <td className="py-1.5 pr-3 font-semibold text-[#2b1c04] dark:text-amber-100">
                          {act.username || tr('অতিথি (Guest)')}
                        </td>
                        <td className="py-1.5 pr-3">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                            {act.eventType}
                          </span>{' '}
                          <span className="font-medium">{act.feature}</span>
                        </td>
                        <td className="py-1.5 pr-3 font-mono text-[10px]">{act.deviceId}</td>
                        <td className={`py-1.5 text-right text-[10px] ${MUTED}`}>
                          {act.createdAt ? new Date(act.createdAt).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ROW 5: SETTINGS, BACKUP & SEO QUICK BAR */}
          <div className="rounded-2xl border border-[#d9bd78]/80 bg-white/70 p-4 text-xs dark:border-amber-800/50 dark:bg-[#2a200a]/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#2b1c04] dark:text-amber-100">
                  🔍 {tr('সিস্টেম টুলস ও SEO স্ট্যাটাস')}
                </span>
                {canUse('settings') && (
                  <button type="button" onClick={() => setTab('settings')} className="btn-ghost border border-[#cfa954]/60 px-2.5 py-1 text-[11px] font-bold">
                    ⚙ {tr('অ্যাপ সেটিংস')}
                  </button>
                )}
                {canUse('backup') && (
                  <button type="button" onClick={() => setTab('backup')} className="btn-ghost border border-[#cfa954]/60 px-2.5 py-1 text-[11px] font-bold">
                    💾 {tr('ব্যাকআপ / ইমপোর্ট')}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="rounded-lg border border-[#cfa954] bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70">
                  /sitemap.xml ↗
                </a>
                <a href="/robots.txt" target="_blank" rel="noreferrer" className="rounded-lg border border-[#cfa954] bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70">
                  /robots.txt ↗
                </a>
                <a href="/llms.txt" target="_blank" rel="noreferrer" className="rounded-lg border border-[#cfa954] bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70">
                  /llms.txt ↗
                </a>
                <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="rounded-lg border border-[#cfa954] bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70">
                  /llms-full.txt ↗
                </a>
              </div>
            </div>
          </div>
        </main>
      )}

      {pwOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-5 shadow-2xl dark:border-amber-700/50 dark:bg-[#211907]">
            <div className="mb-3 flex items-center justify-between border-b border-[#d9bd78]/60 pb-2 dark:border-amber-800/50">
              <h3 className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
                🔐 {tr('অ্যাডমিন পাসওয়ার্ড পরিবর্তন')} ({adminUser})
              </h3>
              <button type="button" onClick={() => setPwOpen(false)} className="btn-ghost px-2 py-1 text-xs">✕</button>
            </div>
            {pwMsg.text && (
              <div className={`mb-3 rounded-xl border px-3 py-2 text-xs font-semibold ${
                pwMsg.type === 'ok'
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
              }`}>
                {pwMsg.text}
              </div>
            )}
            <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
              <div>
                <label className="label">{tr('বর্তমান পাসওয়ার্ড')}</label>
                <input
                  required
                  type="password"
                  className="input"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">{tr('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}</label>
                <div className="flex gap-1.5">
                  <input
                    required
                    type={pwShow ? 'text' : 'password'}
                    minLength={6}
                    className="input flex-1 font-mono text-xs"
                    placeholder={tr('কাস্টম পাসওয়ার্ড লিখুন বা জেনারেট করুন')}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const gen = generateStrongPassword(12);
                      setPwForm((p) => ({ ...p, newPassword: gen, confirmPassword: gen }));
                      setPwShow(true);
                      setPwCopied(false);
                    }}
                    className="btn-ghost shrink-0 border border-[#cfa954] bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70"
                  >
                    🎲 {tr('জেনারেট')}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPwShow((v) => !v)}
                    className="font-semibold text-saffron-700 underline dark:text-amber-300"
                  >
                    {pwShow ? tr('পাসওয়ার্ড লুকান') : tr('পাসওয়ার্ড দেখুন')}
                  </button>
                  {pwForm.newPassword && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(pwForm.newPassword).then(() => {
                          setPwCopied(true);
                          setTimeout(() => setPwCopied(false), 1800);
                        });
                      }}
                      className="font-semibold text-emerald-700 underline dark:text-emerald-300"
                    >
                      {pwCopied ? tr('কপি হয়েছে ✓') : `📋 ${tr('পাসওয়ার্ড কপি করুন')}`}
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="label">{tr('নতুন পাসওয়ার্ড নিশ্চিত করুন')}</label>
                <input
                  required
                  type={pwShow ? 'text' : 'password'}
                  minLength={6}
                  className="input font-mono text-xs"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setPwOpen(false)} className="btn-ghost px-3 py-1.5 text-xs">
                  {tr('বন্ধ করুন')}
                </button>
                <button type="submit" disabled={pwBusy} className="btn-primary px-4 py-1.5 text-xs font-bold">
                  {pwBusy ? tr('আপডেট হচ্ছে…') : tr('পাসওয়ার্ড আপডেট করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
