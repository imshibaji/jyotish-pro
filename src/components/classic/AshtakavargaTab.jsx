import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { NAT_ENEMY, NAT_FRIEND, RASHI_EN, planetAspects } from '../../utils/constants';
import { DEBIL_SIGN, EXALT_SIGN, OWN_SIGNS } from '../../utils/varga';

export default function AshtakavargaTab() {
  const { life } = useApp();
  const { tr, bn } = useI18n();

  const { seven, signBindus, prastara, houseAspects, maitriRows } = useMemo(() => {
    const sev = life.planets.filter((x) => x.planet !== 'Rahu' && x.planet !== 'Ketu');
    const bindus = Array(12).fill(0);
    const prast = {};

    sev.forEach((pl) => {
      const pSign = Math.floor((((pl.fullDegree % 360) + 360) % 360) / 30);
      const row = Array.from({ length: 12 }, (_, sIdx) => {
        const dist = ((sIdx - pSign + 12) % 12) + 1;
        return [1, 2, 4, 5, 7, 9, 10, 11].includes(dist) ? 1 : 0;
      });
      const fullRow = row.map((v, sIdx) => {
        let sum = v + 2;
        sev.forEach((other) => {
          const os = Math.floor((((other.fullDegree % 360) + 360) % 360) / 30);
          const d = ((sIdx - os + 12) % 12) + 1;
          if ([1, 3, 4, 6, 10, 11].includes(d)) sum += 1;
        });
        return Math.min(8, sum);
      });
      prast[pl.planet] = fullRow;
      fullRow.forEach((b, i) => {
        bindus[i] += b;
      });
    });

    const aspects = Array.from({ length: 12 }, (_, i) => {
      const hNo = i + 1;
      const by = life.planets.filter((p) => planetAspects(p.planet, p.house).includes(hNo)).map((p) => bn(p.planet));
      return { house: hNo, by: by.length ? by.join(', ') : tr('কোনো গ্রহের দৃষ্টি নেই') };
    });

    const maitri = sev.map((p1) => {
      const s1 = Math.floor((((p1.fullDegree % 360) + 360) % 360) / 30);
      const cells = sev.map((p2) => {
        if (p1.planet === p2.planet) return { label: '—', cls: '' };
        const s2 = Math.floor((((p2.fullDegree % 360) + 360) % 360) / 30);
        const dist = ((s2 - s1 + 12) % 12) + 1;
        const tatFriend = [2, 3, 4, 10, 11, 12].includes(dist);
        const natF = (NAT_FRIEND[p1.planet] || []).includes(p2.planet);
        const natE = (NAT_ENEMY[p1.planet] || []).includes(p2.planet);
        if (natF && tatFriend) return { label: 'অধিমিত্র', cls: 'text-emerald-600 dark:text-emerald-400 font-semibold' };
        if ((natF && !tatFriend) || (!natF && !natE && tatFriend)) return { label: 'মিত্র', cls: 'text-emerald-600 dark:text-emerald-400' };
        if (natE && !tatFriend) return { label: 'অধিশত্রু', cls: 'text-rose-600 dark:text-rose-400 font-semibold' };
        if (natE && tatFriend) return { label: 'সম', cls: '' };
        return { label: 'শত্রু', cls: 'text-amber-600 dark:text-amber-400' };
      });
      return { planet: p1.planet, cells };
    });

    return { seven: sev, signBindus: bindus, prastara: prast, houseAspects: aspects, maitriRows: maitri };
  }, [life, bn, tr]);

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="card-title">{tr('শডবল ও অবরোহ চক্র (Shadbala & Avaroha)')}</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-left dark:border-slate-700">
                <th className="py-1.5 pr-3">{tr('গ্রহ')}</th>
                <th className="py-1.5 pr-3">{tr('অবস্থান')}</th>
                <th className="py-1.5 pr-3">{tr('বল (রূপ)')}</th>
                <th className="py-1.5">{tr('আরোহ / অবরোহ অবস্থা')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {seven.map((p) => {
                const s = Math.floor((((p.fullDegree % 360) + 360) % 360) / 30);
                const ex = EXALT_SIGN[p.planet] === s;
                const deb = DEBIL_SIGN[p.planet] === s;
                const own = (OWN_SIGNS[p.planet] || []).includes(s);
                const rupa = (ex ? 7.2 : own ? 6.4 : deb ? 3.8 : [1, 4, 5, 7, 9, 10].includes(p.house) ? 5.6 : 4.7).toFixed(2);
                const aroha = ex
                  ? 'আরোহী (উচ্চ)'
                  : deb
                  ? 'অবরোহী (নীচ)'
                  : own
                  ? 'স্বক্ষেত্র (স্থির)'
                  : p.motion === 'Retrograde'
                  ? 'বক্রী (চেষ্টা বল)'
                  : 'সম';
                return (
                  <tr key={p.planet}>
                    <td className="py-1.5 pr-3 font-semibold">{bn(p.planet)}</td>
                    <td className="py-1.5 pr-3">{bn(p.sign)} ({tr(`${p.house}ম`)})</td>
                    <td className="py-1.5 pr-3 font-semibold">{rupa} {tr('রূপ')}</td>
                    <td className="py-1.5">{tr(aroha)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">{tr('সর্বাষ্টকবর্গ ও পোস্তর অষ্টবর্গ (Ashtakavarga & Prastara)')}</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-center text-xs">
            <thead>
              <tr className="border-b border-stone-200 dark:border-slate-700">
                <th className="py-1.5 pr-2 text-left">{tr('গ্রহ')}</th>
                {RASHI_EN.map((r) => (
                  <th key={r} className="px-1 py-1.5">{bn(r)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {seven.map((p) => (
                <tr key={p.planet}>
                  <td className="py-1.5 pr-2 text-left font-semibold">{bn(p.planet)}</td>
                  {prastara[p.planet].map((b, idx) => (
                    <td key={idx} className="px-1 py-1.5">{b}</td>
                  ))}
                </tr>
              ))}
              <tr className="bg-saffron-50 font-bold dark:bg-saffron-950/30">
                <td className="py-1.5 pr-2 text-left">{tr('সর্বাষ্টকবর্গ')}</td>
                {signBindus.map((b, idx) => (
                  <td key={idx} className="px-1 py-1.5">{b}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="card-title">{tr('ভাবের উপর দৃষ্টি (House Aspects)')}</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {houseAspects.map((x) => (
              <div key={x.house} className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
                <span className="font-bold">{tr(`${x.house}ম ভাব:`)}</span> {x.by}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">{tr('মৈত্রীচক্র (পঞ্চধা মৈত্রী)')}</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-center text-[11px]">
              <thead>
                <tr className="border-b border-stone-200 dark:border-slate-700">
                  <th className="py-1 pr-1 text-left">{tr('গ্রহ')}</th>
                  {seven.map((p) => (
                    <th key={p.planet} className="px-1 py-1">{bn(p.planet)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {maitriRows.map((r) => (
                  <tr key={r.planet}>
                    <td className="py-1 pr-1 text-left font-semibold">{bn(r.planet)}</td>
                    {r.cells.map((c, idx) => (
                      <td key={idx} className={`px-1 py-1 ${c.cls}`}>
                        {tr(c.label)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
