import React, { useState } from 'react';
import { postJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, TONE } from '../../utils/constants';
import { TopicCard } from './PredictTab';
import MarkdownView from '../common/MarkdownView';

const EXAMPLES = [
  'চাকরি করব না ব্যবসা? কোন ব্যবসা করলে সফল হব?',
  'আমার লোন কেন হয়েছে, কবে ও কিভাবে মিটবে?',
  'বাড়ি, জমি ও গাড়ি কেনার যোগ কখন আছে?',
  'বিয়ে কবে হবে, দেরি হলে কারণ কী, কোথায় ও কত দূরে হবে?',
  'বিদেশে কাজের সুযোগ হবে কি?',
  'সরকারি না বেসরকারি চাকরি হবে?',
  'বাবা-মায়ের স্বাস্থ্য ও সন্তান যোগ কেমন?',
];

export default function AskTab() {
  const { params, kp, profileSnapshot } = useApp();
  const { tr, lang } = useI18n();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [gptResult, setGptResult] = useState(null);

  const askQuestion = async (overrideQ) => {
    const q = (overrideQ !== undefined ? overrideQ : question).trim();
    if (!q) return;
    setLoading(true);
    setError('');
    setResult(null);
    setGptResult(null);
    try {
      const p = profileSnapshot || {};
      const [r, gpt] = await Promise.all([
        postJSON('ask', {
          ...params,
          question: q,
          status: p.status,
          marriageDate: p.marriageDate,
        }).catch(() => null),
        postJSON('astro-gpt', {
          ...params,
          question: q,
          lang,
          kp: kp ? { promise: kp.promise } : undefined,
        }).catch(() => null),
      ]);
      if (gpt && gpt.success) {
        setGptResult(gpt);
      }
      if (r && r.success) {
        setResult(r);
      } else if (!gpt || !gpt.success) {
        setError((r && r.message) || 'Error');
        return;
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="card">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="card-title mb-0!">{tr('আপনার প্রশ্ন লিখুন')}</h3>
          <span className={`text-[11px] ${MUTED}`}>বাংলা / हिन्दी / English</span>
        </div>
        <textarea
          id="ask-q"
          rows={3}
          className="input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              askQuestion();
            }
          }}
          placeholder={tr('যেমন: কবে বিয়ে হবে আর জীবনসঙ্গী কেমন হবে?')}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                const translated = tr(ex);
                setQuestion(translated);
                askQuestion(translated);
              }}
              className={`no-print chip ${TONE.slate} cursor-pointer hover:opacity-80`}
            >
              {tr(ex)}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            id="btn-ask"
            type="button"
            disabled={loading}
            onClick={() => askQuestion()}
            className="btn-primary"
          >
            {tr('উত্তর জানুন')}
          </button>
          {question && (
            <button
              type="button"
              onClick={() => {
                setQuestion('');
                setResult(null);
                setError('');
              }}
              className="btn-ghost px-3 py-2 text-xs"
            >
              {tr('মুছুন')}
            </button>
          )}
        </div>
      </div>

      <div id="ask-out" className="mt-4 space-y-4">
        {!loading && gptResult && gptResult.answerMarkdown && (
          <div className="card border-amber-300/80 bg-gradient-to-br from-amber-50/60 to-white dark:border-amber-800/50 dark:from-slate-900 dark:to-slate-950">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-amber-200/70 pb-2 dark:border-slate-800">
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">
                ✨ {tr('Astro-GPT বিস্তারিত বিশ্লেষণ')}
              </h4>
              <span className={`text-[11px] ${MUTED}`}>
                {gptResult.chartHighlights?.lagna} · {gptResult.chartHighlights?.moonNakshatra}
              </span>
            </div>
            <div className="text-xs leading-relaxed">
              <MarkdownView text={gptResult.answerMarkdown} />
            </div>
          </div>
        )}
        {loading && <div className={`card text-sm ${MUTED}`}>{tr('উত্তর তৈরি হচ্ছে…')}</div>}
        {error && <div className="card text-sm text-rose-700">{tr(error)}</div>}
        {result && !result.answers && !gptResult && (
          <div className="card space-y-2 text-sm">
            <p>{tr(result.hint)}</p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    const translated = tr(ex);
                    setQuestion(translated);
                    askQuestion(translated);
                  }}
                  className={`chip ${TONE.slate} cursor-pointer hover:opacity-80`}
                >
                  {tr(ex)}
                </button>
              ))}
            </div>
          </div>
        )}
        {result && result.answers && (
          <>
            {result.notes && result.notes.length > 0 && (
              <div className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                {result.notes.map((n, idx) => (
                  <div key={idx}>{tr(n)}</div>
                ))}
              </div>
            )}
            {result.answers.map((a) => (
              <TopicCard key={a.topic} a={a} open />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
