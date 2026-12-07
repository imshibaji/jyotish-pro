import React from 'react';
import { APP_META } from '../../config/appMeta';
import { useI18n } from '../../context/I18nContext';

export default function Footer({ adminUser, onOpenAdminLogin, onAdminLogout }) {
  const { tr } = useI18n();

  const openWebsite = (e) => {
    if (!APP_META.websiteUrl) return;
    if (typeof window !== 'undefined' && window.desktop && window.desktop.openExternal) {
      e.preventDefault();
      window.desktop.openExternal(APP_META.websiteUrl);
    }
  };

  return (
    <footer className="no-print mt-auto border-t border-stone-200 bg-white/80 px-4 py-3 text-xs text-stone-600 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
      <div className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            © {APP_META.copyrightYear}{' '}
            <strong className="font-semibold text-stone-800 dark:text-slate-200">
              {APP_META.appName}
            </strong>
            {' · '}
            {tr('সর্বস্বত্ব সংরক্ষিত')}
          </span>
          <span className="hidden text-stone-300 sm:inline dark:text-slate-700">|</span>
          <span>
            {tr('ডেভেলপড বাই:')}{' '}
            <strong className="font-semibold text-stone-900 dark:text-white">
              {APP_META.developerName}
            </strong>
          </span>
          {APP_META.websiteUrl && (
            <a
              href={APP_META.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={openWebsite}
              className="font-medium text-saffron-700 underline decoration-saffron-400/60 underline-offset-2 hover:text-saffron-600 dark:text-saffron-400 dark:hover:text-saffron-300"
            >
              {APP_META.websiteLabel || APP_META.websiteUrl}
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            {tr('পাওয়ারড বাই:')}{' '}
            <span className="font-medium text-stone-700 dark:text-slate-300">
              {APP_META.poweredBy}
            </span>
          </span>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
            {tr('ভার্সন')} v{APP_META.version}
          </span>
          {adminUser ? (
            <span className="flex items-center gap-1.5 rounded-md bg-saffron-100 px-2 py-0.5 text-[11px] font-semibold text-saffron-800 dark:bg-saffron-900/40 dark:text-saffron-300">
              <span>{tr('অ্যাডমিন:')} {adminUser}</span>
              <button type="button" onClick={onAdminLogout} className="underline hover:opacity-80">
                {tr('লগআউট')}
              </button>
            </span>
          ) : (
            <button
              id="btn-admin-login"
              type="button"
              onClick={onOpenAdminLogin}
              className="rounded-md border border-stone-300 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {tr('অ্যাডমিন লগইন')}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
