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

const NUM_QUICK_INFO = {
  1: { planet: 'সূর্য (Sun)', good: 'নেতৃত্ব, আত্মবিশ্বাস ও কর্মক্ষেত্রে অগ্রগতি।', bad: 'অনুপস্থিত বা অতিরিক্ত হলে অহং বা আত্মসন্দেহ।' },
  2: { planet: 'চন্দ্র (Moon)', good: 'সংবেদনশীলতা, অন্তর্দৃষ্টি ও সম্পর্ক মাধুর্য।', bad: 'অভাবে মানসিক অস্থিরতা বা সিদ্ধান্তহীনতা।' },
  3: { planet: 'বৃহস্পতি (Jupiter)', good: 'জ্ঞান, সৃজনশীলতা, পরিবার ও শিক্ষা যোগ।', bad: 'অভাবে পরিকল্পনায় ঘাটতি বা মনোযোগ কম।' },
  4: { planet: 'রাহু (Rahu)', good: 'শৃঙ্খলা, বাস্তববুদ্ধি ও সংগঠিত কর্মদক্ষতা।', bad: 'অভাবে কাজে বিশৃঙ্খলা বা ধৈর্যের অভাব।' },
  5: { planet: 'বুধ (Mercury)', good: 'ভারসাম্য, ব্যবসা, যোগাযোগ ও দ্রুত মানিয়ে নেওয়া।', bad: 'অভাবে স্থিতিশীলতা ও আত্মপ্রকাশে বাধা।' },
  6: { planet: 'শুক্র (Venus)', good: 'পরিবার, বিলাস-সুখ, কলা ও সহায়ক নেটওয়ার্ক।', bad: 'অভাবে ঘরোয়া সুখ বা অর্থ সঞ্চয়ে চাপ।' },
  7: { planet: 'কেতু (Ketu)', good: 'গবেষণা, বিশ্লেষণ, আধ্যাত্মিকতা ও সূক্ষ্ম দৃষ্টি।', bad: 'অভাবে গভীর বিশ্লেষণে অনীহা বা একাকীত্ব।' },
  8: { planet: 'শনি (Saturn)', good: 'ধন-সম্পদ, বিচারবুদ্ধি, অধ্যবসায় ও স্থায়িত্ব।', bad: 'অভাবে আর্থিক শৃঙ্খলা ও ধৈর্যে ঘাটতি।' },
  9: { planet: 'মঙ্গল (Mars)', good: 'উদ্যম, মানবতা, সাহস ও লক্ষ্য পূরণের শক্তি।', bad: 'অভাবে উদ্যম কমে যাওয়া বা কাজ শেষ করতে দেরি।' },
};

export function Grid3x3({ layout, countsMap, title }) {
  const { tr, lang } = useI18n();
  const [selectedNum, setSelectedNum] = React.useState(null);
  const info = selectedNum ? NUM_QUICK_INFO[selectedNum] : null;
  const selCount = selectedNum ? (countsMap[selectedNum] || 0) : 0;

  const askAiForNum = (e) => {
    e.stopPropagation();
    if (!selectedNum || typeof window === 'undefined') return;
    const status = selCount > 0 ? `${selCount} বার উপস্থিত` : 'অনুপস্থিত (Missing)';
    const q = lang === 'en'
      ? `In Numerology (${title}), my number ${selectedNum} is ${selCount > 0 ? `present ${selCount} times` : 'missing'}. What are the good/bad effects and remedies?`
      : lang === 'hi'
      ? `अंकज्योतिष (${title}) में मेरा अंक ${selectedNum} (${selCount > 0 ? `${selCount} बार` : 'अनुपस्थित'}) मेरे जीवन पर क्या शुभ-अशुभ प्रभाव डालता है और उपाय क्या हैं?`
      : `নিউমেরোলজিতে (${title}) আমার ${selectedNum} নম্বরটি ${status}—এর ভালো-মন্দ প্রভাব ও প্রতিকার বিস্তারিত বলুন।`;
    window.dispatchEvent(new CustomEvent('jyotish:ask-ai', { detail: { question: q } }));
  };

  return (
    <div>
      <h4 className="mb-2 text-sm font-bold text-stone-900 dark:text-white">{tr(title)}</h4>
      <div className="grid max-w-[260px] grid-cols-3 gap-2">
        {layout.flat().map((n) => {
          const c = countsMap[n] || 0;
          const text = c > 0 ? String(n).repeat(c) : '—';
          const isSel = selectedNum === n;
          const cls = isSel
            ? 'border-amber-500 bg-amber-100 text-amber-900 ring-2 ring-amber-400/50 dark:border-amber-400 dark:bg-amber-900/50 dark:text-amber-100'
            : c > 0
            ? 'border-saffron-400 bg-saffron-50 text-saffron-800 hover:bg-saffron-100 dark:border-saffron-700 dark:bg-saffron-950/40 dark:text-saffron-300'
            : 'border-stone-200 bg-stone-50 text-stone-400 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500';
          return (
            <button
              type="button"
              key={n}
              onClick={() => setSelectedNum((cur) => (cur === n ? null : n))}
              onMouseEnter={() => setSelectedNum(n)}
              className={`flex h-16 cursor-pointer flex-col items-center justify-center rounded-xl border transition ${cls}`}
            >
              <span className="text-lg font-extrabold tracking-wider">{text}</span>
              <span className="text-[10px] opacity-70">{n}</span>
            </button>
          );
        })}
      </div>

      {selectedNum && info && (
        <div className="mt-2 max-w-[290px] rounded-xl border border-amber-300 bg-amber-50/95 p-2.5 text-xs shadow-md dark:border-amber-700/70 dark:bg-slate-900/95">
          <div className="flex items-start justify-between gap-2 border-b border-amber-200/80 pb-1.5 dark:border-slate-700">
            <div>
              <div className="font-extrabold text-amber-900 dark:text-amber-200">
                {tr('সংখ্যা')} {selectedNum} · {tr(info.planet)}
              </div>
              <div className="text-[10px] font-semibold text-stone-600 dark:text-slate-400">
                {selCount > 0 ? `${tr('উপস্থিত')}: ${selCount} ${tr('বার')}` : tr('অনুপস্থিত (Missing)')}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={askAiForNum}
                className="flex items-center gap-1 rounded-full bg-saffron-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-saffron-700"
              >
                <span>❓</span>
                <span>{tr('জিজ্ঞাসা')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedNum(null)}
                className="rounded px-1 text-[10px] text-stone-500 hover:bg-stone-200 dark:text-slate-400"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="mt-1.5 space-y-1 text-[11px]">
            <div className="text-emerald-800 dark:text-emerald-300">
              <strong>✓ {tr('ভালো')}:</strong> {tr(info.good)}
            </div>
            <div className="text-rose-800 dark:text-rose-300">
              <strong>⚠ {tr('সতর্কতা')}:</strong> {tr(info.bad)}
            </div>
          </div>
        </div>
      )}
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
