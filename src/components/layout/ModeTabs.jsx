import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';

const MODES = [
  { id: 'classic', i18nKey: 'modeClassic', sub: 'পরাশরী' },
  { id: 'kp', i18nKey: 'modeKp', sub: 'কৃষ্ণমূর্তি' },
  { id: 'numero', i18nKey: 'modeNumero', sub: 'নিউমেরোলজি' },
  { id: 'match', i18nKey: 'modeMatch', sub: 'ম্যাচমেকিং' },
];

export default function ModeTabs() {
  const { activeMode, setMode } = useApp();
  const { t, tr } = useI18n();

  return (
    <div
      id="mode-tabs"
      className="no-print grid grid-cols-2 gap-2 rounded-2xl border border-[#fff8e6]/80 bg-[#fbf5e6]/68 p-1.5 shadow-sm ring-1 ring-[#caa350]/40 backdrop-blur-xl sm:grid-cols-4 dark:border-amber-400/20 dark:bg-[#231a07]/68 dark:ring-amber-500/15"
    >
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          data-mode={m.id}
          onClick={() => setMode(m.id)}
          className={`tab flex items-center justify-center gap-2 py-2 text-sm font-bold ${
            activeMode === m.id ? 'tab-active' : ''
          }`}
        >
          <span>{t(m.i18nKey)}</span>
          <span className="hidden rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-semibold lg:inline dark:bg-white/10">
            {tr(m.sub)}
          </span>
        </button>
      ))}
    </div>
  );
}
