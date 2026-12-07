import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, TOPIC_TITLE } from '../../utils/constants';
import { BulletList, Chip } from '../common/UiPrimitives';
import NearTermTimingBlock from '../common/NearTermTimingBlock';

function WindowCard({ w }) {
  const { tr, bn } = useI18n();
  const isStrong = w.strengthCode ? w.strengthCode === 'strong' : w.strength === 'প্রবল';

  return (
    <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold">
          {bn(w.from)} → {bn(w.to)}
        </span>
        <Chip tone={isStrong ? 'green' : 'amber'}>{tr(w.strength)}</Chip>
        {w.ongoing && <Chip tone="indigo">{tr('চলমান')}</Chip>}
        <span className={`text-xs ${MUTED}`}>
          {w.months} {tr('মাস')} · {bn(w.dasha)}
        </span>
      </div>
      <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>{tr(w.why)}</p>
      {(w.bestSubPeriods || []).map((s, idx) => (
        <div key={idx} className={`text-xs leading-relaxed ${MUTED}`}>
          {tr('প্রত্যন্তর')} <b>{bn(s.pratyantar.lord)}</b>: {bn(s.pratyantar.from)} – {bn(s.pratyantar.to)}
          {s.sookshma && s.sookshma.length > 0 && (
            <>
              {' '}
              · {tr('সূক্ষ্ম:')}{' '}
              {s.sookshma.map((k) => `${bn(k.lord)} (${bn(k.from)} – ${bn(k.to)})`).join(', ')}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

function WindowsBlock({ title, arr, titleCls }) {
  const { tr } = useI18n();
  if (!arr || !arr.length) return null;
  return (
    <div className="mt-4">
      <h4 className={`mb-2 text-sm font-bold ${titleCls}`}>{tr(title)}</h4>
      <div className="space-y-2">
        {arr.map((w, idx) => (
          <WindowCard key={idx} w={w} />
        ))}
      </div>
    </div>
  );
}

function RemediesBlock({ r }) {
  const { tr, bn } = useI18n();
  if (!r) return null;
  return (
    <details className="mt-4 rounded-xl border border-stone-200 p-3 dark:border-slate-700">
      <summary className="cursor-pointer text-sm font-bold">{tr('সমাধানের উপায়')}</summary>
      {r.practical && r.practical.length > 0 && (
        <>
          <div className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {tr('বাস্তব পদক্ষেপ')}
          </div>
          <BulletList items={r.practical} />
        </>
      )}
      {r.traditional && r.traditional.length > 0 && (
        <>
          <div className="mt-3 text-xs font-bold">{tr('ঐতিহ্যগত উপায়')}</div>
          <div className="mt-1 grid gap-2 md:grid-cols-2">
            {r.traditional.map((t, idx) => (
              <div key={idx} className="rounded-lg border border-stone-200 p-2 text-sm dark:border-slate-700">
                <div className="font-semibold">
                  {bn(t.planet)} <span className={`text-xs font-normal ${MUTED}`}>— {tr(t.reason)}</span>
                </div>
                <div className="text-xs leading-relaxed">
                  {tr('মন্ত্র:')} {t.mantra}
                  <br />
                  {tr('দান:')} {tr(t.daan)}
                  <br />
                  {tr('অভ্যাস:')} {tr(t.habit)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <p className={`mt-3 text-xs leading-relaxed ${MUTED}`}>{tr(r.note)}</p>
    </details>
  );
}

export function TopicCard({ a, open, onToggle }) {
  const { tr, bn } = useI18n();

  const getTeaser = () => {
    const w = a.futureWindows && a.futureWindows[0];
    if (w) return `${tr(a.windowsLabel || 'সম্ভাব্য সময়')}: ${bn(w.from)} → ${bn(w.to)} (${tr(w.strength)})`;
    const p = a.pastWindows && a.pastWindows[0];
    if (p) return `${tr('অতীতে সম্ভাব্য সময়:')} ${bn(p.from)} → ${bn(p.to)}`;
    return tr((a.indication && a.indication[0]) || '');
  };

  return (
    <details
      className="card mb-3"
      open={open}
      onToggle={onToggle ? (e) => onToggle(e.currentTarget.open) : undefined}
    >
      <summary className="cursor-pointer">
        <span className="text-base font-bold">{tr(TOPIC_TITLE[a.topic] || a.topic)}</span>
        <span className={`ml-2 text-xs ${MUTED}`}>{getTeaser()}</span>
      </summary>
      <div className="mt-3">
        <BulletList items={a.indication} />

        {a.verification && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm dark:border-indigo-800 dark:bg-indigo-950/40">
            <b>
              {tr('বিয়ের তারিখ যাচাই')} ({bn(a.verification.date)}):
            </b>{' '}
            {bn(a.verification.dashaThen)} → {tr(a.verification.verdict)}
          </div>
        )}

        {a.note && (
          <div className="mt-3 rounded-lg bg-amber-50 p-2 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {tr(a.note)}
          </div>
        )}
        {a.futureNote && (
          <div className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {tr(a.futureNote)}
          </div>
        )}

        <NearTermTimingBlock nearTerm={a.nearTerm} />

        <WindowsBlock
          title={a.windowsLabel || 'সম্ভাব্য সময়'}
          arr={a.futureWindows}
          titleCls="text-emerald-700 dark:text-emerald-400"
        />
        <WindowsBlock
          title="অতীতে এই বিষয়ে সম্ভাব্য সময় (নিজের জীবনের সাথে মিলিয়ে দেখুন)"
          arr={a.pastWindows}
          titleCls="text-stone-600 dark:text-slate-300"
        />
        <WindowsBlock
          title={a.reliefLabel}
          arr={a.reliefFuture}
          titleCls="text-emerald-700 dark:text-emerald-400"
        />
        <WindowsBlock
          title={a.reliefLabel ? 'অতীতে স্বস্তির সময়' : ''}
          arr={a.reliefPast}
          titleCls="text-stone-600 dark:text-slate-300"
        />
        <WindowsBlock
          title={a.stressLabel}
          arr={a.stressFuture}
          titleCls="text-rose-700 dark:text-rose-400"
        />
        <WindowsBlock
          title={a.stressLabel ? 'অতীতে চাপের সময়' : ''}
          arr={a.stressPast}
          titleCls="text-stone-600 dark:text-slate-300"
        />
        <RemediesBlock r={a.remedies} />
      </div>
    </details>
  );
}

export default function PredictTab() {
  const { ask, life, pred } = useApp();
  const { tr, bn } = useI18n();
  const [openMap, setOpenMap] = useState(() => ({ 0: true }));

  const setAllOpen = (val) => {
    const next = {};
    ask.answers.forEach((_, idx) => {
      next[idx] = val;
    });
    setOpenMap(next);
  };

  return (
    <div>
      <div className="card mb-4">
        <h3 className="card-title">{tr('সম্পূর্ণ ভবিষ্যৎফল: এক নজরে')}</h3>
        <BulletList items={life.summary} />
        <h4 className="mb-1 mt-4 text-sm font-bold">{tr('দশা ও গোচরের বর্তমান বিচার')}</h4>
        <BulletList items={pred.summary} />
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-base font-bold">{tr('জীবনের ক্ষেত্র অনুযায়ী ফল ও সময়')}</h3>
        <div className="no-print flex gap-1">
          <button type="button" onClick={() => setAllOpen(true)} className="btn-ghost px-2 py-1 text-xs">
            {tr('সব খুলুন')}
          </button>
          <button type="button" onClick={() => setAllOpen(false)} className="btn-ghost px-2 py-1 text-xs">
            {tr('সব বন্ধ করুন')}
          </button>
        </div>
      </div>

      <div id="topics">
        {ask.answers.map((a, idx) => (
          <TopicCard
            key={a.topic}
            a={a}
            open={Boolean(openMap[idx])}
            onToggle={(isOpen) => setOpenMap((prev) => ({ ...prev, [idx]: isOpen }))}
          />
        ))}
      </div>

      {ask.pastEvents && ask.pastEvents.length > 0 && (
        <div className="card mt-4">
          <h3 className="card-title">{tr('অতীতে ঘটে থাকতে পারে এমন ঘটনার সময়')}</h3>
          <p className={`mb-3 text-xs ${MUTED}`}>
            {tr('দশা ও গোচর মিলিয়ে বের করা সম্ভাব্য সময়। নিজের জীবনের ঘটনার সাথে মিলিয়ে দেখুন, সব জানালায় ঘটনা না-ও ঘটে থাকতে পারে।')}
          </p>
          <div className="grid gap-3 lg:grid-cols-2">
            {ask.pastEvents.map((e, idx) => (
              <div key={idx} className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                <div className="mb-1 text-sm font-bold">{tr(e.label)}</div>
                <div className="space-y-1">
                  {e.windows.map((w, widx) => {
                    const isStrong = w.strengthCode ? w.strengthCode === 'strong' : w.strength === 'প্রবল';
                    return (
                      <div key={widx} className="text-sm">
                        <Chip tone={isStrong ? 'green' : 'amber'}>{tr(w.strength)}</Chip>{' '}
                        <b>
                          {bn(w.from)} → {bn(w.to)}
                        </b>{' '}
                        <span className={`text-xs ${MUTED}`}>{bn(w.dasha)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
