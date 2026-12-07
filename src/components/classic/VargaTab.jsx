import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, RASHI_EN } from '../../utils/constants';
import { VARGAS, buildVargaData } from '../../utils/varga';
import NorthChart from '../common/NorthChart';

export default function VargaTab() {
  const { life, activeVarga, setActiveVarga, tutorialBySlug, openTutorialSlug } = useApp();
  const { lang, tr, bn, pick } = useI18n();

  const currentVarga = useMemo(
    () => VARGAS.find((x) => x.id === activeVarga) || VARGAS[0],
    [activeVarga]
  );

  const vargaSlug = `varga-${currentVarga.id.toLowerCase()}`;
  const tutLesson = tutorialBySlug && tutorialBySlug[vargaSlug];
  const l = lang === 'bn' || lang === 'hi' ? lang : 'en';
  const liveDesc = (tutLesson && tutLesson.summary && (tutLesson.summary[l] || tutLesson.summary.en)) || tr(currentVarga.desc);

  const currentData = useMemo(
    () => buildVargaData(life, currentVarga.id, bn, tr, pick),
    [life, currentVarga.id, bn, tr, pick]
  );

  const allVargaData = useMemo(
    () => VARGAS.map((v) => ({ info: v, data: buildVargaData(life, v.id, bn, tr, pick) })),
    [life, bn, tr, pick]
  );

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="card-title mb-0!">{tr('ষোড়শবর্গ ও প্রধান বর্গ কুণ্ডলী (Divisional Charts)')}</h3>
            <p className={`text-xs ${MUTED}`}>
              {tr('প্রতিটি বর্গ চার্ট জীবনের একটি নির্দিষ্ট দিক গভীরভাবে বিশ্লেষণ করে')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {VARGAS.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setActiveVarga(x.id)}
              className={`tab px-2.5 py-1 text-xs ${x.id === activeVarga ? 'tab-active' : ''}`}
            >
              {tr(x.name)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="card flex flex-col items-center lg:col-span-5">
          <h4 className="mb-2 text-sm font-bold text-stone-900 dark:text-white">
            {tr(currentVarga.name)} {tr('কুণ্ডলী')}
          </h4>
          <div className="w-full max-w-[360px]">
            <NorthChart
              lagnaRashi={currentData.lagnaRashi}
              planets={currentData.planets}
              label={`${currentVarga.name} কুণ্ডলী`}
            />
          </div>
          <p className={`mt-2 text-xs ${MUTED}`}>
            {tr('লগ্ন:')} {bn(RASHI_EN[currentData.lagnaSign])}
          </p>
        </div>

        <div className="card space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-base font-bold text-stone-900 dark:text-white">{tr(currentVarga.name)}</h4>
              <p className="text-xs font-medium text-saffron-700 dark:text-saffron-400">{tr(currentVarga.area)}</p>
            </div>
            <span className={`badge ${currentData.tone}`}>{tr(currentData.verdict)}</span>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="flex-1 text-sm leading-relaxed text-stone-700 dark:text-slate-300">{liveDesc}</p>
            <button
              type="button"
              onClick={() => openTutorialSlug(`varga-${currentVarga.id.toLowerCase()}`)}
              className="btn-ghost shrink-0 border border-saffron-300 px-2.5 py-1 text-xs font-semibold text-saffron-700 dark:border-saffron-700 dark:text-saffron-300"
            >
              {tr('এই চার্টের টিউটোরিয়াল পড়ুন')} →
            </button>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm leading-relaxed dark:border-slate-700 dark:bg-slate-800/60">
            <div className={`mb-1 text-xs font-bold uppercase tracking-wide ${MUTED}`}>
              {tr('এই চার্ট অনুযায়ী পূর্বাভাস')}
            </div>
            {currentData.summary}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-left dark:border-slate-700">
                  <th className="py-1.5 pr-3">{tr('গ্রহ')}</th>
                  <th className="py-1.5 pr-3">{tr('রাশি')}</th>
                  <th className="py-1.5 pr-3">{tr('ভাব')}</th>
                  <th className="py-1.5">{tr('অবস্থা')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {currentData.planets.map((p) => (
                  <tr key={p.name}>
                    <td className="py-1.5 pr-3 font-semibold">
                      {bn(p.name)}
                      {p.retro ? ` ${tr('(ব)')}` : ''}
                    </td>
                    <td className="py-1.5 pr-3">{bn(RASHI_EN[p.signIdx])}</td>
                    <td className="py-1.5 pr-3">{tr(`${p.house}ম`)}</td>
                    <td className="py-1.5">
                      {p.exalted ? (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{tr('উচ্চ')}</span>
                      ) : p.own ? (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{tr('স্বক্ষেত্র')}</span>
                      ) : p.debilitated ? (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">{tr('নীচ')}</span>
                      ) : (
                        tr('সাধারণ')
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h4 className="card-title">{tr('সমস্ত বর্গ চার্ট ও বিস্তারিত ফলাফল (D-1 থেকে D-30)')}</h4>
        <div className="grid gap-4 md:grid-cols-2">
          {allVargaData.map(({ info: x, data: xd }) => (
            <div key={x.id} className="space-y-2 rounded-xl border border-stone-200 p-3 dark:border-slate-700">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveVarga(x.id)}
                  className="text-left text-sm font-bold text-saffron-700 hover:underline dark:text-saffron-400"
                >
                  {tr(x.name)}
                </button>
                <span className={`badge ${xd.tone}`}>{tr(xd.verdict)}</span>
              </div>
              <p className={`text-xs font-medium ${MUTED}`}>{tr(x.area)}</p>
              <div className="mx-auto w-full max-w-[240px]">
                <NorthChart lagnaRashi={xd.lagnaRashi} planets={xd.planets} label={x.name} />
              </div>
              <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-400">{tr(x.desc)}</p>
              <p className="rounded-lg bg-stone-50 p-2 text-xs leading-relaxed text-stone-800 dark:bg-slate-800/60 dark:text-slate-200">
                {xd.summary}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
