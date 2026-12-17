import React, { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';

/**
 * Gemini-style collapsible AI Thinking Process panel with step trace & progress bar.
 *
 * step shape: {
 *   id: string,
 *   title: string,
 *   detail?: string,
 *   module?: string,
 *   status: 'pending' | 'active' | 'done' | 'cached' | 'error',
 *   meta?: string, // e.g. "320 tok" or "1.2s"
 * }
 */
export default function AiThinkingPanel({
  steps = [],
  active = false,
  progress = null, // 0..100 or null for indeterminate
  title = '',
  subtitle = '',
  defaultOpen = true,
  startedAt = null,
  className = '',
}) {
  const { tr } = useI18n();
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!active || !startedAt) return undefined;
    const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [active, startedAt]);

  if (!active && (!steps || steps.length === 0)) return null;

  const doneCount = steps.filter((s) => s.status === 'done' || s.status === 'cached').length;
  const computedPct =
    typeof progress === 'number'
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : steps.length > 0
      ? Math.round((doneCount / steps.length) * 100)
      : 0;

  const heading =
    title ||
    (active
      ? tr('AI থিঙ্কিং ও বিশ্লেষণ চলছে…')
      : tr('AI থিঙ্কিং প্রসেস ও ব্যবহৃত মডিউল'));

  const statusBadge = (st) => {
    if (st === 'done') {
      return (
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300">
          ✓
        </span>
      );
    }
    if (st === 'cached') {
      return (
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-800 dark:bg-amber-500/30 dark:text-amber-200">
          ⚡
        </span>
      );
    }
    if (st === 'error') {
      return (
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-[10px] font-bold text-rose-700 dark:bg-rose-500/25 dark:text-rose-300">
          !
        </span>
      );
    }
    if (st === 'active') {
      return (
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-saffron-600 border-t-transparent dark:border-amber-400" />
        </span>
      );
    }
    return (
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-[10px] text-stone-400 dark:text-slate-500">
        ○
      </span>
    );
  };

  return (
    <details
      open={defaultOpen}
      className={`group overflow-hidden rounded-xl border text-xs transition ${
        active
          ? 'border-saffron-400/80 bg-gradient-to-br from-[#fffaf0] to-[#f8ecd2] shadow-sm dark:border-amber-500/50 dark:from-[#1f1708] dark:to-[#171209]'
          : 'border-stone-200/90 bg-stone-50/90 dark:border-slate-700/80 dark:bg-slate-800/55'
      } ${className}`}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 select-none">
        <div className="flex min-w-0 items-center gap-2">
          {active ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-saffron-500/15 text-saffron-700 dark:bg-amber-500/20 dark:text-amber-300">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            </span>
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              ✦
            </span>
          )}
          <div className="min-w-0">
            <div className="truncate font-bold text-[#2b1c04] dark:text-amber-100">
              {heading}
            </div>
            {subtitle && (
              <div className="truncate text-[10.5px] font-normal text-stone-600 dark:text-slate-400">
                {subtitle}
              </div>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-[10.5px] font-semibold text-stone-600 dark:text-slate-300">
          {active && startedAt ? (
            <span className="font-mono opacity-80">{elapsedSec}s</span>
          ) : null}
          {steps.length > 0 && (
            <span className="rounded-full bg-black/5 px-2 py-0.5 font-mono text-[10px] dark:bg-white/10">
              {doneCount}/{steps.length} · {computedPct}%
            </span>
          )}
          <span className="text-[10px] opacity-60 transition-transform group-open:rotate-180">▼</span>
        </div>
      </summary>

      {/* Progress bar */}
      <div className="px-3 pb-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80 dark:bg-slate-700/80">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              active
                ? 'bg-gradient-to-r from-[#b87e0c] via-amber-500 to-emerald-500'
                : 'bg-emerald-500/80 dark:bg-emerald-400/80'
            }`}
            style={{ width: `${active ? Math.max(4, computedPct) : Math.max(computedPct, steps.length ? 100 : 0)}%` }}
          />
        </div>
      </div>

      {/* Step trace timeline */}
      {steps.length > 0 && (
        <div className="max-h-60 space-y-1.5 overflow-y-auto border-t border-black/5 px-3 py-2.5 dark:border-white/10">
          {steps.map((step, idx) => (
            <div key={step.id || idx} className="flex items-start gap-2">
              {statusBadge(step.status)}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[11px] font-semibold ${
                      step.status === 'active'
                        ? 'text-saffron-900 dark:text-amber-200'
                        : step.status === 'error'
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-[#2b1c04] dark:text-slate-100'
                    }`}
                  >
                    {step.title}
                  </span>
                  {step.module && (
                    <span className="rounded bg-saffron-100/90 px-1.5 py-0.5 text-[9.5px] font-bold text-saffron-900 dark:bg-amber-900/50 dark:text-amber-200">
                      {step.module}
                    </span>
                  )}
                  {step.meta && (
                    <span className="font-mono text-[9.5px] text-stone-500 dark:text-slate-400">
                      {step.meta}
                    </span>
                  )}
                </div>
                {step.detail && (
                  <p className="mt-0.5 text-[10.5px] leading-snug text-stone-600 dark:text-slate-400">
                    {step.detail}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
