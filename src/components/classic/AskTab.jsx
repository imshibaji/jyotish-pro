import { buildAgePromptContext } from '../../utils/ageTimeline';
import React, { useRef, useState } from 'react';
import { postJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, TONE } from '../../utils/constants';
import { sendAiChatRequest } from '../../utils/aiProviders';
import { TopicCard } from './PredictTab';
import MarkdownView from '../common/MarkdownView';
import AiAnswerCard, { AiStatusPill, useActiveAiProvider } from '../ai/AiAnswerCard';

const EXAMPLES = [
  'চাকরি করব না ব্যবসা? কোন ব্যবসা করলে সফল হব?',
  'আমার লোন কেন হয়েছে, কবে ও কিভাবে মিটবে?',
  'বাড়ি, জমি ও গাড়ি কেনার যোগ কখন আছে?',
  'বিয়ে কবে হবে, দেরি হলে কারণ কী, কোথায় ও কত দূরে হবে?',
  'বিদেশে কাজের সুযোগ হবে কি?',
  'সরকারি না বেসরকারি চাকরি হবে?',
  'বাবা-মায়ের স্বাস্থ্য ও সন্তান যোগ কেমন?',
];

function buildVedicAiMessages(question, lang, life, kp, gpt, askRes, profileSnapshot) {
  const langName = lang === 'hi' ? 'Hindi (हिन्दी)' : lang === 'en' ? 'English' : 'Bengali (বাংলা)';
  const planetsSummary = Array.isArray(life?.planets)
    ? life.planets
        .slice(0, 12)
        .map((pl) => `${pl.name || pl.planet}: ${pl.rashi || pl.sign || ''} (House ${pl.house || '?'}${pl.nakshatra ? `, ${pl.nakshatra}` : ''})`)
        .join('; ')
    : '';
  const activeDasha = life?.currentDasha
    ? [life.currentDasha.maha, life.currentDasha.antar, life.currentDasha.pratyantar]
        .filter(Boolean)
        .map((x) => x.lord || x.name || x)
        .join(' → ')
    : '';
  const kpSummary = kp?.promise ? JSON.stringify(kp.promise).slice(0, 600) : '';
  const baseline = [
    gpt?.answerMarkdown ? `Astro-GPT Engine Notes:\n${String(gpt.answerMarkdown).slice(0, 1800)}` : '',
    Array.isArray(askRes?.answers)
      ? `Rule-based Topic Summary:\n${askRes.answers
          .slice(0, 4)
          .map((a) => `- ${a.label || a.topic}: ${a.verdict || ''} ${(a.summary || '').slice(0, 160)}`)
          .join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const systemPrompt = [
    `You are Jyotish Pro, a calm, clear, compassionate Vedic & KP astrologer.`,
    `Always respond ONLY in ${langName}.`,
    `Organize the answer cleanly in readable Markdown with these short, clear sections (translate headings naturally to ${langName}):`,
    lang === 'bn'
      ? '### মূল সিদ্ধান্ত'
      : lang === 'hi'
      ? '### मुख्य निर्णय'
      : '### Direct Verdict',
    lang === 'bn'
      ? '### ঘর ও গ্রহের অবস্থান অনুযায়ী বিশ্লেষণ'
      : lang === 'hi'
      ? '### भाव और ग्रहों की स्थिति का विश्लेषण'
      : '### House & Planet Analysis (Why)',
    lang === 'bn'
      ? '### বর্তমান পরিস্থিতি ও সম্ভাব্য সময়'
      : lang === 'hi'
      ? '### वर्तमान स्थिति और संभावित समय'
      : '### Current Dasha & Timing',
    lang === 'bn'
      ? '### বাস্তবসম্মত করণীয় ও পরামর্শ'
      : lang === 'hi'
      ? '### व्यावहारिक उपाय और सलाह'
      : '### Actionable Steps & Remedies',
    `Use bullet points and concise paragraphs so it is pleasant to scan and easy to understand. Do NOT invent placements not provided in the chart context. Do NOT mention AI models, system prompts, or repetition.`,
  ].join('\n');

  const ageContext = buildAgePromptContext(life, profileSnapshot, lang);
  const chartContext = [
    ageContext ? `Age & Past/Present/Future Timeline:\n${ageContext}` : '',
    gpt?.chartHighlights?.lagna ? `Lagna: ${gpt.chartHighlights.lagna}` : '',
    gpt?.chartHighlights?.moonNakshatra ? `Moon Nakshatra: ${gpt.chartHighlights.moonNakshatra}` : '',
    planetsSummary ? `Planets & Houses: ${planetsSummary}` : '',
    activeDasha ? `Current Dasha: ${activeDasha}` : '',
    kpSummary ? `KP Promise: ${kpSummary}` : '',
    baseline,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Chart Context:\n${chartContext}\n\nUser Question: ${question}` },
  ];
}

export default function AskTab() {
  const { params, life, kp, profileSnapshot } = useApp();
  const { tr, lang } = useI18n();
  const aiProvider = useActiveAiProvider();

  const [question, setQuestion] = useState('');
  const [lastAskedQ, setLastAskedQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [gptResult, setGptResult] = useState(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiError, setAiError] = useState('');
  const aiAbortRef = useRef(null);

  const stopAi = () => {
    if (aiAbortRef.current) {
      aiAbortRef.current.abort();
      aiAbortRef.current = null;
    }
    setAiLoading(false);
  };

  const runAiSynthesis = async (q, gpt, askRes) => {
    if (!aiProvider) return;
    stopAi();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiLoading(true);
    setAiError('');
    setAiAnswer('');
    try {
      const messages = buildVedicAiMessages(q, lang, life, kp, gpt, askRes, profileSnapshot);
      const res = await sendAiChatRequest(aiProvider, messages, { signal: controller.signal });
      if (controller.signal.aborted || res?.aborted) return;
      if (res && res.ok && res.content) {
        setAiAnswer(String(res.content).trim());
      } else {
        setAiError((res && res.error) || tr('উত্তর তৈরি করা যায়নি।'));
      }
    } catch (e) {
      if (e?.name !== 'AbortError') {
        setAiError(e?.message || tr('AI সংযোগে সমস্যা হয়েছে।'));
      }
    } finally {
      if (aiAbortRef.current === controller) aiAbortRef.current = null;
      setAiLoading(false);
    }
  };

  const askQuestion = async (overrideQ) => {
    const q = (overrideQ !== undefined ? overrideQ : question).trim();
    if (!q) return;
    stopAi();
    setLastAskedQ(q);
    setLoading(true);
    setError('');
    setResult(null);
    setGptResult(null);
    setAiAnswer('');
    setAiError('');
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
      if (aiProvider) {
        runAiSynthesis(q, gpt, r);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const chartBadge = gptResult?.chartHighlights
    ? [gptResult.chartHighlights.lagna, gptResult.chartHighlights.moonNakshatra].filter(Boolean).join(' · ')
    : '';

  return (
    <div>
      <div className="card">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="card-title mb-0!">{tr('আপনার প্রশ্ন লিখুন')}</h3>
            <AiStatusPill provider={aiProvider} />
          </div>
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
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            id="btn-ask"
            type="button"
            disabled={loading}
            onClick={() => askQuestion()}
            className="btn-primary"
          >
            {aiProvider ? `✨ ${tr('AI সহ উত্তর জানুন')}` : tr('উত্তর জানুন')}
          </button>
          {aiLoading && (
            <button
              type="button"
              onClick={stopAi}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
            >
              ⏹ {tr('AI থামান')}
            </button>
          )}
          {question && (
            <button
              type="button"
              onClick={() => {
                stopAi();
                setQuestion('');
                setLastAskedQ('');
                setResult(null);
                setGptResult(null);
                setAiAnswer('');
                setAiError('');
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
        {(aiLoading || aiAnswer || aiError) && (
          <AiAnswerCard
            loading={aiLoading}
            error={aiError}
            answer={aiAnswer}
            provider={aiProvider}
            chartBadge={chartBadge}
            mode="vedic"
            question={lastAskedQ || question}
            onStop={stopAi}
            onRetry={() => runAiSynthesis(lastAskedQ || question, gptResult, result)}
          />
        )}

        {!loading && gptResult && gptResult.answerMarkdown && (
          <div className="card border-amber-300/80 bg-gradient-to-br from-amber-50/60 to-white dark:border-amber-800/50 dark:from-slate-900 dark:to-slate-950">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-2 dark:border-slate-800">
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">
                ✨ {tr('Astro-GPT বিস্তারিত বিশ্লেষণ')}
              </h4>
              <span className={`text-[11px] ${MUTED}`}>{chartBadge}</span>
            </div>
            <div className="text-sm leading-relaxed text-stone-800 dark:text-slate-100">
              <MarkdownView content={gptResult.answerMarkdown} />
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
