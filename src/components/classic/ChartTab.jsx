import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, RASHI_EN, getNakshatraGana } from '../../utils/constants';
import { formatExactAge } from '../../utils/age';
import NorthChart from '../common/NorthChart';
import { BulletList, Chip, InfoRow, RatingChip } from '../common/UiPrimitives';

export default function ChartTab() {
  const { life, profileSnapshot, chartMode, setChartMode, maskName } = useApp();
  const { tr, bn } = useI18n();

  const lagnaRashi = useMemo(() => RASHI_EN.indexOf(life.meta.lagna) + 1, [life]);

  const planets = useMemo(() => {
    if (chartMode === 'transit') {
      return Object.entries(life.transits.positions).map(([name, p]) => ({
        name,
        house: p.houseFromLagna,
        degree: p.fullDegree % 30,
        retro: p.motion === 'Retrograde',
      }));
    }
    return life.planets.map((p) => ({
      name: p.planet,
      house: p.house,
      degree: p.fullDegree % 30,
      retro: p.motion === 'Retrograde',
    }));
  }, [life, chartMode]);

  const houseInfo = useMemo(() => {
    const info = {};
    life.houses.forEach((x) => {
      info[x.house] = `${x.house}ম ভাব · ${x.theme} · রাশি ${bn(x.sign)} · অধিপতি ${bn(x.lord)} · ${x.strength}`;
    });
    return info;
  }, [life, bn]);

  const m = life.meta;
  const loc = m.location || {};
  const cd = life.currentDasha;
  const moon = life.planets.find((p) => p.planet === 'Chandra');
  const dashaLevels = cd
    ? [
        ['মহাদশা', cd.mahadasha],
        ['অন্তর্দশা', cd.antardasha],
        ['প্রত্যন্তর', cd.pratyantardasha],
        ['সূক্ষ্ম', cd.sookshmadasha],
        ['প্রাণ', cd.pranadasha],
      ].filter(([, x]) => x)
    : [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(340px,520px)_minmax(0,1fr)]">
        <div className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="card-title mb-0!">{tr('নর্থ ইন্ডিয়ান কুণ্ডলী')}</h3>
            <div className="no-print flex gap-1">
              <button
                type="button"
                data-chart="natal"
                onClick={() => setChartMode('natal')}
                className={`tab px-3 py-1 text-xs ${chartMode === 'natal' ? 'tab-active' : ''}`}
              >
                {tr('জন্ম কুণ্ডলী')}
              </button>
              <button
                type="button"
                data-chart="transit"
                onClick={() => setChartMode('transit')}
                className={`tab px-3 py-1 text-xs ${chartMode === 'transit' ? 'tab-active' : ''}`}
              >
                {tr('বর্তমান গোচর')}
              </button>
            </div>
          </div>

          <div id="chart-box" className="mx-auto max-w-[500px]">
            <NorthChart
              lagnaRashi={lagnaRashi}
              planets={planets}
              houseInfo={houseInfo}
              label={
                chartMode === 'transit'
                  ? 'বর্তমান গোচর, নর্থ ইন্ডিয়ান চার্ট'
                  : 'জন্ম কুণ্ডলী, নর্থ ইন্ডিয়ান চার্ট'
              }
            />
          </div>

          <p id="chart-caption" className={`mt-2 text-center text-xs ${MUTED}`}>
            {chartMode === 'transit'
              ? tr(`${bn(life.transits.asOf)} তারিখের গোচর, আপনার জন্ম-লগ্নের ঘরে বসানো`)
              : tr('জন্ম মুহূর্তের গ্রহস্থিতি')}
          </p>

          <div className={`mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs ${MUTED}`}>
            <span><b className="text-emerald-700 dark:text-emerald-400">{tr('সবুজ')}</b> {tr('শুভগ্রহ')}</span>
            <span><b className="text-rose-700 dark:text-rose-400">{tr('লাল')}</b> {tr('পাপগ্রহ')}</span>
            <span><b className="text-saffron-700 dark:text-saffron-400">{bn('Lagna').slice(0, 1)}</b> {tr('লগ্ন')}</span>
            <span><b>{tr('(ব)')}</b> {tr('বক্রী')}</span>
            <span>{tr('ছোট সংখ্যা = রাশি নম্বর')}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <h3 className="card-title">
              {maskName(profileSnapshot && profileSnapshot.name, tr('জাতক'))}{tr('-এর জন্মপরিচয়')}
            </h3>
            <dl>
              <InfoRow label="জন্ম (স্থানীয় সময়)" value={m.birthLocal} />
              {formatExactAge(m.birthLocal, tr) && <InfoRow label="বর্তমান বয়স" value={formatExactAge(m.birthLocal, tr)} />}
              <InfoRow label="স্থান" value={bn([loc.name, loc.state, loc.country].filter(Boolean).join(', '))} />
              <InfoRow label="অক্ষাংশ, দ্রাঘিমাংশ" value={`${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}`} />
              <InfoRow label="Time zone" value={loc.timezone} />
              <InfoRow label="লগ্ন" value={bn(m.lagna)} />
              <InfoRow label="চন্দ্ররাশি" value={bn(m.moonRashi)} />
              {moon && <InfoRow label="জন্মনক্ষত্র" value={`${bn(moon.nakshatra)} (${tr('পাদ')} ${moon.pada})`} />}
              {moon && getNakshatraGana(moon.nakshatra) && <InfoRow label="নক্ষত্রগণ" value={tr(getNakshatraGana(moon.nakshatra))} />}
              <InfoRow label="অয়নাংশ (লাহিড়ী)" value={`${m.ayanamshaUsed}°`} />
            </dl>
          </div>
          <div className="card">
            <h3 className="card-title">{tr('সারসংক্ষেপ')}</h3>
            <BulletList items={life.summary} />
          </div>
        </div>
      </div>

      {dashaLevels.length > 0 && (
        <div className="card">
          <h3 className="card-title">
            {tr('এখন চলছে')} ({bn(life.transits.asOf)})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {dashaLevels.map(([title, x]) => (
              <div key={title} className="rounded-xl border border-stone-200 px-3 py-2 dark:border-slate-700">
                <div className={`text-xs ${MUTED}`}>{tr(title)}</div>
                <div className="font-bold">{bn(x.lord)}</div>
                <div className={`text-xs ${MUTED}`}>
                  {bn(x.from)} – {bn(x.to)}
                </div>
                <div className="mt-1">
                  <RatingChip rating={x.rating} code={x.ratingCode} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        <h3 className="card-title">{tr('গ্রহের অবস্থান')}</h3>
        <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
          <thead>
            <tr>
              <th className="th">{tr('গ্রহ')}</th>
              <th className="th">{tr('রাশি')}</th>
              <th className="th">{tr('ডিগ্রি')}</th>
              <th className="th">{tr('নক্ষত্র (পাদ)')}</th>
              <th className="th">{tr('ভাব')}</th>
              <th className="th">{tr('অবস্থা')}</th>
              <th className="th">{tr('ফল')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
            {life.planets.map((p) => {
              const isDebil = p.dignityCode ? p.dignityCode === 'debilitated' : p.dignity === 'নীচস্থ';
              return (
                <tr key={p.planet}>
                  <td className="td font-bold">{bn(p.planet)}</td>
                  <td className="td">{bn(p.rashi)}</td>
                  <td className="td whitespace-nowrap">{p.degree}</td>
                  <td className="td">
                    {bn(p.nakshatra)} ({p.pada})
                  </td>
                  <td className="td">{tr(`${p.house}ম`)}</td>
                  <td className="td space-x-1">
                    {p.dignity && <Chip tone={isDebil ? 'red' : 'green'}>{tr(p.dignity)}</Chip>}
                    {p.motion === 'Retrograde' && !['Rahu', 'Ketu'].includes(p.planet) && (
                      <Chip tone="amber">{tr('বক্রী')}</Chip>
                    )}
                    {p.combust && <Chip tone="orange">{tr('অস্তগত')}</Chip>}
                  </td>
                  <td className="td">
                    <RatingChip rating={p.rating} code={p.ratingCode} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
