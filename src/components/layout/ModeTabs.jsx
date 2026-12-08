import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { DEFAULT_MODE_MENU, mergeMenuConfig } from '../../utils/menuConfig';

const MODE_META = {
  classic: { i18nKey: 'modeClassic', sub: 'পরাশরী' },
  kp: { i18nKey: 'modeKp', sub: 'কৃষ্ণমূর্তি' },
  numero: { i18nKey: 'modeNumero', sub: 'নিউমেরোলজি' },
  match: { i18nKey: 'modeMatch', sub: 'ম্যাচমেকিং' },
};

export default function ModeTabs() {
  const { activeMode, setMode, siteSettings } = useApp();
  const { lang, t, tr } = useI18n();

  const items = mergeMenuConfig(siteSettings && siteSettings.modeMenu, DEFAULT_MODE_MENU).filter(
    (m) => m.visible !== false
  );

  if (items.length === 0) return null;

  return (
    <div
      id="mode-tabs"
      className="no-print grid grid-cols-2 gap-2 rounded-2xl border border-[#fff8e6]/80 bg-[#fbf5e6]/68 p-1.5 shadow-sm ring-1 ring-[#caa350]/40 backdrop-blur-xl sm:grid-cols-4 dark:border-amber-400/20 dark:bg-[#231a07]/68 dark:ring-amber-500/15"
    >
      {items.map((m) => {
        const meta = MODE_META[m.id] || {};
        const customLabel =
          (lang === 'bn' ? m.labelBn : lang === 'hi' ? m.labelHi : m.labelEn) || '';
        return (
          <button
            key={m.id}
            type="button"
            data-mode={m.id}
            onClick={() => setMode(m.id)}
            className={`tab flex items-center justify-center gap-2 py-2 text-sm font-bold ${
              activeMode === m.id ? 'tab-active' : ''
            }`}
          >
            <span>{customLabel || t(meta.i18nKey)}</span>
            {meta.sub && (
              <span className="hidden rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-semibold lg:inline dark:bg-white/10">
                {tr(meta.sub)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
