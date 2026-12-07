import React, { useState, useEffect } from 'react';
import { getCapturedBugs } from '../../utils/bugTracker';
import logoImg from '../../assets/logo.png';
import { useI18n } from '../../context/I18nContext';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';

export default function Header({ aiOpen, tutorialOpen, contactOpen, onOpenAi, onCloseAi, onOpenTutorial, onCloseTutorial, onOpenContact, onOpenDev, onOpenBug }) {
  const [bugCount, setBugCount] = useState(() => getCapturedBugs().length);
  useEffect(() => {
    const sync = () => setBugCount(getCapturedBugs().length);
    window.addEventListener('jyotish:bug-captured', sync);
    return () => window.removeEventListener('jyotish:bug-captured', sync);
  }, []);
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

  return (
    <header className="no-print sticky top-0 z-20 border-b border-stone-200 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center gap-3 px-4 py-3">
        {!aiOpen && !tutorialOpen && !contactOpen && (
          <button
            id="btn-sidebar-toggle"
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="btn-ghost px-2.5 py-2"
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
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        )}

        <img src={logoImg} alt="Jyotish Logo" className="h-10 w-10 rounded-xl shadow" />
        <div>
          <h1 className="text-lg font-bold leading-tight text-stone-900 dark:text-white">
            {t('appTitle')}
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            {t('appSub')}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            id="btn-contact"
            type="button"
            onClick={onOpenContact}
            className={`btn-ghost py-1 text-xs font-semibold ${
              contactOpen
                ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
                : ''
            }`}
          >
            {tr('জ্যোতিষী পরামর্শ')}
          </button>
          <button
            id="btn-tutorial"
            type="button"
            onClick={onOpenTutorial}
            className={`btn-ghost py-1 text-xs font-semibold ${
              tutorialOpen
                ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
                : ''
            }`}
          >
            {tr('টিউটোরিয়াল')}
          </button>
          <button
            id="btn-ai-chat"
            type="button"
            disabled={!life}
            onClick={onOpenAi}
            title={!life ? tr('আগে একটি কুণ্ডলী ওপেন করুন') : tr('AI চ্যাটবট')}
            className={`btn-ghost py-1 text-xs font-semibold ${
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
            id="btn-bug-report"
            type="button"
            onClick={onOpenBug}
            title={tr('বাগ রিপোর্ট ও GitHub ইস্যু ট্র্যাকার')}
            className="btn-ghost relative py-1 text-xs font-semibold"
          >
            <span>{tr('বাগ রিপোর্ট')}</span>
            {bugCount > 0 && (
              <span className="ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {bugCount}
              </span>
            )}
          </button>
          <button
            id="btn-mask-names"
            type="button"
            onClick={toggleMaskNames}
            title={tr(maskNames ? 'সকল জায়গায় নাম দেখান' : 'সকল জায়গায় নাম মাস্ক / গোপন করুন')}
            className={`btn-ghost flex items-center gap-1 py-1 text-xs font-semibold ${
              maskNames
                ? 'border-saffron-500 bg-saffron-50 text-saffron-700 dark:border-saffron-500 dark:bg-saffron-950/50 dark:text-saffron-300'
                : ''
            }`}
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
            <span>{tr(maskNames ? 'নাম দেখান' : 'নাম লুকান')}</span>
          </button>
          <button
            id="btn-dev-opts"
            type="button"
            onClick={onOpenDev}
            className="btn-ghost py-1 text-xs font-semibold"
          >
            {tr('ডেভেলপার')}
          </button>
          <select
            id="lang-select"
            aria-label="Language"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="btn-ghost py-1 text-xs font-semibold"
          >
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
            <option value="hi">हिन्दी</option>
          </select>

          {life && (
            <button
              type="button"
              onClick={() => {
                if (aiOpen) onCloseAi?.();
                if (tutorialOpen) onCloseTutorial?.();
                setShowRashiExplorer((v) => !v);
              }}
              className={`btn-ghost py-1 text-xs ${!aiOpen && showRashiExplorer ? 'border-saffron-500 text-saffron-700 dark:text-saffron-400' : ''}`}
            >
              {showRashiExplorer ? tr('কুণ্ডলী দেখুন') : tr('১২ রাশির গোচর')}
            </button>
          )}

          {canSavePdf && !aiOpen && (
            <>
              <button
                id="btn-pdf"
                type="button"
                onClick={() => makePdf('classic')}
                className="btn-ghost"
                title={tr('বৈদিক (পরাশরী) ফল PDF হিসেবে সংরক্ষণ করুন')}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
                </svg>
                PDF
              </button>
              <button
                id="btn-pdf-kp"
                type="button"
                onClick={() => makePdf('kp')}
                className="btn-ghost"
                title={tr('KP চার্ট, টেবিল, সিগনিফিকেটর ও ভবিষ্যৎফল PDF হিসেবে সংরক্ষণ করুন')}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
                </svg>
                KP PDF
              </button>
            </>
          )}

          <button
            id="btn-theme"
            type="button"
            onClick={toggleTheme}
            className="btn-ghost"
            aria-label={tr('দিন/রাত মোড বদলান')}
            title={tr('দিন/রাত মোড')}
          >
            <svg className="h-5 w-5 dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
            </svg>
            <svg className="hidden h-5 w-5 dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4" />
            </svg>
            <span className="hidden text-xs sm:inline dark:hidden">{tr('রাত')}</span>
            <span className="hidden text-xs dark:sm:inline">{tr('দিন')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
