import { buildAgePromptContext } from '../../utils/ageTimeline';
import React, { useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { sendAiChatRequest } from '../../utils/aiProviders';
import AiAnswerCard, { AiStatusPill, useActiveAiProvider } from '../ai/AiAnswerCard';
import { MUTED, STRENGTH_TONE, TONE, VERDICT_TONE } from '../../utils/constants';
import { BulletList, Chip } from '../common/UiPrimitives';
import { HouseChips, KpPanelGate, KpPromiseTable, KpRulingPlanetsBlock, KpWinBlock } from './KpShared';
import NearTermTimingBlock from '../common/NearTermTimingBlock';

const EXAMPLES = [
  'কবে বিয়ে হবে?',
  'সন্তান যোগ কেমন?',
  'চাকরি বা ব্যবসা কেমন হবে?',
  'বিদেশ যাওয়ার সুযোগ আছে কি?',
  'নিজের বাড়ি বা জমি হবে কি?',
  'পড়াশোনায় সাফল্য আসবে কি?',
  'চাকরি হবে না ব্যবসা হবে? কোন বিষয়ে পড়াশোনা ভালো হবে?',
];
const DEATH_WORDS = ['মৃত্যু', 'মারা', 'আয়ু', 'death', 'die', 'lifespan', 'मृत्यु', 'मौत'];

const FALLBACK_KP_KW = {
  marriage: ['বিয়ে', 'বিবাহ', 'বিয়ের', 'বউ', 'স্বামী', 'স্ত্রী', 'জীবনসঙ্গী', 'প্রেম', 'शादी', 'विवाह', 'ब्याह', 'पत्नी', 'पति', 'जीवनसाथी', 'प्यार', 'प्रेम', 'marriage', 'marry', 'married', 'wedding', 'spouse', 'wife', 'husband', 'partner', 'love marriage', 'divorce'],
  children: ['বাচ্চা', 'সন্তান', 'ছেলে মেয়ে', 'ছেলেমেয়ে', 'পুত্র', 'কন্যা', 'बच्चे', 'बच्चा', 'संतान', 'औलाद', 'पुत्र', 'पुत्री', 'बेटा', 'बेटी', 'child', 'children', 'baby', 'kids', 'kid', 'son', 'daughter', 'progeny', 'pregnancy'],
  career: ['কাজ', 'চাকরি', 'চাকরী', 'জব', 'ক্যারিয়ার', 'কর্ম', 'ব্যবসা', 'সরকারি', 'প্রাইভেট', 'नौकरी', 'करियर', 'कैरियर', 'व्यापार', 'व्यवसाय', 'धंधा', 'काम', 'सरकारी', 'जॉब', 'job', 'career', 'business', 'work', 'government', 'private', 'profession', 'promotion'],
  money: ['টাকা', 'অর্থ', 'ধন', 'আয়', 'সম্পদ', 'লাভ', 'রোজগার', 'বেতন', 'पैसा', 'धन', 'आय', 'कमाई', 'दौलत', 'मुनाफा', 'रुपये', 'आमदनी', 'income', 'money', 'wealth', 'profit', 'salary', 'finance', 'financial', 'rich'],
  foreign: ['বিদেশ', 'বিদেশে', 'বিদেশি', 'ভিসা', 'পাসপোর্ট', 'विदेश', 'वीज़ा', 'वीजा', 'पासपोर्ट', 'abroad', 'foreign', 'visa', 'overseas', 'immigration', 'settle', 'travel'],
  education: ['পড়াশোনা', 'পড়াশুনা', 'শিক্ষা', 'পরীক্ষা', 'ডিগ্রি', 'উচ্চশিক্ষা', 'पढ़ाई', 'शिक्षा', 'परीक्षा', 'डिग्री', 'education', 'study', 'studies', 'exam', 'degree', 'college', 'school'],
  property: ['বাড়ি', 'ঘর', 'জমি', 'ফ্ল্যাট', 'সম্পত্তি', 'গাড়ি', 'घर', 'ज़मीन', 'जमीन', 'फ्लैट', 'संपत्ति', 'गाड़ी', 'मकान', 'property', 'house', 'home', 'land', 'flat', 'vehicle', 'car'],
  health: ['শরীর', 'স্বাস্থ্য', 'সুস্থ', 'অসুস্থ', 'রোগ', 'অসুখ', 'स्वास्थ्य', 'सेहत', 'बीमारी', 'तबीयत', 'तबियत', 'शरीर', 'रोग', 'health', 'recover', 'illness', 'sick', 'disease', 'medical'],
};

const normText = (s) =>
  String(s || '')
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .toLowerCase();

function matchKw(text, kw) {
  const k = normText(kw);
  if (!k) return false;
  if (/^[a-z0-9\s-]+$/.test(k)) {
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${esc}\\b`, 'i').test(text);
  }
  return text.includes(k);
}

function buildKpAiMessages(question, lang, kp, topicKeys, life, profileSnapshot) {
  const langName = lang === 'hi' ? 'Hindi (हिन्दी)' : lang === 'en' ? 'English' : 'Bengali (বাংলা)';
  const selected = (topicKeys && topicKeys.length ? topicKeys : Object.keys(kp?.answers || {}).slice(0, 2))
    .map((k) => kp?.answers?.[k])
    .filter(Boolean);

  const topicDetails = selected
    .map((a) => {
      const p = a.promise || {};
      const fut = (a.windows?.future || []).slice(0, 3).map((w) => `${w.from} → ${w.to} (${w.strength}, ${w.dasha})`).join(' | ');
      const reasons = (p.reasons || []).slice(0, 6).join('; ');
      return [
        `Topic: ${a.label || a.topic} — Verdict: ${p.verdict || ''}`,
        `Cusp ${p.cusp} Sub-Lord: ${p.csl} (Star Lord: ${p.cslStar}), Signifies houses: ${(p.signifies || []).join(', ')}`,
        reasons ? `Reasons: ${reasons}` : '',
        fut ? `Upcoming Windows: ${fut}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  const rp = kp?.rulingPlanets
    ? JSON.stringify(kp.rulingPlanets).slice(0, 300)
    : '';

  const systemPrompt = [
    `You are Jyotish Pro, a calm, clear KP (Krishnamurti Paddhati) astrologer.`,
    `Always respond ONLY in ${langName}.`,
    `Organize the answer cleanly in readable Markdown with these short sections (translate headings naturally to ${langName}):`,
    lang === 'bn'
      ? '### মূল KP সিদ্ধান্ত'
      : lang === 'hi'
      ? '### मुख्य KP निर्णय'
      : '### Clear KP Verdict',
    lang === 'bn'
      ? '### কাস্প সাব-লর্ড ও ঘরের অবস্থান বিশ্লেষণ'
      : lang === 'hi'
      ? '### कस्प सब-लॉर्ड और भाव विश्लेषण'
      : '### Cusp Sub-Lord, Star Lord & House Analysis',
    lang === 'bn'
      ? '### সম্ভাব্য সময় ও বর্তমান পরিস্থিতি'
      : lang === 'hi'
      ? '### संभावित समय और वर्तमान स्थिति'
      : '### Dasha Windows & Timing',
    lang === 'bn'
      ? '### বাস্তবসম্মত পরামর্শ'
      : lang === 'hi'
      ? '### व्यावहारिक मार्गदर्शन'
      : '### Practical Guidance',
    `Keep it warm, structured, and easy to read. Do NOT invent placements not provided below.`,
  ].join('\n');

  const ageCtx = buildAgePromptContext(life, profileSnapshot, lang);
  const fullSys = ageCtx ? `${systemPrompt}\n\nAge & Past/Present/Future Timeline:\n${ageCtx}` : systemPrompt;
  return [
    { role: 'system', content: fullSys },
    {
      role: 'user',
      content: `KP Chart Data:\n${topicDetails}${rp ? `\n\nRuling Planets: ${rp}` : ''}\n\nUser Question: ${question}`,
    },
  ];
}

function KpTopicCard({ a, open, onToggle }) {
  const { tr, bn } = useI18n();

  const getTeaser = () => {
    const near = a.nearTerm && a.nearTerm.nearest;
    const w = a.windows.future[0];
    if (w) return `${bn(w.from)} → ${bn(w.to)} (${tr(w.strength)})`;
    if (near) return `${tr('নিকটতম:')} ${bn(near.from)} → ${bn(near.to)}`;
    if (a.note) return tr('সময় বলা হয়নি, নোট দেখুন');
    const p = a.windows.past[0];
    return p ? `${tr('অতীত:')} ${bn(p.from)} → ${bn(p.to)}` : '';
  };

  return (
    <details
      id={`kp-card-${a.topic}`}
      className="card mb-3"
      open={open}
      onToggle={onToggle ? (e) => onToggle(e.currentTarget.open) : undefined}
    >
      <summary className="flex cursor-pointer flex-wrap items-center gap-2">
        <span className="text-base font-bold">{tr(a.label)}</span>
        <Chip tone={VERDICT_TONE[a.promise.code] || 'slate'}>{tr(a.promise.verdict)}</Chip>
        <span className={`text-xs ${MUTED}`}>{getTeaser()}</span>
      </summary>
      <div className="mt-3">
        <div className="rounded-xl bg-stone-50 p-3 dark:bg-slate-800/60">
          <div className="mb-1 text-xs font-bold">{tr('প্রতিশ্রুতির বিচার')}</div>
          <BulletList items={a.promise.reasons} />
        </div>
        <div className="mt-3">
          <BulletList items={a.indication} />
        </div>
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
                <KpWinBlock title={a.windowsLabel} arr={a.windows.future} cls="text-emerald-700 dark:text-emerald-400" />
        <KpWinBlock
          title="অতীতে এই বিষয়ে সম্ভাব্য সময় (নিজের জীবনের সাথে মিলিয়ে দেখুন)"
          arr={a.windows.past}
          cls="text-stone-600 dark:text-slate-300"
        />
        {a.caution && (
          <>
            <KpWinBlock title={a.cautionLabel} arr={a.caution.future} cls="text-rose-700 dark:text-rose-400" />
            <KpWinBlock
              title="অতীতে বাড়তি যত্নের সময়"
              arr={a.caution.past}
              cls="text-stone-600 dark:text-slate-300"
            />
          </>
        )}
        <p className={`mt-3 text-xs ${MUTED}`}>
          {tr('নিয়ম:')} {tr(a.rule)}
        </p>
      </div>
    </details>
  );
}

export default function KpPredictTab() {
  const { tr, bn, lang, serverPack } = useI18n();
  const aiProvider = useActiveAiProvider();
  const [question, setQuestion] = useState('');
  const [lastAskedQ, setLastAskedQ] = useState('');
  const [askOut, setAskOut] = useState(null);
  const [openMap, setOpenMap] = useState({ 0: true });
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

  const runKpAi = async (kp, q, topics) => {
    if (!aiProvider) return;
    stopAi();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiLoading(true);
    setAiError('');
    setAiAnswer('');
    try {
      const messages = buildKpAiMessages(q, lang, kp, topics, life, profileSnapshot);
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

  const detectTopics = (kp, q) => {
    const t = normText(q);
    const extra = (serverPack && serverPack.keywords) || {};
    return Object.entries(kp.meta.topicKeywords)
      .filter(([k, kws]) => {
        const all = [
          ...kws,
          ...((extra.bn || {})[k] || []),
          ...((extra.hi || {})[k] || []),
          ...(FALLBACK_KP_KW[k] || []),
        ];
        return all.some((w) => matchKw(t, w));
      })
      .map(([k]) => k);
  };

  const handleAsk = (kp, overrideQ) => {
    const q = (overrideQ !== undefined ? overrideQ : question).trim();
    if (!q) return;
    const topics = detectTopics(kp, q);
    const deathWords = [...DEATH_WORDS, ...(((serverPack || {}).keywords || {}).death || [])];
    const hasDeath = deathWords.some((w) => normText(q).includes(normText(w)));
    setLastAskedQ(q);
    setAskOut({ topics, hasDeath });
    if (aiProvider && !hasDeath) {
      runKpAi(kp, q, topics);
    } else {
      stopAi();
      setAiAnswer('');
      setAiError('');
    }
  };

  return (
    <KpPanelGate>
      {(d) => {
        const answers = Object.values(d.answers);
        const setAllOpen = (val) => {
          const next = {};
          answers.forEach((_, idx) => {
            next[idx] = val;
          });
          setOpenMap(next);
        };

        return (
          <div>
            <div className="card no-print mb-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="card-title mb-0!">{tr('ভবিষ্যতের প্রশ্ন করুন (KP উত্তর)')}</h3>
                  <AiStatusPill provider={aiProvider} />
                </div>
                <span className={`text-[11px] ${MUTED}`}>বাংলা / हिन्दी / English</span>
              </div>
              <textarea
                id="kp-q"
                rows={2}
                className="input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAsk(d);
                  }
                }}
                placeholder={tr('যেমন: কবে বিয়ে হবে? বিদেশে কাজের সুযোগ আছে কি?')}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      const translated = tr(ex);
                      setQuestion(translated);
                      handleAsk(d, translated);
                    }}
                    className={`chip ${TONE.slate} cursor-pointer hover:opacity-80`}
                  >
                    {tr(ex)}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  id="btn-kp-ask"
                  type="button"
                  onClick={() => handleAsk(d)}
                  className="btn-primary"
                >
                  {aiProvider ? `✨ ${tr('AI সহ KP উত্তর জানুন')}` : tr('উত্তর জানুন')}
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
                      setAskOut(null);
                      setAiAnswer('');
                      setAiError('');
                    }}
                    className="btn-ghost px-3 py-2 text-xs"
                  >
                    {tr('মুছুন')}
                  </button>
                )}
              </div>

              {askOut && (
                <div id="kp-ask-out" className="mt-4">
                  {(aiLoading || aiAnswer || aiError) && (
                    <AiAnswerCard
                      loading={aiLoading}
                      error={aiError}
                      answer={aiAnswer}
                      provider={aiProvider}
                      chartBadge={tr('KP কাস্প সাব-লর্ড ও দশা')}
                      mode="kp"
                      question={lastAskedQ || question}
                      onStop={stopAi}
                      onRetry={() => runKpAi(d, lastAskedQ || question, askOut.topics)}
                    />
                  )}
                  {askOut.hasDeath && (
                    <div className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      {tr('মৃত্যু বা আয়ু নিয়ে আমি কোনো ভবিষ্যদ্বাণী করি না।')}
                    </div>
                  )}
                  {askOut.topics.length === 0 ? (
                    <div className="space-y-2 text-sm">
                      <p>
                        {tr('প্রশ্নে বিষয় বোঝা যায়নি। বিয়ে, সন্তান, চাকরি/ব্যবসা, ধন-আয়, বিদেশ, শিক্ষা, বাড়ি-জমি বা স্বাস্থ্য নিয়ে প্রশ্ন করুন।')}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {EXAMPLES.map((ex) => (
                          <button
                            key={ex}
                            type="button"
                            onClick={() => {
                              const translated = tr(ex);
                              setQuestion(translated);
                              handleAsk(d, translated);
                            }}
                            className={`chip ${TONE.slate} cursor-pointer hover:opacity-80`}
                          >
                            {tr(ex)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    askOut.topics.map((k) => {
                      const a = d.answers[k];
                      if (!a) return null;
                      const t = d.meta.topics.find((x) => x.key === a.topic) || { good: [], bad: [] };
                      const p = a.promise;
                      const top = a.windows.future.slice(0, 3);
                      const pastTop = !top.length ? a.windows.past.slice(0, 2) : [];
                      return (
                        <div
                          key={k}
                          className="mb-3 rounded-2xl border border-saffron-300 bg-saffron-50/60 p-4 dark:border-saffron-700/60 dark:bg-saffron-700/10"
                        >
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-bold">{tr(a.label)}</h4>
                            <Chip tone={VERDICT_TONE[p.code] || 'slate'}>{tr(p.verdict)}</Chip>
                          </div>
                          <p className="text-sm leading-relaxed">
                            {tr(`${p.cusp}ম কাস্পের সাব-লর্ড`)} <b>{bn(p.csl)}</b> ({tr('নক্ষত্রপতি')} {bn(p.cslStar)}){' '}
                            {tr('যেসব ভাবের সূচক:')}{' '}
                            <HouseChips list={p.signifies} good={t.good} bad={t.bad} />
                          </p>
                          <p className={`mt-1 text-xs ${MUTED}`}>
                            {tr('অনুকূল ভাব:')} {t.good.join(', ')} · {tr('প্রতিকূল ভাব:')} {t.bad.join(', ')}
                          </p>

                          {p.reasons && p.reasons.length > 0 && (
                            <div className="mt-2 rounded-lg bg-white/70 p-2.5 dark:bg-slate-900/50">
                              <div className="mb-1 text-xs font-bold">{tr('প্রতিশ্রুতির বিচার')}</div>
                              <BulletList items={p.reasons} />
                            </div>
                          )}

                          {a.indication && a.indication.length > 0 && (
                            <div className="mt-2">
                              <BulletList items={a.indication} />
                            </div>
                          )}

                          {a.note && (
                            <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                              {tr(a.note)}
                            </p>
                          )}

                          <NearTermTimingBlock nearTerm={a.nearTerm} />
                          {top.length > 0 && (
                            <>
                              <div className="mt-3 text-sm font-bold">{tr('সম্ভাব্য সময়')}</div>
                              <div className="mt-1 space-y-1.5">
                                {top.map((w, idx) => (
                                  <div key={idx} className="text-sm">
                                    <Chip tone={STRENGTH_TONE[w.strengthCode] || STRENGTH_TONE[w.strength] || 'amber'}>
                                      {tr(w.strength)}
                                    </Chip>{' '}
                                    <b>
                                      {bn(w.from)} → {bn(w.to)}
                                    </b>{' '}
                                    <span className={`text-xs ${MUTED}`}>
                                      {bn(w.dasha)} · {tr('প্রত্যন্তর')}{' '}
                                      {[...new Set(w.pratyantars.map((x) => x.lord))].map(bn).join(', ')}
                                    </span>{' '}
                                    {w.rpHits.length > 0 && <Chip tone="indigo">{tr('রুলিং প্ল্যানেট মিলেছে')}</Chip>}
                                  </div>
                                ))}
                              </div>
                            </>
                          )}

                          {pastTop.length > 0 && (
                            <>
                              <div className="mt-3 text-xs font-bold">{tr('অতীতে এই বিষয়ে সম্ভাব্য সময়')}</div>
                              <div className="mt-1 space-y-1">
                                {pastTop.map((w, idx) => (
                                  <div key={idx} className="text-xs">
                                    <Chip tone={STRENGTH_TONE[w.strengthCode] || STRENGTH_TONE[w.strength] || 'amber'}>
                                      {tr(w.strength)}
                                    </Chip>{' '}
                                    <b>
                                      {bn(w.from)} → {bn(w.to)}
                                    </b>{' '}
                                    <span className={MUTED}>{bn(w.dasha)}</span>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const idx = answers.findIndex((x) => x.topic === a.topic);
                              if (idx >= 0) setOpenMap((prev) => ({ ...prev, [idx]: true }));
                              setTimeout(() => {
                                const el = document.getElementById(`kp-card-${a.topic}`);
                                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 50);
                            }}
                            className="no-print mt-3 text-xs font-semibold text-saffron-700 underline dark:text-saffron-400"
                          >
                            {tr('পুরো বিচার ও যুক্তি দেখুন ↓')}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="card mb-4 overflow-x-auto">
              <h3 className="card-title">{tr('এক নজরে: কোন বিষয়ে কী সম্ভাবনা')}</h3>
              <KpPromiseTable kp={d} />
              <p className={`mt-2 text-xs ${MUTED}`}>
                {tr('রায় আসে কাস্পের সাব-লর্ডের সূচিত ভাব থেকে। "সূচক দুর্বল" মানে সাব-লর্ড অনুকূল ভাবের সূচক নয়, তখন KP নিয়মে সময় বলা হয় না।')}
              </p>
            </div>

            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-base font-bold">{tr('বিষয় অনুযায়ী বিস্তারিত বিচার ও সময়')}</h3>
              <div className="no-print flex gap-1">
                <button type="button" onClick={() => setAllOpen(true)} className="btn-ghost px-2 py-1 text-xs">
                  {tr('সব খুলুন')}
                </button>
                <button type="button" onClick={() => setAllOpen(false)} className="btn-ghost px-2 py-1 text-xs">
                  {tr('সব বন্ধ করুন')}
                </button>
              </div>
            </div>

            <div id="kp-topics">
              {answers.map((a, idx) => (
                <KpTopicCard
                  key={a.topic}
                  a={a}
                  open={Boolean(openMap[idx])}
                  onToggle={(isOpen) => setOpenMap((prev) => ({ ...prev, [idx]: isOpen }))}
                />
              ))}
            </div>

            <div className="mt-4">
              <KpRulingPlanetsBlock rp={d.rulingPlanets} />
            </div>
          </div>
        );
      }}
    </KpPanelGate>
  );
}
