import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { DEFAULT_MODE_MENU, mergeMenuConfig } from '../../utils/menuConfig';

const MODE_META = {
  primary: { i18nKey: 'modePrimary', sub: 'টাইমলাইন' },
  classic: { i18nKey: 'modeClassic', sub: 'পরাশরী' },
  kp: { i18nKey: 'modeKp', sub: 'কৃষ্ণমূর্তি' },
  numero: { i18nKey: 'modeNumero', sub: 'নিউমেরোলজি' },
  match: { i18nKey: 'modeMatch', sub: 'ম্যাচমেকিং' },
};

export default function ModeTabs() {
  const { activeMode, setMode, siteSettings } = useApp();
  const { lang, t, tr } = useI18n();

  const merged = mergeMenuConfig(siteSettings && siteSettings.modeMenu, DEFAULT_MODE_MENU).filter(
    (m) => m.visible !== false
  );

  // Always keep 'primary' positioned right before 'classic' (even if legacy saved modeMenu lacks it)
  const items = (() => {
    const primaryItem = merged.find((m) => m.id === 'primary');
    if (!primaryItem) return merged;
    const rest = merged.filter((m) => m.id !== 'primary');
    const classicIdx = rest.findIndex((m) => m.id === 'classic');
    if (classicIdx === -1) return [primaryItem, ...rest];
    return [...rest.slice(0, classicIdx), primaryItem, ...rest.slice(classicIdx)];
  })();

  if (items.length === 0) return null;

  return (
    <div
      id="mode-tabs"
      className="no-print grid grid-cols-2 gap-2 rounded-2xl border border-[#fff8e6]/80 bg-[#fbf5e6]/72 p-2 shadow-sm ring-1 ring-[#caa350]/40 backdrop-blur-xl sm:grid-cols-3 lg:grid-cols-5 dark:border-amber-400/20 dark:bg-[#231a07]/72 dark:ring-amber-500/15"
    >
      {items.map((m) => {
        const meta = MODE_META[m.id] || {};
        const customLabel =
          (lang === 'bn' ? m.labelBn : lang === 'hi' ? m.labelHi : m.labelEn) || '';
        const isActive = activeMode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            data-mode={m.id}
            onClick={() => setMode(m.id)}
            className={`tab flex min-h-[54px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-2 text-center transition ${
              isActive
                ? 'tab-active shadow-md'
                : 'border border-[#caa350]/25 bg-white/40 hover:border-[#caa350]/60 hover:bg-white/75 dark:border-amber-500/20 dark:bg-black/20 dark:hover:border-amber-400/45 dark:hover:bg-white/5'
            }`}
          >
            <span className="whitespace-normal text-[13px] font-bold leading-snug">
              {customLabel || t(meta.i18nKey)}
            </span>
            {meta.sub && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none ${
                  isActive
                    ? 'bg-black/15 text-current'
                    : 'bg-black/8 text-stone-600 dark:bg-white/10 dark:text-amber-200/80'
                }`}
              >
                {tr(meta.sub)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
