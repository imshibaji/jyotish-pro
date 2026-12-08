import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { Chip } from './UiPrimitives';

const HORIZON_BUTTONS = [
  ['7d', '১ সপ্তাহ'],
  ['14d', '২ সপ্তাহ'],
  ['30d', '১ মাস'],
  ['90d', '৩ মাস'],
  ['180d', '৬ মাস'],
  ['365d', '১ বছর'],
];

export default function NearTermTimingBlock({ nearTerm }) {
  const { tr, bn } = useI18n();
  const [nearRange, setNearRange] = useState('7d');
  if (!nearTerm || !nearTerm.horizons) return null;

  const h = nearTerm.horizons[nearRange] || nearTerm.horizons['7d'];
  const toneCls =
    h && h.ratingCode === 'good'
      ? 'green'
      : h && h.ratingCode === 'bad'
      ? 'rose'
      : 'amber';

  return (
    <div className="mt-3 rounded-xl border border-saffron-200 bg-saffron-50/40 p-3 dark:border-saffron-800/50 dark:bg-saffron-950/20">
      <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs font-bold text-saffron-800 dark:text-saffron-300">
          {tr('নিকটবর্তী ও স্বল্পমেয়াদী সময় (১ সপ্তাহ – ১ বছর)')}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {HORIZON_BUTTONS.map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setNearRange(id)}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                nearRange === id
                  ? 'bg-saffron-600 text-white'
                  : 'bg-white text-stone-700 hover:bg-stone-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tr(lbl)}
            </button>
          ))}
        </div>
      </div>

      {nearTerm.nearest && (
        <div className="mb-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/30">
          <b className="text-emerald-800 dark:text-emerald-300">{tr('নিকটতম সক্রিয় সময়:')}</b>{' '}
          <span>{bn(nearTerm.nearest.from)} → {bn(nearTerm.nearest.to)}</span>{' '}
          <span className={MUTED}>({bn(nearTerm.nearest.shortPath)})</span>
        </div>
      )}

      {h && (
        <div className="space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={toneCls}>{tr(h.verdict)}</Chip>
            <span className="text-stone-700 dark:text-slate-300">{tr(h.summary)}</span>
          </div>
          {Array.isArray(h.periods) && h.periods.length > 0 && (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {h.periods.map((p, pidx) => (
                <div
                  key={pidx}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    p.qualifies
                      ? 'border-emerald-200 bg-white dark:border-emerald-800/50 dark:bg-slate-900'
                      : 'border-stone-200 bg-white/60 opacity-80 dark:border-slate-700 dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-semibold">
                    <span>{bn(p.shortPath)}</span>
                    <span className={p.qualifies ? 'text-emerald-700 dark:text-emerald-400' : MUTED}>
                      {p.qualifies ? `✓ ${tr('অনুকূল')}` : tr('সাধারণ')}
                    </span>
                  </div>
                  <div className={MUTED}>
                    {bn(p.from)} → {bn(p.to)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
