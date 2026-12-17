import React from 'react';
import { APP_META } from '../../config/appMeta';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { pickSiteI18n } from '../../utils/menuConfig';

export default function Footer({ adminUser, onOpenAdminLogin, onOpenAdminDashboard, onAdminLogout, onCheckUpdate }) {
  const { lang, tr } = useI18n();
  const { siteSettings } = useApp();

  const openWebsite = (e) => {
    if (!((siteSettings && siteSettings.websiteUrl) || APP_META.websiteUrl)) return;
    if (typeof window !== 'undefined' && window.desktop && window.desktop.openExternal) {
      e.preventDefault();
      window.desktop.openExternal(((siteSettings && siteSettings.websiteUrl) || APP_META.websiteUrl));
    }
  };

  return (
    <footer className="no-print mt-auto border-t border-[#d9bd78]/75 bg-[#f8eed8]/72 px-3 py-3.5 text-xs text-[#4a3208] backdrop-blur-xl sm:px-4 sm:py-3 dark:border-amber-700/40 dark:bg-[#1c1505]/78 dark:text-amber-200/85">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col items-center gap-2.5 text-center md:flex-row md:items-center md:justify-between md:gap-2 md:text-left">
        <div className="flex flex-col items-center gap-1 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-3 md:justify-start">
          <span>
            © {APP_META.copyrightYear}{' '}
            <strong className="font-semibold text-[#2b1c04] dark:text-amber-100">
              {pickSiteI18n(siteSettings, 'appNameI18n', 'appName', lang, APP_META.appName)}
            </strong>
            {' · '}
            {tr('সর্বস্বত্ব সংরক্ষিত')}
          </span>
          <span className="hidden text-[#cfa954] sm:inline dark:text-amber-700/70">|</span>
          <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>
              {tr('ডেভেলপড বাই:')}{' '}
              <strong className="font-semibold text-[#2b1c04] dark:text-white">
                {pickSiteI18n(siteSettings, 'developerNameI18n', 'developerName', lang, APP_META.developerName)}
              </strong>
            </span>
            {((siteSettings && siteSettings.websiteUrl) || APP_META.websiteUrl) && (
              <a
                href={((siteSettings && siteSettings.websiteUrl) || APP_META.websiteUrl)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={openWebsite}
                className="font-semibold text-saffron-700 underline decoration-saffron-400/70 underline-offset-2 hover:text-saffron-600 dark:text-amber-300 dark:hover:text-amber-200"
              >
                {(siteSettings && (siteSettings.websiteLabel || siteSettings.websiteUrl)) || APP_META.websiteLabel || APP_META.websiteUrl}
              </a>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 md:justify-end md:gap-x-3">
          <span className="w-full text-[11px] sm:w-auto sm:text-xs">
            {tr('পাওয়ারড বাই:')}{' '}
            <span className="font-medium text-[#2b1c04] dark:text-amber-100">
              {APP_META.poweredBy}
            </span>
          </span>
          <button
            id="btn-version-update"
            type="button"
            onClick={onCheckUpdate}
            title={tr('আপডেট চেক করতে ক্লিক করুন')}
            className="cursor-pointer rounded-lg border border-[#cfa954]/70 bg-[#fbf5e6]/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2b1c04] transition hover:border-saffron-500 hover:bg-[#efe0bc] md:px-2 md:py-0.5 dark:border-amber-700/50 dark:bg-[#2a200a]/80 dark:text-amber-200 dark:hover:border-amber-400 dark:hover:bg-amber-900/50"
          >
            {tr('ভার্সন')} v{APP_META.version}
          </button>
          {adminUser ? (
            <span className="flex items-center gap-1.5 rounded-lg border border-saffron-400/60 bg-saffron-100/85 px-2.5 py-1 text-[11px] font-semibold text-saffron-900 md:px-2 md:py-0.5 dark:border-amber-600/50 dark:bg-amber-900/45 dark:text-amber-200">
              <a
                id="btn-admin-dashboard"
                href="/admin"
                title={tr('অ্যাডমিন ড্যাশবোর্ড খুলুন')}
                onClick={(e) => {
                  if (onOpenAdminDashboard) {
                    e.preventDefault();
                    onOpenAdminDashboard();
                  }
                }}
                className="cursor-pointer transition hover:text-saffron-700 hover:underline dark:hover:text-amber-100"
              >
                {tr('অ্যাডমিন:')} {adminUser}
              </a>
              <span className="opacity-50" aria-hidden="true">·</span>
              <button type="button" onClick={onAdminLogout} className="underline hover:opacity-80">
                {tr('লগআউট')}
              </button>
            </span>
          ) : (
            <button
              id="btn-admin-login"
              type="button"
              onClick={onOpenAdminLogin}
              className="rounded-lg border border-[#cfa954]/85 bg-[#fbf5e6]/75 px-2.5 py-1 text-[11px] font-semibold text-[#2b1c04] transition hover:bg-[#efe0bc] md:px-2 md:py-0.5 dark:border-amber-600/50 dark:bg-[#2a200a]/80 dark:text-amber-100 dark:hover:bg-amber-900/55"
            >
              {tr('অ্যাডমিন লগইন')}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
