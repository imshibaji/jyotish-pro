import React, { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { getActiveAiProvider } from '../../utils/aiProviders';
import MarkdownView from '../common/MarkdownView';

export function useActiveAiProvider() {
  const [provider, setProvider] = useState(() => getActiveAiProvider());

  useEffect(() => {
    const sync = () => setProvider(getActiveAiProvider());
    window.addEventListener('jyotish:ai-config-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('jyotish:ai-config-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return provider;
}

export function AiStatusPill({ provider }) {
  const { tr } = useI18n();
  if (provider) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <span>✨ {tr('AI অ্যাক্টিভ')}</span>
        <span className="opacity-70">· {provider.model || provider.name || 'LLM'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <span className="h-1.5 w-1.5 rounded-full bg-stone-400" />
      {tr('অফলাইন ইঞ্জিন (AI অ্যাক্টিভ নয়)')}
    </span>
  );
}

export default function AiAnswerCard({
  loading,
  error,
  answer,
  provider,
  chartBadge,
  mode = 'vedic',
  question,
  onStop,
  onRetry,
}) {
  const { tr } = useI18n();
  const [copied, setCopied] = useState(false);

  if (!loading && !error && !answer) return null;

  const handleCopy = async () => {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenChat = () => {
    if (!question) return;
    window.dispatchEvent(
      new CustomEvent('jyotish:ask-ai', {
        detail: {
          question,
          source: mode === 'kp' ? 'kp-predict' : 'vedic-ask',
        },
      })
    );
  };

  return (
    <div className="mb-3 overflow-hidden rounded-2xl border border-amber-300/90 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 shadow-sm dark:border-amber-700/50 dark:from-slate-900 dark:via-slate-900/95 dark:to-amber-950/20">
      <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-600" />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 px-4 py-2.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 text-sm dark:bg-amber-900/40">
            ✨
          </span>
          <div>
            <h4 className="text-sm font-bold leading-tight text-amber-950 dark:text-amber-200">
              {mode === 'kp' ? tr('AI KP গোছানো বিশ্লেষণ') : tr('AI জ্যোতিষী গোছানো উত্তর')}
            </h4>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-slate-400">
              {provider && (
                <span className="rounded bg-amber-100/80 px-1.5 py-0.5 font-medium text-amber-900 dark:bg-amber-900/30 dark:text-amber-300">
                  {provider.name || 'AI'} · {provider.model || 'LLM'}
                </span>
              )}
              {chartBadge && (
                <span className="rounded bg-stone-100 px-1.5 py-0.5 font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                  {chartBadge}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5">
          {loading && onStop && (
            <button
              type="button"
              onClick={onStop}
              className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
            >
              ⏹ {tr('থামান')}
            </button>
          )}
          {!loading && answer && (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copied ? `✓ ${tr('কপি হয়েছে')}` : `📋 ${tr('কপি')}`}
              </button>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  🔄 {tr('আবার লিখুন')}
                </button>
              )}
              {question && (
                <button
                  type="button"
                  onClick={handleOpenChat}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                >
                  💬 {tr('Astro-GPT চ্যাটে খুলুন')}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="px-4 py-3.5">
        {loading && (
          <div className="space-y-2.5" aria-busy="true">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
              <span>{tr('গ্রহের অবস্থান ও পরিস্থিতি অনুযায়ী গোছানো উত্তর তৈরি হচ্ছে…')}</span>
            </div>
            <div className="h-3 w-3/4 animate-pulse rounded bg-amber-200/60 dark:bg-slate-800" />
            <div className="h-3 w-full animate-pulse rounded bg-stone-200/70 dark:bg-slate-800/80" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-stone-200/70 dark:bg-slate-800/80" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-amber-100/80 dark:bg-slate-800/60" />
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
            <span>⚠️ {tr('AI উত্তর পাওয়া যায়নি:')} {error}</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-md border border-rose-300 bg-white px-2 py-0.5 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-700 dark:bg-slate-900 dark:text-rose-300"
              >
                {tr('আবার চেষ্টা করুন')}
              </button>
            )}
          </div>
        )}

        {!loading && answer && (
          <div className="rounded-xl bg-white/80 p-3.5 text-sm leading-relaxed text-stone-800 shadow-[inset_0_0_0_1px_rgba(217,119,6,0.12)] dark:bg-slate-950/60 dark:text-slate-100 dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
            <MarkdownView content={answer} />
          </div>
        )}
      </div>

      {!loading && answer && (
        <div className="border-t border-amber-200/50 bg-amber-50/40 px-4 py-1.5 text-[10.5px] text-stone-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          {tr('এই উত্তরটি আপনার কুণ্ডলীর ঘর, গ্রহ ও বর্তমান পরিস্থিতির ভিত্তিতে তৈরি। নিচে মূল সূত্রভিত্তিক বিশ্লেষণও দেওয়া আছে।')}
        </div>
      )}
    </div>
  );
}
