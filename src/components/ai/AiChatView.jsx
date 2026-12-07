import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, TONE } from '../../utils/constants';
import {
  loadAiConfig,
  saveAiConfig,
  fetchProviderModels,
  sendAiChatRequest,
  getKundaliKey,
  loadChatsForKundali,
  saveChatsForKundali,
} from '../../utils/aiProviders';
import MarkdownView from '../common/MarkdownView';

const QUICK_PROMPTS = [
  'আমার জন্মকুণ্ডলী অনুযায়ী ক্যারিয়ার ও অর্থের অবস্থা কেমন?',
  'বর্তমান দশা ও গোচরে কী সতর্কতা নেওয়া উচিত?',
  'বিবাহ ও দাম্পত্য জীবন নিয়ে বিস্তারিত বলো।',
];

function createEmptyChat(title = 'নতুন চ্যাট') {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function AiChatView({ onExit, onOpenDev }) {
  const { life, kp, profileSnapshot, maskName } = useApp();
  const { tr, bn, lang } = useI18n();

  const kundaliKey = useMemo(
    () => getKundaliKey(life, profileSnapshot),
    [life, profileSnapshot]
  );

  const [aiCfg, setAiCfg] = useState(loadAiConfig);
  const [chats, setChats] = useState(() => {
    if (!kundaliKey) return [];
    const existing = loadChatsForKundali(kundaliKey);
    return existing.length > 0 ? existing : [createEmptyChat('নতুন চ্যাট')];
  });
  const [activeChatId, setActiveChatId] = useState(() => {
    if (!kundaliKey) return null;
    const existing = loadChatsForKundali(kundaliKey);
    return existing.length > 0 ? existing[0].id : null;
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [processSteps, setProcessSteps] = useState([]);
  const [error, setError] = useState('');
  const [refreshingModels, setRefreshingModels] = useState(false);

  const bottomRef = useRef(null);

  // When active Kundali changes, load that Kundali's saved chat history
  useEffect(() => {
    if (!kundaliKey) {
      setChats([]);
      setActiveChatId(null);
      return;
    }
    const existing = loadChatsForKundali(kundaliKey);
    const list = existing.length > 0 ? existing : [createEmptyChat(tr('নতুন চ্যাট'))];
    setChats(list);
    setActiveChatId(list[0].id);
    setError('');
  }, [kundaliKey]);

  // Sync activeChatId if null
  useEffect(() => {
    if (!activeChatId && chats.length > 0) {
      setActiveChatId(chats[0].id);
    }
  }, [activeChatId, chats]);

  // Reload AI config whenever window focuses or DeveloperModal saves settings
  useEffect(() => {
    const sync = () => setAiCfg(loadAiConfig());
    window.addEventListener('focus', sync);
    window.addEventListener('jyotish:ai-config-updated', sync);
    const syncChats = () => {
      if (!kundaliKey) return;
      const existing = loadChatsForKundali(kundaliKey);
      if (existing.length > 0) {
        setChats(existing);
        setActiveChatId((cur) => cur || existing[0].id);
      }
    };
    window.addEventListener('jyotish:ai-chats-updated', syncChats);
    return () => {
      window.removeEventListener('focus', sync);
      window.removeEventListener('jyotish:ai-config-updated', sync);
      window.removeEventListener('jyotish:ai-chats-updated', syncChats);
    };
  }, []);

  // Persist chats strictly under current Kundali key
  useEffect(() => {
    if (kundaliKey && chats.length > 0) {
      saveChatsForKundali(kundaliKey, chats);
    }
  }, [kundaliKey, chats]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0] || null,
    [chats, activeChatId]
  );

  const activeProvider = useMemo(
    () =>
      aiCfg.providers.find((p) => p.id === aiCfg.activeProviderId) ||
      aiCfg.providers[0] ||
      null,
    [aiCfg]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages?.length, loading]);

  // Gate: Chatbot does NOT work without an open Kundali
  if (!life || !kundaliKey) {
    return (
      <div className="no-print flex h-[calc(100vh-65px)] w-full items-center justify-center bg-stone-100 p-6 dark:bg-slate-950">
        <div className="card max-w-md space-y-3 text-center">
          <h2 className="text-lg font-bold text-stone-900 dark:text-white">
            {tr('কোনো কুণ্ডলী খোলা নেই')}
          </h2>
          <p className={`text-sm ${MUTED}`}>
            {tr('AI চ্যাটবট শুধুমাত্র কোনো কুণ্ডলী খোলা থাকলে কাজ করে। আগে একটি জন্মকুণ্ডলী গণনা করুন বা সংরক্ষিত কুণ্ডলী থেকে খুলুন।')}
          </p>
          <button type="button" onClick={onExit} className="btn-primary px-5 py-2 text-xs">
            ← {tr('জ্যোতিষ অ্যাপে ফিরুন')}
          </button>
        </div>
      </div>
    );
  }

  const nativeName = maskName(profileSnapshot && profileSnapshot.name, tr('জাতক'));
  const meta = life.meta || {};

  const handleSelectProvider = async (id) => {
    const next = { ...aiCfg, activeProviderId: id };
    setAiCfg(next);
    saveAiConfig(next);
    const chosen = next.providers.find((p) => p.id === id);
    if (chosen && (!Array.isArray(chosen.models) || chosen.models.length === 0)) {
      handleRefreshModels(chosen, next);
    }
  };

  const handleSelectModel = (modelId) => {
    if (!activeProvider) return;
    const next = {
      ...aiCfg,
      providers: aiCfg.providers.map((p) =>
        p.id === activeProvider.id ? { ...p, model: modelId } : p
      ),
    };
    setAiCfg(next);
    saveAiConfig(next);
  };

  const handleRefreshModels = async (targetProv = activeProvider, baseCfg = aiCfg) => {
    if (!targetProv) return;
    setRefreshingModels(true);
    const res = await fetchProviderModels(targetProv);
    setRefreshingModels(false);
    if (res.models && res.models.length > 0) {
      const next = {
        ...baseCfg,
        providers: baseCfg.providers.map((p) => {
          if (p.id !== targetProv.id) return p;
          const nextModel = res.models.includes(p.model) ? p.model : res.models[0];
          return { ...p, models: res.models, model: nextModel };
        }),
      };
      setAiCfg(next);
      saveAiConfig(next);
    }
  };

  const handleNewChat = () => {
    const fresh = createEmptyChat(tr('নতুন চ্যাট'));
    setChats((prev) => [fresh, ...prev]);
    setActiveChatId(fresh.id);
    setError('');
  };

  const handleDeleteChat = (id, e) => {
    e.stopPropagation();
    setChats((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        const fresh = createEmptyChat(tr('নতুন চ্যাট'));
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === id) setActiveChatId(filtered[0].id);
      return filtered;
    });
  };

  const buildSystemPrompt = () => {
    const langName = lang === 'bn' ? 'Bengali' : lang === 'hi' ? 'Hindi' : 'English';
    let sys = `You are an expert Vedic Astrology (Parashari & KP) assistant inside the Jyotish Desktop App. You are answering questions specifically for the currently open Kundali below. Format responses cleanly using Markdown (headings, bullet points, bold highlights, and tables where helpful). Reply clearly in ${langName} (or match the user's question language).`;
    const compactChart = {
      name: (profileSnapshot && profileSnapshot.name) || 'Native',
      meta: life.meta,
      yogas: (life.yogas || []).map((y) => `${y.name} (${y.type})`),
      currentDasha: life.currentDasha
        ? {
            maha: life.currentDasha.mahadasha?.lord,
            antar: life.currentDasha.antardasha?.lord,
            pratyantar: life.currentDasha.pratyantardasha?.lord,
          }
        : null,
      planets: (life.planets || []).map((p) => `${p.planet}: ${p.rashi} H${p.house} (${p.nakshatra})`),
      kpPromise: kp ? kp.promise.map((x) => `${x.label}: ${x.verdict} (CSL ${x.csl})`) : undefined,
    };
    sys += `\n\nActive Kundali Data:\n${JSON.stringify(compactChart)}`;
    return sys;
  };

  const sendMessage = async (overrideText) => {
    const text = (overrideText !== undefined ? overrideText : input).trim();
    if (!text || loading || !activeChat || !life) return;
    setError('');

    const cfg = loadAiConfig();
    setAiCfg(cfg);
    const prov =
      cfg.providers.find((p) => p.id === cfg.activeProviderId) || cfg.providers[0];

    if (!prov || !prov.baseUrl) {
      setError(tr('ডেভেলপার অপশনস থেকে আগে একটি AI প্রোভাইডার কনফিগার করুন।'));
      return;
    }
    if (prov.preset !== 'ollama' && !prov.apiKey) {
      setError(tr('ডেভেলপার অপশনস → AI প্রোভাইডার-এ গিয়ে আপনার API Key সেভ করুন।'));
      return;
    }

    const userMsg = { role: 'user', content: text, ts: Date.now() };
    const updatedMessages = [...activeChat.messages, userMsg];
    const newTitle =
      activeChat.messages.length === 0 ? text.slice(0, 36) : activeChat.title;

    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? { ...c, title: newTitle, updatedAt: Date.now(), messages: updatedMessages }
          : c
      )
    );
    setInput('');
    setLoading(true);
    setProcessSteps([
      tr('কুণ্ডলী ও দশার ডেটা বিশ্লেষণ করা হচ্ছে…'),
      `${tr('সংযোগ হচ্ছে:')} ${prov.name} (${prov.model})…`,
    ]);

    const apiMessages = [
      { role: 'system', content: buildSystemPrompt() },
      ...updatedMessages.slice(-14).map((m) => ({ role: m.role, content: m.content })),
    ];

    try {
      const result = await sendAiChatRequest(prov, apiMessages);

      if (!result.ok) {
        setError(result.error || 'AI request failed');
      } else {
        const assistantMsg = {
          role: 'assistant',
          content: result.content,
          reasoning: result.reasoning || '',
          meta: {
            provider: prov.name,
            model: result.model || prov.model,
            usedChart: true,
          },
          ts: Date.now(),
        };
        setChats((prev) =>
          prev.map((c) =>
            c.id === activeChat.id
              ? { ...c, updatedAt: Date.now(), messages: [...updatedMessages, assistantMsg] }
              : c
          )
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setProcessSteps([]);
    }
  };

  return (
    <div className="no-print flex h-[calc(100vh-65px)] w-full overflow-hidden bg-stone-100 dark:bg-slate-950">
      {/* LEFT SIDEBAR: KUNDALI-SCOPED MULTIPLE CHAT HISTORY */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-stone-200 p-3 dark:border-slate-800">
          <div className="mb-2 rounded-lg bg-saffron-50 px-2.5 py-1.5 text-xs dark:bg-saffron-950/40">
            <div className="truncate font-bold text-saffron-900 dark:text-saffron-300">
              {nativeName}
            </div>
            <div className={`truncate text-[10px] ${MUTED}`}>
              {bn(meta.lagna)} · {bn(meta.moonRashi)}
            </div>
          </div>
          <button type="button" onClick={handleNewChat} className="btn-primary w-full py-2 text-xs">
            + {tr('নতুন চ্যাট')}
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          <div className={`flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider ${MUTED}`}>
            <span>{tr('চ্যাট হিস্ট্রি')}</span>
            <span className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">
              {chats.length}
            </span>
          </div>
          {chats.map((c) => {
            const isSel = activeChat && c.id === activeChat.id;
            return (
              <div
                key={c.id}
                onClick={() => {
                  setActiveChatId(c.id);
                  setError('');
                }}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition ${
                  isSel
                    ? 'bg-saffron-50 font-semibold text-saffron-800 dark:bg-saffron-900/30 dark:text-saffron-300'
                    : 'text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate">{c.title || tr('নতুন চ্যাট')}</div>
                  <div className={`text-[10px] ${MUTED}`}>
                    {c.messages.length} {tr('টি বার্তা')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDeleteChat(c.id, e)}
                  className="rounded p-1 text-stone-400 opacity-60 hover:bg-rose-100 hover:text-rose-700 group-hover:opacity-100 dark:hover:bg-rose-900/40"
                  title={tr('মুছুন')}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>

        <div className="border-t border-stone-200 p-3 dark:border-slate-800">
          <button type="button" onClick={onExit} className="btn-ghost w-full py-1.5 text-xs">
            ← {tr('জ্যোতিষ অ্যাপে ফিরুন')}
          </button>
        </div>
      </aside>

      {/* MAIN FULL-SCREEN CHAT AREA */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              {tr('AI জ্যোতিষ চ্যাটবট')}
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              ✓ {nativeName} · {meta.birthLocal}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="AI Provider"
              className="input w-auto py-1 text-xs font-semibold"
              value={activeProvider ? activeProvider.id : ''}
              onChange={(e) => handleSelectProvider(e.target.value)}
            >
              {aiCfg.providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {activeProvider && (
              <div className="flex items-center gap-1">
                <select
                  aria-label="AI Model"
                  className="input w-auto max-w-[210px] py-1 text-xs font-semibold"
                  value={activeProvider.model || ''}
                  onChange={(e) => handleSelectModel(e.target.value)}
                >
                  {Array.from(
                    new Set([
                      ...(Array.isArray(activeProvider.models) ? activeProvider.models : []),
                      ...(activeProvider.model ? [activeProvider.model] : []),
                    ])
                  ).map((mId) => (
                    <option key={mId} value={mId}>
                      {mId}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleRefreshModels()}
                  disabled={refreshingModels}
                  title={tr('মডেল লোড করুন')}
                  className="btn-ghost px-2 py-1 text-xs"
                >
                  {refreshingModels ? '…' : '↻'}
                </button>
              </div>
            )}
            <button type="button" onClick={onOpenDev} className="btn-ghost px-3 py-1 text-xs">
              {tr('AI সেটিংস (ডেভেলপার)')}
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {activeChat && activeChat.messages.length === 0 && !loading && (
            <div className="mx-auto max-w-2xl space-y-4 py-12 text-center">
              <div className="text-2xl font-bold text-stone-900 dark:text-white">
                {tr('যেকোনো বিষয়ে প্রশ্ন করুন')}
              </div>
              <p className={`text-sm ${MUTED}`}>
                {tr('বাংলা, ইংরেজি বা হিন্দিতে লিখুন। উত্তরগুলো সুন্দরভাবে ফরম্যাট করা Markdown/HTML আকারে দেখাবে।')}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(tr(qp))}
                    className={`chip ${TONE.slate} cursor-pointer px-3 py-1.5 hover:opacity-80`}
                  >
                    {tr(qp)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeChat &&
            activeChat.messages.map((m, idx) => (
              <div
                key={idx}
                className={`mx-auto flex max-w-4xl ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'user' ? (
                  <div className="max-w-[78%] whitespace-pre-wrap rounded-2xl bg-saffron-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                    {m.content}
                  </div>
                ) : (
                  <div className="w-full max-w-[90%] space-y-2 rounded-2xl border border-stone-200 bg-white p-4 text-stone-800 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    {/* Collapsible Thinking & Background Process block */}
                    <details className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
                      <summary className="cursor-pointer font-semibold text-stone-600 dark:text-slate-300">
                        {tr('ব্যাকগ্রাউন্ড প্রসেস ও থিঙ্কিং')}
                        {m.meta && ` · ${m.meta.provider} (${m.meta.model})`}
                      </summary>
                      <div className={`mt-2 space-y-1.5 border-t border-stone-200 pt-2 dark:border-slate-700 ${MUTED}`}>
                        <div>
                          • {tr('ব্যবহৃত প্রোভাইডার:')}{' '}
                          <span className="font-semibold">{m.meta?.provider}</span> ({m.meta?.model})
                        </div>
                        <div>
                          • {tr('কুণ্ডলী কনটেক্সট:')}{' '}
                          {tr('হ্যাঁ (জন্মছক ও দশা যুক্ত)')}
                        </div>
                        {m.reasoning && (
                          <div className="mt-1 whitespace-pre-wrap rounded bg-white p-2 font-mono text-[11px] text-stone-700 dark:bg-slate-950 dark:text-slate-300">
                            {m.reasoning}
                          </div>
                        )}
                      </div>
                    </details>

                    {/* Rendered Markdown -> HTML */}
                    <MarkdownView content={m.content} />
                  </div>
                )}
              </div>
            ))}

          {/* Live Thinking / Background Process Indicator */}
          {loading && (
            <div className="mx-auto max-w-4xl">
              <details
                open
                className="max-w-[80%] rounded-2xl border border-saffron-300 bg-saffron-50/70 p-3 text-xs dark:border-saffron-700/60 dark:bg-saffron-950/30"
              >
                <summary className="flex cursor-pointer items-center gap-2 font-bold text-saffron-800 dark:text-saffron-300">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                  <span>{tr('থিঙ্কিং ও ব্যাকগ্রাউন্ড প্রসেস চলছে…')}</span>
                </summary>
                <ul className="mt-2 space-y-1 pl-6 text-stone-700 dark:text-slate-300">
                  {processSteps.map((st, sidx) => (
                    <li key={sidx}>• {st}</li>
                  ))}
                </ul>
              </details>
            </div>
          )}

          {error && (
            <div className="mx-auto max-w-4xl rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-4xl gap-2">
            <textarea
              rows={2}
              className="input resize-none"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={tr('আপনার প্রশ্ন লিখুন (Enter চাপলে পাঠাবে)…')}
            />
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={() => sendMessage()}
              className="btn-primary px-6"
            >
              {tr('পাঠান')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
