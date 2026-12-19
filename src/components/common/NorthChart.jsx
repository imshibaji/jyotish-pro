import React, { useMemo, useState } from 'react';
import { RASHI_BN, RASHI_EN } from '../../utils/constants';
import { useI18n } from '../../context/I18nContext';

const PLANET_ABBR_BN = { Lagna: 'ল', Surya: 'সূ', Chandra: 'চ', Mangal: 'ম', Budha: 'বু', Guru: 'গু', Shukra: 'শু', Shani: 'শ', Rahu: 'রা', Ketu: 'কে' };
const PLANET_ABBR_EN = { Lagna: 'As', Surya: 'Su', Chandra: 'Mo', Mangal: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
const PLANET_ABBR_HI = { Lagna: 'ल', Surya: 'सू', Chandra: 'चं', Mangal: 'मं', Budha: 'बु', Guru: 'गु', Shukra: 'शु', Shani: 'श', Rahu: 'रा', Ketu: 'के' };
const PLANET_BN = { Lagna: 'লগ্ন', Surya: 'সূর্য', Chandra: 'চন্দ্র', Mangal: 'মঙ্গল', Budha: 'বুধ', Guru: 'বৃহস্পতি', Shukra: 'শুক্র', Shani: 'শনি', Rahu: 'রাহু', Ketu: 'কেতু' };
const PLANET_HI = { Lagna: 'लग्न', Surya: 'सूर्य', Chandra: 'चंद्र', Mangal: 'मंगल', Budha: 'बुध', Guru: 'बृहस्पति', Shukra: 'शुक्र', Shani: 'शनि', Rahu: 'राहु', Ketu: 'केतु' };
const RASHI_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
const BENEFIC = ['Guru', 'Shukra', 'Budha', 'Chandra'];

const HOUSE_QUICK_META = {
  1:  { bn: 'ব্যক্তিত্ব, স্বাস্থ্য ও জীবনদিশা', en: 'Self, Vitality & Direction', hi: 'व्यक्तित्व, स्वास्थ्य व दिशा' },
  2:  { bn: 'সঞ্চিত ধন, পরিবার ও বাণী', en: 'Wealth, Family & Speech', hi: 'संचित धन, परिवार व वाणी' },
  3:  { bn: 'সাহস, ভাইবোন ও যোগাযোগ', en: 'Courage, Siblings & Skills', hi: 'साहस, भाई-बहन व संवाद' },
  4:  { bn: 'বাড়ি, জমি, গাড়ি, মা ও শান্তি', en: 'Home, Land, Mother & Peace', hi: 'घर, भूमि, माता व सुख' },
  5:  { bn: 'বুদ্ধি, সন্তান, প্রেম ও সৃজনশীলতা', en: 'Intellect, Children & Creativity', hi: 'बुद्धि, संतान व रचनात्मकता' },
  6:  { bn: 'চাকরি, ঋণ, প্রতিযোগিতা ও রোগ', en: 'Service, Debt, Rivals & Health', hi: 'नौकरी, कर्ज, प्रतिस्पर्धा व रोग' },
  7:  { bn: 'বিবাহ, জীবনসঙ্গী ও অংশীদারি ব্যবসা', en: 'Marriage, Spouse & Partnership', hi: 'विवाह, जीवनसाथी व साझेदारी' },
  8:  { bn: 'হঠাৎ পরিবর্তন, গবেষণা ও উত্তরাধিকার', en: 'Transformation, Research & Legacy', hi: 'परिवर्तन, शोध व पैतृक धन' },
  9:  { bn: 'ভাগ্য, পিতা, ধর্ম ও উচ্চশিক্ষা', en: 'Fortune, Father & Higher Learning', hi: 'भाग्य, पिता व उच्च शिक्षा' },
  10: { bn: 'কর্ম, ক্যারিয়ার, পদমর্যাদা ও সম্মান', en: 'Career, Status & Authority', hi: 'करियर, पद-प्रतिष्ठा व कर्म' },
  11: { bn: 'আয়, লাভ, নেটওয়ার্ক ও ইচ্ছাপূরণ', en: 'Income, Gains & Network', hi: 'आय, लाभ व इच्छापूर्ति' },
  12: { bn: 'ব্যয়, বিদেশযাত্রা, নিদ্রা ও মোক্ষ', en: 'Expenses, Foreign & Moksha', hi: 'व्यय, विदेश व आध्यात्मिकता' },
};

const M = 8;
const W = 384;
const P = (fx, fy) => [M + fx * W, M + fy * W];
const A = P(0, 0);
const B = P(1, 0);
const C = P(1, 1);
const D = P(0, 1);
const Mt = P(0.5, 0);
const Mr = P(1, 0.5);
const Mb = P(0.5, 1);
const Ml = P(0, 0.5);
const O = P(0.5, 0.5);
const P1 = P(0.25, 0.25);
const P2 = P(0.75, 0.25);
const P3 = P(0.75, 0.75);
const P4 = P(0.25, 0.75);

const HOUSES = {
  1: [[Mt, P2, O, P1], O],
  2: [[A, Mt, P1], P1],
  3: [[A, P1, Ml], P1],
  4: [[Ml, P1, O, P4], O],
  5: [[Ml, P4, D], P4],
  6: [[D, P4, Mb], P4],
  7: [[Mb, P4, O, P3], O],
  8: [[Mb, P3, C], P3],
  9: [[C, P3, Mr], P3],
  10: [[Mr, P3, O, P2], O],
  11: [[Mr, P2, B], P2],
  12: [[B, P2, Mt], P2],
};

const centroid = (pts) => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const fmt = (n) => Number(n.toFixed(1));
const diamondPoints = [Mt, Mr, Mb, Ml].map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ');

const NorthChart = React.memo(function NorthChart({
  lagnaRashi,
  planets = [],
  houseInfo = {},
  houseSigns = null,
  label = 'North Indian Kundali',
  interactive = true,
}) {
  const { lang, tr } = useI18n();
  const [selectedHouse, setSelectedHouse] = useState(null);
  const abbrMap = lang === 'bn' ? PLANET_ABBR_BN : lang === 'hi' ? PLANET_ABBR_HI : PLANET_ABBR_EN;
  const retroLabel = lang === 'bn' ? '(ব)' : lang === 'hi' ? '(व)' : '(R)';

  const byHouse = useMemo(() => {
    const map = {};
    for (let h = 1; h <= 12; h++) map[h] = [];
    for (const p of planets) {
      if (map[p.house]) map[p.house].push(p);
    }
    return map;
  }, [planets]);

  const activeData = useMemo(() => {
    if (!selectedHouse) return null;
    const h = selectedHouse;
    const rashiNo = (houseSigns && houseSigns[h]) || (((lagnaRashi - 1 + h - 1) % 12) + 1);
    const rashiList = lang === 'bn' ? RASHI_BN : lang === 'hi' ? RASHI_HI : RASHI_EN;
    const planetMap = lang === 'bn' ? PLANET_BN : lang === 'hi' ? PLANET_HI : null;
    const pLabel = (name) => (planetMap && planetMap[name]) || name;
    const rashiName = rashiList[rashiNo - 1] || `Sign ${rashiNo}`;
    const list = byHouse[h] || [];
    const benefics = list.filter((p) => BENEFIC.includes(p.name));
    const malefics = list.filter((p) => !BENEFIC.includes(p.name));
    const isDusthana = [6, 8, 12].includes(h);
    const meta = HOUSE_QUICK_META[h] || {};
    const domain = meta[lang] || meta.en || '';

    const goodNote =
      lang === 'en'
        ? benefics.length > 0
          ? `${benefics.map((p) => pLabel(p.name)).join(', ')} bring favorable support and progress to this house.`
          : !isDusthana
          ? `Favorable house ${h} influences (${domain}) bring steady growth and opportunities.`
          : `Patience and discipline help overcome challenges associated with house ${h}.`
        : lang === 'hi'
        ? benefics.length > 0
          ? `${benefics.map((p) => pLabel(p.name)).join(', ')} का शुभ प्रभाव इस भाव में उन्नति और सहयोग लाता है।`
          : !isDusthana
          ? `भाव ${h} के शुभ प्रभाव (${domain}) से स्थिर प्रगति और अवसर बनते हैं।`
          : `धैर्य और अनुशासन से भाव ${h} की बाधाओं पर विजय मिलती है।`
        : benefics.length > 0
        ? `${benefics.map((p) => pLabel(p.name)).join(', ')} শুভ প্রভাব এই ভাবে উন্নতি ও সহযোগিতা আনে।`
        : !isDusthana
        ? `${h}ম ভাবের শুভ প্রভাবে (${domain}) স্থির অগ্রগতি ও সুযোগ তৈরি হয়।`
        : `ধৈর্য ও শৃঙ্খলার সাথে চললে ${h}ম ভাবের বাধা জয়ে সাহায্য করে।`;

    const badNote =
      lang === 'en'
        ? malefics.length > 0
          ? `${malefics.map((p) => pLabel(p.name)).join(', ')} may create pressure or tests in this area.`
          : isDusthana
          ? `Since house ${h} is a Dusthana, avoid unnecessary risks and stress.`
          : `Minor delays may occur if the house lord is weak; keep consistent effort.`
        : lang === 'hi'
        ? malefics.length > 0
          ? `${malefics.map((p) => pLabel(p.name)).join(', ')} की उपस्थिति से इस क्षेत्र में दबाव या परीक्षा आ सकती है।`
          : isDusthana
          ? `दुःस्थान (भाव ${h}) होने के कारण अनावश्यक जोखिम और तनाव से बचें।`
          : `भाव स्वामी की कमज़ोरी से थोड़ा विलंब हो सकता है; निरंतर प्रयास रखें।`
        : malefics.length > 0
        ? `${malefics.map((p) => pLabel(p.name)).join(', ')} থাকার কারণে এই ক্ষেত্রে চাপ বা পরীক্ষা আসতে পারে।`
        : isDusthana
        ? `দুঃস্থান (${h}ম ভাব) হওয়ায় অপ্রয়োজনীয় ঝুঁকি ও চাপ এড়িয়ে চলা ভালো।`
        : `ভাবপতির দুর্বলতায় সামান্য বিলম্ব হতে পারে; নিয়মিত প্রচেষ্টা রাখুন।`;

    const pNames = list.map((p) => pLabel(p.name)).join(', ');
    const askPrompt =
      lang === 'en'
        ? `Analyze House ${h} (${rashiName}${pNames ? `, planets: ${pNames}` : ''}) in my chart—what are the good results, risks, Varga (D9/D10) & KP Significator indications?`
        : lang === 'hi'
        ? `मेरी कुंडली के भाव ${h} (${rashiName}${pNames ? `, ग्रह: ${pNames}` : ''}) का अच्छा-बुरा फल, वर्ग और केपी सिग्निफिकेटर सहित विस्तार से बताएं।`
        : `আমার কুণ্ডলীর ${h}ম ভাব (${rashiName} রাশি${pNames ? `, গ্রহ: ${pNames}` : ''}) সম্পর্কে ভালো-মন্দ ফল, বর্গ চার্ট (D9/D10) ও কেপি সিগনিফিকেটর অনুযায়ী বিস্তারিত বলুন।`;

    return { h, rashiName, domain, pNames, goodNote, badNote, askPrompt };
  }, [selectedHouse, houseSigns, lagnaRashi, byHouse, lang]);

  const handleAskAi = (e) => {
    e.stopPropagation();
    if (!activeData || typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('jyotish:ask-ai', { detail: { question: activeData.askPrompt } }));
    setSelectedHouse(null);
  };

  return (
    <div className="relative w-full">
      <svg
        viewBox="0 0 400 400"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={tr(label)}
        className="h-auto w-full select-none"
      >
        {/* House polygons */}
        {Array.from({ length: 12 }, (_, idx) => {
          const h = idx + 1;
          const [poly] = HOUSES[h];
          const rashiNo = (houseSigns && houseSigns[h]) || (((lagnaRashi - 1 + h - 1) % 12) + 1);
          const isLagna = h === 1;
          const isSelected = selectedHouse === h;
          const rashiListTip = lang === 'bn' ? RASHI_BN : lang === 'hi' ? RASHI_HI : RASHI_EN;
          const planetMapTip = lang === 'bn' ? PLANET_BN : lang === 'hi' ? PLANET_HI : null;
          const pTip = byHouse[h].map((p) => (planetMapTip && planetMapTip[p.name]) || p.name).join(', ');
          const tip =
            houseInfo[h] ||
            (lang === 'en'
              ? `House ${h} · ${rashiListTip[rashiNo - 1]}${pTip ? ` · ${pTip}` : ''}`
              : lang === 'hi'
              ? `भाव ${h} · ${rashiListTip[rashiNo - 1]} राशि${pTip ? ` · ${pTip}` : ''}`
              : `${h}ম ভাব · ${rashiListTip[rashiNo - 1]} রাশি${pTip ? ` · ${pTip}` : ''}`);

          return (
            <polygon
              key={`poly-${h}`}
              points={poly.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ')}
              onClick={() => interactive && setSelectedHouse((cur) => (cur === h ? null : h))}
              onMouseEnter={() => interactive && setSelectedHouse(h)}
              className={`${
                isSelected
                  ? 'fill-amber-200/85 dark:fill-amber-700/45'
                  : isLagna
                  ? 'fill-saffron-100 dark:fill-saffron-700/25'
                  : 'fill-transparent'
              } ${interactive ? 'cursor-pointer hover:fill-saffron-200/70 dark:hover:fill-slate-700/70' : ''} transition-colors`}
              stroke="none"
            >
              <title>{tr(tip)}</title>
            </polygon>
          );
        })}

        {/* Grid lines */}
        <g className="pointer-events-none stroke-stone-700 dark:stroke-slate-300" strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <rect x={M} y={M} width={W} height={W} />
          <line x1={fmt(A[0])} y1={fmt(A[1])} x2={fmt(C[0])} y2={fmt(C[1])} />
          <line x1={fmt(B[0])} y1={fmt(B[1])} x2={fmt(D[0])} y2={fmt(D[1])} />
          <polygon points={diamondPoints} />
        </g>

        {/* Rashi numbers & planets */}
        {Array.from({ length: 12 }, (_, idx) => {
          const h = idx + 1;
          const [poly, inner] = HOUSES[h];
          const c = centroid(poly);
          const rashiNo = (houseSigns && houseSigns[h]) || (((lagnaRashi - 1 + h - 1) % 12) + 1);
          const np = lerp(c, inner, 0.58);

          const list = byHouse[h].slice();
          if (h === 1) list.unshift({ name: 'Lagna', degree: null, retro: false, isLagna: true });

          const n = list.length;
          const tp = lerp(c, inner, -0.12);
          const perRow = n <= 3 ? 1 : n <= 6 ? 2 : 3;
          const showDeg = n <= 3;
          const fs = n <= 2 ? 15 : n <= 4 ? 13 : 11;
          const rows = [];
          for (let i = 0; i < n; i += perRow) rows.push(list.slice(i, i + perRow));
          const lh = fs + 5;
          const y0 = tp[1] - ((rows.length - 1) * lh) / 2;

          return (
            <g key={`txt-${h}`} className="pointer-events-none">
              <text
                x={fmt(np[0])}
                y={fmt(np[1])}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-stone-400 dark:fill-slate-500"
                fontSize="12"
                fontWeight="600"
              >
                {rashiNo}
              </text>
              {rows.map((row, ri) => (
                <text
                  key={`row-${h}-${ri}`}
                  x={fmt(tp[0])}
                  y={fmt(y0 + ri * lh)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={fs}
                  xmlSpace="preserve"
                >
                  {row.map((p, pi) => {
                    const cls = p.isLagna
                      ? 'fill-saffron-700 dark:fill-saffron-400'
                      : BENEFIC.includes(p.name)
                      ? 'fill-emerald-700 dark:fill-emerald-400'
                      : 'fill-rose-700 dark:fill-rose-400';
                    return (
                      <React.Fragment key={`${p.name}-${pi}`}>
                        {pi > 0 && <tspan> </tspan>}
                        <tspan className={cls} fontWeight="700">
                          {abbrMap[p.name] || p.name}
                          {p.retro && !['Rahu', 'Ketu'].includes(p.name) && (
                            <tspan fontSize={fs - 4}>{retroLabel}</tspan>
                          )}
                          {showDeg && p.degree != null && (
                            <tspan fontSize={fs - 4} className="fill-stone-500 dark:fill-slate-400" fontWeight="400">
                              {` ${Math.floor(p.degree)}°`}
                            </tspan>
                          )}
                        </tspan>
                      </React.Fragment>
                    );
                  })}
                </text>
              ))}
            </g>
          );
        })}
      </svg>

      {/* Interactive House Good/Bad Quick Popup + ? Ask Astro-GPT */}
      {interactive && activeData && (
        <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50/95 p-2.5 text-xs shadow-lg dark:border-amber-700/70 dark:bg-slate-900/95">
          <div className="flex items-start justify-between gap-2 border-b border-amber-200/80 pb-1.5 dark:border-slate-700">
            <div>
              <div className="font-extrabold text-amber-900 dark:text-amber-200">
                {lang === 'en' ? `House ${activeData.h} · ${activeData.rashiName}` : lang === 'hi' ? `भाव ${activeData.h} · ${activeData.rashiName} राशि` : `${activeData.h}ম ভাব · ${activeData.rashiName} রাশি`}
              </div>
              <div className="text-[11px] text-stone-600 dark:text-slate-400">
                {activeData.domain}
                {activeData.pNames ? ` · ${activeData.pNames}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleAskAi}
                title={lang === 'en' ? 'Chat about this house in Astro-GPT' : lang === 'hi' ? 'इस भाव के बारे में Astro-GPT में चैट करें' : 'এই ভাব নিয়ে Astro-GPT-তে চ্যাট করুন'}
                className="flex items-center gap-1 rounded-full bg-saffron-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-saffron-700"
              >
                <span>❓</span>
                <span>{lang === 'en' ? 'Ask' : lang === 'hi' ? 'पूछें' : 'জিজ্ঞাসা করুন'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedHouse(null)}
                className="rounded px-1.5 py-0.5 text-[11px] text-stone-500 hover:bg-stone-200 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="mt-1.5 space-y-1 text-[11px]">
            <div className="text-emerald-800 dark:text-emerald-300">
              <strong>✓ {lang === 'en' ? 'Good Points' : lang === 'hi' ? 'शुभ पक्ष' : 'ভালো দিক'}:</strong> {activeData.goodNote}
            </div>
            <div className="text-rose-800 dark:text-rose-300">
              <strong>⚠ {lang === 'en' ? 'Caution' : lang === 'hi' ? 'सावधानी' : 'সতর্কতা'}:</strong> {activeData.badNote}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default NorthChart;
