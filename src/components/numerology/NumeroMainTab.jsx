import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

export function NumeroGate({ children }) {
  const { numero, numeroLoading, numeroError } = useApp();
  const { tr } = useI18n();

  if (numeroError) {
    return <div className="card text-sm text-rose-600">{tr(numeroError)}</div>;
  }
  if (numeroLoading || !numero) {
    return <div className={`card text-sm ${MUTED}`}>{tr('সংখ্যাতত্ত্ব গণনা চলছে…')}</div>;
  }
  return children(numero);
}

export function Grid3x3({ layout, countsMap, title }) {
  const { tr } = useI18n();
  return (
    <div>
      <h4 className="mb-2 text-sm font-bold text-stone-900 dark:text-white">{tr(title)}</h4>
      <div className="grid max-w-[260px] grid-cols-3 gap-2">
        {layout.flat().map((n) => {
          const c = countsMap[n] || 0;
          const text = c > 0 ? String(n).repeat(c) : '—';
          const cls =
            c > 0
              ? 'border-saffron-400 bg-saffron-50 text-saffron-800 dark:border-saffron-700 dark:bg-saffron-950/40 dark:text-saffron-300'
              : 'border-stone-200 bg-stone-50 text-stone-400 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500';
          return (
            <div key={n} className={`flex h-16 flex-col items-center justify-center rounded-xl border ${cls}`}>
              <span className="text-lg font-extrabold tracking-wider">{text}</span>
              <span className="text-[10px] opacity-70">{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function NumeroMainTab() {
  const { tr, pick } = useI18n();

  return (
    <NumeroGate>
      {(N) => {
        const M = N.mulankInfo;
        const B = N.bhagyankInfo;
        const PY = N.personalYearInfo;

        return (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card">
                <div className={`text-xs ${MUTED}`}>{tr('মূলাঙ্ক (Driver / Psychic)')}</div>
                <div className="mt-1 text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">{N.mulank}</div>
                <div className="text-xs font-semibold">{tr(M.planet)}</div>
              </div>
              <div className="card">
                <div className={`text-xs ${MUTED}`}>{tr('ভাগ্যাঙ্ক (Conductor / Destiny)')}</div>
                <div className="mt-1 text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">{N.bhagyank}</div>
                <div className="text-xs font-semibold">{tr(B.planet)}</div>
              </div>
              <div className="card">
                <div className={`text-xs ${MUTED}`}>{tr('কুয়া সংখ্যা (Kua Number)')}</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{N.kua}</div>
                <div className="text-xs font-semibold">{tr(N.kuaGroup)}</div>
              </div>
              <div className="card">
                <div className={`text-xs ${MUTED}`}>
                  {tr('ব্যক্তিগত বর্ষ')} ({N.curYear})
                </div>
                <div className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {N.personalYear}
                </div>
                <div className="text-xs font-semibold">{tr(PY.planet)}</div>
              </div>
            </div>

            <div className="card">
              <div className="grid gap-6 md:grid-cols-2">
                <Grid3x3
                  layout={[
                    [4, 9, 2],
                    [3, 5, 7],
                    [8, 1, 6],
                  ]}
                  countsMap={N.loshuGridCounts}
                  title="লু-শু গ্রিড (Lo Shu Grid)"
                />
                <Grid3x3
                  layout={[
                    [3, 1, 9],
                    [6, 7, 5],
                    [2, 8, 4],
                  ]}
                  countsMap={N.vedicGridCounts}
                  title="বৈদিক সংখ্যাতত্ত্ব গ্রিড (Vedic Grid)"
                />
              </div>
              <p className={`mt-3 text-xs ${MUTED}`}>
                {tr('মূলাঙ্ক')} ({N.mulank}) {tr('ও ভাগ্যাঙ্ক')} ({N.bhagyank}){tr('-এর সমন্বয়:')}{' '}
                <strong className="text-stone-800 dark:text-slate-200">{tr(N.relation)}</strong>
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card space-y-2">
                <h3 className="card-title">{tr('লু-শু গ্রিডের রাজযোগ ও তীর (Planes)')}</h3>
                {N.activePlanes.length > 0 ? (
                  N.activePlanes.map((pl, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs dark:border-emerald-800/50 dark:bg-emerald-950/30"
                    >
                      <div className="font-bold text-emerald-800 dark:text-emerald-300">{tr(pl.name)}</div>
                      <div className="text-emerald-900/80 dark:text-emerald-200/80">{tr(pl.desc)}</div>
                    </div>
                  ))
                ) : (
                  <p className={`text-xs ${MUTED}`}>
                    {tr('এই জন্ম তারিখে সম্পূর্ণ ৩-সংখ্যার কোনো তীর পূর্ণ হয়নি, তবে ব্যক্তিগত সংখ্যাগুলোর শক্তি সক্রিয় রয়েছে।')}
                  </p>
                )}
              </div>

              <div className="card space-y-2">
                <h3 className="card-title">{tr('অনুপস্থিত সংখ্যা ও প্রতিকার (Missing Numbers)')}</h3>
                {N.missingRemedies.length > 0 ? (
                  N.missingRemedies.map((r, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200"
                    >
                      {tr(r.remedy)}
                    </div>
                  ))
                ) : (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {tr('অভিনন্দন! লু-শু গ্রিডের ১ থেকে ৯ পর্যন্ত সব সংখ্যাই উপস্থিত রয়েছে।')}
                  </p>
                )}
              </div>
            </div>

            <div className="card space-y-3">
              <h3 className="card-title">{tr('বৈদিক সংখ্যাতত্ত্ব অনুযায়ী বিস্তারিত ভবিষ্যৎবাণী')}</h3>
              <div className="grid gap-3 text-xs leading-relaxed md:grid-cols-2">
                <div className="space-y-1.5 rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className="text-sm font-bold text-saffron-700 dark:text-saffron-400">
                    {tr('মূলাঙ্ক')} {N.mulank} ({tr(M.planet)}) — {tr('স্বভাব ও ব্যক্তিত্ব')}
                  </div>
                  <p><strong>{tr('মূল বৈশিষ্ট্য:')}</strong> {tr(M.trait)}</p>
                  <p><strong>{tr('কর্মজীবন ও পেশা:')}</strong> {tr(M.career)}</p>
                  <p><strong>{tr('স্বাস্থ্য সতর্কতা:')}</strong> {tr(M.health)}</p>
                  <p><strong>{tr('প্রেম ও বিবাহ:')}</strong> {tr(M.love)}</p>
                </div>

                <div className="space-y-1.5 rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className="text-sm font-bold text-saffron-700 dark:text-saffron-400">
                    {tr('ভাগ্যাঙ্ক')} {N.bhagyank} ({tr(B.planet)}) — {tr('ভাগ্য ও চলতি বছর')}
                  </div>
                  <p><strong>{tr('জীবনের মূল ধারা:')}</strong> {tr(B.trait)}</p>
                  <p><strong>{tr('সাফল্যের ক্ষেত্র:')}</strong> {tr(B.career)}</p>
                  <p>
                    {pick(
                      <><strong>চলতি বর্ষ ({N.curYear}, সংখ্যা {N.personalYear}):</strong> এই বছর {tr(PY.planet)}-এর প্রভাবে {tr(PY.trait)} বৃদ্ধি পাবে।</>,
                      <><strong>Current year ({N.curYear}, number {N.personalYear}):</strong> this year the influence of {tr(PY.planet)} brings growth in: {tr(PY.trait)}.</>,
                      <><strong>वर्तमान वर्ष ({N.curYear}, अंक {N.personalYear}):</strong> इस वर्ष {tr(PY.planet)} के प्रभाव से {tr(PY.trait)} में वृद्धि होगी।</>
                    )}
                  </p>
                  <p>
                    <strong>{tr('শুভ রঙ, দিন ও রত্ন:')}</strong> {tr(M.color)} · {tr(M.day)} · {tr(M.gem)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card space-y-2">
                <h3 className="card-title">{tr('শুভ ও সতর্কতার সংখ্যা (Lucky Numbers & Dates)')}</h3>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {tr('অতি শুভ সংখ্যা:')}
                    </span>{' '}
                    {N.luckyNumbers.join(', ')}
                  </div>
                  <div>
                    <span className="font-semibold text-rose-700 dark:text-rose-400">
                      {tr('সতর্কতার সংখ্যা:')}
                    </span>{' '}
                    {N.avoidNumbers.length ? N.avoidNumbers.join(', ') : tr('বিশেষ কোনো শত্রু সংখ্যা নেই')}
                  </div>
                  <div>
                    <span className="font-semibold text-saffron-700 dark:text-saffron-400">
                      {tr('মাসের শুভ তারিখসমূহ:')}
                    </span>{' '}
                    {N.luckyDates.join(', ')}
                  </div>
                </div>
              </div>

              <div className="card space-y-2">
                <h3 className="card-title">{tr('আগামী ৫ বছরের বার্ষিক ভবিষ্যৎবাণী')}</h3>
                <div className="space-y-2 text-xs">
                  {(N.yearlyForecast || []).map((y) => (
                    <div key={y.year} className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
                      <div className="font-bold text-saffron-700 dark:text-saffron-400">
                        {y.year} · {tr('ব্যক্তিগত বর্ষ')} {y.personalYear} ({tr(y.planet)})
                      </div>
                      <div className="text-stone-700 dark:text-slate-300">{tr(y.prediction)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </NumeroGate>
  );
}
