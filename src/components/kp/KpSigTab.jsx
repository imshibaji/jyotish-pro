import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { KpPanelGate, KpPromiseTable } from './KpShared';

export default function KpSigTab() {
  const { tr, bn } = useI18n();

  const renderLords = (arr) =>
    arr && arr.length ? arr.map(bn).join(', ') : <span className={MUTED}>—</span>;
  const renderLevel = (p, n) => (p.levels[n] || []).join(', ') || '—';

  return (
    <KpPanelGate>
      {(d) => {
        const S = d.significators;
        return (
          <div>
            <div className="card mb-4">
              <h3 className="card-title">{tr('সিগনিফিকেটর কী?')}</h3>
              <p className="text-sm leading-relaxed">
                {tr('কোনো ভাবের ফল দেয় এমন গ্রহ। KP-তে চার স্তরে দেখা হয়, শক্তি কমতে কমতে:')}
              </p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm">
                <li><b>A:</b> {tr('ওই ভাবে বসা গ্রহের নক্ষত্রে থাকা গ্রহ (সবচেয়ে শক্তিশালী)')}</li>
                <li><b>B:</b> {tr('ওই ভাবে বসা গ্রহ')}</li>
                <li><b>C:</b> {tr('ওই ভাবের অধিপতির নক্ষত্রে থাকা গ্রহ')}</li>
                <li><b>D:</b> {tr('ওই ভাবের অধিপতি')}</li>
              </ol>
              <p className={`mt-1 text-xs ${MUTED}`}>
                {tr('রাহু-কেতু নিজের রাশিপতি ও যুতি-গ্রহের এজেন্ট হিসেবে আলাদা কলামে দেখানো হয়েছে।')}
              </p>
            </div>

            <div className="card mb-4 overflow-x-auto">
              <h3 className="card-title">{tr('ভাব অনুযায়ী সিগনিফিকেটর')}</h3>
              <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
                <thead>
                  <tr>
                    <th className="th">{tr('ভাব')}</th>
                    <th className="th">{tr('A: ভাবে স্থিতের নক্ষত্রে')}</th>
                    <th className="th">{tr('B: ভাবে স্থিত')}</th>
                    <th className="th">{tr('C: ভাবপতির নক্ষত্রে')}</th>
                    <th className="th">{tr('D: ভাবপতি')}</th>
                    <th className="th">{tr('এজেন্ট')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                  {S.houses.map((x) => (
                    <tr key={x.house}>
                      <td className="td whitespace-nowrap font-bold">
                        {tr(`${x.house}ম`)}
                        <span className={`block text-[11px] font-normal ${MUTED}`}>{tr(x.theme)}</span>
                      </td>
                      <td className="td">{renderLords(x.A)}</td>
                      <td className="td">{renderLords(x.B)}</td>
                      <td className="td">{renderLords(x.C)}</td>
                      <td className="td">{renderLords(x.D)}</td>
                      <td className="td">{renderLords(x.agents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card mb-4 overflow-x-auto">
              <h3 className="card-title">{tr('গ্রহ অনুযায়ী সূচিত ভাব')}</h3>
              <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
                <thead>
                  <tr>
                    <th className="th">{tr('গ্রহ')}</th>
                    <th className="th">{tr('১ম: স্থিত গ্রহের নক্ষত্রে')}</th>
                    <th className="th">{tr('২য়: নিজে স্থিত')}</th>
                    <th className="th">{tr('৩য়: নক্ষত্রপতির ভাবপতিত্ব')}</th>
                    <th className="th">{tr('৪র্থ: নিজের ভাবপতিত্ব')}</th>
                    <th className="th">{tr('এজেন্ট')}</th>
                    <th className="th">{tr('সব ভাব (শক্তির ক্রমে)')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                  {S.planets.map((p) => (
                    <tr key={p.planet}>
                      <td className="td font-bold">{bn(p.planet)}</td>
                      <td className="td">{renderLevel(p, 1)}</td>
                      <td className="td">{renderLevel(p, 2)}</td>
                      <td className="td">{renderLevel(p, 3)}</td>
                      <td className="td">{renderLevel(p, 4)}</td>
                      <td className="td">{renderLevel(p, 5)}</td>
                      <td className="td font-semibold">{p.houses.map((x) => x.house).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card mb-4 overflow-x-auto">
              <h3 className="card-title">{tr('কাস্পের সাব-লর্ড (CSL) ও তাদের সূচিত ভাব')}</h3>
              <p className={`mb-2 text-xs ${MUTED}`}>
                {tr('KP-র মূল সূত্র: কাস্পের সাব-লর্ড যে ভাবগুলোর সূচক, ওই কাস্পের বিষয়ের ফল সেগুলোর মতো হবে।')}
              </p>
              <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
                <thead>
                  <tr>
                    <th className="th">{tr('কাস্প')}</th>
                    <th className="th">{tr('বিষয়')}</th>
                    <th className="th">{tr('সাব-লর্ড')}</th>
                    <th className="th">{tr('তার নক্ষত্রপতি')}</th>
                    <th className="th">{tr('সূচিত ভাব')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                  {d.cuspal.map((c) => (
                    <tr key={c.house}>
                      <td className="td font-bold">{c.house}</td>
                      <td className="td text-xs">{tr(c.theme)}</td>
                      <td className="td font-bold text-saffron-700 dark:text-saffron-400">{bn(c.subLord)}</td>
                      <td className="td">{bn(c.starLord)}</td>
                      <td className="td">{c.signifies.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card overflow-x-auto">
              <h3 className="card-title">{tr('হ্যাঁ/না সারণি: বিষয়ভিত্তিক প্রতিশ্রুতি')}</h3>
              <KpPromiseTable kp={d} />
            </div>
          </div>
        );
      }}
    </KpPanelGate>
  );
}
