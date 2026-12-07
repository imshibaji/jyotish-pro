import React, { useState } from 'react';
import { postJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, TONE } from '../../utils/constants';
import { TopicCard } from './PredictTab';

const EXAMPLES = [
  'কবে বিয়ে হবে?',
  'বিদেশে কাজের সুযোগ হবে কি?',
  'সরকারি না বেসরকারি চাকরি হবে?',
  'চাকরি হবে না ব্যবসা হবে? কোন বিষয়ে পড়াশোনা ভালো হবে?',
  'বাবা-মায়ের স্বাস্থ্য কেমন থাকবে?',
  'সন্তান যোগ কেমন?',
  'ভাইবোন ও বন্ধুদের সাথে সম্পর্ক কেমন থাকবে?',
];

export default function AskTab() {
  const { params, profileSnapshot } = useApp();
  const { tr } = useI18n();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const askQuestion = async (overrideQ) => {
    const q = (overrideQ !== undefined ? overrideQ : question).trim();
    if (!q) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const p = profileSnapshot || {};
      const r = await postJSON('ask', {
        ...params,
        question: q,
        status: p.status,
        marriageDate: p.marriageDate,
      });
      if (!r.success) {
        setError(r.message || 'Error');
        return;
      }
      setResult(r);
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

      <div id="ask-out" className="mt-4">
        {loading && <div className={`card text-sm ${MUTED}`}>{tr('উত্তর তৈরি হচ্ছে…')}</div>}
        {error && <div className="card text-sm text-rose-700">{tr(error)}</div>}
        {result && !result.answers && (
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
