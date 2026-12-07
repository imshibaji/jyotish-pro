import React, { useState } from 'react';
import { MUTED, RATING_TONE, STATUS_TONE, STRENGTH_TONE, TONE } from '../../utils/constants';
import { useI18n } from '../../context/I18nContext';
import { getJSON } from '../../api/client';

export function Chip({ children, tone = 'slate', className = '' }) {
  return <span className={`chip ${TONE[tone] || TONE.slate} ${className}`}>{children}</span>;
}

export function RatingChip({ rating, code }) {
  const { tr } = useI18n();
  return <Chip tone={RATING_TONE[code] || RATING_TONE[rating] || 'slate'}>{tr(rating)}</Chip>;
}

export function StatusChip({ status, code }) {
  const { tr } = useI18n();
  return <Chip tone={STATUS_TONE[code] || STATUS_TONE[status] || 'slate'}>{tr(status)}</Chip>;
}

export function StrengthChip({ strength, code }) {
  const { tr } = useI18n();
  return <Chip tone={STRENGTH_TONE[code] || STRENGTH_TONE[strength] || 'amber'}>{tr(strength)}</Chip>;
}

export function InfoRow({ label, value }) {
  const { tr } = useI18n();
  return (
    <div className="flex justify-between gap-3 border-b border-stone-100 py-1.5 text-sm last:border-0 dark:border-slate-800">
      <dt className={MUTED}>{tr(label)}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

export function BulletList({ items, className = '' }) {
  const { tr } = useI18n();
  if (!items || !items.length) return null;
  return (
    <ul className={`list-disc space-y-1 pl-5 text-sm leading-relaxed ${className}`}>
      {items.map((item, idx) => (
        <li key={idx}>{tr(item)}</li>
      ))}
    </ul>
  );
}

export function GoodBadBlock({ good, moderate, bad }) {
  const { tr } = useI18n();
  return (
    <>
      {good && good.length > 0 && (
        <div className="mt-2">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{tr('শুভ / ভালো ফল')}</div>
          <BulletList items={good} className="text-emerald-900 dark:text-emerald-100" />
        </div>
      )}
      {moderate && moderate.length > 0 && (
        <div className="mt-2">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400">{tr('মাঝারি / মিশ্র ফল')}</div>
          <BulletList items={moderate} className="text-amber-900 dark:text-amber-100" />
        </div>
      )}
      {bad && bad.length > 0 && (
        <div className="mt-2">
          <div className="text-xs font-bold text-rose-700 dark:text-rose-400">{tr('মন্দ / অশুভ ফল / সতর্কতা')}</div>
          <BulletList items={bad} className="text-rose-900 dark:text-rose-100" />
        </div>
      )}
    </>
  );
}

/**
 * Renders good (green), mixed/moderate (amber), and bad/challenging (red) KP topic tags
 * for a Dasha lord, with optional house-by-house detail breakdown.
 */
export function KpLordTopics({
  details,
  fallbackTags = [],
  topicLabelFn,
  filter = 'all',
  showDetails = false,
}) {
  const { tr } = useI18n();

  if (!details) {
    if (!fallbackTags.length) return null;
    return (
      <div className="mt-1 flex flex-wrap gap-1">
        {fallbackTags.map((tg) => (
          <Chip key={tg} tone="green" className="text-[11px]!">
            {topicLabelFn ? topicLabelFn(tg) : tg}
          </Chip>
        ))}
      </div>
    );
  }

  const good = filter === 'all' || filter === 'good' ? details.good || [] : [];
  const mixed = filter === 'all' || filter === 'mixed' ? details.mixed || [] : [];
  const bad = filter === 'all' || filter === 'bad' ? details.bad || [] : [];
  const totalShown = good.length + mixed.length + bad.length;

  if (totalShown === 0) {
    return (
      <div className={`mt-1 text-xs ${MUTED}`}>
        {filter === 'all' ? tr('কোনো বিষয়ে বিশেষ সূচক নেই') : tr('এই বিভাগে কোনো বিষয় নেই')}
      </div>
    );
  }

  const renderDetailRows = (items, toneLabel, textCls) =>
    items.map((it) => (
      <div key={it.topic} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
        <span className={`font-semibold ${textCls}`}>
          {topicLabelFn ? topicLabelFn(it.topic) : tr(it.label)} ({tr(toneLabel)}):
        </span>
        {it.fav.length > 0 && (
          <span className="text-emerald-700 dark:text-emerald-400">
            +{tr('অনুকূল ভাব')} [{it.fav.join(', ')}] ({it.sf})
          </span>
        )}
        {it.bad.length > 0 && (
          <span className="text-rose-700 dark:text-rose-400">
            −{tr('প্রতিকূল ভাব')} [{it.bad.join(', ')}] ({it.sd})
          </span>
        )}
      </div>
    ));

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {good.map((it) => (
          <Chip
            key={`g-${it.topic}`}
            tone="green"
            className="text-[11px]!"
          >
            ✓ {topicLabelFn ? topicLabelFn(it.topic) : tr(it.label)}
          </Chip>
        ))}
        {mixed.map((it) => (
          <Chip
            key={`m-${it.topic}`}
            tone="amber"
            className="text-[11px]!"
          >
            ≈ {topicLabelFn ? topicLabelFn(it.topic) : tr(it.label)}
          </Chip>
        ))}
        {bad.map((it) => (
          <Chip
            key={`b-${it.topic}`}
            tone="red"
            className="text-[11px]!"
          >
            ! {topicLabelFn ? topicLabelFn(it.topic) : tr(it.label)}
          </Chip>
        ))}
      </div>

      {showDetails && (
        <div className="space-y-0.5 rounded-lg border border-stone-200/80 bg-stone-50/80 p-2 dark:border-slate-700/80 dark:bg-slate-800/40">
          {renderDetailRows(good, 'ভালো', 'text-emerald-800 dark:text-emerald-300')}
          {renderDetailRows(mixed, 'মাঝারি', 'text-amber-800 dark:text-amber-300')}
          {renderDetailRows(bad, 'খারাপ/সতর্কতা', 'text-rose-800 dark:text-rose-300')}
        </div>
      )}
    </div>
  );
}

const CLASSIC_NEXT = {
  pratyantar: ['sookshma', 'সূক্ষ্ম দেখুন', 'প্রত্যন্তর দশা'],
  sookshma: ['prana', 'প্রাণ দেখুন', 'সূক্ষ্ম দশা'],
  prana: [null, '', 'প্রাণ দশা'],
};

/**
 * Shared recursive Dasha drill-down component for both Classic ('dasha') and KP ('kp/dasha')
 */
export function DashaDrillDown({
  endpoint = 'dasha',
  baseParams,
  level,
  from,
  to,
  path,
  label,
  topicLabelFn,
  isKp = false,
  kpPlanetDetails = null,
  kpFilter = 'all',
  kpShowDetails = false,
}) {
  const { tr, bn } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState(null);
  const [localDetails, setLocalDetails] = useState(null);
  const [error, setError] = useState('');

  const handleToggle = async () => {
    if (rows !== null) {
      setOpen((prev) => !prev);
      return;
    }
    setOpen(true);
    setLoading(true);
    setError('');
    try {
      const r = await getJSON(endpoint, { ...baseParams, level, from, to });
      if (!r.success) {
        setError(r.message || 'Error');
        return;
      }
      const depth = path.split('-').length + 1;
      const filtered = (r.periods || []).filter(
        (p) => p.path.startsWith(`${path}-`) && p.path.split('-').length === depth
      );
      if (r.planetDetails) setLocalDetails(r.planetDetails);
      setRows(filtered);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const [nextLevel, nextLabel, title] = CLASSIC_NEXT[level] || [null, '', ''];
  const effectiveDetails = kpPlanetDetails || localDetails;

  return (
    <>
      <button
        type="button"
        data-drill=""
        data-level={level}
        onClick={handleToggle}
        className="no-print btn-ghost ml-auto px-2 py-1 text-xs"
      >
        {tr(label)}
      </button>
      {open && (
        <div className="mt-2 w-full">
          {loading && <p className={`text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</p>}
          {error && <p className="text-xs text-rose-600">{tr(error)}</p>}
          {rows && (
            <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
              <div className="mb-1 text-xs font-bold">
                {path
                  .split('-')
                  .map((x) => bn(x))
                  .join(' › ')}{' '}
                → {tr(title)}
              </div>
              <div className="space-y-1">
                {rows.length === 0 ? (
                  <p className={`text-xs ${MUTED}`}>{tr('কিছু পাওয়া যায়নি।')}</p>
                ) : (
                  rows.map((p) => (
                    <div
                      key={p.path}
                      className="rounded-md border border-stone-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <b>{bn(p.lord)}</b>
                        {!isKp && p.rating && <RatingChip rating={p.rating} code={p.ratingCode} />}
                        <span className={`text-xs ${MUTED}`}>
                          {bn(p.from)} – {bn(p.to)}
                        </span>
                        {isKp && p.houses && (
                          <span className="text-xs">
                            {tr('ভাব')} {p.houses.join(', ')}
                          </span>
                        )}
                        {nextLevel && (
                          <DashaDrillDown
                            endpoint={endpoint}
                            baseParams={baseParams}
                            level={nextLevel}
                            from={p.fromISO}
                            to={p.toISO}
                            path={p.path}
                            label={nextLabel}
                            topicLabelFn={topicLabelFn}
                            isKp={isKp}
                            kpPlanetDetails={effectiveDetails}
                            kpFilter={kpFilter}
                            kpShowDetails={kpShowDetails}
                          />
                        )}
                      </div>
                      {!isKp && p.relation && <div className={`text-xs ${MUTED}`}>{tr(p.relation)}</div>}
                      {isKp && (
                        <KpLordTopics
                          details={effectiveDetails && effectiveDetails[p.lord]}
                          fallbackTags={p.tags}
                          topicLabelFn={topicLabelFn}
                          filter={kpFilter}
                          showDetails={kpShowDetails}
                        />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
