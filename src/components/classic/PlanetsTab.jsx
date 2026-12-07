import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, YOGA_TONE } from '../../utils/constants';
import { BulletList, Chip, RatingChip } from '../common/UiPrimitives';

export default function PlanetsTab() {
  const { life } = useApp();
  const { tr, bn } = useI18n();

  return (
    <div>
      <div className="card mb-4">
        <h3 className="card-title">{tr('যোগ (গ্রহের মিলনে যা সৃষ্টি হয়েছে)')}</h3>
        {life.yogas.length > 0 ? (
          <div className="grid gap-2 md:grid-cols-2">
            {life.yogas.map((y, idx) => (
              <div key={idx} className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-bold">{tr(y.name)}</span>
                  <Chip tone={YOGA_TONE[y.typeCode] || YOGA_TONE[y.type] || 'slate'}>{tr(y.type)}</Chip>
                </div>
                <p className="text-sm leading-relaxed">{tr(y.meaning)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className={`text-sm ${MUTED}`}>{tr('এই চার্টে বিশেষ কোনো যোগ শনাক্ত হয়নি।')}</p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {life.planets.map((p) => (
          <article key={p.planet} className="card">
            <div className="mb-1 flex items-start justify-between gap-2">
              <h3 className="text-base font-bold">
                {bn(p.planet)}{' '}
                <span className={`font-normal ${MUTED}`}>
                  · {bn(p.rashi)} · {tr(`${p.house}ম ভাব`)}
                </span>
              </h3>
              <RatingChip rating={p.rating} code={p.ratingCode} />
            </div>
            <p className={`text-xs ${MUTED}`}>
              {bn(p.nakshatra)} {tr('নক্ষত্র, পাদ')} {p.pada} · {p.degree}
              {p.owns.length > 0 && ` · ${tr('অধিপতি:')} ${p.owns.map((o) => tr(`${o}ম`)).join(', ')} ${tr('ভাবের')}`}
            </p>
            <p className="mt-2 text-sm leading-relaxed">{tr(p.effect)}</p>
            {p.activePrediction && (
              <p className="mt-1 rounded-lg bg-stone-50 px-2.5 py-1.5 text-xs leading-relaxed text-stone-700 dark:bg-slate-800/60 dark:text-slate-300">
                {tr(p.activePrediction)}
              </p>
            )}
            {p.conjunctWith.length > 0 && (
              <p className="mt-1 text-xs">
                {tr('যুতি:')} {p.conjunctWith.map(bn).join(', ')}
              </p>
            )}
            <p className="mt-1 text-xs">
              {tr('দৃষ্টি দেয়')} {p.aspectsHouses.map((x) => tr(`${x}ম`)).join(', ')} {tr('ভাবে')}
              {p.aspectedBy.length > 0 && ` · ${tr('দৃষ্টি পায়:')} ${p.aspectedBy.map(bn).join(', ')}`}
            </p>
            <details className="mt-2 rounded-lg border border-stone-200 p-2 dark:border-slate-700">
              <summary className="cursor-pointer text-xs font-semibold">{tr('বিচারের কারণ')}</summary>
              <BulletList items={p.reasons} className="mt-1" />
            </details>
            {p.nakshatraDetail && (
              <details className="mt-2 rounded-lg border border-stone-200 p-2 dark:border-slate-700">
                <summary className="cursor-pointer text-xs font-semibold">
                  {tr('নক্ষত্র ও পাদ বিস্তারিত')} ({bn(p.nakshatra)} · {tr('পাদ')} {p.pada})
                </summary>
                <div className="mt-1.5 space-y-1 text-xs leading-relaxed">
                  <div>
                    <span className={MUTED}>{tr('নক্ষত্রপতি')}:</span> <b>{bn(p.nakshatraDetail.lord)}</b> ·{' '}
                    <span className={MUTED}>{tr('গণ')}:</span> {tr(p.nakshatraDetail.gana)}
                    {p.nakshatraDetail.padaInfo && (
                      <> · <span className={MUTED}>{tr('নবাংশ')}:</span> <b>{bn(p.nakshatraDetail.padaInfo.navamsha)}</b> · <span className={MUTED}>{tr('অক্ষর')}:</span> {p.nakshatraDetail.padaInfo.syllable}</>
                    )}
                  </div>
                  {p.nakshatraDetail.padaInfo && (
                    <>
                      <p className="text-emerald-700 dark:text-emerald-400"><b>{tr('ভালো')}:</b> {tr(p.nakshatraDetail.padaInfo.good)}</p>
                      <p className="text-amber-700 dark:text-amber-400"><b>{tr('মাঝারি')}:</b> {tr(p.nakshatraDetail.padaInfo.moderate)}</p>
                      <p className="text-rose-700 dark:text-rose-400"><b>{tr('মন্দ')}:</b> {tr(p.nakshatraDetail.padaInfo.bad)}</p>
                    </>
                  )}
                </div>
              </details>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
