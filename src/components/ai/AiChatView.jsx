import { buildAgePromptContext } from '../../utils/ageTimeline';
import AiThinkingPanel from './AiThinkingPanel';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { postJSON } from '../../api/client';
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
import NorthChart from '../common/NorthChart';
import { Grid3x3 } from '../numerology/NumeroMainTab';
import { buildVargaData, VARGAS } from '../../utils/varga';
import { trackUsage } from '../../utils/deviceTracker';

const QUICK_PROMPTS = [
  'আমি চাকরি করব না ব্যবসা? কোন ব্যবসাগুলো আমার জন্য শুভ?',
  'আমার লোন কেন হয়েছে, কবে ও কিভাবে মিটবে?',
  'বাড়ি, জমি ও গাড়ি কেনার যোগ কখন আছে?',
  'বিয়ে কবে হবে, দেরি হলে কারণ কী, কোথায় ও কত দূরে হবে?',
  'বর্তমান দশা ও গ্রহের অবস্থান অনুযায়ী প্রতিকার কী?',
];

function createEmptyChat(title = 'নতুন চ্যাট') {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function AiChatView({ onExit }) {
  const { life, pred, kp, kpLoading, ensureKp, numero, numeroLoading, ensureNumero, params, profileSnapshot, maskName } = useApp();
  const { tr, bn, lang, pick } = useI18n();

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
  const [thinkingSteps, setThinkingSteps] = useState([]);
  const [thinkingStartedAt, setThinkingStartedAt] = useState(null);
  const [error, setError] = useState('');
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [showInspector, setShowInspector] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('jyotish.chat.leftSidebarOpen');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const toggleLeftSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowHistoryDrawer((v) => !v);
    } else {
      setDesktopSidebarOpen((v) => {
        const next = !v;
        try { localStorage.setItem('jyotish.chat.leftSidebarOpen', String(next)); } catch {}
        return next;
      });
    }
  };
  const [miniVarga, setMiniVarga] = useState('D1');
  const [analysisSummary, setAnalysisSummary] = useState(null);
  const [kpInspectorTab, setKpInspectorTab] = useState('promise');
  const [selectedKpTopic, setSelectedKpTopic] = useState(null);
  const [selectedKpCusp, setSelectedKpCusp] = useState(null);
  const [selectedNumKey, setSelectedNumKey] = useState('mulank');
  const [inspectorTab, setInspectorTab] = useState('varga');
  const [selectedTransitPlanet, setSelectedTransitPlanet] = useState(null);

  const bottomRef = useRef(null);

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

  // Auto-load KP & Numerology when Astro-GPT is open so side inspector is always populated
  useEffect(() => {
    if (life && !kp && !kpLoading && ensureKp) {
      ensureKp().catch(() => {});
    }
    if (life && !numero && !numeroLoading && ensureNumero) {
      ensureNumero().catch(() => {});
    }
  }, [life, kp, kpLoading, ensureKp, numero, numeroLoading, ensureNumero]);

  // Consume direct ? Ask-AI prompts from NorthChart or Numerology Lo-Shu Grid
  useEffect(() => {
    const checkPending = (ev) => {
      if (typeof window === 'undefined') return;
      const pending = (ev && ev.detail && ev.detail.question) ? ev.detail : window.__jyotishPendingAiPrompt;
      if (pending && pending.question && activeChat && life && !loading) {
        delete window.__jyotishPendingAiPrompt;
        if (pending.varga) setMiniVarga(pending.varga);
        sendMessage(pending.question);
      }
    };
    checkPending();
    window.addEventListener('jyotish:ask-ai', checkPending);
    return () => window.removeEventListener('jyotish:ask-ai', checkPending);
  }, [activeChat, life, loading]);

  // Persist chats strictly under current Kundali key
  useEffect(() => {
    if (kundaliKey && chats.length > 0) {
      saveChatsForKundali(kundaliKey, chats);
    }
  }, [kundaliKey, chats]);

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
  const d1Data = buildVargaData(life, 'D1', bn, tr, pick);
  const d9Data = buildVargaData(life, 'D9', bn, tr, pick);
  const activeVargaData = buildVargaData(life, miniVarga, bn, tr, pick);
  const vargottamaPlanets = (d1Data?.planets || [])
    .filter((p) => {
      const p9 = (d9Data?.planets || []).find((x) => x.name === p.name);
      return p9 && p9.signIdx === p.signIdx;
    })
    .map((p) => bn(p.name));

  const reduceNum = (n) => {
    let x = Number(n) || 0;
    while (x > 9) x = String(x).split('').reduce((a, b) => a + Number(b), 0);
    return x;
  };
  let mulank = '-';
  let bhagyank = '-';
  let personalYear = '-';
  if (params && params.date) {
    const parts = String(params.date).split('-').map(Number);
    if (parts.length === 3 && parts[2]) {
      mulank = reduceNum(parts[2]);
      bhagyank = reduceNum(String(params.date).replace(/\D/g, '').split('').reduce((a, b) => a + Number(b), 0));
      const curYr = new Date().getFullYear();
      personalYear = reduceNum(parts[2] + parts[1] + reduceNum(curYr));
    }
  }
  const loshuCounts = {};
  if (params && params.date) {
    for (const ch of String(params.date).replace(/\D/g, '')) {
      const d = Number(ch);
      if (d >= 1 && d <= 9) loshuCounts[d] = (loshuCounts[d] || 0) + 1;
    }
  }
  if (typeof mulank === 'number') loshuCounts[mulank] = (loshuCounts[mulank] || 0) + 1;
  if (typeof bhagyank === 'number') loshuCounts[bhagyank] = (loshuCounts[bhagyank] || 0) + 1;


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
    const ageCtx = buildAgePromptContext(life, profileSnapshot, lang);
    if (ageCtx) sys += `\n\nAge & Life Timeline (DOB-Calculated):\n${ageCtx}`;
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
    const hasExternalAi = Boolean(prov && prov.baseUrl && (prov.preset === 'ollama' || prov.apiKey));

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
    const wsCfg = cfg.webSearch || { enabled: true, provider: 'sandbox', region: 'India' };
    const useWeb = wsCfg.enabled !== false;

    const startTs = Date.now();
    setThinkingStartedAt(startTs);
    const initialSteps = [
      {
        id: 'intent',
        title: tr('প্রশ্নের উদ্দেশ্য ও ভাষা শনাক্তকরণ'),
        detail: text.slice(0, 90) + (text.length > 90 ? '…' : ''),
        module: 'Intent',
        status: 'active',
      },
      {
        id: 'chart',
        title: tr('কুণ্ডলী, নক্ষত্র পদ, দশা ও KP বিশ্লেষণ'),
        detail: tr('জন্মছকের গ্রহ অবস্থান, রাশি ও সক্রিয় দশা মিলিয়ে দেখা হচ্ছে…'),
        module: 'Vedic + KP',
        status: 'active',
      },
      ...(useWeb
        ? [{
            id: 'web',
            title: tr('লাইভ ওয়েব ও মার্কেট ট্রেন্ড অনুসন্ধান'),
            detail: tr('বাস্তব উদাহরণ ও সাম্প্রতিক তথ্য সংগ্রহ করা হচ্ছে…'),
            module: 'Web Search',
            status: 'active',
          }]
        : []),
      {
        id: 'llm',
        title: hasExternalAi
          ? `${tr('AI উত্তর সংশ্লেষণ')}: ${prov.name}`
          : tr('জ্যোতিষ নলেজ ইঞ্জিন উত্তর তৈরি'),
        detail: hasExternalAi
          ? `${tr('মডেল')}: ${prov.model}`
          : tr('নিয়ম ও চার্টের ভিত্তিতে সরাসরি উত্তর প্রস্তুত হবে'),
        module: hasExternalAi ? (prov.model || 'LLM') : 'Astro-GPT KB',
        status: 'pending',
      },
    ];
    setThinkingSteps(initialSteps);
    setProcessSteps(initialSteps.map((s) => s.title));
    const liveTrace = initialSteps.map((s) => ({ ...s }));
    const patchStep = (id, patch) => {
      const idx = liveTrace.findIndex((s) => s.id === id);
      if (idx !== -1) liveTrace[idx] = { ...liveTrace[idx], ...patch };
      setThinkingSteps(liveTrace.map((s) => ({ ...s })));
    };

    try {
      const kbPromise = postJSON('astro-gpt', {
        ...params,
        question: text,
        lang,
        kp: kp ? { promise: kp.promise } : undefined,
      });
      const wsProv = wsCfg.provider || 'sandbox';
      const webPromise = useWeb
        ? ((wsProv === 'electron-sandbox' || wsProv === 'sandbox') && typeof window !== 'undefined' && window.desktop?.webSearchSandbox
            ? window.desktop.webSearchSandbox({
                question: text,
                region: wsCfg.region || 'India',
                maxResults: 4,
              })
            : postJSON('web-search', {
                question: text,
                provider: wsProv,
                apiKey: wsCfg.apiKey || '',
                region: wsCfg.region || 'India',
                lang,
                maxResults: 4,
              })
          ).catch(() => null)
        : Promise.resolve(null);

      const [kbRes, webRes] = await Promise.all([kbPromise, webPromise]);
      const kbContent = kbRes && kbRes.success ? kbRes.answerMarkdown : '';
      const kbIntents = Array.isArray(kbRes?.analysisSummary?.intents) ? kbRes.analysisSummary.intents : [];
      patchStep('intent', {
        status: 'done',
        detail: kbIntents.length
          ? `${tr('শনাক্ত টপিক')}: ${kbIntents.join(', ')}`
          : tr('সাধারণ জ্যোতিষ প্রশ্ন হিসেবে শনাক্ত'),
      });
      patchStep('chart', {
        status: 'done',
        detail: life?.meta?.lagna
          ? `${tr('লগ্ন')}: ${life.meta.lagna}${life.meta.moonRashi ? ` · ${tr('রাশি')}: ${life.meta.moonRashi}` : ''}`
          : tr('জন্মছক ও দশার তথ্য যুক্ত করা হয়েছে'),
      });
      if (useWeb) {
        const wCount = webRes && webRes.ok && Array.isArray(webRes.results) ? webRes.results.length : 0;
        patchStep('web', {
          status: wCount > 0 ? 'done' : 'error',
          meta: `${wCount} src`,
          detail: wCount > 0
            ? `${wCount}${tr('টি লাইভ তথ্যসূত্র পাওয়া গেছে')}`
            : tr('কোনো অতিরিক্ত ওয়েব ফলাফল পাওয়া যায়নি'),
        });
      }
      patchStep('llm', { status: 'active' });
      if (kbRes && kbRes.success && kbRes.analysisSummary) {
        setAnalysisSummary(kbRes.analysisSummary);
        if (kbRes.analysisSummary.recommendedVarga) {
          setMiniVarga(kbRes.analysisSummary.recommendedVarga);
        }
      }

      const webResults = webRes && webRes.ok && Array.isArray(webRes.results) ? webRes.results : [];
      const webAnswer = webRes && webRes.answer ? webRes.answer : '';
      const webContextBlock = webResults.length > 0
        ? `\n\nLive Web Market Trends & Practical Data (Query: "${webRes.query}"):\n` +
          (webAnswer ? `Direct Summary: ${webAnswer}\n` : '') +
          webResults.map((r, i) => `[${i + 1}] ${r.title} (${r.domain}): ${r.snippet} | URL: ${r.url}`).join('\n')
        : '';

      const qLang = (kbRes && kbRes.lang) || (/[ঀ-৿]/.test(text) ? 'bn' : /[ऀ-ॿ]/.test(text) ? 'hi' : 'en');
      const webShort = (webRes && (webRes.shortSummary || webRes.answer)) || '';
      let finalContent = kbContent;
      if (webResults.length > 0 && !hasExternalAi) {
        const webHeading =
          qLang === 'bn'
            ? 'লোকাল রিসার্চ স্যান্ডবক্স · মার্কেট ট্রেন্ড ও বাস্তব উদাহরণ'
            : qLang === 'hi'
            ? 'लोकल रिसर्च सैंडबॉक्स · लाइव मार्केट ट्रेंड और उदाहरण'
            : 'Local Research Sandbox · Market Trends & Practical Examples';
        const readMoreLbl = qLang === 'bn' ? 'বিস্তারিত পড়ুন (Read More) →' : qLang === 'hi' ? 'विस्तार से पढ़ें (Read More) →' : 'Read More Details →';
        const liveNotes = webResults
          .slice(0, 4)
          .map((r) => `- **${r.title}** (${r.domain}): ${r.shortSummary || r.snippet} [${readMoreLbl}](${r.url})`)
          .join('\n');
        finalContent += `\n\n### 🌐 ${webHeading}\n${webShort ? `> ${webShort}\n\n` : ''}${liveNotes}`;
      }

      let finalReasoning = '';
      let finalMeta = {
        provider: tr('জ্যোতিষ নলেজ ইঞ্জিন'),
        model: webResults.length > 0 ? 'Astro-GPT KB + Web' : 'Astro-GPT KB',
        usedChart: true,
        usedWeb: webResults.length > 0,
      };

      if (hasExternalAi) {
        let sysPrompt = kbContent
          ? `${buildSystemPrompt()}\n\nComputed Vedic & KP Knowledge Base Analysis:\n${kbContent}`
          : buildSystemPrompt();
        if (webContextBlock) {
          sysPrompt += `${webContextBlock}\n\nInstruction: Act as a senior Astrologer + Business/Life Strategist Consultant. Ground your response by combining the Vedic/KP/Numerology findings with real-world market trends, demand, practical examples, and a clear step-by-step action strategy based on the Live Web Data above. Reply strictly in the same language as the user's question (Bengali if Bengali, Hindi if Hindi, English if English).`;
        }
        const apiMessages = [
          { role: 'system', content: sysPrompt },
          ...updatedMessages.slice(-14).map((m) => ({ role: m.role, content: m.content })),
        ];
        const result = await sendAiChatRequest(prov, apiMessages, { feature: 'ai-chat', label: text.slice(0, 80) });
        if (result && result.ok && result.content) {
          finalContent = result.content;
          finalReasoning = result.reasoning || '';
          finalMeta = {
            provider: prov.name,
            model: result.model || prov.model,
            usedChart: true,
          };
        } else if (!finalContent) {
          setError((result && result.error) || 'AI request failed');
          setLoading(false);
          setProcessSteps([]);
          return;
        }
      }

      if (!finalContent) {
        setError(tr('উত্তর তৈরি করা যায়নি।'));
      } else {
        patchStep('llm', {
          status: 'done',
          meta: `${((Date.now() - startTs) / 1000).toFixed(1)}s`,
          detail: hasExternalAi
            ? `${finalMeta.provider} (${finalMeta.model}) · ${tr('উত্তর সম্পন্ন')}`
            : tr('নলেজ ইঞ্জিন থেকে উত্তর সম্পন্ন'),
        });
        const assistantMsg = {
          role: 'assistant',
          content: finalContent,
          reasoning: finalReasoning,
          thinkingSteps: liveTrace.map((s) => ({ ...s })),
          thinkingDurationMs: Date.now() - startTs,
          meta: finalMeta,
          sources: webResults,
          broadDetails: webRes?.broadDetails || '',
          webEngine: webRes?.engine || wsProv,
          webQuery: webRes?.query || '',
          ts: Date.now(),
        };
        setChats((prev) =>
          prev.map((c) =>
            c.id === activeChat.id
              ? { ...c, updatedAt: Date.now(), messages: [...updatedMessages, assistantMsg] }
              : c
          )
        );
        const detectedIntents = Array.isArray(kbRes?.analysisSummary?.intents)
          ? kbRes.analysisSummary.intents
          : [];
        const answerPreview = finalContent
          .replace(/[#>*_`]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 240);
        trackUsage({
          eventType: 'astro_gpt_chat',
          feature: detectedIntents[0] || 'astro-gpt',
          tabId: 'ai-chat',
          profileName: params?.name || life?.meta?.name || '',
          details: {
            question: text.slice(0, 500),
            intents: detectedIntents,
            topic: detectedIntents.join(', ') || 'General Astrology',
            lang: qLang,
            provider: finalMeta.provider,
            model: finalMeta.model,
            usedWeb: Boolean(finalMeta.usedWeb || webResults.length > 0),
            sourcesCount: webResults.length,
            profileName: params?.name || life?.meta?.name || '',
            answerPreview,
            fullAnswer: finalContent.slice(0, 4000),
          },
        });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setProcessSteps([]);
    }
  };

  return (
    <div className="no-print relative flex h-[calc(100dvh-60px)] w-full overflow-hidden bg-stone-100 dark:bg-slate-950 sm:h-[calc(100vh-65px)]">
      {/* Mobile backdrop for left chat history drawer */}
      {showHistoryDrawer && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={() => setShowHistoryDrawer(false)}
        />
      )}
      {/* LEFT SIDEBAR: KUNDALI-SCOPED MULTIPLE CHAT HISTORY */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(84vw,270px)] shrink-0 flex-col border-r border-stone-200 bg-white shadow-2xl transition-all duration-200 dark:border-slate-800 dark:bg-slate-900 md:static md:z-auto md:translate-x-0 md:shadow-none ${
          showHistoryDrawer ? 'translate-x-0' : '-translate-x-full'
        } ${desktopSidebarOpen ? 'md:flex md:w-64' : 'md:hidden'}`}
      >
        <div className="border-b border-stone-200 p-3 dark:border-slate-800">
          <div className="mb-2 rounded-lg bg-saffron-50 px-2.5 py-1.5 text-xs dark:bg-saffron-950/40">
            <div className="truncate font-bold text-saffron-900 dark:text-saffron-300">
              {nativeName}
            </div>
            <div className={`truncate text-[10px] ${MUTED}`}>
              {bn(meta.lagna)} · {bn(meta.moonRashi)}
            </div>
            {life.currentDasha?.mahadasha && (
              <div className="mt-1 truncate text-[10px] font-medium text-amber-800 dark:text-amber-300">
                {tr('দশা')}: {bn(life.currentDasha.mahadasha.lord)} / {bn(life.currentDasha.antardasha?.lord || '')}
              </div>
            )}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(life.planets || []).slice(0, 9).map((p) => (
                <span key={p.planet} className="rounded bg-white/80 px-1 py-0.5 text-[9px] text-stone-700 dark:bg-slate-900 dark:text-slate-300">
                  {bn(p.planet)} H{p.house}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleNewChat} className="btn-primary flex-1 py-2 text-xs">
              + {tr('নতুন চ্যাট')}
            </button>
            <button
              type="button"
              onClick={toggleLeftSidebar}
              className="btn-ghost shrink-0 px-2.5 py-2 text-xs"
              title={tr('চ্যাট প্যানেল লুকান')}
            >
              ⟨
            </button>
          </div>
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
                  setShowHistoryDrawer(false);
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 py-2 sm:px-5 sm:py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLeftSidebar}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-stone-50 text-sm font-bold text-stone-800 transition hover:bg-amber-50 dark:border-amber-700/50 dark:bg-[#2a200a] dark:text-amber-100 dark:hover:bg-amber-900/50"
              title={desktopSidebarOpen ? tr('চ্যাট প্যানেল লুকান') : tr('চ্যাট প্যানেল দেখুন')}
              aria-label="Toggle chat history"
            >
              {desktopSidebarOpen ? '◧' : '☰'}
            </button>
            <h2 className="truncate text-sm font-bold text-stone-900 sm:text-base dark:text-white">
              {tr('AI জ্যোতিষ চ্যাটবট')}
            </h2>
            <span className="hidden truncate rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline-flex dark:bg-emerald-900/40 dark:text-emerald-300">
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
                  className="input w-auto max-w-[130px] py-1 text-xs font-semibold sm:max-w-[210px]"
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
            <button
              type="button"
              onClick={() => setShowInspector((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                showInspector
                  ? 'border-saffron-400 bg-saffron-50 text-saffron-800 dark:border-saffron-700 dark:bg-saffron-950/50 dark:text-saffron-200'
                  : 'border-stone-300 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              📊 {tr('চার্ট ও সামারি')}
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:space-y-4 sm:p-5">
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
                  <div className="max-w-[88%] whitespace-pre-wrap rounded-2xl bg-gradient-to-r from-[#b87e0c] to-[#946104] px-3.5 py-2 text-sm leading-relaxed text-white shadow-sm sm:max-w-[78%] sm:px-4 sm:py-2.5 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950">
                    {m.content}
                  </div>
                ) : (
                  <div className="w-full max-w-[96%] space-y-2 rounded-2xl border border-stone-200 bg-white p-3 text-stone-800 shadow-sm sm:max-w-[90%] sm:p-4 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    {/* Collapsible Gemini-style Thinking & Module Trace */}
                    <AiThinkingPanel
                      active={false}
                      defaultOpen={false}
                      title={`${tr('থিঙ্কিং প্রসেস ও ব্যবহৃত মডিউল')}${m.thinkingDurationMs ? ` (${(m.thinkingDurationMs / 1000).toFixed(1)}s)` : ''}`}
                      subtitle={m.meta ? `${m.meta.provider} · ${m.meta.model}` : ''}
                      steps={
                        Array.isArray(m.thinkingSteps) && m.thinkingSteps.length
                          ? m.thinkingSteps
                          : [
                              {
                                id: 'ctx',
                                title: tr('কুণ্ডলী কনটেক্সট ও দশা বিশ্লেষণ'),
                                detail: tr('জন্মছক ও সক্রিয় দশা যুক্ত করা হয়েছিল'),
                                module: 'Vedic + KP',
                                status: 'done',
                              },
                              {
                                id: 'prov',
                                title: `${tr('ব্যবহৃত প্রোভাইডার:')} ${m.meta?.provider || 'Astro-GPT'}`,
                                detail: m.meta?.model || '',
                                module: m.meta?.model || 'AI',
                                status: 'done',
                              },
                            ]
                      }
                    />
                    {m.reasoning && (
                      <details className="rounded-lg border border-stone-200/80 bg-stone-50/70 px-3 py-1.5 text-[11px] dark:border-slate-700/80 dark:bg-slate-800/40">
                        <summary className="cursor-pointer font-semibold text-stone-600 dark:text-slate-300">
                          💭 {tr('মডেলের রিজনিং নোট')}
                        </summary>
                        <div className="mt-1.5 whitespace-pre-wrap rounded bg-white p-2 font-mono text-[10.5px] text-stone-700 dark:bg-slate-950 dark:text-slate-300">
                          {m.reasoning}
                        </div>
                      </details>
                    )}

                    {/* Rendered Markdown -> HTML */}
                    <MarkdownView content={m.content} />

                    {Array.isArray(m.sources) && m.sources.length > 0 && (
                      <div className="mt-2 space-y-2 border-t border-stone-200 pt-2 dark:border-slate-700">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                            🌐 {tr('লাইভ ওয়েব ও মার্কেট তথ্যসূত্র')} {m.webEngine ? `(${m.webEngine})` : ''}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {m.sources.map((s, sIdx) => (
                            <a
                              key={sIdx}
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              title={s.broadExtract || s.snippet}
                              className="inline-flex max-w-[280px] items-center gap-1 truncate rounded-lg border border-sky-200 bg-sky-50/70 px-2 py-1 text-[10px] font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
                            >
                              <span>🔗</span>
                              <span className="truncate">{s.domain || s.title} · Read More →</span>
                            </a>
                          ))}
                        </div>
                        {m.broadDetails && (
                          <details className="rounded-lg border border-sky-200/80 bg-sky-50/40 px-2.5 py-1.5 text-[11px] dark:border-sky-800/60 dark:bg-sky-950/20">
                            <summary className="cursor-pointer font-bold text-sky-900 dark:text-sky-200">
                              📄 {tr('বিস্তারিত রিসার্চ ও সম্পূর্ণ আর্টিকেল সারসংক্ষেপ দেখুন (Broad Details)')}
                            </summary>
                            <div className="mt-1.5">
                              <MarkdownView content={m.broadDetails} />
                            </div>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

          {/* Live Gemini-style Thinking / Background Process Indicator */}
          {loading && (
            <div className="mx-auto max-w-4xl">
              <div className="max-w-[92%] sm:max-w-[82%]">
                <AiThinkingPanel
                  active={true}
                  defaultOpen={true}
                  startedAt={thinkingStartedAt}
                  title={tr('থিঙ্কিং ও ব্যাকগ্রাউন্ড প্রসেস চলছে…')}
                  subtitle={tr('প্রতিটি মডিউল থেকে ডেটা নিয়ে বিশ্লেষণ করা হচ্ছে')}
                  steps={thinkingSteps}
                />
              </div>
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
        <div className="border-t border-stone-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-2 flex max-w-4xl flex-wrap items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                const cur = aiCfg.webSearch?.enabled !== false;
                const next = {
                  ...aiCfg,
                  webSearch: { ...(aiCfg.webSearch || { provider: 'duckduckgo', region: 'India' }), enabled: !cur },
                };
                setAiCfg(next);
                saveAiConfig(next);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-bold transition ${
                aiCfg.webSearch?.enabled !== false
                  ? 'border-sky-400 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200'
                  : 'border-stone-300 bg-stone-100 text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <span>🌐</span>
              <span>
                {aiCfg.webSearch?.enabled !== false
                  ? tr('লাইভ ওয়েব ও মার্কেট সার্চ: চালু')
                  : tr('লাইভ ওয়েব সার্চ: বন্ধ')}
              </span>
            </button>
            <span className={MUTED}>
              {tr('প্রোভাইডার')}: <strong>{aiCfg.webSearch?.provider || 'duckduckgo'}</strong> ({aiCfg.webSearch?.region || 'India'})
            </span>
          </div>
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
              className="btn-primary shrink-0 px-4 text-xs sm:px-6 sm:text-sm"
            >
              {tr('পাঠান')}
            </button>
          </div>
        </div>
      </div>
      {/* Right-Side Live Chart & Beginner Analysis Inspector */}
      {/* RIGHT SIDEBAR: LIVE GRAPHICAL CHARTS, 16+ VARGAS, TRANSIT, KP & NUMEROLOGY INSPECTOR */}
      {showInspector && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden"
            onClick={() => setShowInspector(false)}
          />
          <aside className="fixed inset-y-0 right-0 z-40 flex w-[min(92vw,360px)] flex-col overflow-y-auto border-l border-stone-200 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900 lg:static lg:z-auto lg:w-[380px] lg:shrink-0 lg:shadow-none xl:w-[400px]">
          <div className="mb-2 flex items-center justify-between border-b border-stone-200 pb-2 dark:border-slate-800">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-saffron-700 dark:text-amber-300">
                {tr('লাইভ চার্ট ও জ্যোতিষ ইন্সপেক্টর')}
              </div>
              <div className={`text-[10px] ${MUTED}`}>
                {tr('ষোড়শবর্গ (১৬+), গোচর, কেপি ও নিউমেরোলজি')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInspector(false)}
              className="rounded-lg px-2 py-1 text-xs text-stone-500 hover:bg-stone-100 dark:text-slate-400 md:hidden"
            >
              ✕
            </button>
          </div>

          {/* Core Vedic Identity Strip */}
          <div className="mb-2.5 rounded-xl border border-amber-200/80 bg-amber-50/50 p-2 text-[11px] dark:border-amber-800/40 dark:bg-amber-950/20">
            <div className="flex flex-wrap items-center justify-between gap-1 text-stone-800 dark:text-slate-200">
              <span><strong>{tr('লগ্ন')}:</strong> {bn(meta.lagna) || '—'}</span>
              <span><strong>{tr('চন্দ্র')}:</strong> {bn(meta.moonRashi) || '—'}</span>
              <span><strong>{tr('নক্ষত্র')}:</strong> {bn((life.planets || []).find((p) => p.planet === 'Chandra')?.nakshatra) || '—'}</span>
            </div>
            {life.currentDasha && (
              <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-stone-600 dark:text-slate-400">
                <span>
                  {tr('দশা')}: <strong className="text-stone-800 dark:text-slate-200">{bn(life.currentDasha.mahadasha?.lord)} / {bn(life.currentDasha.antardasha?.lord)}</strong>
                </span>
                {analysisSummary && (
                  <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                    H{analysisSummary.focusHouses.join(', H')} · {analysisSummary.recommendedVarga}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 4-Tab Switcher */}
          <div className="mb-2.5 grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-slate-800">
            {[
              { id: 'varga', label: 'বর্গ (১৬+)', icon: '📊' },
              { id: 'transit', label: 'গোচর', icon: '🪐' },
              { id: 'kp', label: 'কেপি (KP)', icon: '📐' },
              { id: 'numero', label: 'সংখ্যা', icon: '🔢' },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setInspectorTab(tb.id)}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[10px] font-bold transition ${
                  inspectorTab === tb.id
                    ? 'bg-gradient-to-r from-[#b87e0c] to-[#946104] text-white shadow-sm dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950'
                    : 'text-stone-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <span className="text-xs leading-none">{tb.icon}</span>
                <span className="mt-0.5">{tr(tb.label)}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: ALL 16+ DIVISIONAL CHARTS (SHODASHVARGA) */}
          {inspectorTab === 'varga' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-2 dark:border-slate-700 dark:bg-slate-800/40">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-stone-800 dark:text-slate-200">
                    {tr('সম্পূর্ণ ষোড়শবর্গ চার্ট')} ({VARGAS.length})
                  </span>
                  {activeVargaData && (
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${activeVargaData.tone}`}>
                      {tr(activeVargaData.verdict)}
                    </span>
                  )}
                </div>

                {/* All 18 Varga Pills */}
                <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto pr-1">
                  {VARGAS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setMiniVarga(v.id)}
                      title={`${v.name} — ${v.area}`}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                        miniVarga === v.id
                          ? 'bg-gradient-to-r from-[#b87e0c] to-[#946104] text-white shadow-sm dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950'
                          : 'bg-white text-stone-700 hover:bg-amber-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {v.id}
                    </button>
                  ))}
                </div>

                {(() => {
                  const vInfo = VARGAS.find((v) => v.id === miniVarga) || VARGAS[0];
                  return (
                    <div className="mt-2 rounded-lg border border-stone-200/80 bg-white p-2 text-[11px] dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-saffron-700 dark:text-amber-300">{tr(vInfo.name)}</div>
                          <div className={`text-[10px] font-semibold ${MUTED}`}>{tr(vInfo.area)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            sendMessage(
                              `আমার ${vInfo.name} (${vInfo.area}) বর্গ চার্টটি (${activeVargaData?.summary || ''}) বিস্তারিত বিশ্লেষণ করে ভালো-মন্দ ফল, শক্তিশালী-দুর্বল গ্রহ এবং প্রতিকার বলুন।`
                            )
                          }
                          className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                        >
                          ❓ {tr('জিজ্ঞাসা')}
                        </button>
                      </div>
                      <p className={`mt-1 text-[10px] leading-relaxed ${MUTED}`}>{tr(vInfo.desc)}</p>
                    </div>
                  );
                })()}

                {activeVargaData && (
                  <div className="mx-auto mt-2 max-w-[265px]">
                    <NorthChart
                      lagnaRashi={activeVargaData.lagnaRashi}
                      planets={activeVargaData.planets}
                      label={`${miniVarga} (${activeVargaData.lagnaRashi || ''})`}
                    />
                  </div>
                )}

                {activeVargaData?.summary && (
                  <div className="mt-2 rounded-lg bg-white p-2 text-[11px] leading-relaxed text-stone-700 dark:bg-slate-900 dark:text-slate-300">
                    {activeVargaData.summary}
                  </div>
                )}

                <div className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] dark:bg-slate-900">
                  <span className="font-bold text-saffron-700 dark:text-amber-300">
                    ✨ {tr('বর্গোত্তম গ্রহ (D1=D9)')}:{' '}
                  </span>
                  <span className="text-stone-700 dark:text-slate-300">
                    {vargottamaPlanets.length > 0 ? vargottamaPlanets.join(', ') : tr('কোনোটিই নয়')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CURRENT TRANSIT (GOCHAR) OVERVIEW */}
          {inspectorTab === 'transit' && (
            <div className="space-y-2.5">
              {life.transits ? (
                <>
                  <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-2.5 dark:border-sky-800/40 dark:bg-sky-950/20">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-sky-900 dark:text-sky-200">
                          🪐 {tr('বর্তমান গ্রহ-গোচর ওভারভিউ')}
                        </div>
                        <div className={`text-[10px] ${MUTED}`}>
                          {bn(life.transits.asOf)} {pred?.transit ? `· ${tr('শুভ গ্রহ')}: ${pred.transit.favorableCount}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          sendMessage(
                            `বর্তমান গোচর (${life.transits.asOf}) আমার জন্মলগ্ন (${meta.lagna}) ও চন্দ্ররাশি (${meta.moonRashi})-তে কী কী শুভ-অশুভ প্রভাব ফেলছে এবং কী প্রতিকার করা উচিত তা বিস্তারিত বলুন।`
                          )
                        }
                        className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                      >
                        ❓ {tr('পুরো গোচর')}
                      </button>
                    </div>

                    {pred?.transit && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${
                            pred.transit.overallCode === 'favorable'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                              : pred.transit.overallCode === 'mixed'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                          }`}
                        >
                          {tr(pred.transit.overall)}
                        </span>
                        {Array.isArray(life.transits.saturnPhases) &&
                          life.transits.saturnPhases
                            .filter((s) => s.statusCode === 'active' || /চলছে|সক্রিয়|Active/i.test(s.status || ''))
                            .map((s, idx) => (
                              <span
                                key={idx}
                                className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800 dark:bg-rose-900/50 dark:text-rose-200"
                              >
                                {tr(s.phase)} ({tr(s.status)})
                              </span>
                            ))}
                      </div>
                    )}

                    {/* 9-Planet Interactive Transit Grid */}
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {Object.entries(life.transits.positions || {}).map(([pName, pos]) => {
                        const isSel = selectedTransitPlanet === pName;
                        return (
                          <button
                            key={pName}
                            type="button"
                            onMouseEnter={() => setSelectedTransitPlanet(pName)}
                            onClick={() => setSelectedTransitPlanet(isSel ? null : pName)}
                            className={`rounded-lg border p-1.5 text-left text-[10px] transition ${
                              isSel
                                ? 'border-sky-500 bg-sky-600 text-white shadow-sm'
                                : pos.favorable
                                ? 'border-emerald-200 bg-white text-stone-800 hover:bg-emerald-50 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-200'
                                : 'border-amber-200 bg-white text-stone-800 hover:bg-amber-50 dark:border-amber-800/60 dark:bg-slate-900 dark:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between font-extrabold">
                              <span>{bn(pName)}</span>
                              <span className="text-[9px]">{pos.motion === 'Retrograde' ? 'ব' : ''}</span>
                            </div>
                            <div className="truncate opacity-85">{bn(pos.rashi)}</div>
                            <div className="text-[9px] opacity-80">
                              L:{pos.houseFromLagna} · M:{pos.houseFromMoon}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Transit Planet Detail */}
                    {(() => {
                      const entries = Object.entries(life.transits.positions || {});
                      const activeKey = selectedTransitPlanet || (entries[0] && entries[0][0]);
                      const pos = activeKey ? life.transits.positions[activeKey] : null;
                      const detail = pred?.transit?.details?.find((d) => d.planet === activeKey);
                      if (!activeKey || !pos) return null;
                      return (
                        <div className="mt-2 rounded-lg border border-sky-200 bg-white p-2 text-[11px] shadow-sm dark:border-sky-800 dark:bg-slate-900">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-bold text-sky-900 dark:text-sky-200">
                              {bn(activeKey)} · {bn(pos.rashi)} ({pos.degree})
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                sendMessage(
                                  `বর্তমানে ${activeKey} গ্রহ ${pos.rashi} রাশিতে গোচর করছে (লগ্ন থেকে ${pos.houseFromLagna}ম, চন্দ্র থেকে ${pos.houseFromMoon}ম)। আমার কুণ্ডলীতে এর প্রভাব কী হবে?`
                                )
                              }
                              className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                            >
                              ❓ {tr('জিজ্ঞাসা')}
                            </button>
                          </div>
                          <div className="mt-1 space-y-0.5 text-stone-700 dark:text-slate-300">
                            <div>
                              • {tr('লগ্ন থেকে')}: <strong>{pos.houseFromLagna}ম</strong> · {tr('চন্দ্র থেকে')}: <strong>{pos.houseFromMoon}ম</strong> ·{' '}
                              <strong className={pos.favorable ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                                {tr(pos.favorable ? 'অনুকূল' : 'মিশ্র/সতর্ক')}
                              </strong>
                            </div>
                            {Array.isArray(pos.overNatalPlanets) && pos.overNatalPlanets.length > 0 && (
                              <div>• {tr('জন্মের গ্রহের উপর')}: <strong>{pos.overNatalPlanets.map(bn).join(', ')}</strong></div>
                            )}
                            {detail?.meaning && (
                              <div className={`pt-0.5 text-[10px] leading-relaxed ${MUTED}`}>{tr(detail.meaning)}</div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {pred?.transit?.alerts?.length > 0 && (
                    <div className="rounded-xl border border-stone-200 bg-white p-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-900">
                      <div className="mb-1 font-bold text-stone-800 dark:text-slate-200">
                        ⚡ {tr('গুরুত্বপূর্ণ গোচর সতর্কতা ও যোগ')}
                      </div>
                      <ul className="list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-stone-700 dark:text-slate-300">
                        {pred.transit.alerts.slice(0, 5).map((al, i) => (
                          <li key={i}>{tr(al)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className={`rounded-xl border border-stone-200 p-3 text-xs ${MUTED}`}>
                  {tr('বর্তমান গোচরের ডেটা লোড হচ্ছে…')}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: KP SYSTEM (PROMISE + 12 CUSPS) */}
          {inspectorTab === 'kp' && (
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-2.5 dark:border-indigo-800/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between gap-1">
                <div className="font-bold text-indigo-900 dark:text-indigo-200">
                  📐 {tr('কেপি (KP) কাস্প ও সিগনিফিকেটর')}
                </div>
                {kp && (
                  <div className="flex gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setKpInspectorTab('promise')}
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        kpInspectorTab === 'promise'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-indigo-800 dark:bg-slate-900 dark:text-indigo-300'
                      }`}
                    >
                      {tr('প্রতিশ্রুতি')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setKpInspectorTab('cusps')}
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        kpInspectorTab === 'cusps'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-indigo-800 dark:bg-slate-900 dark:text-indigo-300'
                      }`}
                    >
                      {tr('১২ কাস্প')}
                    </button>
                  </div>
                )}
              </div>

              {kpLoading && !kp ? (
                <div className={`mt-1.5 text-[11px] ${MUTED}`}>{tr('কেপি কাস্প ও সিগনিফিকেটর লোড হচ্ছে…')}</div>
              ) : kp && kpInspectorTab === 'promise' && Array.isArray(kp.promise) ? (
                <div className="mt-2 space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {kp.promise.map((x) => {
                      const isSel = selectedKpTopic && selectedKpTopic.topic === x.topic;
                      return (
                        <button
                          key={x.topic}
                          type="button"
                          onMouseEnter={() => setSelectedKpTopic(x)}
                          onClick={() => setSelectedKpTopic(isSel ? null : x)}
                          className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                            isSel
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-indigo-200 bg-white text-indigo-900 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200'
                          }`}
                        >
                          {tr(x.label)} · {tr(x.verdict)}
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const activeKp = selectedKpTopic || kp.promise[0];
                    if (!activeKp) return null;
                    return (
                      <div className="rounded-lg border border-indigo-200 bg-white p-2 text-[11px] shadow-sm dark:border-indigo-800 dark:bg-slate-900">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-indigo-900 dark:text-indigo-200">
                            {tr(activeKp.label)} ({tr(`${activeKp.cusp}ম`)} {tr('কাস্প')})
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              sendMessage(
                                `কেপি (KP) পদ্ধতিতে আমার ${activeKp.label} (${activeKp.cusp}ম কাস্প, CSL: ${activeKp.csl}, Star: ${activeKp.cslStar}, সূচিত ভাব: ${(activeKp.signifies || []).join(', ')}) নিয়ে ভালো-মন্দ ফল ও সময় বিস্তারিত বলুন।`
                              )
                            }
                            className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                          >
                            ❓ {tr('জিজ্ঞাসা')}
                          </button>
                        </div>
                        <div className="mt-1 space-y-0.5 text-stone-700 dark:text-slate-300">
                          <div>
                            • {tr('সাব-লর্ড (CSL)')}: <strong>{bn(activeKp.csl)}</strong> ({tr('নক্ষত্রপতি')}: {bn(activeKp.cslStar)})
                          </div>
                          <div>
                            • {tr('সূচিত ভাব')}: <strong>{(activeKp.signifies || []).join(', ') || '—'}</strong> · {tr('রায়')}: <strong>{tr(activeKp.verdict)}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : kp && kpInspectorTab === 'cusps' && Array.isArray(kp.cusps) ? (
                <div className="mt-2 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1">
                    {kp.cusps.map((c) => {
                      const isSel = selectedKpCusp && selectedKpCusp.cusp === c.cusp;
                      return (
                        <button
                          key={c.cusp}
                          type="button"
                          onMouseEnter={() => setSelectedKpCusp(c)}
                          onClick={() => setSelectedKpCusp(isSel ? null : c)}
                          className={`rounded-lg border px-1.5 py-1 text-left text-[10px] transition ${
                            isSel
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-indigo-200 bg-white text-stone-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <div className="font-extrabold">C{c.cusp} · {bn(c.rashi)}</div>
                          <div className="truncate opacity-80">SL: {bn(c.subLord)}</div>
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const c = selectedKpCusp || kp.cusps[0];
                    if (!c) return null;
                    return (
                      <div className="rounded-lg border border-indigo-200 bg-white p-2 text-[11px] shadow-sm dark:border-indigo-800 dark:bg-slate-900">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-indigo-900 dark:text-indigo-200">
                            {tr(`${c.cusp}ম`)} {tr('কাস্প')} · {bn(c.rashi)} {c.degree}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              sendMessage(
                                `কেপি কুণ্ডলীর ${c.cusp}ম কাস্প (${c.rashi} ${c.degree}, নক্ষত্রপতি: ${c.starLord}, সাব-লর্ড: ${c.subLord}) আমার জীবনে কী ফল দেবে তা বিস্তারিত বলুন।`
                              )
                            }
                            className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                          >
                            ❓ {tr('জিজ্ঞাসা')}
                          </button>
                        </div>
                        <div className="mt-1 text-stone-700 dark:text-slate-300">
                          {tr('নক্ষত্রপতি')}: <strong>{bn(c.starLord)}</strong> · {tr('সাব-লর্ড')}: <strong>{bn(c.subLord)}</strong>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className={`mt-1 text-[11px] ${MUTED}`}>{tr('কেপি ডেটা প্রস্তুত হচ্ছে…')}</div>
              )}
            </div>
          )}

          {/* TAB 4: NUMEROLOGY + INTERACTIVE 3x3 LO-SHU GRID */}
          {inspectorTab === 'numero' && (
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-2.5 dark:border-emerald-800/40 dark:bg-emerald-950/20">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                🔢 {tr('নিউমেরোলজি ও লু-শু গ্রিড')}
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px]">
                {[
                  { key: 'mulank', label: tr('মূলাঙ্ক'), val: numero ? numero.mulank : mulank, info: numero?.mulankInfo },
                  { key: 'bhagyank', label: tr('ভাগ্যাঙ্ক'), val: numero ? numero.bhagyank : bhagyank, info: numero?.bhagyankInfo },
                  { key: 'py', label: tr('পার্সোনাল ইয়ার'), val: numero ? numero.personalYear : personalYear, info: numero?.personalYearInfo },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setSelectedNumKey(item.key)}
                    onClick={() => setSelectedNumKey(item.key)}
                    className={`rounded-lg border p-1.5 text-center transition ${
                      selectedNumKey === item.key
                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                        : 'border-emerald-200 bg-white text-stone-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] opacity-85">{item.label}</div>
                    <div className="text-base font-extrabold">{item.val}</div>
                    {item.info && <div className="truncate text-[9px] opacity-85">{tr(item.info.planet)}</div>}
                  </button>
                ))}
              </div>

              {numero && (
                <div className="mt-2 rounded-lg border border-emerald-200 bg-white p-2 text-[11px] shadow-sm dark:border-emerald-800 dark:bg-slate-900">
                  {(() => {
                    const activeItem =
                      selectedNumKey === 'bhagyank'
                        ? { title: `${tr('ভাগ্যাঙ্ক')} ${numero.bhagyank}`, info: numero.bhagyankInfo }
                        : selectedNumKey === 'py'
                        ? { title: `${tr('পার্সোনাল ইয়ার')} ${numero.personalYear}`, info: numero.personalYearInfo }
                        : { title: `${tr('মূলাঙ্ক')} ${numero.mulank}`, info: numero.mulankInfo };
                    return (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-emerald-900 dark:text-emerald-200">
                            {activeItem.title} · {tr(activeItem.info?.planet || '')}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              sendMessage(
                                `নিউমেরোলজি অনুযায়ী আমার ${activeItem.title} (${activeItem.info?.planet || ''}), মূলাঙ্ক ${numero.mulank}, ভাগ্যাঙ্ক ${numero.bhagyank} এবং পার্সোনাল ইয়ার ${numero.personalYear}-এর ভালো-মন্দ প্রভাব ও প্রতিকার বিস্তারিত বলুন।`
                              )
                            }
                            className="shrink-0 rounded-full bg-gradient-to-r from-[#b87e0c] to-[#946104] px-2 py-0.5 text-[10px] font-bold text-white hover:opacity-90 dark:from-yellow-400 dark:to-amber-500 dark:text-stone-950"
                          >
                            ❓ {tr('জিজ্ঞাসা')}
                          </button>
                        </div>
                        {activeItem.info && (
                          <div className="mt-1 space-y-0.5 text-stone-700 dark:text-slate-300">
                            {activeItem.info.trait && <div>• <strong>{tr('স্বভাব')}:</strong> {tr(activeItem.info.trait)}</div>}
                            {activeItem.info.career && <div>• <strong>{tr('কর্ম')}:</strong> {tr(activeItem.info.career)}</div>}
                            {activeItem.info.health && <div>• <strong>{tr('স্বাস্থ্য')}:</strong> {tr(activeItem.info.health)}</div>}
                          </div>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1 border-t border-emerald-100 pt-1.5 text-[10px] dark:border-slate-800">
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                            {tr('কুয়া')}: {numero.kua}
                          </span>
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                            {tr(numero.relation)}
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              <div className="mt-2.5">
                <Grid3x3
                  layout={[
                    [4, 9, 2],
                    [3, 5, 7],
                    [8, 1, 6],
                  ]}
                  countsMap={numero ? numero.loshuGridCounts : loshuCounts}
                  title="লু-শু গ্রিড (হোভার বা ক্লিক করুন)"
                />
              </div>

              {numero && (
                <div className="mt-2 space-y-1 text-[10px]">
                  {Array.isArray(numero.activePlanes) && numero.activePlanes.length > 0 && (
                    <div className="rounded-lg bg-emerald-100/70 px-2 py-1 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <strong>✓ {tr('সক্রিয় তীর')}:</strong> {numero.activePlanes.map((pl) => tr(pl.name)).join(' · ')}
                    </div>
                  )}
                  {Array.isArray(numero.missingRemedies) && numero.missingRemedies.length > 0 && (
                    <div className="rounded-lg bg-amber-100/70 px-2 py-1 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      <strong>⚠ {tr('অনুপস্থিত সংখ্যা')}:</strong> {numero.missingRemedies.length}{tr('টি সংখ্যার প্রতিকার আছে')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          </aside>
        </>
      )}
    </div>
  );
}
