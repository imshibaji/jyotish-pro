import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { formatExactAge } from '../../utils/age';
import { Chip, InfoRow } from '../common/UiPrimitives';
import { KpChartSvg, KpCuspTable, KpPanelGate, KpPlanetTable } from './KpShared';

export default function KpChartTab() {
  const { tr, bn } = useI18n();
  const [kpChartMode, setKpChartMode] = useState('natal');

  return (
    <KpPanelGate>
      {(d) => {
        const m = d.meta;
        const loc = m.location || {};
        const c1 = d.cusps[0];
        return (
          <div>
            <div className="grid gap-4 xl:grid-cols-[minmax(340px,520px)_minmax(0,1fr)]">
              <div className="card">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="card-title mb-0!">{tr('KP ভাব-চলিত চার্ট (নর্থ ইন্ডিয়ান)')}</h3>
                  <div className="no-print flex gap-1">
                    <button
                      type="button"
                      data-kp-chart="natal"
                      onClick={() => setKpChartMode('natal')}
                      className={`tab px-3 py-1 text-xs ${kpChartMode === 'natal' ? 'tab-active' : ''}`}
                    >
                      {tr('জন্ম কুণ্ডলী')}
                    </button>
                    <button
                      type="button"
                      data-kp-chart="transit"
                      onClick={() => setKpChartMode('transit')}
                      className={`tab px-3 py-1 text-xs ${kpChartMode === 'transit' ? 'tab-active' : ''}`}
                    >
                      {tr('বর্তমান গোচর')}
                    </button>
                  </div>
                </div>
                <div className="mx-auto max-w-[500px]">
                  <KpChartSvg
                    data={d}
                    mode={kpChartMode}
                    label={
                      kpChartMode === 'transit'
                        ? 'বর্তমান গোচর, KP ভাব-চলিত চার্ট'
                        : 'KP ভাব-চলিত চার্ট, নর্থ ইন্ডিয়ান'
                    }
                  />
                </div>
                <p className={`mt-2 text-center text-xs leading-relaxed ${MUTED}`}>
                  {kpChartMode === 'transit'
                    ? tr('বর্তমান গোচরের গ্রহসমূহ আপনার KP জন্ম-কুণ্ডলীর প্লাসিডাস কাস্প অনুযায়ী ভাবে বসানো')
                    : tr('ঘরের ছোট সংখ্যা ওই ঘরের কাস্পের রাশির নম্বর। KP-তে প্লাসিডাস কাস্প ধরা হয়, তাই কোনো রাশি বাদ পড়তে বা পুনরাবৃত্ত হতে পারে। গ্রহ বসে আছে কাস্প অনুযায়ী ভাবে।')}
                </p>
                <div className={`mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs ${MUTED}`}>
                  <span><b className="text-emerald-700 dark:text-emerald-400">{tr('সবুজ')}</b> {tr('শুভগ্রহ')}</span>
                  <span><b className="text-rose-700 dark:text-rose-400">{tr('লাল')}</b> {tr('পাপগ্রহ')}</span>
                  <span><b className="text-saffron-700 dark:text-saffron-400">{bn('Lagna').slice(0, 1)}</b> {tr('লগ্ন (১ম কাস্প)')}</span>
                  <span><b>{tr('(ব)')}</b> {tr('বক্রী')}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="card">
                  <h3 className="card-title">{tr('KP গণনার তথ্য')}</h3>
                  <dl>
                    <InfoRow label="জন্ম (স্থানীয় সময়)" value={m.birthLocal} />
                    {formatExactAge(m.birthLocal, tr) && <InfoRow label="বর্তমান বয়স" value={formatExactAge(m.birthLocal, tr)} />}
                    <InfoRow label="স্থান" value={bn([loc.name, loc.state, loc.country].filter(Boolean).join(', '))} />
                    <InfoRow label="অয়নাংশ" value={`${m.ayanamsa.label} · ${m.ayanamsa.value}°`} />
                    <InfoRow label="রাহু-কেতু" value={m.node === 'true' ? tr('True (প্রকৃত)') : tr('Mean (গড়)')} />
                    <InfoRow label="ভাব পদ্ধতি" value={m.houseSystem} />
                    <InfoRow label="লগ্ন (১ম কাস্প)" value={`${bn(c1.rashi)} ${c1.degree}`} />
                    <InfoRow label="লগ্নের নক্ষত্রপতি / সাব" value={`${bn(c1.starLord)} / ${bn(c1.subLord)}`} />
                    <InfoRow
                      label="জন্মনক্ষত্র (দশার ভিত্তি)"
                      value={`${bn(m.moon.nakshatra)} (${tr('পাদ')} ${m.moon.pada}), ${tr('নক্ষত্রপতি')} ${bn(m.moon.starLord)}`}
                    />
                  </dl>
                </div>

                <div className="card">
                  <h3 className="card-title">{tr('KP কীভাবে পড়তে হয়')}</h3>
                  <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                    <li>{tr('প্রতিটি কাস্প ও গ্রহের নক্ষত্রপতি আর সাব-লর্ড দেখা হয়। সাব-লর্ডই ফলের হ্যাঁ/না ঠিক করে।')}</li>
                    <li>{tr('যে ঘটনার প্রশ্ন, তার কাস্পের সাব-লর্ড কোন কোন ভাবের সূচক, সেটা দেখে প্রতিশ্রুতি বিচার হয় (পরের ট্যাবে)।')}</li>
                    <li>{tr('সময় ঠিক হয় বিংশোত্তরী দশা-অন্তর-প্রত্যন্তর আর বৃহস্পতি-শনির গোচর মিলিয়ে।')}</li>
                    <li>
                      <b>{tr('নিখুঁততা:')}</b>{' '}
                      {tr('KP-তে সাব-বিভাগ খুব সংকীর্ণ (মিনিট-সেকেন্ডের), তাই জন্মসময়ের কয়েক মিনিট বা জন্মস্থানের কয়েক কিলোমিটারের ফারাকেও সাব-লর্ড বদলাতে পারে। জায়গা "খুঁজুন" বোতামে বেছে নিন বা সঠিক অক্ষাংশ-দ্রাঘিমাংশ দিন।')}
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="card mt-4">
              <h3 className="card-title">{tr('কাস্প টেবিল (১২ ভাব)')}</h3>
              <KpCuspTable rows={d.cusps} />
            </div>

            <div className="card mt-4">
              <h3 className="card-title">{tr('গ্রহ টেবিল')}</h3>
              <KpPlanetTable rows={d.planets} />
            </div>

            <div className="card mt-4">
              <h3 className="card-title">{tr('বর্তমান গোচর (KP নক্ষত্রপতি ও সাব-লর্ড সহ)')}</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
                  <thead>
                    <tr>
                      <th className="th">{tr('গ্রহ')}</th>
                      <th className="th">{tr('ডিগ্রি')}</th>
                      <th className="th">{tr('রাশি')}</th>
                      <th className="th">{tr('জন্মের কোন ভাবে')}</th>
                      <th className="th">{tr('নক্ষত্রপতি')}</th>
                      <th className="th">{tr('সাব')}</th>
                      <th className="th">{tr('গতি')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                    {d.transit.map((p) => (
                      <tr key={p.planet}>
                        <td className="td font-bold">{bn(p.planet)}</td>
                        <td className="td whitespace-nowrap">{p.degree}</td>
                        <td className="td">{bn(p.rashi)}</td>
                        <td className="td">{tr(`${p.houseInBirthChart}ম`)}</td>
                        <td className="td">{bn(p.starLord)}</td>
                        <td className="td">{bn(p.subLord)}</td>
                        <td className="td">
                          <Chip tone={p.motion === 'Retrograde' ? 'amber' : 'slate'}>
                            {tr(p.motion === 'Retrograde' ? 'বক্রী' : 'সরল')}
                          </Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }}
    </KpPanelGate>
  );
}
