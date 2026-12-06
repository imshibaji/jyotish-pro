import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, OUTLOOK_TONE } from '../../utils/constants';
import { BulletList, Chip, StatusChip } from '../common/UiPrimitives';

export default function TransitTab() {
  const { life, pred } = useApp();
  const { tr, bn } = useI18n();

  const T = life.transits;
  const P = pred.transit;

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="card overflow-x-auto xl:col-span-2">
        <h3 className="card-title">
          {bn(T.asOf)} {tr('তারিখের গ্রহ-গোচর')}
        </h3>
        <table className="min-w-full divide-y divide-stone-200 dark:divide-slate-700">
          <thead>
            <tr>
              <th className="th">{tr('গ্রহ')}</th>
              <th className="th">{tr('রাশি')}</th>
              <th className="th">{tr('ডিগ্রি')}</th>
              <th className="th">{tr('লগ্ন থেকে')}</th>
              <th className="th">{tr('চন্দ্র থেকে')}</th>
              <th className="th">{tr('গতি')}</th>
              <th className="th">{tr('ফল')}</th>
              <th className="th">{tr('জন্মের গ্রহের উপর')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
            {Object.entries(T.positions).map(([n, p]) => (
              <tr key={n}>
                <td className="td font-bold">{bn(n)}</td>
                <td className="td">{bn(p.rashi)}</td>
                <td className="td whitespace-nowrap">{p.degree}</td>
                <td className="td">{tr(`${p.houseFromLagna}ম`)}</td>
                <td className="td">{tr(`${p.houseFromMoon}ম`)}</td>
                <td className="td">
                  <Chip tone={p.motion === 'Retrograde' ? 'amber' : 'slate'}>
                    {tr(p.motion === 'Retrograde' ? 'বক্রী' : 'সরল')}
                  </Chip>
                </td>
                <td className="td">
                  <Chip tone={p.favorable ? 'green' : 'orange'}>
                    {tr(p.favorable ? 'অনুকূল' : 'মিশ্র/কঠিন')}
                  </Chip>
                </td>
                <td className="td text-xs">
                  {p.overNatalPlanets.length ? p.overNatalPlanets.map(bn).join(', ') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 className="card-title flex items-center gap-2">
          <span>{tr('বর্তমান গোচরের সার বিচার')}</span>
          <Chip tone={({ favorable: 'green', mixed: 'amber' }[P.overallCode] || 'orange')}>{tr(P.overall)}</Chip>
        </h3>
        <p className={`mb-2 text-xs ${MUTED}`}>
          {tr('শুভ গ্রহ')} {P.favorableCount}
        </p>
        <BulletList items={P.alerts} />
        <details className="mt-3 rounded-lg border border-stone-200 p-2 dark:border-slate-700">
          <summary className="cursor-pointer text-xs font-semibold">{tr('প্রতিটি গ্রহের গোচর-ফল')}</summary>
          <div className="mt-2 space-y-2">
            {P.details.map((d) => (
              <div key={d.planet} className="text-sm">
                <b>{bn(d.planet)}</b>{' '}
                <Chip tone={d.favorable ? 'green' : 'amber'}>{tr(d.favorable ? 'শুভ' : 'মিশ্র')}</Chip>
                <br />
                <span className={`text-xs leading-relaxed ${MUTED}`}>{tr(d.meaning)}</span>
              </div>
            ))}
          </div>
        </details>
      </div>

      <div className="card">
        <h3 className="card-title">{tr('সাড়ে সাতি ও ঢাইয়া (জীবনের সব সময়)')}</h3>
        {T.saturnPhases.length > 0 ? (
          <div className="space-y-2">
            {T.saturnPhases.map((s, idx) => (
              <div key={idx} className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{tr(s.phase)}</span>
                  <StatusChip status={s.status} code={s.statusCode} />
                  <span className={`text-xs ${MUTED}`}>
                    {bn(s.from)} – {bn(s.to)}
                  </span>
                </div>
                {s.parts && (
                  <div className={`mt-1 space-y-0.5 text-xs ${MUTED}`}>
                    {s.parts.map((p, pidx) => (
                      <div key={pidx}>
                        {tr(p.name)}: {bn(p.from)} – {bn(p.to)}
                      </div>
                    ))}
                    <div className="italic">{tr(s.note)}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className={`text-sm ${MUTED}`}>{tr('কোনো সময় পাওয়া যায়নি।')}</p>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">{tr('আগামী ৩ বছরে রাশি বদল (মাসের আনুমানিক সময়)')}</h3>
        {T.ingresses.length > 0 ? (
          <table className="min-w-full text-sm">
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {T.ingresses.map((i, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 pr-3 font-semibold">{bn(i.planet)}</td>
                  <td className="py-1.5 pr-3">{bn(i.to)}</td>
                  <td className={`py-1.5 pr-3 text-xs ${MUTED}`}>{bn(i.aroundMonth)}</td>
                  <td className={`py-1.5 text-xs ${MUTED}`}>
                    {tr('লগ্ন থেকে')} {tr(`${i.houseFromLagna}ম`)}, {tr('চন্দ্র থেকে')} {tr(`${i.houseFromMoon}ম`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={`text-sm ${MUTED}`}>{tr('এই সময়ে বড় কোনো রাশি বদল নেই।')}</p>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">{tr('আগামী ১২ মাসের পূর্বাভাস (বৃহস্পতি ও শনির গোচর)')}</h3>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {T.outlook12.map((o, idx) => (
            <div key={idx} className="rounded-lg border border-stone-200 p-2 text-center dark:border-slate-700">
              <div className="text-xs font-bold">{bn(o.month)}</div>
              <div className="mt-1">
                <Chip tone={OUTLOOK_TONE[o.overallCode] || OUTLOOK_TONE[o.overall] || 'amber'}>{tr(o.overall)}</Chip>
              </div>
              <div className={`mt-1 text-[11px] ${MUTED}`}>
                {tr('গুরু')} {o.guruFromMoon} · {tr('শনি')} {o.shaniFromMoon}
              </div>
            </div>
          ))}
        </div>
        <p className={`mt-2 text-xs ${MUTED}`}>{tr('সংখ্যাগুলো চন্দ্র থেকে ঘর।')}</p>
      </div>
    </div>
  );
}
