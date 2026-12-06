import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { DashaDrillDown, KpLordTopics, StatusChip } from '../common/UiPrimitives';
import { KpPanelGate } from './KpShared';

const FILTERS = [
  { id: 'all', label: 'সব (ভালো + মাঝারি + খারাপ)' },
  { id: 'good', label: 'ভালো (অনুকূল)' },
  { id: 'mixed', label: 'মাঝারি (মিশ্র)' },
  { id: 'bad', label: 'খারাপ (প্রতিকূল)' },
];

export default function KpDashaTab() {
  const { params, kpSettings } = useApp();
  const { tr, bn } = useI18n();
  const [filter, setFilter] = useState('all');
  const [showDetails, setShowDetails] = useState(false);

  return (
    <KpPanelGate>
      {(d) => {
        const topicLabel = (key) => {
          const found = d.meta.topics.find((t) => t.key === key);
          return tr((found && found.label) || key);
        };
        const pDetails = d.planetDetails || {};

        const cur = d.dasha.current;
        const levels = cur
          ? [
              ['মহাদশা', cur.mahadasha],
              ['অন্তর্দশা', cur.antardasha],
              ['প্রত্যন্তর', cur.pratyantardasha],
              ['সূক্ষ্ম', cur.sookshmadasha],
              ['প্রাণ', cur.pranadasha],
            ].filter(([, x]) => x)
          : [];

        const kpBaseParams = { ...params, ...kpSettings };

        return (
          <div>
            {/* Filter & Detail Controls */}
            <div className="card no-print mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`tab px-2.5 py-1 text-xs ${filter === f.id ? 'tab-active' : ''}`}
                  >
                    {tr(f.label)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className={`btn-ghost px-3 py-1 text-xs ${showDetails ? 'border-saffron-500 text-saffron-700 dark:text-saffron-400' : ''}`}
              >
                {showDetails ? tr('বিস্তারিত লুকান') : tr('বিস্তারিত দেখুন (ভাব ও স্কোর)')}
              </button>
            </div>

            {cur && (
              <div className="card mb-4">
                <h3 className="card-title">{tr('এখন চলছে (সূচিত ভাব ও সহায়ক বিষয় সহ)')}</h3>
                <div className="flex flex-wrap items-stretch gap-2">
                  {levels.map(([title, x]) => (
                    <div key={title} className="min-w-[170px] flex-1 rounded-xl border border-stone-200 px-3 py-2 dark:border-slate-700">
                      <div className={`text-xs ${MUTED}`}>{tr(title)}</div>
                      <div className="text-lg font-bold">{bn(x.lord)}</div>
                      <div className={`text-xs ${MUTED}`}>
                        {bn(x.from)}
                        <br />
                        {bn(x.to)}
                      </div>
                      <div className="mt-1 text-xs">
                        {tr('ভাব:')} {x.houses.join(', ')}
                      </div>
                      <KpLordTopics
                        details={pDetails[x.lord]}
                        fallbackTags={x.tags}
                        topicLabelFn={topicLabel}
                        filter={filter}
                        showDetails={showDetails}
                      />
                    </div>
                  ))}
                </div>

                {cur.upcomingPratyantar && cur.upcomingPratyantar.length > 0 && (
                  <>
                    <h4 className="mb-1 mt-4 text-sm font-bold">{tr('আগামী প্রত্যন্তর দশা')}</h4>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                          {cur.upcomingPratyantar.map((r, idx) => (
                            <tr key={idx}>
                              <td className="py-1.5 pr-3 align-top font-semibold">{bn(r.lord)}</td>
                              <td className={`py-1.5 pr-3 align-top text-xs whitespace-nowrap ${MUTED}`}>
                                {bn(r.from)} – {bn(r.to)}
                              </td>
                              <td className="py-1.5 pr-3 align-top text-xs whitespace-nowrap">
                                {tr('ভাব')} {r.houses.join(', ')}
                              </td>
                              <td className="py-1.5">
                                <KpLordTopics
                                  details={pDetails[r.lord]}
                                  fallbackTags={r.tags}
                                  topicLabelFn={topicLabel}
                                  filter={filter}
                                  showDetails={showDetails}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            <h3 className="mb-2 text-base font-bold">{tr('জন্ম থেকে সব মহাদশা ও অন্তর্দশা (KP সূচিত ভাব সহ)')}</h3>
            <p className={`mb-3 text-xs ${MUTED}`}>
              {tr('সবুজ = ভালো (অনুকূল), হলুদ = মাঝারি (মিশ্র), লাল = খারাপ/সতর্কতা (প্রতিকূল)। বিস্তারিত বোতামে চাপলে প্রতিটি বিষয়ের অনুকূল ও প্রতিকূল ভাব দেখা যাবে। প্রত্যন্তর → সূক্ষ্ম → প্রাণ পর্যন্ত খোলা যায়।')}
            </p>

            {d.dasha.timeline.map((m) => {
              const isOngoing = m.statusCode ? m.statusCode === 'ongoing' : m.status === 'চলমান';
              return (
                <details key={`${m.mahadasha}-${m.from}`} className="card mb-3" open={isOngoing}>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                    <span className="text-base font-bold">
                      {bn(m.mahadasha)} {tr('মহাদশা')}
                    </span>
                    <StatusChip status={m.status} code={m.statusCode} />
                    <span className={`text-xs ${MUTED}`}>
                      {bn(m.from)} – {bn(m.to)}
                    </span>
                    <span className="text-xs">
                      {tr('ভাব')} {m.houses.join(', ')}
                    </span>
                  </summary>
                  <div className="mt-2">
                    <KpLordTopics
                      details={pDetails[m.mahadasha]}
                      fallbackTags={m.tags}
                      topicLabelFn={topicLabel}
                      filter={filter}
                      showDetails={showDetails}
                    />
                  </div>
                  <div className="mt-3 space-y-2">
                    {m.antardashas.map((a) => {
                      const isOngAntar = a.statusCode ? a.statusCode === 'ongoing' : a.status === 'চলমান';
                      const path = `${m.mahadasha}-${a.antardasha}`;
                      return (
                        <div
                          key={path}
                          className={`rounded-xl border p-3 ${
                            isOngAntar
                              ? 'border-saffron-500 ring-2 ring-saffron-200 dark:ring-saffron-700/40'
                              : 'border-stone-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">
                              {bn(a.antardasha)} {tr('অন্তর্দশা')}
                            </span>
                            <StatusChip status={a.status} code={a.statusCode} />
                            <span className={`text-xs ${MUTED}`}>
                              {bn(a.from)} – {bn(a.to)}
                            </span>
                            <span className="text-xs">
                              {tr('ভাব')} {a.houses.join(', ')}
                            </span>
                            <DashaDrillDown
                              endpoint="kp/dasha"
                              baseParams={kpBaseParams}
                              level="pratyantar"
                              from={a.fromISO}
                              to={a.toISO}
                              path={path}
                              label="প্রত্যন্তর দেখুন"
                              topicLabelFn={topicLabel}
                              isKp
                              kpPlanetDetails={pDetails}
                              kpFilter={filter}
                              kpShowDetails={showDetails}
                            />
                          </div>
                          <KpLordTopics
                            details={pDetails[a.antardasha]}
                            fallbackTags={a.tags}
                            topicLabelFn={topicLabel}
                            filter={filter}
                            showDetails={showDetails}
                          />
                        </div>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        );
      }}
    </KpPanelGate>
  );
}
