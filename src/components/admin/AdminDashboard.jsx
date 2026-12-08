import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import FrontendCmsManager from './FrontendCmsManager';
import PredictionRulesManager from '../tutorial/PredictionRulesManager';
import PdfBookMaker from '../tutorial/PdfBookMaker';
import AdminBackupManager from './AdminBackupManager';
import AdminSettingsManager from './AdminSettingsManager';
import AdminUsersManager from './AdminUsersManager';
import AdminBugsManager from './AdminBugsManager';
import AdminAnalyticsManager from './AdminAnalyticsManager';
import TutorialsCmsManager from '../tutorial/TutorialsCmsManager';
import { generateStrongPassword } from '../modals/PasswordResetModal';

const ADMIN_TABS = [
  { id: 'overview', icon: '📊', label: 'ড্যাশবোর্ড' },
  { id: 'pages', icon: '🌐', label: 'ফ্রন্টএন্ড পেজ CMS' },
  { id: 'predictions', icon: '🔮', label: 'প্রেডিকশন ডেটা' },
  { id: 'pdf', icon: '📖', label: 'PDF বুক মেকার' },
  { id: 'tutorials', icon: '📚', label: 'টিউটোরিয়াল CMS' },
  { id: 'backup', icon: '💾', label: 'এক্সপোর্ট / ইমপোর্ট' },
  { id: 'settings', icon: '⚙', label: 'অ্যাপ সেটিংস' },
  { id: 'bugs', icon: '🐞', label: 'বাগ ট্র্যাকার' },
  { id: 'analytics', icon: '📈', label: 'ইউজার ও ডিভাইস ট্র্যাকিং' },
  { id: 'users', icon: '👥', label: 'ইউজার ও পারমিশন' },
];

export default function AdminDashboard({ adminUser, adminToken, adminRole = 'super_admin', adminPermissions = {}, onExit, onOpenTutorialsCms, onLogout }) {
  const { tr } = useI18n();
  const canUse = (perm) => adminRole === 'super_admin' || Boolean(adminPermissions && adminPermissions[perm]);
  const visibleTabs = ADMIN_TABS.filter((t) => canUse(t.id));
  const [tab, setTab] = useState(() => (canUse('overview') ? 'overview' : visibleTabs[0]?.id || 'pages'));
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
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
    modules: 0,
    lessons: 0,
    registeredUsers: 0,
    subUsers: 0,
    devices: 0,
    activeTodayDevices: 0,
    profileViews: 0,
    pdfsGenerated: 0,
    totalEvents: 0,
    totalBugs: 0,
    openBugs: 0,
  };
  const recentPdfs = (overview && overview.recentPdfs) || [];
  const recentBugs = (overview && overview.recentBugs) || [];
  const topFeatures = (overview && overview.topFeatures) || [];
  const recentActivities = (overview && overview.recentActivities) || [];
  const sys = (overview && overview.system) || { smtpConfigured: false, dbDialect: 'sqlite' };
  const maxFeat = Math.max(1, ...(topFeatures.map((f) => f.count) || [1]));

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
      ) : tab === 'tutorials' ? (
        <TutorialsCmsManager adminToken={adminToken} onOpenPublicTutorials={onOpenTutorialsCms} />
      ) : tab === 'backup' ? (
        <AdminBackupManager adminToken={adminToken} />
      ) : tab === 'settings' ? (
        <AdminSettingsManager adminToken={adminToken} />
      ) : tab === 'bugs' ? (
        <AdminBugsManager adminToken={adminToken} />
      ) : tab === 'analytics' ? (
        <AdminAnalyticsManager adminToken={adminToken} />
      ) : tab === 'users' ? (
        <AdminUsersManager adminToken={adminToken} />
      ) : (
        <main className="flex flex-1 flex-col gap-4 rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-5 shadow-sm backdrop-blur-xl dark:border-amber-700/45 dark:bg-[#211907]/85">
          {/* HEADER */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
            <div>
              <h2 className="text-xl font-extrabold text-[#2b1c04] dark:text-amber-100">
                {tr('জ্যোতিষ প্রো — অ্যাডমিন ড্যাশবোর্ড')}
              </h2>
              <p className={`mt-0.5 text-xs ${MUTED}`}>
                {tr('অ্যাপের সমস্ত ইউজার, ডিভাইস, তৈরি হওয়া PDF বুক, বাগ রিপোর্ট, কন্টেন্ট ও SEO স্ট্যাটাস এক নজরে দেখুন।')}
              </p>
            </div>
            <button type="button" onClick={loadOverview} className="btn-ghost px-3 py-1.5 text-xs font-bold">
              {loadingOverview ? tr('লোড হচ্ছে…') : `↻ ${tr('রিফ্রেশ')}`}
            </button>
          </div>

          {/* ROW 1: 6 EXECUTIVE KPI CARDS */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div
              onClick={() => canUse('analytics') && setTab('analytics')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>👤 {tr('ফ্রন্টএন্ড রেজিস্টার্ড ইউজার')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                {counts.registeredUsers}
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('ইউজার তালিকা ও অ্যাক্টিভিটি দেখুন')} →
              </div>
            </div>

            <div
              onClick={() => canUse('users') && setTab('users')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>🛡 {tr('ব্যাকএন্ড অ্যাডমিন ও সাব-ইউজার')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                {counts.subUsers + 1}
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('পারমিশন ও পাসওয়ার্ড ম্যানেজ করুন')} →
              </div>
            </div>

            <div
              onClick={() => canUse('analytics') && setTab('analytics')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>👁 {tr('প্রোফাইল ভিউ ও অ্যাকশন')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                {counts.profileViews}{' '}
                <span className={`text-sm font-bold ${MUTED}`}>· {counts.totalEvents} {tr('অ্যাকশন')}</span>
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('প্রোফাইল ভিউ লগ দেখুন')} →
              </div>
            </div>

            <div
              onClick={() => canUse('pdf') && setTab('pdf')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>📖 {tr('তৈরি হওয়া PDF বুক')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                {counts.pdfsGenerated}
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('PDF বুক তৈরি করুন')} (BN · HI · EN) →
              </div>
            </div>

            <div
              onClick={() => canUse('bugs') && setTab('bugs')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>🐞 {tr('বাগ ট্র্যাকার (Open / মোট)')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                <span className={counts.openBugs > 0 ? 'text-rose-700 dark:text-rose-300' : ''}>{counts.openBugs}</span>{' '}
                <span className={`text-sm font-bold ${MUTED}`}>/ {counts.totalBugs}</span>
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('বাগ রিপোর্ট দেখুন')} →
              </div>
            </div>

            <div
              onClick={() => canUse('pages') && setTab('pages')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>🌐 {tr('SSR ও SEO পেজসমূহ')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">{counts.pages}</div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('কন্টেন্ট ও SEO এডিট করুন')} →
              </div>
            </div>

            <div
              onClick={() => canUse('predictions') && setTab('predictions')}
              className="cursor-pointer rounded-2xl border border-[#d9bd78] bg-white/75 p-4 transition hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/75"
            >
              <div className={`text-xs font-semibold ${MUTED}`}>🔮 {tr('প্রেডিকশন রুলস ও টিউটোরিয়াল')}</div>
              <div className="mt-1 text-2xl font-extrabold text-[#2b1c04] dark:text-amber-200">
                {counts.rules}{' '}
                <span className={`text-sm font-bold ${MUTED}`}>· {counts.modules}/{counts.lessons} {tr('টিউটোরিয়াল')}</span>
              </div>
              <div className="mt-2 text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                {tr('নক্ষত্র/ভাব/গ্রহ আপডেট করুন')} →
              </div>
            </div>
          </div>

          {/* ROW 2: RECENT PDFS + FEATURE USAGE + BUGS & SYSTEM HEALTH */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* RECENT PDFS */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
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

            {/* TOP APP FEATURES */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                  🔥 {tr('অ্যাপের কোন ফিচার সবচেয়ে বেশি ব্যবহৃত হচ্ছে')}
                </h3>
                {canUse('analytics') && (
                  <button type="button" onClick={() => setTab('analytics')} className="text-[11px] font-bold text-saffron-700 underline dark:text-amber-400">
                    {tr('বিস্তারিত')}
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
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/60">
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

            {/* SYSTEM HEALTH & RECENT BUGS */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
              <h3 className="mb-2.5 text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                🛡 {tr('সিস্টেম স্ট্যাটাস ও সাম্প্রতিক বাগ')}
              </h3>
              <div className="mb-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
                  Knex.js + {String(sys.dbDialect || 'sqlite').toUpperCase()} ✓
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    sys.smtpConfigured
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                  }`}
                >
                  SMTP: {sys.smtpConfigured ? tr('কনফিগারড ✓') : tr('সেট করা নেই')}
                </span>
              </div>
              {recentBugs.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>{tr('কোনো বাগ রিপোর্ট নেই ✓')}</p>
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

          {/* RECENT ACTIVITY TRACKING PREVIEW (MAX 100) */}
          <div className="rounded-2xl border border-[#d9bd78] bg-white/70 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                📋 {tr('সাম্প্রতিক অ্যাক্টিভিটি ট্র্যাকিং রিপোর্ট (সর্বোচ্চ ১০০)')}
              </h3>
              {canUse('analytics') && (
                <button
                  type="button"
                  onClick={() => setTab('analytics')}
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

          {/* ROW 3: SEO, AI CRAWLERS & QUICK LINKS */}
          <div className="rounded-2xl border border-[#d9bd78]/80 bg-white/65 p-4 text-xs dark:border-amber-800/50 dark:bg-[#2a200a]/65">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-[#2b1c04] dark:text-amber-100">
                🔍 {tr('সার্চ ইঞ্জিন SEO, সাইটম্যাপ ও AI ক্রলার (LLMs.txt) স্ট্যাটাস')}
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
            <p className={`mt-2 leading-relaxed ${MUTED}`}>
              {tr('সমস্ত ট্যাব ও পেজের জন্য সার্ভার-সাইড রেন্ডারিং (SSR), ডাইনামিক XML সাইটম্যাপ এবং ChatGPT/Perplexity/Claude/Gemini ক্রলারের জন্য llms.txt সক্রিয় রয়েছে।')}
            </p>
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
