import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { BulletList, DashaDrillDown, RatingChip, StatusChip } from '../common/UiPrimitives';

function MiniTable({ rows }) {
  const { tr, bn } = useI18n();
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
          {rows.map((r, idx) => (
            <tr key={idx}>
              <td className="py-1 pr-3 font-semibold">
                {bn(r.lord)}
                {r.under && (
                  <span className={`text-[11px] font-normal ${MUTED}`}>
                    {' '}
                    ({bn(r.under)} {tr('প্রত্যন্তরে')})
                  </span>
                )}
              </td>
              <td className={`py-1 pr-3 text-xs ${MUTED}`}>
                {bn(r.from)} – {bn(r.to)}
              </td>
              <td className="py-1">
                <RatingChip rating={r.rating} code={r.ratingCode} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DashaTab() {
  const { life, params } = useApp();
  const { tr, bn } = useI18n();

  const cd = life.currentDasha;
  const levels = cd
    ? [
        ['মহাদশা', cd.mahadasha],
        ['অন্তর্দশা', cd.antardasha],
        ['প্রত্যন্তর', cd.pratyantardasha],
        ['সূক্ষ্ম', cd.sookshmadasha],
        ['প্রাণ', cd.pranadasha],
      ].filter(([, x]) => x)
    : [];

  return (
    <div>
      {cd && (
        <div className="card mb-4">
          <h3 className="card-title">{tr('এখন চলছে: মহা → অন্তর → প্রত্যন্তর → সূক্ষ্ম → প্রাণ')}</h3>
          <div className="flex flex-wrap items-stretch gap-2">
            {levels.map(([title, x]) => (
              <div key={title} className="min-w-[150px] flex-1 rounded-xl border border-stone-200 px-3 py-2 dark:border-slate-700">
                <div className={`text-xs ${MUTED}`}>{tr(title)}</div>
                <div className="text-lg font-bold">{bn(x.lord)}</div>
                <div className={`text-xs ${MUTED}`}>
                  {bn(x.from)}
                  <br />
                  {bn(x.to)}
                </div>
                <div className="mt-1">
                  <RatingChip rating={x.rating} code={x.ratingCode} />
                </div>
                {x.relation && <div className={`mt-1 text-xs leading-snug ${MUTED}`}>{tr(x.relation)}</div>}
              </div>
            ))}
          </div>

          {cd.upcomingPratyantar && cd.upcomingPratyantar.length > 0 && (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <h4 className="mb-1 text-sm font-bold">{tr('আগামী প্রত্যন্তর দশা')}</h4>
                <MiniTable rows={cd.upcomingPratyantar} />
              </div>
              {cd.upcomingSookshma && cd.upcomingSookshma.length > 0 && (
                <div>
                  <h4 className="mb-1 text-sm font-bold">{tr('আগামী সূক্ষ্ম দশা (সময় সহ)')}</h4>
                  <MiniTable rows={cd.upcomingSookshma} />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <h3 className="mb-2 text-base font-bold">{tr('জন্ম থেকে সব মহাদশা ও অন্তর্দশা (অতীত, চলমান ও ভবিষ্যৎ)')}</h3>
      {life.dashaTimeline.map((m) => {
        const isOngoingMaha = m.statusCode ? m.statusCode === 'ongoing' : m.status === 'চলমান';
        return (
          <details key={`${m.mahadasha}-${m.from}`} className="card mb-3" open={isOngoingMaha}>
            <summary className="flex cursor-pointer flex-wrap items-center gap-2">
              <span className="text-base font-bold">
                {bn(m.mahadasha)} {tr('মহাদশা')}
              </span>
              <StatusChip status={m.status} code={m.statusCode} />
              <RatingChip rating={m.rating} code={m.ratingCode} />
              <span className={`text-xs ${MUTED}`}>
                {bn(m.from)} – {bn(m.to)}
              </span>
            </summary>

            <div className="mt-3">
              <p className={`text-xs ${MUTED}`}>{m.themes.map(tr).join(' · ')}</p>
              <p className={`mt-1 text-xs ${MUTED}`}>
                {tr('কারণ:')} {m.reasons.map(tr).join('; ')}
              </p>

              <div className={`grid gap-x-6 ${m.good.length && m.bad.length ? 'md:grid-cols-2' : ''}`}>
                {m.good.length > 0 && (
                  <div>
                    <div className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">{tr('শুভ ফল')}</div>
                    <BulletList items={m.good} />
                  </div>
                )}
                {m.bad.length > 0 && (
                  <div>
                    <div className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-400">{tr('অশুভ ফল / সতর্কতা')}</div>
                    <BulletList items={m.bad} />
                  </div>
                )}
              </div>

              <h4 className="mb-2 mt-4 text-sm font-bold">{tr('অন্তর্দশাসমূহ')}</h4>
              <div className="space-y-2">
                {m.antardashas.map((a) => {
                  const isOngoingAntar = a.statusCode ? a.statusCode === 'ongoing' : a.status === 'চলমান';
                  const path = `${m.mahadasha}-${a.antardasha}`;
                  return (
                    <div
                      key={path}
                      className={`rounded-xl border p-3 ${
                        isOngoingAntar
                          ? 'border-saffron-500 ring-2 ring-saffron-200 dark:ring-saffron-700/40'
                          : 'border-stone-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">
                          {bn(a.antardasha)} {tr('অন্তর্দশা')}
                        </span>
                        <StatusChip status={a.status} code={a.statusCode} />
                        <RatingChip rating={a.rating} code={a.ratingCode} />
                        <span className={`text-xs ${MUTED}`}>
                          {bn(a.from)} – {bn(a.to)}
                        </span>
                        <DashaDrillDown
                          endpoint="dasha"
                          baseParams={params}
                          level="pratyantar"
                          from={a.fromISO}
                          to={a.toISO}
                          path={path}
                          label="প্রত্যন্তর দেখুন"
                        />
                      </div>
                      <p className={`mt-1 text-xs ${MUTED}`}>{tr(a.relation)}</p>
                      <div className={`grid gap-x-6 ${a.good.length && a.bad.length ? 'md:grid-cols-2' : ''}`}>
                        {a.good.length > 0 && (
                          <div>
                            <div className="mt-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">{tr('শুভ')}</div>
                            <BulletList items={a.good} className="text-emerald-900 dark:text-emerald-100" />
                          </div>
                        )}
                        {a.bad.length > 0 && (
                          <div>
                            <div className="mt-1 text-xs font-bold text-rose-700 dark:text-rose-400">{tr('অশুভ / সতর্কতা')}</div>
                            <BulletList items={a.bad} className="text-rose-900 dark:text-rose-100" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );
}
