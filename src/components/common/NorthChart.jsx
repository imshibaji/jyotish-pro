import React, { useMemo } from 'react';
import { RASHI_BN } from '../../utils/constants';
import { useI18n } from '../../context/I18nContext';

const PLANET_ABBR_BN = { Lagna: 'ল', Surya: 'সূ', Chandra: 'চ', Mangal: 'ম', Budha: 'বু', Guru: 'গু', Shukra: 'শু', Shani: 'শ', Rahu: 'রা', Ketu: 'কে' };
const PLANET_ABBR_EN = { Lagna: 'As', Surya: 'Su', Chandra: 'Mo', Mangal: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
const PLANET_ABBR_HI = { Lagna: 'ल', Surya: 'सू', Chandra: 'चं', Mangal: 'मं', Budha: 'बु', Guru: 'गु', Shukra: 'शु', Shani: 'श', Rahu: 'रा', Ketu: 'के' };
const PLANET_BN = { Lagna: 'লগ্ন', Surya: 'সূর্য', Chandra: 'চন্দ্র', Mangal: 'মঙ্গল', Budha: 'বুধ', Guru: 'বৃহস্পতি', Shukra: 'শুক্র', Shani: 'শনি', Rahu: 'রাহু', Ketu: 'কেতু' };
const BENEFIC = ['Guru', 'Shukra', 'Budha', 'Chandra'];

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
  label = 'নর্থ ইন্ডিয়ান কুণ্ডলী',
}) {
  const { lang, tr } = useI18n();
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

  return (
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
        const tip =
          houseInfo[h] ||
          `${h}ম ভাব · ${RASHI_BN[rashiNo - 1]} রাশি${
            byHouse[h].length ? ` · ${byHouse[h].map((p) => PLANET_BN[p.name] || p.name).join(', ')}` : ''
          }`;

        return (
          <polygon
            key={`poly-${h}`}
            points={poly.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ')}
            className={`${
              isLagna ? 'fill-saffron-100 dark:fill-saffron-700/25' : 'fill-transparent'
            } hover:fill-saffron-200/70 dark:hover:fill-slate-700/70 transition-colors`}
            stroke="none"
          >
            <title>{tr(tip)}</title>
          </polygon>
        );
      })}

      {/* Grid lines */}
      <g className="stroke-stone-700 dark:stroke-slate-300" strokeWidth="1.6" fill="none" strokeLinejoin="round">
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
          <React.Fragment key={`txt-${h}`}>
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
          </React.Fragment>
        );
      })}
    </svg>
  );
});

export default NorthChart;
