import React, { useState, useEffect } from 'react';
import logoImg from './assets/logo.png';
import { ThemeProvider } from './context/ThemeContext';
import { I18nProvider, useI18n } from './context/I18nContext';
import { AppProvider, useApp } from './context/AppContext';
import { MUTED, TABS, getNakshatraGana } from './utils/constants';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import { APP_META } from './config/appMeta';
import { hydrateAiConfigFromDesktop, hydrateChatsFromDesktop } from './utils/aiProviders';
import Sidebar from './components/layout/Sidebar';
import PrintHeader from './components/layout/PrintHeader';
import ModeTabs from './components/layout/ModeTabs';
import SubTabs from './components/layout/SubTabs';
import RashiTransitExplorer from './components/common/RashiTransitExplorer';
import LiveTransitTimeline from './components/primary/LiveTransitTimeline';
import BugReportModal from './components/modals/BugReportModal';
import UpdateCheckModal from './components/modals/UpdateCheckModal';
import AdminLoginModal, { ADMIN_TOKEN_KEY } from './components/modals/AdminLoginModal';
import UserAuthModal from './components/modals/UserAuthModal';
import { getUserToken, setUserToken, trackUsage } from './utils/deviceTracker';
import { initBugTracker, captureBug } from './utils/bugTracker';
import AiChatView from './components/ai/AiChatView';
import ContactView from './components/contact/ContactView';
import MantraSplash from './components/common/MantraSplash';
import AdminDashboard from './components/admin/AdminDashboard';
import { matchRoute, buildKundaliSlug, kundaliPath } from './utils/routes';

import ChartTab from './components/classic/ChartTab';
import VargaTab from './components/classic/VargaTab';
import VedicExtraTab from './components/classic/VedicExtraTab';
import AshtakavargaTab from './components/classic/AshtakavargaTab';
import HousesTab from './components/classic/HousesTab';
import PlanetsTab from './components/classic/PlanetsTab';
import DashaTab from './components/classic/DashaTab';
import TransitTab from './components/classic/TransitTab';
import PredictTab from './components/classic/PredictTab';
import AskTab from './components/classic/AskTab';

import KpChartTab from './components/kp/KpChartTab';
import KpSigTab from './components/kp/KpSigTab';
import KpPredictTab from './components/kp/KpPredictTab';
import KpDashaTab from './components/kp/KpDashaTab';
import KpHoraryTab from './components/kp/KpHoraryTab';

import NumeroMainTab from './components/numerology/NumeroMainTab';
import NumeroNameTab from './components/numerology/NumeroNameTab';
import NumeroMatchTab from './components/numerology/NumeroMatchTab';

import MatchMainTab from './components/matchmaking/MatchMainTab';

const PANEL_COMPONENTS = {
  'primary-timeline': LiveTransitTimeline,
  chart: ChartTab,
  varga: VargaTab,
  'vedic-extra': VedicExtraTab,
  ashtakavarga: AshtakavargaTab,
  houses: HousesTab,
  planets: PlanetsTab,
  dasha: DashaTab,
  transit: TransitTab,
  predict: PredictTab,
  ask: AskTab,
  'kp-chart': KpChartTab,
  'kp-sig': KpSigTab,
  'kp-predict': KpPredictTab,
  'kp-dasha': KpDashaTab,
  'kp-horary': KpHoraryTab,
  'numero-main': NumeroMainTab,
  'numero-name': NumeroNameTab,
  'numero-match': NumeroMatchTab,
  'match-main': MatchMainTab,
};

function NativeSummaryBanner() {
  const { life, profileSnapshot, sidebarOpen, setSidebarOpen, maskName, maskNames, toggleMaskNames, usingCachedData } = useApp();
  const { tr, bn } = useI18n();

  if (!life) return null;
  const m = life.meta || {};
  const loc = m.location || {};
  const name = maskName(profileSnapshot && profileSnapshot.name, tr('জাতক'));
  const moon = (life.planets || []).find((p) => p.planet === 'Chandra');
  const gana = moon ? getNakshatraGana(moon.nakshatra) : '';
  const yogas = life.yogas || [];
  const manglik = yogas.find((y) => /Manglik/i.test(y.name));
  const kaalsarp = yogas.find((y) => /Kaal\s*Sarp/i.test(y.name));
  const placeText = bn([loc.name, loc.state, loc.country].filter(Boolean).join(', ')) || (profileSnapshot && profileSnapshot.place) || '—';

  return (
    <div
      id="native-banner"
      className="no-print card flex flex-wrap items-center justify-between gap-3 border-saffron-200 bg-saffron-50/50 py-3 dark:border-saffron-800/50 dark:bg-saffron-950/20"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-saffron-600 text-sm font-bold text-white">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <div className="flex items-center gap-1.5 text-base font-bold leading-tight text-stone-900 dark:text-white">
              <span>{name}</span>
              <button
                type="button"
                onClick={toggleMaskNames}
                title={tr(maskNames ? 'নাম দেখান' : 'নাম লুকান')}
                className="rounded p-0.5 text-stone-400 hover:bg-saffron-100 hover:text-saffron-700 dark:hover:bg-slate-800 dark:hover:text-saffron-300"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {maskNames ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            <div className={`text-xs ${MUTED}`}>
              {placeText} · {m.birthLocal}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-md bg-white px-2 py-1 font-semibold text-stone-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
            {tr('লগ্ন:')} {bn(m.lagna)}
          </span>
          <span className="rounded-md bg-white px-2 py-1 font-semibold text-stone-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
            {tr('চন্দ্ররাশি:')} {bn(m.moonRashi)}
          </span>
          {moon && (
            <>
              <span className="rounded-md bg-white px-2 py-1 font-semibold text-stone-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
                {tr('নক্ষত্র:')} {bn(moon.nakshatra)}
              </span>
              <span className="rounded-md bg-white px-2 py-1 font-semibold text-stone-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
                {tr('পদ:')} {moon.pada}
              </span>
              {gana && (
                <span className="rounded-md bg-white px-2 py-1 font-semibold text-stone-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
                  {tr('গণ:')} {tr(gana)}
                </span>
              )}
            </>
          )}
          <span
            className={`rounded-md px-2 py-1 font-semibold shadow-sm ${
              manglik
                ? manglik.typeCode === 'mixed'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
            }`}
          >
            {tr('মাঙ্গলিক দোষ:')}{' '}
            {manglik ? (manglik.typeCode === 'mixed' ? tr('আংশিক') : tr('আছে')) : tr('নেই')}
          </span>
          <span
            className={`rounded-md px-2 py-1 font-semibold shadow-sm ${
              kaalsarp
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
            }`}
          >
            {tr('কালসর্প দোষ:')} {kaalsarp ? tr('আছে') : tr('নেই')}
          </span>
          {usingCachedData && (
            <span className="rounded-md bg-amber-100 px-2 py-1 font-semibold text-amber-800 shadow-sm dark:bg-amber-900/40 dark:text-amber-300">
              {tr('অফলাইন ক্যাশ')}{usingCachedData.asOf ? ` (${bn(usingCachedData.asOf)})` : ''}
            </span>
          )}
        </div>
      </div>

      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="btn-ghost px-3 py-1.5 text-xs"
        >
          {tr('তথ্য পরিবর্তন')}
        </button>
      )}
    </div>
  );
}

function OfflineStatusPopup() {
  const { tr, bn } = useI18n();
  const { offlinePopup, dismissOfflinePopup, onlineSyncToast } = useApp();

  if (!offlinePopup && !onlineSyncToast) return null;

  return (
    <div className="no-print fixed left-4 bottom-4 z-50 flex flex-col gap-2">
      {offlinePopup && (
        <div
          role="alert"
          className="w-[calc(100vw-2rem)] sm:w-80 rounded-2xl border border-amber-400 bg-[#fbf5e6]/85 p-3.5 text-xs text-[#2b1c04] shadow-2xl backdrop-blur-xl dark:border-amber-500/50 dark:bg-[#231a07]/85 dark:text-amber-100"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <span>⚠</span>
              <span>{tr('ইন্টারনেট কানেকশন নেই')}</span>
            </div>
            <button
              type="button"
              onClick={dismissOfflinePopup}
              className="text-amber-700 hover:text-amber-950 dark:text-amber-300 dark:hover:text-white"
              aria-label={tr('বন্ধ করুন')}
            >
              ✕
            </button>
          </div>
          <p className="mt-1.5 leading-relaxed">{offlinePopup.message}</p>
          {offlinePopup.hasCache && offlinePopup.asOf && (
            <p className="mt-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {tr('সর্বশেষ সংরক্ষিত গোচর:')} {bn(offlinePopup.asOf)}
            </p>
          )}
        </div>
      )}
      {onlineSyncToast && (
        <div className="w-[calc(100vw-2rem)] sm:w-80 rounded-2xl border border-emerald-400 bg-emerald-50/85 p-3 text-xs font-semibold text-emerald-900 shadow-2xl backdrop-blur-xl dark:border-emerald-500/50 dark:bg-[#162216]/85 dark:text-emerald-200">
          {onlineSyncToast}
        </div>
      )}
    </div>
  );
}

function UpdateBanner() {
  const { tr } = useI18n();
  const [upd, setUpd] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [autoInstall, setAutoInstall] = useState(() => {
    try {
      return localStorage.getItem('jyotish.autoInstallUpdate') !== 'false';
    } catch {
      return true;
    }
  });

  const toggleAutoInstall = (checked) => {
    setAutoInstall(checked);
    try {
      localStorage.setItem('jyotish.autoInstallUpdate', checked ? 'true' : 'false');
    } catch {}
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.desktop) {
      // Mobile (Capacitor) / Web: check latest GitHub Release on launch, foreground, and every 30 min
      const isNewer = (latest, current) => {
        const a = String(latest || '').replace(/^v/i, '').split(/[.-]/).filter((p) => /^\d+$/.test(p)).map((n) => parseInt(n, 10) || 0);
        const b = String(current || '').replace(/^v/i, '').split(/[.-]/).filter((p) => /^\d+$/.test(p)).map((n) => parseInt(n, 10) || 0);
        for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
          if ((a[i] || 0) > (b[i] || 0)) return true;
          if ((a[i] || 0) < (b[i] || 0)) return false;
        }
        return false;
      };
      const repoPath = (APP_META.githubRepoUrl || '').replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
      if (!repoPath) return;
      let cancelled = false;
      const checkRelease = () => {
        fetch(`https://api.github.com/repos/${repoPath}/releases/latest`, { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((rel) => {
            if (cancelled || !rel || !rel.tag_name) return;
            const latestVer = String(rel.tag_name).replace(/^v/i, '');
            if (!isNewer(latestVer, APP_META.version)) return;
            const assets = Array.isArray(rel.assets) ? rel.assets : [];
            const apkAsset = assets.find((a) => a && /\.apk$/i.test(a.name || ''));
            const apkUrl = (apkAsset && apkAsset.browser_download_url) || '';
            const releaseUrl = apkUrl || rel.html_url || `${APP_META.githubRepoUrl}/releases/latest`;
            setDismissed(false);
            setUpd({
              status: 'fallback-available',
              version: latestVer,
              releaseUrl,
              hasApk: Boolean(apkUrl),
            });
            // Show native browser/WebView notification if permitted
            try {
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                const notifiedKey = 'jyotish.lastNotifiedVer';
                if (localStorage.getItem(notifiedKey) !== latestVer) {
                  localStorage.setItem(notifiedKey, latestVer);
                  new Notification(`Jyotish Pro v${latestVer}`, {
                    body: apkUrl
                      ? 'New mobile update is ready to download and install.'
                      : 'A new version is available on GitHub Releases.',
                  });
                }
              }
            } catch {}
            // Auto-trigger APK download once per new version if enabled (Android prompts user to tap Install)
            try {
              const autoEnabled = localStorage.getItem('jyotish.autoInstallUpdate') !== 'false';
              const lastPrompted = localStorage.getItem('jyotish.lastPromptedApkVer');
              if (autoEnabled && apkUrl && lastPrompted !== latestVer) {
                localStorage.setItem('jyotish.lastPromptedApkVer', latestVer);
                const isAndroid = /android/i.test(navigator.userAgent || '');
                if (isAndroid) {
                  window.open(apkUrl, '_blank', 'noopener,noreferrer');
                }
              }
            } catch {}
          })
          .catch(() => {});
      };
      checkRelease();
      const timer = setInterval(checkRelease, 30 * 60 * 1000);
      const onVis = () => { if (document.visibilityState === 'visible') checkRelease(); };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        cancelled = true;
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onVis);
      };
    }
    const handleData = (data) => {
      if (!data) return;
      if (['available', 'progress', 'downloaded', 'fallback-available'].includes(data.status)) {
        setDismissed(false);
        setUpd(data);
        if (data.status === 'progress') setDownloading(true);
        if (data.status === 'downloaded' || data.status === 'fallback-available') setDownloading(false);
      }
    };
    if (window.desktop.getUpdateStatus) {
      window.desktop.getUpdateStatus().then(handleData).catch(() => {});
    }
    if (window.desktop.onUpdateStatus) {
      return window.desktop.onUpdateStatus(handleData);
    }
  }, []);

  useEffect(() => {
    if (upd && upd.status === 'downloaded' && autoInstall) {
      const timer = setTimeout(() => {
        window.desktop?.installUpdate?.();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [upd, autoInstall]);

  if (!upd || dismissed) return null;

  return (
    <div className="no-print fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] sm:w-80 rounded-2xl border border-[#cfa954] bg-[#fbf5e6]/85 p-3.5 text-xs shadow-2xl backdrop-blur-xl dark:border-amber-500/50 dark:bg-[#231a07]/85">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-stone-900 dark:text-white">
          {upd.status === 'downloaded'
            ? autoInstall
              ? `${tr('আপডেট ইনস্টল ও রিস্টার্ট হচ্ছে…')} (v${upd.version})`
              : `${tr('নতুন আপডেট প্রস্তুত')} (v${upd.version})`
            : upd.status === 'progress'
              ? `${tr('আপডেট ডাউনলোড হচ্ছে…')} ${upd.percent}%`
              : (
                  <a
                    href={upd.releaseUrl || `${APP_META.githubRepoUrl}/releases/latest`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (window.desktop?.openExternal) {
                        e.preventDefault();
                        window.desktop.openExternal(upd.releaseUrl || `${APP_META.githubRepoUrl}/releases/latest`);
                      }
                    }}
                    className="text-saffron-700 underline decoration-saffron-400 underline-offset-2 hover:text-saffron-600 dark:text-saffron-300"
                    title={tr('সরাসরি ডাউনলোড লিংক খুলুন')}
                  >
                    {tr('নতুন ভার্সন পাওয়া গেছে')} (v{upd.version}) ↗
                  </a>
                )}
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200"
        >
          ✕
        </button>
      </div>

      {upd.status === 'available' && (
        <div className="mt-2.5 space-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoInstall}
              onChange={(e) => toggleAutoInstall(e.target.checked)}
            />
            <span>{tr('ডাউনলোড শেষে অটো-ইনস্টল ও রিস্টার্ট')}</span>
          </label>
          <button
            type="button"
            disabled={downloading}
            onClick={async () => {
              setDownloading(true);
              setUpd((prev) => ({ ...(prev || {}), status: 'progress', percent: 0 }));
              await window.desktop?.downloadUpdate?.();
            }}
            className="btn-primary w-full py-1.5 text-xs"
          >
            {downloading ? tr('ডাউনলোড হচ্ছে…') : tr('ডাউনলোড ও আপডেট করুন')}
          </button>
        </div>
      )}

      {upd.status === 'progress' && (
        <div className="mt-2 space-y-1.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
            <div
              className="h-full bg-saffron-600 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, upd.percent || 0))}%` }}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoInstall}
              onChange={(e) => toggleAutoInstall(e.target.checked)}
            />
            <span>{tr('ডাউনলোড শেষে অটো-ইনস্টল ও রিস্টার্ট')}</span>
          </label>
        </div>
      )}

      {upd.status === 'fallback-available' && (
        <div className="mt-2.5 space-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoInstall}
              onChange={(e) => toggleAutoInstall(e.target.checked)}
            />
            <span>{tr('নতুন ভার্সন এলে অটো-ডাউনলোড (Android APK)')}</span>
          </label>
          <button
            type="button"
            onClick={() => {
              const url = upd.releaseUrl || `${APP_META.githubRepoUrl}/releases/latest`;
              if (window.desktop?.openExternal) window.desktop.openExternal(url);
              else window.open(url, '_blank', 'noopener,noreferrer');
            }}
            className="btn-primary w-full py-1.5 text-xs"
          >
            {tr('ডাউনলোড ও ইনস্টল করুন')} ↗
          </button>
        </div>
      )}

      {upd.status === 'downloaded' && !autoInstall && (
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => window.desktop?.installUpdate?.()}
            className="btn-primary flex-1 py-1.5 text-xs"
          >
            {tr('রিস্টার্ট ও আপডেট করুন')}
          </button>
        </div>
      )}
    </div>
  );
}

function MainWorkspace() {
  const [bugOpen, setBugOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [appUser, setAppUser] = useState(null);
  useEffect(() => {
    trackUsage({ eventType: 'app_open', feature: 'dashboard' });
    const tok = getUserToken();
    if (!tok) return;
    fetch('/api/auth/me', { headers: { 'x-user-token': tok } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.success && d.user) setAppUser(d.user);
        else setUserToken('');
      })
      .catch(() => {});
  }, []);

  const [adminAuth, setAdminAuth] = useState(() => {
    try {
      const t = localStorage.getItem(ADMIN_TOKEN_KEY) || '';
      return { token: t, username: '', role: 'super_admin', permissions: {} };
    } catch {
      return { token: '', username: '', role: 'super_admin', permissions: {} };
    }
  });
  const [adminAuthChecked, setAdminAuthChecked] = useState(false);
  const { t, tr } = useI18n();
  const { life, ask, kp, kpHorary, loading, activeTab, setTab, printMode, showRashiExplorer, setShowRashiExplorer, sidebarOpen, setSidebarOpen, profiles, activeKundaliSlug, viewingHome, setViewingHome, compute } = useApp();
  const autoLoadedSlugRef = React.useRef('');

  useEffect(() => {
    if (!activeTab) return;
    trackUsage({
      eventType: 'page_visit',
      feature: activeTab,
      tabId: activeTab,
      details: { page: activeTab },
    });
  }, [activeTab]);

  useEffect(() => {
    const isAtAdminPath = typeof window !== 'undefined' && /^\/admin(\/|$)/.test(window.location.pathname);
    try {
      const savedTok = localStorage.getItem(ADMIN_TOKEN_KEY);
      if (savedTok) {
        fetch('/api/admin/me', { headers: { Authorization: `Bearer ${savedTok}` }, cache: 'no-store' })
          .then((r) => r.json())
          .then((d) => {
            if (d && d.authenticated) {
              setAdminAuth({
                token: savedTok,
                username: d.username,
                role: d.role || 'super_admin',
                permissions: d.permissions || {},
              });
              if (isAtAdminPath) setAdminOpen(true);
            } else {
              localStorage.removeItem(ADMIN_TOKEN_KEY);
              setAdminAuth({ token: '', username: '', role: 'super_admin', permissions: {} });
              if (isAtAdminPath) setAdminLoginOpen(true);
            }
          })
          .catch(() => {
            if (isAtAdminPath) setAdminOpen(true);
          })
          .finally(() => setAdminAuthChecked(true));
      } else {
        setAdminAuthChecked(true);
        if (isAtAdminPath) setAdminLoginOpen(true);
      }
    } catch {
      setAdminAuthChecked(true);
      if (isAtAdminPath) setAdminLoginOpen(true);
    }
  }, []);

  useEffect(() => {
    const applyRoute = () => {
      const p = window.location.pathname;
      if (/^\/admin(\/|$)/.test(p)) {
        setContactOpen(false);
        setAiOpen(false);
        if (adminAuth.token) setAdminOpen(true);
        else if (adminAuthChecked) setAdminLoginOpen(true);
        return;
      }
      const matched = matchRoute(p);
      if (!matched) return;
      setAdminOpen(false);
      if (matched.view === 'contact') {
        setContactOpen(true);
        setAiOpen(false);
      } else if (matched.view === 'ai') {
        setContactOpen(false);
        setAiOpen(true);
      } else if (matched.view === 'rashi') {
        setContactOpen(false);
        setAiOpen(false);
        setShowRashiExplorer(false);
        setViewingHome(true);
      } else if (matched.view === 'kundali') {
        setContactOpen(false);
        setAiOpen(false);
        setShowRashiExplorer(false);
        setViewingHome(false);
        const slug = matched.slug || '';
        if (slug && slug !== activeKundaliSlug && autoLoadedSlugRef.current !== slug) {
          const target = (profiles || []).find(
            (item) => buildKundaliSlug(item) === slug || String(item.id || '').toLowerCase() === slug.toLowerCase()
          );
          if (target) {
            autoLoadedSlugRef.current = slug;
            compute(target);
          }
        }
      } else if (matched.view === 'app') {
        setContactOpen(false);
        setAiOpen(false);
        setShowRashiExplorer(false);
        if (matched.path === '/') {
          setViewingHome(true);
        } else {
          setViewingHome(false);
          if (matched.tab) setTab(matched.tab, true);
        }
      }
    };
    applyRoute();
    window.addEventListener('popstate', applyRoute);
    return () => window.removeEventListener('popstate', applyRoute);
  }, [adminAuth.token, adminAuthChecked, setTab, setShowRashiExplorer, setViewingHome, profiles, activeKundaliSlug, compute]);

  useEffect(() => {
    const onAskAi = (e) => {
      const detail = (e && e.detail) || {};
      if (detail.question) {
        window.__jyotishPendingAiPrompt = { ...detail, ts: Date.now() };
      }
      setContactOpen(false);
      setAdminOpen(false);
      setAiOpen(true);
      if (typeof window !== 'undefined') window.history.pushState({}, '', '/ai-astrologer');
    };
    const onOpenUpdate = () => setUpdateModalOpen(true);
    window.addEventListener('jyotish:ask-ai', onAskAi);
    window.addEventListener('jyotish:open-update-modal', onOpenUpdate);
    return () => {
      window.removeEventListener('jyotish:ask-ai', onAskAi);
      window.removeEventListener('jyotish:open-update-modal', onOpenUpdate);
    };
  }, []);

  const handleAdminLogout = async () => {
    try {
      if (adminAuth.token) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminAuth.token}` },
        });
      }
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {}
    setAdminAuth({ token: '', username: '' });
  };


  const bannerText =
    printMode === 'kp' && kp ? kp.disclaimer : ask ? ask.disclaimer : '';

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Header
        aiOpen={aiOpen}
        contactOpen={contactOpen}
        adminOpen={adminOpen}
        appUser={appUser}
        onOpenAccount={() => setAccountOpen(true)}
        onGoHome={() => {
          setAiOpen(false);
          setContactOpen(false);
          setAdminOpen(false);
          setShowRashiExplorer(false);
          setViewingHome(true);
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.pushState({}, '', '/');
          }
        }}
        onOpenKundali={() => {
          setAiOpen(false);
          setContactOpen(false);
          setAdminOpen(false);
          setShowRashiExplorer(false);
          setViewingHome(false);
          const nextUrl = kundaliPath();
          if (typeof window !== 'undefined' && window.location.pathname !== nextUrl) {
            window.history.pushState({}, '', nextUrl);
          }
        }}
        onOpenBug={() => setBugOpen(true)}
        onOpenContact={() => {
          setAiOpen(false);
          setAdminOpen(false);
          setContactOpen((v) => {
            const next = !v;
            const fallback = life && !viewingHome ? kundaliPath() : '/';
            if (typeof window !== 'undefined') window.history.pushState({}, '', next ? '/consultation' : fallback);
            return next;
          });
        }}
        onOpenAi={() => {
          if (life) {
            setContactOpen(false);
            setAdminOpen(false);
            setAiOpen((v) => {
              const next = !v;
              const fallback = viewingHome ? '/' : kundaliPath();
              if (typeof window !== 'undefined') window.history.pushState({}, '', next ? '/ai-astrologer' : fallback);
              return next;
            });
          }
        }}
        onCloseAi={() => setAiOpen(false)}
      />

      {adminOpen && adminAuth.token ? (
        <AdminDashboard
          adminUser={adminAuth.username}
          adminToken={adminAuth.token}
          adminRole={adminAuth.role}
          adminPermissions={adminAuth.permissions}
          onExit={() => {
            setAdminOpen(false);
            if (typeof window !== 'undefined' && /^\/admin(\/|$)/.test(window.location.pathname)) {
              window.history.pushState({}, '', '/');
            }
          }}
          onLogout={() => {
            handleAdminLogout();
            setAdminOpen(false);
            if (typeof window !== 'undefined') window.history.pushState({}, '', '/');
          }}
        />
      ) : contactOpen ? (
        <ContactView onExit={() => setContactOpen(false)} />
      ) : aiOpen && life ? (
        <AiChatView onExit={() => setAiOpen(false)} />
      ) : (
        <>
        <div
          id="layout"
          className={`mx-auto grid w-full max-w-[1500px] flex-1 gap-3 p-2.5 sm:gap-4 sm:p-4 ${
            sidebarOpen ? 'grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)]' : 'grid-cols-1'
          }`}
        >
          <div className={sidebarOpen ? 'w-full min-w-0 max-w-full' : 'hidden'}>
            <Sidebar />
          </div>

          <main className="w-full min-w-0">
            {loading && (
              <div id="loading" className="card flex items-center gap-3 text-sm">
                <svg className="h-5 w-5 animate-spin text-saffron-600" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <span>{t('loading')}</span>
              </div>
            )}

            {!loading && (!life || viewingHome || showRashiExplorer) && (
              <div className="space-y-4">
                {!life && (
                  <section id="empty" className="card py-6 text-center">
                    <img src={logoImg} alt="Jyotish Logo" className="mx-auto mb-2 h-14 w-14 rounded-2xl shadow" />
                    <h2 className="mb-1 text-lg font-bold text-stone-900 dark:text-white">{t('emptyTitle')}</h2>
                    <p className="mx-auto max-w-2xl text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                      {tr(
                        'বাঁ দিকে জন্ম তারিখ, সময় ও জন্মস্থান দিয়ে "গণনা করুন" চাপুন। নর্থ ইন্ডিয়ান কুণ্ডলী, ১২ ভাবের শুভ-অশুভ ফল, গ্রহ ও যোগ, মহা থেকে প্রাণ পর্যন্ত সব দশা, গোচর এবং বিয়ে, সন্তান, কর্ম, বিদেশ, স্বাস্থ্য সহ সম্পূর্ণ ভবিষ্যৎফল একসাথে পাবেন।'
                      )}
                    </p>
                    {!sidebarOpen && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setSidebarOpen(true)}
                          className="btn-primary px-4 py-1.5 text-xs"
                        >
                          {tr('জন্মের তথ্য দিন')}
                        </button>
                      </div>
                    )}
                  </section>
                )}
                <LiveTransitTimeline key="home-transit" forceGeneric={true} />
                <RashiTransitExplorer />
              </div>
            )}

            {!loading && life && !viewingHome && !showRashiExplorer && (
              <div id="results" className="w-full space-y-4">
                <PrintHeader />
                <NativeSummaryBanner />
                <div
                  id="banner"
                  className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  {tr(bannerText)}
                </div>
                <ModeTabs />
                <SubTabs />
                <div id="panels" className="w-full">
                  {TABS.map(([id, , group]) => {
                    const isActive = activeTab === id;
                    const shouldRender =
                      isActive ||
                      (printMode === 'classic' && group === 'classic') ||
                      (printMode === 'kp' && group === 'kp');

                    if (!shouldRender) return null;

                    const PanelComp = PANEL_COMPONENTS[id];
                    const isPrintSkip = id === 'kp-horary' && !kpHorary;

                    return (
                      <section
                        key={id}
                        id={`panel-${id}`}
                        data-group={group}
                        className={`tab-panel w-full ${isActive ? '' : 'hidden'} ${isPrintSkip ? 'print-skip' : ''}`}
                      >
                        <PanelComp />
                      </section>
                    );
                  })}
                </div>
              </div>
            )}
          </main>
        </div>
        </>
      )}

      <Footer
        adminUser={adminAuth.username}
        onOpenAdminLogin={() => setAdminLoginOpen(true)}
        onOpenAdminDashboard={() => {
          setContactOpen(false);
          setAiOpen(false);
          setAdminOpen(true);
          if (typeof window !== 'undefined' && !/^\/admin(\/|$)/.test(window.location.pathname)) {
            window.history.pushState({}, '', '/admin');
          }
        }}
        onAdminLogout={handleAdminLogout}
        onCheckUpdate={() => setUpdateModalOpen(true)}
      />

      <OfflineStatusPopup />
      <UpdateBanner />

      <BugReportModal open={bugOpen} onClose={() => setBugOpen(false)} />
      <UpdateCheckModal open={updateModalOpen} onClose={() => setUpdateModalOpen(false)} />
      <UserAuthModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        currentUser={appUser}
        onAuthChange={setAppUser}
      />
      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onLoginSuccess={(info) => {
          setAdminAuth({ token: info.token, username: info.username, role: info.role || 'super_admin', permissions: info.permissions || {} });
          setContactOpen(false);
          setAiOpen(false);
          setAdminOpen(true);
          if (typeof window !== 'undefined' && !/^\/admin(\/|$)/.test(window.location.pathname)) {
            window.history.pushState({}, '', '/admin');
          }
        }}
      />


    </div>
  );
}

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    captureBug('React.ErrorBoundary', error, { stack: info?.componentStack || error?.stack });
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-stone-100 p-6 text-stone-900 dark:bg-slate-950 dark:text-slate-100">
          <div className="max-w-lg rounded-2xl border border-rose-300 bg-white p-6 shadow-lg dark:border-rose-800 dark:bg-slate-900">
            <h2 className="mb-2 text-lg font-bold text-rose-700 dark:text-rose-400">Application Error</h2>
            <pre className="mb-4 max-h-48 overflow-auto rounded bg-stone-100 p-3 text-xs dark:bg-slate-950">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg bg-saffron-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Reload App
              </button>
              <button
                type="button"
                onClick={() => {
                  const errText = String(this.state.error?.stack || this.state.error?.message || this.state.error);
                  const url = `${APP_META.githubRepoUrl}/issues/new?title=${encodeURIComponent('[Crash] ' + String(this.state.error?.message || 'App Error').slice(0, 80))}&labels=bug&body=${encodeURIComponent('### Crash Report (v' + APP_META.version + ')\n```\n' + errText.slice(0, 2000) + '\n```')}`;
                  if (window.desktop?.openExternal) window.desktop.openExternal(url);
                  else window.open(url, '_blank', 'noopener,noreferrer');
                }}
                className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:text-slate-200"
              >
                Report Bug on GitHub ↗
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  useEffect(() => {
    initBugTracker();
    hydrateAiConfigFromDesktop();
    hydrateChatsFromDesktop();
  }, []);

  return (
    <RootErrorBoundary>
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MantraSplash />
          <MainWorkspace />
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
    </RootErrorBoundary>
  );
}
