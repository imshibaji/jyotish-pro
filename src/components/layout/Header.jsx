import React, { useState, useEffect } from 'react';
import { getCapturedBugs } from '../../utils/bugTracker';
import { promptPwaInstall, subscribePwaInstall } from '../../utils/pwa';
import logoImg from '../../assets/logo.png';
import { useI18n } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';

export default function Header({ aiOpen, tutorialOpen, contactOpen, onOpenAi, onCloseAi, onOpenTutorial, onCloseTutorial, onOpenContact, onOpenDev, onOpenBug }) {
  const [bugCount, setBugCount] = useState(() => getCapturedBugs().length);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [canInstallPwa, setCanInstallPwa] = useState(false);

  useEffect(() => subscribePwaInstall(setCanInstallPwa), []);

  useEffect(() => {
    const sync = () => setBugCount(getCapturedBugs().length);
    window.addEventListener('jyotish:bug-captured', sync);
    return () => window.removeEventListener('jyotish:bug-captured', sync);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const { lang, setLang, t, tr } = useI18n();
  const { toggleTheme } = useTheme();
  const {
    life,
    makePdf,
    showRashiExplorer,
    setShowRashiExplorer,
    sidebarOpen,
    setSidebarOpen,
    maskNames,
    toggleMaskNames,
  } = useApp();

  const canSavePdf = Boolean(typeof window !== 'undefined' && window.desktop && window.desktop.savePdf && life);

  const runAndClose = (fn) => () => {
    setMobileMenuOpen(false);
    fn?.();
  };

  const renderMenuItems = (mobile = false) => (
    <>
      <button
        id={mobile ? 'btn-contact-mobile' : 'btn-contact'}
        type="button"
        onClick={runAndClose(onOpenContact)}
        className={`btn-ghost py-1.5 text-xs font-semibold ${mobile ? 'w-full justify-center' : 'py-1'} ${
          contactOpen
            ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
            : ''
        }`}
      >
        {tr('জ্যোতিষী পরামর্শ')}
      </button>
      <button
        id={mobile ? 'btn-tutorial-mobile' : 'btn-tutorial'}
        type="button"
        onClick={runAndClose(onOpenTutorial)}
        className={`btn-ghost py-1.5 text-xs font-semibold ${mobile ? 'w-full justify-center' : 'py-1'} ${
          tutorialOpen
            ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
            : ''
        }`}
      >
        {tr('টিউটোরিয়াল')}
      </button>
      <button
        id={mobile ? 'btn-ai-chat-mobile' : 'btn-ai-chat'}
        type="button"
        disabled={!life}
        onClick={runAndClose(onOpenAi)}
        title={!life ? tr('আগে একটি কুণ্ডলী ওপেন করুন') : tr('AI চ্যাটবট')}
        className={`btn-ghost py-1.5 text-xs font-semibold ${mobile ? 'w-full justify-center' : 'py-1'} ${
          !life
            ? 'cursor-not-allowed opacity-45'
            : aiOpen
              ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
              : 'text-saffron-700 dark:text-saffron-400'
        }`}
      >
        {tr('AI চ্যাটবট')}
      </button>
      <button
        id={mobile ? 'btn-bug-report-mobile' : 'btn-bug-report'}
        type="button"
        onClick={runAndClose(onOpenBug)}
        title={tr('বাগ রিপোর্ট ও GitHub ইস্যু ট্র্যাকার')}
        className={`btn-ghost relative py-1.5 text-xs font-semibold ${mobile ? 'w-full justify-center' : 'py-1'}`}
      >
        <span>{tr('বাগ রিপোর্ট')}</span>
        {bugCount > 0 && (
          <span className="ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {bugCount}
          </span>
        )}
      </button>
      <button
        id={mobile ? 'btn-mask-names-mobile' : 'btn-mask-names'}
        type="button"
        onClick={runAndClose(toggleMaskNames)}
        title={tr(maskNames ? 'সকল জায়গায় নাম দেখান' : 'সকল জায়গায় নাম মাস্ক / গোপন করুন')}
        className={`btn-ghost flex items-center justify-center gap-1 py-1.5 text-xs font-semibold ${mobile ? 'w-full' : 'py-1'} ${
          maskNames
            ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
            : ''
        }`}
      >
        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        <span>{tr(maskNames ? 'নাম দেখান' : 'নাম লুকান')}</span>
      </button>
      <button
        id={mobile ? 'btn-dev-opts-mobile' : 'btn-dev-opts'}
        type="button"
        onClick={runAndClose(onOpenDev)}
        className={`btn-ghost py-1.5 text-xs font-semibold ${mobile ? 'w-full justify-center' : 'py-1'}`}
      >
        {tr('ডেভেলপার')}
      </button>
      <select
        id={mobile ? 'lang-select-mobile' : 'lang-select'}
        aria-label="Language"
        value={lang}
        onChange={(e) => {
          setLang(e.target.value);
          if (mobile) setMobileMenuOpen(false);
        }}
        className={`btn-ghost py-1.5 text-xs font-semibold ${mobile ? 'w-full' : 'py-1'}`}
      >
        <option value="en">English</option>
        <option value="bn">বাংলা</option>
        <option value="hi">हिन्दी</option>
      </select>

      {life && (
        <button
          type="button"
          onClick={runAndClose(() => {
            if (aiOpen) onCloseAi?.();
            if (tutorialOpen) onCloseTutorial?.();
            setShowRashiExplorer((v) => !v);
          })}
          className={`btn-ghost py-1.5 text-xs ${mobile ? 'w-full justify-center' : 'py-1'} ${!aiOpen && showRashiExplorer ? 'border-saffron-500 text-saffron-700 dark:text-saffron-400' : ''}`}
        >
          {showRashiExplorer ? tr('কুণ্ডলী দেখুন') : tr('১২ রাশির গোচর')}
        </button>
      )}

      {canSavePdf && !aiOpen && (
        <>
          <button
            id={mobile ? 'btn-pdf-mobile' : 'btn-pdf'}
            type="button"
            onClick={runAndClose(() => makePdf('classic'))}
            className={`btn-ghost py-1.5 text-xs ${mobile ? 'w-full justify-center' : ''}`}
            title={tr('বৈদিক (পরাশরী) ফল PDF হিসেবে সংরক্ষণ করুন')}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
            </svg>
            PDF
          </button>
          <button
            id={mobile ? 'btn-pdf-kp-mobile' : 'btn-pdf-kp'}
            type="button"
            onClick={runAndClose(() => makePdf('kp'))}
            className={`btn-ghost py-1.5 text-xs ${mobile ? 'w-full justify-center' : ''}`}
            title={tr('KP চার্ট, টেবিল, সিগনিফিকেটর ও ভবিষ্যৎফল PDF হিসেবে সংরক্ষণ করুন')}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
            </svg>
            KP PDF
          </button>
        </>
      )}

      {canInstallPwa && (
        <button
          id={mobile ? 'btn-pwa-install-mobile' : 'btn-pwa-install'}
          type="button"
          onClick={runAndClose(() => promptPwaInstall())}
          className={`btn-primary py-1.5 text-xs font-bold ${mobile ? 'w-full justify-center' : 'py-1'}`}
        >
          ⬇ {tr('অ্যাপ ইনস্টল করুন')}
        </button>
      )}

      <button
        id={mobile ? 'btn-theme-mobile' : 'btn-theme'}
        type="button"
        onClick={runAndClose(toggleTheme)}
        className={`btn-ghost py-1.5 ${mobile ? 'w-full justify-center' : ''}`}
        aria-label={tr('দিন/রাত মোড বদলান')}
        title={tr('দিন/রাত মোড')}
      >
        <svg className="h-4 w-4 sm:h-5 sm:w-5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
        <svg className="hidden h-4 w-4 sm:h-5 sm:w-5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4" />
        </svg>
        <span className="text-xs dark:hidden">{tr('রাত')}</span>
        <span className="hidden text-xs dark:inline">{tr('দিন')}</span>
      </button>
    </>
  );

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#d9bd78]/75 bg-[#f8eed8]/72 shadow-sm backdrop-blur-xl dark:border-amber-700/40 dark:bg-[#1c1505]/75">
      <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        {!aiOpen && !tutorialOpen && !contactOpen && (
          <button
            id="btn-sidebar-toggle"
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setSidebarOpen((v) => !v);
            }}
            className="btn-ghost shrink-0 px-2.5 py-2"
            aria-label={tr('জন্মের তথ্য দেখান/লুকান')}
            title={sidebarOpen ? tr('মেনু বন্ধ করুন') : tr('মেনু খুলুন')}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {sidebarOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <line x1="9" y1="4" x2="9" y2="20" />
                </>
              )}
            </svg>
          </button>
        )}

        <img src={logoImg} alt="Jyotish Logo" className="h-8 w-8 shrink-0 rounded-xl shadow sm:h-10 sm:w-10" />
        <div className="min-w-0 flex-1 lg:flex-initial">
          <h1 className="truncate text-sm font-bold leading-tight text-stone-900 sm:text-lg dark:text-white">
            {t('appTitle')}
          </h1>
          <p className="hidden truncate text-xs text-stone-500 sm:block dark:text-slate-400">
            {t('appSub')}
          </p>
        </div>

        {/* Desktop Menu Bar */}
        <div className="ml-auto hidden flex-wrap items-center gap-2 lg:flex">
          {renderMenuItems(false)}
        </div>

        {/* Mobile / Tablet Collapsible Menu Toggle */}
        <div className="ml-auto flex items-center gap-1.5 lg:hidden">
          <button
            id="btn-mobile-menu"
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={tr('মেনু')}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`btn-ghost relative px-2.5 py-1.5 text-xs font-semibold ${
              mobileMenuOpen
                ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
                : ''
            }`}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {mobileMenuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
            <span className="hidden sm:inline">{tr(mobileMenuOpen ? 'বন্ধ করুন' : 'মেনু')}</span>
            {!mobileMenuOpen && bugCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {bugCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu-drawer"
          className="border-t border-[#d9bd78]/75 bg-[#f8eed8]/88 px-3 py-3 shadow-lg backdrop-blur-xl lg:hidden dark:border-amber-700/45 dark:bg-[#1c1505]/88"
        >
          <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-2 sm:grid-cols-3">
            {renderMenuItems(true)}
          </div>
        </div>
      )}
    </header>
  );
}
