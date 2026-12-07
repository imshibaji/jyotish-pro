import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, STRENGTH_TONE } from '../../utils/constants';
import { BulletList, Chip, GoodBadBlock } from '../common/UiPrimitives';

export default function HousesTab() {
  const { life } = useApp();
  const { tr, bn } = useI18n();

  return (
    <div>
      <p className={`mb-3 text-sm ${MUTED}`}>
        {tr('প্রতিটি ভাবের অধিপতি, বসে থাকা গ্রহ ও দৃষ্টি দেখে এই চার্টে কোন ফল প্রযোজ্য তা দেখানো হয়েছে। নিচে "সাধারণ শুভ ও অশুভ ফল" খুললে ভাবটির সম্ভাব্য সব ফল দেখা যাবে।')}
      </p>
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {life.houses.map((x) => (
          <article key={x.house} className="card">
            <div className="mb-1 flex items-start justify-between gap-2">
              <h3 className="text-base font-bold">
                {tr(`${x.house}ম ভাব`)} <span className={`font-normal ${MUTED}`}>· {tr(x.theme)}</span>
              </h3>
              <Chip tone={STRENGTH_TONE[x.strengthCode] || STRENGTH_TONE[x.strength] || 'slate'}>
                {tr(x.strength)}
              </Chip>
            </div>
            <p className={`text-xs ${MUTED}`}>
              {tr('রাশি')} {bn(x.sign)} · {tr('অধিপতি')} {bn(x.lord)} ({tr(`${x.lordIn}ম ভাবে`)})
              {x.occupants.length ? ` · ${tr('গ্রহ:')} ${x.occupants.map(bn).join(', ')}` : ` · ${tr('কোনো গ্রহ নেই')}`}
              {x.aspectedBy.length ? ` · ${tr('দৃষ্টি:')} ${x.aspectedBy.map(bn).join(', ')}` : ''}
            </p>
            {x.note && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{tr(x.note)}</p>}
            <div className={`mt-2 text-xs font-bold ${MUTED}`}>{tr('এই চার্টে')}</div>
            <GoodBadBlock good={x.inThisChart.good} moderate={x.inThisChart.moderate} bad={x.inThisChart.bad} />

            <details className="mt-3 rounded-lg border border-stone-200 p-2 dark:border-slate-700">
              <summary className="cursor-pointer text-xs font-semibold">{tr('কেন এমন (বিচারের কারণ)')}</summary>
              <BulletList items={x.notes} className="mt-1" />
            </details>

            <details className="mt-2 rounded-lg border border-stone-200 p-2 dark:border-slate-700">
              <summary className="cursor-pointer text-xs font-semibold">
                {tr('সাধারণ শুভ ও অশুভ ফল (ভাবটি শক্তিশালী বা দুর্বল হলে)')}
              </summary>
              <GoodBadBlock good={x.ifGood} moderate={x.ifModerate} bad={x.ifBad} />
            </details>
          </article>
        ))}
      </div>
    </div>
  );
}
