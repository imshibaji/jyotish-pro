import React, { useCallback, useEffect, useState } from 'react';
import { APP_META } from '../../config/appMeta';
import { useI18n } from '../../context/I18nContext';

function parseRepoSlug(githubUrl) {
  const m = String(githubUrl || '').match(/github\.com\/([^/]+)\/([^/]+)/i);
  if (m) return { owner: m[1], repo: m[2].replace(/\.git$/i, '') };
  return { owner: 'imshibaji', repo: 'jyotish-pro' };
}

function isNewerSemver(remoteVer, localVer) {
  const a = String(remoteVer || '').replace(/^v/i, '').split('-')[0].split('.').map(Number);
  const b = String(localVer || '').replace(/^v/i, '').split('-')[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const x = Number.isFinite(a[i]) ? a[i] : 0;
    const y = Number.isFinite(b[i]) ? b[i] : 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

function detectPlatformAsset(assets) {
  if (!Array.isArray(assets) || !assets.length) return null;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const rx = ua.includes('mac')
    ? /\.dmg$/i
    : ua.includes('win')
      ? /setup.*\.exe$|\.exe$/i
      : /\.AppImage$|\.deb$/i;
  return assets.find((a) => rx.test(a?.name || '')) || null;
}

export default function UpdateCheckModal({ open, onClose }) {
  const { tr } = useI18n();
  const isDesktop = typeof window !== 'undefined' && Boolean(window.desktop);
  const [status, setStatus] = useState('idle'); // idle | checking | upToDate | available | fallback-available | progress | downloaded | error
  const [currentVersion, setCurrentVersion] = useState(APP_META.version);
  const [remoteVersion, setRemoteVersion] = useState('');
  const [releaseUrl, setReleaseUrl] = useState(`${APP_META.githubRepoUrl}/releases/latest`);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [autoInstall, setAutoInstall] = useState(() => {
    try {
      return localStorage.getItem('jyotish.autoInstallUpdate') !== 'false';
    } catch {
      return true;
    }
  });

  const openUrl = (url) => {
    const target = url || `${APP_META.githubRepoUrl}/releases/latest`;
    if (typeof window !== 'undefined' && window.desktop?.openExternal) {
      window.desktop.openExternal(target);
    } else if (typeof window !== 'undefined') {
      window.open(target, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleAutoInstall = (checked) => {
    setAutoInstall(checked);
    try {
      localStorage.setItem('jyotish.autoInstallUpdate', checked ? 'true' : 'false');
    } catch {}
  };

  const runCheck = useCallback(async () => {
    setStatus('checking');
    setErrorMsg('');
    setProgress(0);
    try {
      if (isDesktop && window.desktop?.checkForUpdates) {
        if (window.desktop?.getAppVersion) {
          try {
            const v = await window.desktop.getAppVersion();
            if (v?.version) setCurrentVersion(v.version);
          } catch {}
        }
        const res = await window.desktop.checkForUpdates();
        if (res?.releaseUrl) setReleaseUrl(res.releaseUrl);
        if (res?.available) {
          setRemoteVersion(res.version || '');
          setDownloadUrl(res.releaseUrl || '');
          setStatus(res.fallback ? 'fallback-available' : 'available');
        } else if (res?.upToDate || res?.ok) {
          setRemoteVersion(res.latestVersion || res.version || APP_META.version);
          setStatus('upToDate');
        } else {
          setErrorMsg(res?.error || tr('আপডেট চেক করতে সমস্যা হয়েছে।'));
          setStatus('error');
        }
        return;
      }

      // Web / browser fallback via GitHub Releases API
      const { owner, repo } = parseRepoSlug(APP_META.githubRepoUrl);
      const apiRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!apiRes.ok) {
        throw new Error(`HTTP ${apiRes.status}`);
      }
      const rel = await apiRes.json();
      const tagVer = String(rel.tag_name || '').replace(/^v/i, '').split('-')[0];
      const htmlUrl = rel.html_url || `${APP_META.githubRepoUrl}/releases/latest`;
      const asset = detectPlatformAsset(rel.assets);
      setReleaseUrl(htmlUrl);
      setDownloadUrl((asset && asset.browser_download_url) || htmlUrl);
      setRemoteVersion(tagVer || APP_META.version);
      setReleaseNotes(typeof rel.body === 'string' ? rel.body.trim().slice(0, 500) : '');

      if (tagVer && isNewerSemver(tagVer, APP_META.version)) {
        setStatus('fallback-available');
      } else {
        setStatus('upToDate');
      }
    } catch (e) {
      setErrorMsg(e?.message || tr('আপডেট সার্ভারের সাথে সংযোগ করা যায়নি।'));
      setStatus('error');
    }
  }, [isDesktop, tr]);

  useEffect(() => {
    if (!open) return;
    runCheck();
  }, [open, runCheck]);

  useEffect(() => {
    if (!open || !isDesktop || !window.desktop?.onUpdateStatus) return undefined;
    return window.desktop.onUpdateStatus((data) => {
      if (!data) return;
      if (data.version) setRemoteVersion(data.version);
      if (data.releaseUrl) {
        setReleaseUrl(data.releaseUrl);
        setDownloadUrl(data.releaseUrl);
      }
      if (data.status === 'checking') {
        setStatus('checking');
      } else if (data.status === 'available') {
        setStatus('available');
      } else if (data.status === 'fallback-available') {
        setStatus('fallback-available');
      } else if (data.status === 'progress') {
        setStatus('progress');
        setProgress(Math.min(100, Math.max(0, Number(data.percent || 0))));
      } else if (data.status === 'downloaded') {
        setStatus('downloaded');
        setProgress(100);
      } else if (data.status === 'error') {
        setErrorMsg(data.message || tr('আপডেট ডাউনলোডে সমস্যা হয়েছে।'));
        setStatus('error');
      }
    });
  }, [open, isDesktop, tr]);

  const handleDownload = async () => {
    if (isDesktop && window.desktop?.downloadUpdate && status === 'available') {
      setStatus('progress');
      setProgress(0);
      try {
        const res = await window.desktop.downloadUpdate();
        if (res && res.ok === false) {
          setErrorMsg(res.error || tr('আপডেট ডাউনলোডে সমস্যা হয়েছে।'));
          setStatus('fallback-available');
        }
      } catch (e) {
        setErrorMsg(e?.message || tr('আপডেট ডাউনলোডে সমস্যা হয়েছে।'));
        setStatus('fallback-available');
      }
      return;
    }
    openUrl(downloadUrl || releaseUrl);
  };

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#cfa954] bg-[#fbf5e6] shadow-2xl dark:border-amber-600/60 dark:bg-[#1e1607]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d9bd78]/70 px-4 py-3 dark:border-amber-800/50">
          <h3 id="update-modal-title" className="flex items-center gap-2 text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
            <span>🔄</span>
            <span>{tr('অ্যাপ আপডেট চেক')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('বন্ধ করুন')}
            className="rounded-lg px-2 py-1 text-xs font-bold text-[#6e5525] transition hover:bg-[#efe0bc] dark:text-amber-200/80 dark:hover:bg-amber-900/40"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-4 text-xs text-[#3b2809] dark:text-amber-100/90">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d9bd78]/70 bg-white/70 px-3 py-2.5 dark:border-amber-800/40 dark:bg-[#2a200a]/70">
            <div>
              <div className="text-[11px] font-medium text-[#6e5525] dark:text-amber-300/80">{tr('বর্তমান ভার্সন')}</div>
              <div className="font-mono text-sm font-extrabold text-[#2b1c04] dark:text-white">v{currentVersion}</div>
            </div>
            <span className="rounded-full bg-[#efe0bc] px-2.5 py-0.5 text-[10px] font-bold text-[#4a3208] dark:bg-amber-900/60 dark:text-amber-200">
              {isDesktop ? 'Desktop App' : 'Web App'}
            </span>
          </div>

          {status === 'checking' && (
            <div className="flex items-center gap-3 rounded-xl border border-saffron-300/70 bg-saffron-50/80 p-3 text-saffron-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-saffron-600 border-t-transparent dark:border-amber-400" />
              <span className="font-semibold">{tr('আপডেট চেক করা হচ্ছে…')}</span>
            </div>
          )}

          {status === 'upToDate' && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-3 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="font-bold">✅ {tr('আপনি সর্বশেষ ভার্সন ব্যবহার করছেন ✓')}</div>
              {remoteVersion && (
                <div className="mt-1 text-[11px] opacity-85">
                  {tr('সর্বশেষ ভার্সন:')} <strong className="font-mono">v{remoteVersion}</strong>
                </div>
              )}
            </div>
          )}

          {(status === 'available' || status === 'fallback-available') && (
            <div className="space-y-2.5 rounded-xl border border-saffron-400 bg-saffron-50 p-3 text-saffron-950 dark:border-amber-500/60 dark:bg-amber-900/30 dark:text-amber-100">
              <div className="font-bold">
                🎉 {tr('নতুন ভার্সন পাওয়া গেছে:')} <span className="font-mono">v{remoteVersion}</span>
              </div>
              {releaseNotes && (
                <div className="max-h-24 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white/70 p-2 text-[11px] text-[#4a3208] dark:bg-black/25 dark:text-amber-100/80">
                  {releaseNotes}
                </div>
              )}
              {status === 'available' && isDesktop && (
                <label className="flex cursor-pointer items-center gap-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={autoInstall}
                    onChange={(e) => toggleAutoInstall(e.target.checked)}
                  />
                  <span>{tr('ডাউনলোড শেষে অটো-ইনস্টল ও রিস্টার্ট')}</span>
                </label>
              )}
              <button
                type="button"
                onClick={handleDownload}
                className="btn-primary w-full py-2 text-xs font-bold"
              >
                {status === 'available' && isDesktop
                  ? `⬇ ${tr('ডাউনলোড ও আপডেট করুন')}`
                  : `⬇ ${tr('ডাউনলোড ও ইনস্টল করুন')} ↗`}
              </button>
              {status === 'fallback-available' && (
                <p className="text-[11px] opacity-80">
                  {tr('রিলিজ পেজ থেকে সরাসরি নতুন ইনস্টলার ডাউনলোড করতে পারবেন।')}
                </p>
              )}
            </div>
          )}

          {status === 'progress' && (
            <div className="space-y-2 rounded-xl border border-saffron-300 bg-saffron-50/90 p-3 dark:border-amber-600/50 dark:bg-amber-950/40">
              <div className="flex items-center justify-between font-bold text-saffron-900 dark:text-amber-200">
                <span>{tr('আপডেট ডাউনলোড হচ্ছে…')}</span>
                <span className="font-mono">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className="h-full bg-saffron-600 transition-all duration-200 dark:bg-amber-400"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
              {isDesktop && (
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#4a3208] dark:text-amber-200/80">
                  <input
                    type="checkbox"
                    checked={autoInstall}
                    onChange={(e) => toggleAutoInstall(e.target.checked)}
                  />
                  <span>{tr('ডাউনলোড শেষে অটো-ইনস্টল ও রিস্টার্ট')}</span>
                </label>
              )}
            </div>
          )}

          {status === 'downloaded' && (
            <div className="space-y-2 rounded-xl border border-emerald-400 bg-emerald-50 p-3 text-emerald-950 dark:border-emerald-600/60 dark:bg-emerald-950/40 dark:text-emerald-100">
              <div className="font-bold">
                ✅ {tr('নতুন আপডেট প্রস্তুত')} {remoteVersion ? `(v${remoteVersion})` : ''}
              </div>
              <button
                type="button"
                onClick={() => window.desktop?.installUpdate?.()}
                className="btn-primary w-full py-2 text-xs font-bold"
              >
                ↻ {tr('রিস্টার্ট ও আপডেট করুন')}
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-rose-900 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200">
              <div className="font-bold">⚠️ {tr('আপডেট চেক করতে সমস্যা হয়েছে।')}</div>
              {errorMsg && <div className="mt-1 text-[11px] opacity-85">{errorMsg}</div>}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9bd78]/70 bg-[#f6ecd4]/70 px-4 py-2.5 dark:border-amber-800/50 dark:bg-[#171104]/80">
          <button
            type="button"
            onClick={() => openUrl(releaseUrl)}
            className="text-[11px] font-semibold text-saffron-700 underline underline-offset-2 hover:text-saffron-600 dark:text-amber-300"
          >
            {tr('রিলিজ পেজ')} ↗
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={status === 'checking' || status === 'progress'}
              onClick={runCheck}
              className="btn-ghost px-3 py-1.5 text-xs font-bold disabled:opacity-50"
            >
              ↻ {tr('আবার চেক করুন')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#cfa954] bg-white/80 px-3 py-1.5 text-xs font-bold text-[#2b1c04] hover:bg-[#efe0bc] dark:border-amber-700/60 dark:bg-[#2a200a] dark:text-amber-100"
            >
              {tr('বন্ধ করুন')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
