import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import {
  GHATAK_BY_MOON,
  KARANA_BN,
  MUTED,
  RASHI_EN,
  TITHI_BN,
  VARA_BN,
  YOGA_BN,
  planetAspects,
  profileGenderLabel,
} from '../../utils/constants';
import { vargaSignIndex } from '../../utils/varga';
import NorthChart from '../common/NorthChart';

export default function VedicExtraTab() {
  const { life, profileSnapshot } = useApp();
  const { tr, bn } = useI18n();

  const data = useMemo(() => {
    const m = life.meta;
    const p = profileSnapshot || {};
    const loc = m.location || {};
    const sun = life.planets.find((x) => x.planet === 'Surya') || { fullDegree: 0 };
    const moon = life.planets.find((x) => x.planet === 'Chandra') || { fullDegree: 0, sign: 'Mesh', nakshatra: 'Ashwini' };
    const moonSignIdx = Math.floor((((moon.fullDegree % 360) + 360) % 360) / 30);
    const diff = (((moon.fullDegree - sun.fullDegree) % 360) + 360) % 360;
    const tithiIdx = Math.floor(diff / 12) % 30;
    const yogaIdx = Math.floor((((sun.fullDegree + moon.fullDegree) % 360) + 360) % 360 / (360 / 27)) % 27;
    const karanaIdx = Math.floor(diff / 6) % 11;
    const birthDateObj = p.date ? new Date(`${p.date}T12:00:00`) : new Date();
    const varaName = VARA_BN[Number.isNaN(birthDateObj.getDay()) ? 0 : birthDateObj.getDay()];

    const moonPlanets = life.planets.map((x) => {
      const s = Math.floor((((x.fullDegree % 360) + 360) % 360) / 30);
      return {
        name: x.planet,
        house: ((s - moonSignIdx + 12) % 12) + 1,
        degree: x.fullDegree % 30,
        retro: x.motion === 'Retrograde',
      };
    });

    const lagnaDeg =
      RASHI_EN.indexOf(m.lagna) * 30 +
      (life.houses[0] && life.houses[0].degree ? life.houses[0].degree % 30 : 15);
    const chalitPlanets = life.planets.map((x) => {
      const rel = (((x.fullDegree - lagnaDeg + 15) % 360) + 360) % 360;
      return {
        name: x.planet,
        house: Math.floor(rel / 30) + 1,
        degree: x.fullDegree % 30,
        retro: x.motion === 'Retrograde',
      };
    });

    const seven = life.planets.filter((x) => x.planet !== 'Rahu' && x.planet !== 'Ketu');
    const ak = seven.reduce((best, cur) => (cur.fullDegree % 30 > best.fullDegree % 30 ? cur : best), seven[0]);
    const akD9Sign = vargaSignIndex(ak.fullDegree, 'D9');
    const ghatak = GHATAK_BY_MOON[moonSignIdx] || GHATAK_BY_MOON[0];
    const isEvenMoon = moonSignIdx % 2 === 1;

    return {
      m,
      p,
      loc,
      moon,
      moonSignIdx,
      tithiIdx,
      yogaIdx,
      karanaIdx,
      varaName,
      moonPlanets,
      lagnaDeg,
      chalitPlanets,
      ak,
      akD9Sign,
      ghatak,
      isEvenMoon,
    };
  }, [life, profileSnapshot]);

  const { m, p, loc, moon, moonSignIdx, tithiIdx, yogaIdx, karanaIdx, varaName, moonPlanets, lagnaDeg, chalitPlanets, ak, akD9Sign, ghatak, isEvenMoon } = data;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="card-title">{tr('জন্ম ও ব্যক্তি সংক্রান্ত বিবরণ')}</h3>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <div><dt className={MUTED}>{tr('নাম')}</dt><dd className="font-semibold">{p.name || tr('জাতক')}</dd></div>
            <div><dt className={MUTED}>{tr('লিঙ্গ')}</dt><dd className="font-semibold">{tr(profileGenderLabel(p.gender))}</dd></div>
            <div><dt className={MUTED}>{tr('জন্ম তারিখ ও সময়')}</dt><dd className="font-semibold">{m.birthLocal || `${p.date || ''} ${p.time || ''}`}</dd></div>
            <div><dt className={MUTED}>{tr('জন্মস্থান')}</dt><dd className="font-semibold">{loc.name || p.place || '—'}</dd></div>
            <div><dt className={MUTED}>{tr('অক্ষাংশ / দ্রাঘিমা')}</dt><dd className="font-semibold">{Number(loc.latitude || 0).toFixed(4)}, {Number(loc.longitude || 0).toFixed(4)}</dd></div>
            <div><dt className={MUTED}>{tr('লগ্ন / চন্দ্র রাশি')}</dt><dd className="font-semibold">{bn(m.lagna)} / {bn(RASHI_EN[moonSignIdx])}</dd></div>
          </dl>
        </div>
        <div className="card">
          <h3 className="card-title">{tr('পঞ্জিকা (Panchang)')}</h3>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <div><dt className={MUTED}>{tr('বার')}</dt><dd className="font-semibold">{tr(varaName)}</dd></div>
            <div><dt className={MUTED}>{tr('তিথি')}</dt><dd className="font-semibold">{tr(TITHI_BN[tithiIdx])}</dd></div>
            <div><dt className={MUTED}>{tr('নক্ষত্র')}</dt><dd className="font-semibold">{bn(moon.nakshatra)}</dd></div>
            <div><dt className={MUTED}>{tr('যোগ')}</dt><dd className="font-semibold">{tr(YOGA_BN[yogaIdx])}</dd></div>
            <div><dt className={MUTED}>{tr('করণ')}</dt><dd className="font-semibold">{tr(KARANA_BN[karanaIdx])}</dd></div>
            <div><dt className={MUTED}>{tr('অয়নাংশ')}</dt><dd className="font-semibold">{tr('লাহিড়ী')} ({m.ayanamshaUsed}°)</dd></div>
          </dl>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col items-center">
          <h3 className="card-title self-start">{tr('চন্দ্র চার্ট (Moon Chart)')}</h3>
          <div className="w-full max-w-[320px]">
            <NorthChart lagnaRashi={moonSignIdx + 1} planets={moonPlanets} label="চন্দ্র কুণ্ডলী (Moon Chart)" />
          </div>
        </div>
        <div className="card flex flex-col items-center">
          <h3 className="card-title self-start">{tr('চলিত চার্ট (Chalit / Bhava Chart)')}</h3>
          <div className="w-full max-w-[320px]">
            <NorthChart lagnaRashi={RASHI_EN.indexOf(m.lagna) + 1} planets={chalitPlanets} label="চলিত কুণ্ডলী (Chalit Chart)" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="card-title">{tr('চলিত তালিকা (Chalit Table)')}</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-left dark:border-slate-700">
                  <th className="py-1.5 pr-3">{tr('ভাব')}</th>
                  <th className="py-1.5 pr-3">{tr('ভাব মধ্য')}</th>
                  <th className="py-1.5">{tr('অবস্থিত গ্রহ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {Array.from({ length: 12 }, (_, i) => {
                  const houseNo = i + 1;
                  const mid = (lagnaDeg + i * 30) % 360;
                  const rIdx = Math.floor(mid / 30);
                  const pls = chalitPlanets.filter((x) => x.house === houseNo).map((x) => bn(x.name)).join(', ') || '—';
                  return (
                    <tr key={houseNo}>
                      <td className="py-1.5 pr-3 font-semibold">{tr(`${houseNo}ম ভাব`)}</td>
                      <td className="py-1.5 pr-3">{bn(RASHI_EN[rIdx])} {(mid % 30).toFixed(1)}°</td>
                      <td className="py-1.5">{pls}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <h3 className="card-title">{tr('গ্রহ স্থিতি ও গ্রহের দৃষ্টি / সাপ')}</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-left dark:border-slate-700">
                  <th className="py-1.5 pr-2">{tr('গ্রহ')}</th>
                  <th className="py-1.5 pr-2">{tr('রাশি ও ডিগ্রি')}</th>
                  <th className="py-1.5 pr-2">{tr('ভাব')}</th>
                  <th className="py-1.5">{tr('দৃষ্টি (ভাব)')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {life.planets.map((x) => (
                  <tr key={x.planet}>
                    <td className="py-1.5 pr-2 font-semibold">{bn(x.planet)}</td>
                    <td className="py-1.5 pr-2">{bn(x.sign)} {(x.fullDegree % 30).toFixed(2)}°</td>
                    <td className="py-1.5 pr-2">{tr(`${x.house}ম`)}</td>
                    <td className="py-1.5">{planetAspects(x.planet, x.house).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-2">
          <h3 className="card-title">{tr('কারকাংশ ও স্বাংশ (Karakamsha & Swamsha)')}</h3>
          <p className="text-sm"><strong>{tr('আত্মকারক গ্রহ:')}</strong> {bn(ak.planet)} ({(ak.fullDegree % 30).toFixed(2)}°)</p>
          <p className="text-sm"><strong>{tr('কারকাংশ / স্বাংশ রাশি (D-9):')}</strong> {bn(RASHI_EN[akD9Sign])}</p>
          <p className={`text-xs leading-relaxed ${MUTED}`}>
            {tr('জৈমিনি জ্যোতিষ অনুযায়ী আত্মকারক গ্রহের নবাংশ রাশিই কারকাংশ বা স্বাংশ। এটি জাতকের জীবনের গভীর আধ্যাত্মিক উদ্দেশ্য, কর্মের মূল ধারা ও ভাগ্যের দিকনির্দেশনা দেয়।')}
          </p>
        </div>
        <div className="card space-y-2">
          <h3 className="card-title">{tr('ঘাতক ও সুবিধাজনক (Ghatak & Favorable)')}</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-rose-50 p-2 dark:bg-rose-950/30">
              <div className="mb-1 font-bold text-rose-700 dark:text-rose-300">{tr('ঘাতক (সতর্কতা)')}</div>
              <div>{tr('ঘাতক রাশি:')} {tr(ghatak.rashi)}</div>
              <div>{tr('ঘাতক বার:')} {tr(ghatak.vara)}</div>
              <div>{tr('ঘাতক তিথি:')} {tr(ghatak.tithi)}</div>
              <div>{tr('ঘাতক নক্ষত্র:')} {tr(ghatak.nak)}</div>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/30">
              <div className="mb-1 font-bold text-emerald-700 dark:text-emerald-300">{tr('সুবিধাজনক (শুভ)')}</div>
              <div>{tr('শুভ দিক:')} {tr(isEvenMoon ? 'উত্তর ও পশ্চিম' : 'পূর্ব ও দক্ষিণ')}</div>
              <div>{tr('শুভ বর্ণ:')} {tr(isEvenMoon ? 'সাদা, সবুজ, নীল' : 'সোনালি, লাল, হলুদ')}</div>
              <div>{tr('শুভ রত্ন/ধাতু: লগ্নপতি ও যোগকারক অনুযায়ী')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
