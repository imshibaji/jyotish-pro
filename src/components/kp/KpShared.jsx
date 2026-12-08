import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, VERDICT_TONE } from '../../utils/constants';
import NorthChart from '../common/NorthChart';
import { Chip, StrengthChip } from '../common/UiPrimitives';

export function KpPanelGate({ children }) {
  const { kp, kpLoading, kpError } = useApp();
  const { tr } = useI18n();

  if (kpError) {
    return <div className="card text-sm text-rose-700 dark:text-rose-300">{tr(kpError)}</div>;
  }
  if (kpLoading || !kp) {
    return <div className={`card text-sm ${MUTED}`}>{tr('KP কাস্প, সাব-লর্ড ও সিগনিফিকেটর গণনা চলছে…')}</div>;
  }
  return children(kp);
}

export function HouseChips({ list, good = [], bad = [] }) {
  if (!list || !list.length) return <span className={MUTED}>—</span>;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.map((x) => (
        <Chip key={x} tone={good.includes(x) ? 'green' : bad.includes(x) ? 'red' : 'slate'}>
          {String(x)}
        </Chip>
      ))}
    </span>
  );
}

export function KpChartSvg({ data, label, mode = 'natal' }) {
  const { bn } = useI18n();
  const houseInfo = {};
  data.cusps.forEach((c) => {
    houseInfo[c.house] = `${c.house}ম কাস্প · ${bn(c.rashi)} ${c.degree} · নক্ষত্রপতি ${bn(c.starLord)} · সাব ${bn(c.subLord)}`;
  });
  const planets =
    mode === 'transit' && Array.isArray(data.transit)
      ? data.transit.map((p) => ({
          name: p.planet,
          house: p.houseInBirthChart,
          degree: (p.fullDegree ?? 0) % 30,
          retro: p.motion === 'Retrograde',
        }))
      : data.bhava.planets;
  return (
    <NorthChart
      lagnaRashi={data.bhava.houseSigns[1]}
      houseSigns={data.bhava.houseSigns}
      planets={planets}
      houseInfo={houseInfo}
      label={label}
    />
  );
}

export function KpCuspTable({ rows }) {
  const { tr, bn } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
        <thead>
          <tr>
            <th className="th">{tr('কাস্প')}</th>
            <th className="th">{tr('বিষয়')}</th>
            <th className="th">{tr('ডিগ্রি')}</th>
            <th className="th">{tr('রাশি')}</th>
            <th className="th">{tr('রাশিপতি')}</th>
            <th className="th">{tr('নক্ষত্র (পাদ)')}</th>
            <th className="th">{tr('নক্ষত্রপতি')}</th>
            <th className="th">{tr('সাব')}</th>
            <th className="th">{tr('সাব-সাব')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
          {rows.map((c) => (
            <tr key={c.house}>
              <td className="td font-bold">{c.house}</td>
              <td className="td text-xs">{tr(c.theme)}</td>
              <td className="td whitespace-nowrap">{c.degree}</td>
              <td className="td">{bn(c.rashi)}</td>
              <td className="td">{bn(c.signLord)}</td>
              <td className="td">
                {bn(c.nakshatra)} ({c.pada})
              </td>
              <td className="td">{bn(c.starLord)}</td>
              <td className="td font-bold text-saffron-700 dark:text-saffron-400">{bn(c.subLord)}</td>
              <td className="td">{bn(c.subSubLord)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KpPlanetTable({ rows }) {
  const { tr, bn } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
        <thead>
          <tr>
            <th className="th">{tr('গ্রহ')}</th>
            <th className="th">{tr('ডিগ্রি')}</th>
            <th className="th">{tr('রাশি')}</th>
            <th className="th">{tr('ভাব')}</th>
            <th className="th">{tr('রাশিপতি')}</th>
            <th className="th">{tr('নক্ষত্র (পাদ)')}</th>
            <th className="th">{tr('নক্ষত্রপতি')}</th>
            <th className="th">{tr('সাব')}</th>
            <th className="th">{tr('সাব-সাব')}</th>
            <th className="th">{tr('গতি')}</th>
            <th className="th">{tr('সূচিত ভাব')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
          {rows.map((p) => (
            <tr key={p.planet}>
              <td className="td font-bold">{bn(p.planet)}</td>
              <td className="td whitespace-nowrap">{p.degree}</td>
              <td className="td">{bn(p.rashi)}</td>
              <td className="td">{tr(`${p.house}ম`)}</td>
              <td className="td">{bn(p.signLord)}</td>
              <td className="td">
                {bn(p.nakshatra)} ({p.pada})
              </td>
              <td className="td">{bn(p.starLord)}</td>
              <td className="td font-bold text-saffron-700 dark:text-saffron-400">{bn(p.subLord)}</td>
              <td className="td">{bn(p.subSubLord)}</td>
              <td className="td">
                <Chip tone={p.motion === 'Retrograde' ? 'amber' : 'slate'}>
                  {tr(p.motion === 'Retrograde' ? 'বক্রী' : 'সরল')}
                </Chip>
              </td>
              <td className="td whitespace-nowrap">{(p.houseList || []).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KpPromiseTable({ kp }) {
  const { tr, bn } = useI18n();
  return (
    <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
      <thead>
        <tr>
          <th className="th">{tr('বিষয়')}</th>
          <th className="th">{tr('কাস্প')}</th>
          <th className="th">{tr('সাব-লর্ড (নক্ষত্রপতি)')}</th>
          <th className="th">{tr('সূচিত ভাব (সবুজ অনুকূল, লাল প্রতিকূল)')}</th>
          <th className="th">{tr('রায়')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
        {kp.promise.map((p) => {
          const t = kp.meta.topics.find((x) => x.key === p.topic) || { good: [], bad: [] };
          return (
            <tr key={p.topic}>
              <td className="td font-bold">{tr(p.label)}</td>
              <td className="td">{tr(`${p.cusp}ম`)}</td>
              <td className="td">
                {bn(p.csl)} <span className={`text-xs ${MUTED}`}>({bn(p.cslStar)})</span>
              </td>
              <td className="td">
                <HouseChips list={p.signifies} good={t.good} bad={t.bad} />
              </td>
              <td className="td">
                <Chip tone={VERDICT_TONE[p.code] || 'slate'}>{tr(p.verdict)}</Chip>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function KpWinCard({ w }) {
  const { tr, bn } = useI18n();
  const pr = w.pratyantars.map((x) => `${bn(x.lord)} (${bn(x.from)} – ${bn(x.to)})`).join(', ');
  return (
    <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold">
          {bn(w.from)} → {bn(w.to)}
        </span>
        <StrengthChip strength={w.strength} code={w.strengthCode} />
        {w.ongoing && <Chip tone="indigo">{tr('চলমান')}</Chip>}
        <span className={`text-xs ${MUTED}`}>
          {w.days} {tr('দিন')} · {bn(w.dasha)}
        </span>
      </div>
      <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>{tr(w.why)}</p>
      <p className="mt-1 text-xs leading-relaxed">
        {tr('প্রত্যন্তর:')} {pr}
      </p>
      <p className="mt-1 text-xs leading-relaxed">
        {tr('গোচর: বৃহস্পতি')} {w.transit.guru.confirmed ? '✓' : '✗'} ({tr('নক্ষত্রপতি')} {bn(w.transit.guru.starLord)}) ·{' '}
        {tr('শনি')} {w.transit.shani.confirmed ? '✓' : '✗'} ({tr('নক্ষত্রপতি')} {bn(w.transit.shani.starLord)})
        {w.rpHits.length > 0 && (
          <>
            {' '}
            · {tr('রুলিং প্ল্যানেট মিলেছে:')}{' '}
            <Chip tone="indigo">{w.rpHits.map(bn).join(', ')}</Chip>
          </>
        )}
      </p>
      {w.fine.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer text-xs font-semibold">{tr('সূক্ষ্ম দশায় আরও সংকীর্ণ সময়')}</summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
            {w.fine.map((f, idx) => (
              <li key={idx}>
                {bn(f.path.replace(/›/g, ' › '))}: {bn(f.from)} – {bn(f.to)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function KpWinBlock({ title, arr, cls }) {
  const { tr } = useI18n();
  if (!arr || !arr.length) return null;
  return (
    <div className="mt-4">
      <h4 className={`mb-2 text-sm font-bold ${cls}`}>{tr(title)}</h4>
      <div className="space-y-2">
        {arr.map((w, idx) => (
          <KpWinCard key={idx} w={w} />
        ))}
      </div>
    </div>
  );
}

export function KpRulingPlanetsBlock({ rp }) {
  const { tr, bn } = useI18n();
  return (
    <div className="card">
      <h3 className="card-title">
        {tr('রুলিং প্ল্যানেট')} ({bn(rp.at)})
      </h3>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {rp.list.map((x) => (
          <Chip key={x.planet} tone={x.count >= 2 ? 'green' : 'slate'}>
            {bn(x.planet)} ×{x.count}
          </Chip>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
            {rp.roles.map((r, idx) => (
              <tr key={idx}>
                <td className={`py-1 pr-4 ${MUTED}`}>{tr(r.role)}</td>
                <td className="py-1 font-semibold">{bn(r.planet)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={`mt-2 text-xs leading-relaxed ${MUTED}`}>{tr(rp.note)}</p>
    </div>
  );
}
