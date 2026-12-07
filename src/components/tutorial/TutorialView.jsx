import React, { useState, useMemo, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { TUTORIAL_MODULES } from '../../data/tutorials';
import { MUTED } from '../../utils/constants';

const PROGRESS_KEY = 'jyotish.tutorialProgress.v1';

function loadCompleted() {
  try {
    const arr = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function TutorialView({ onExit }) {
  const { lang, tr } = useI18n();
  const l = lang === 'bn' || lang === 'hi' ? lang : 'en';

  const [query, setQuery] = useState('');
  const [completed, setCompleted] = useState(loadCompleted);

  const flatLessons = useMemo(() => {
    const out = [];
    for (const mod of TUTORIAL_MODULES) {
      for (const les of mod.lessons) {
        out.push({ ...les, moduleId: mod.id, moduleTitle: mod.title });
      }
    }
    return out;
  }, []);

  const [activeId, setActiveId] = useState(() => flatLessons[0]?.id || '');

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(completed));
    } catch {}
  }, [completed]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TUTORIAL_MODULES;
    return TUTORIAL_MODULES.map((mod) => ({
      ...mod,
      lessons: mod.lessons.filter((les) => {
        const title = (les.title[l] || les.title.en).toLowerCase();
        const summary = (les.summary[l] || les.summary.en).toLowerCase();
        return title.includes(q) || summary.includes(q);
      }),
    })).filter((m) => m.lessons.length > 0);
  }, [query, l]);

  const activeIdx = Math.max(
    0,
    flatLessons.findIndex((x) => x.id === activeId)
  );
  const current = flatLessons[activeIdx] || flatLessons[0];
  const prevLesson = activeIdx > 0 ? flatLessons[activeIdx - 1] : null;
  const nextLesson = activeIdx < flatLessons.length - 1 ? flatLessons[activeIdx + 1] : null;

  const isDone = (id) => completed.includes(id);
  const toggleDone = (id) => {
    setCompleted((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const progressPct = flatLessons.length
    ? Math.round((completed.length / flatLessons.length) * 100)
    : 0;

  return (
    <div className="no-print mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-4 p-4 lg:flex-row">
      {/* LEFT TOPICS SIDEBAR */}
      <aside className="flex w-full shrink-0 flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm lg:w-80 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              {tr('জ্যোতিষ শিক্ষা একাডেমি')}
            </h2>
            <p className={`text-[11px] ${MUTED}`}>
              {completed.length}/{flatLessons.length} {tr('অধ্যায় সম্পন্ন')} ({progressPct}%)
            </p>
          </div>
          <button type="button" onClick={onExit} className="btn-ghost px-2.5 py-1 text-xs">
            ← {tr('ফিরুন')}
          </button>
        </div>

        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full bg-saffron-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <input
          className="input mb-3 py-1.5 text-xs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('টপিক খুঁজুন…')}
        />

        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {filteredModules.map((mod) => (
            <div key={mod.id}>
              <div className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-saffron-700 dark:text-saffron-400">
                {mod.title[l] || mod.title.en}
              </div>
              <div className="space-y-1">
                {mod.lessons.map((les) => {
                  const active = current && les.id === current.id;
                  const done = isDone(les.id);
                  return (
                    <button
                      key={les.id}
                      type="button"
                      onClick={() => setActiveId(les.id)}
                      className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? 'bg-saffron-50 font-semibold text-saffron-900 ring-1 ring-saffron-300 dark:bg-saffron-900/30 dark:text-saffron-200 dark:ring-saffron-700'
                          : 'text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {done ? '✓' : les.step}
                      </span>
                      <span className="leading-snug">{les.title[l] || les.title.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT MAIN LESSON CONTENT */}
      {current && (
        <main className="flex w-full min-w-0 flex-1 flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-700">
            <div>
              <div className="mb-1 text-xs font-semibold text-saffron-700 dark:text-saffron-400">
                {current.moduleTitle[l] || current.moduleTitle.en} · {tr('ধাপ')} {current.step}
              </div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-white">
                {current.title[l] || current.title.en}
              </h1>
              <p className={`mt-1.5 text-sm leading-relaxed ${MUTED}`}>
                {current.summary[l] || current.summary.en}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleDone(current.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isDone(current.id)
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {isDone(current.id) ? `✓ ${tr('পড়া সম্পন্ন')}` : tr('সম্পন্ন হিসেবে চিহ্নিত করুন')}
            </button>
          </div>

          <div className="flex-1 space-y-5">
            {current.sections.map((sec, idx) => (
              <section
                key={idx}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-slate-700/80 dark:bg-slate-800/40"
              >
                <h3 className="mb-2.5 text-sm font-bold text-stone-900 dark:text-white">
                  {sec.heading[l] || sec.heading.en}
                </h3>
                <ul className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                  {(sec.points[l] || sec.points.en).map((pt, pidx) => (
                    <li key={pidx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-600 dark:bg-saffron-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {current.practice && (
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/20">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  {tr('অ্যাপে অনুশীলন করুন')}
                </div>
                <p className="text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
                  {current.practice[l] || current.practice.en}
                </p>
              </section>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && setActiveId(prevLesson.id)}
              className="btn-ghost px-4 py-2 text-xs disabled:opacity-40"
            >
              ← {prevLesson ? prevLesson.title[l] || prevLesson.title.en : tr('পূর্ববর্তী')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isDone(current.id)) toggleDone(current.id);
                if (nextLesson) setActiveId(nextLesson.id);
              }}
              className="btn-primary px-5 py-2 text-xs"
            >
              {nextLesson
                ? `${tr('সম্পন্ন ও পরবর্তী:')} ${nextLesson.title[l] || nextLesson.title.en} →`
                : `✓ ${tr('সব অধ্যায় সম্পন্ন হয়েছে')}`}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
