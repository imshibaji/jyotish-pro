import {
  detectTargetLang,
  injectStrictScriptDirective,
  stripThinkingAndLeakage,
  evaluateScriptPurity,
  extractImpureParagraphs,
  buildSelectiveRewriteMessages,
  mergeRewrittenParagraphs,
} from './aiScriptGate';
import { trackUsage } from './deviceTracker';
export const AI_CONFIG_KEY = 'jyotish.aiConfig.v2';
export const AI_CHATS_BY_KUNDALI_KEY = 'jyotish.aiChatsByKundali.v1';

export const PROVIDER_TEMPLATES = [
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    defaultModels: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1', 'gpt-4.1-mini', 'o3-mini'],
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-7-sonnet-latest',
    defaultModels: [
      'claude-3-7-sonnet-latest',
      'claude-3-5-sonnet-latest',
      'claude-3-5-haiku-latest',
      'claude-3-opus-latest',
    ],
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    defaultModels: [
      'llama-3.3-70b-versatile',
      'deepseek-r1-distill-llama-70b',
      'llama-3.1-8b-instant',
      'mixtral-8x7b-32768',
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    defaultModels: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.7-sonnet',
      'google/gemini-2.5-flash',
      'deepseek/deepseek-r1',
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini (OpenAI Compat)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
    defaultModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.2',
    defaultModels: ['llama3.2', 'qwen2.5:7b', 'deepseek-r1:8b', 'mistral'],
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    baseUrl: '',
    model: '',
    defaultModels: [],
  },
];

export function isAnthropicProvider(provider) {
  return Boolean(
    provider &&
      (provider.preset === 'anthropic' || /anthropic\.com/i.test(provider.baseUrl || ''))
  );
}

export const DEFAULT_WEB_SEARCH = {
  enabled: true,
  provider: 'sandbox',
  apiKey: '',
  region: 'India',
};

export function loadAiConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(AI_CONFIG_KEY));
    if (raw && Array.isArray(raw.providers) && raw.providers.length > 0) {
      return {
        ...raw,
        webSearch: { ...DEFAULT_WEB_SEARCH, ...(raw.webSearch || {}) },
        thirdPartyApis: Array.isArray(raw.thirdPartyApis) ? raw.thirdPartyApis : [],
        mcpTools: Array.isArray(raw.mcpTools) ? raw.mcpTools : [],
        plugins: Array.isArray(raw.plugins) ? raw.plugins : [],
      };
    }
  } catch {
    // ignore
  }
  return {
    activeProviderId: 'default-openai',
    includeChart: true,
    webSearch: { ...DEFAULT_WEB_SEARCH },
    thirdPartyApis: [],
    mcpTools: [],
    plugins: [],
    providers: [
      {
        id: 'default-openai',
        name: 'OpenAI',
        preset: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: '',
        model: 'gpt-4o-mini',
        models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1', 'o3-mini'],
      },
    ],
  };
}

export async function hydrateAiConfigFromDesktop() {
  if (typeof window === 'undefined' || !window.desktop || !window.desktop.loadSettings) return null;
  try {
    const s = await window.desktop.loadSettings();
    if (s && s.aiConfig && Array.isArray(s.aiConfig.providers) && s.aiConfig.providers.length > 0) {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(s.aiConfig));
      window.dispatchEvent(new Event('jyotish:ai-config-updated'));
      return s.aiConfig;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function hydrateChatsFromDesktop() {
  if (typeof window === 'undefined' || !window.desktop || !window.desktop.loadAiChats) return null;
  try {
    const diskMap = await window.desktop.loadAiChats();
    if (diskMap && typeof diskMap === 'object' && Object.keys(diskMap).length > 0) {
      let localMap = {};
      try {
        localMap = JSON.parse(localStorage.getItem(AI_CHATS_BY_KUNDALI_KEY)) || {};
      } catch {}
      const merged = { ...diskMap, ...localMap };
      for (const k of Object.keys(diskMap)) {
        if (!localMap[k] || (Array.isArray(diskMap[k]) && diskMap[k].length > (localMap[k]?.length || 0))) {
          merged[k] = diskMap[k];
        }
      }
      localStorage.setItem(AI_CHATS_BY_KUNDALI_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event('jyotish:ai-chats-updated'));
      return merged;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveAiConfig(cfg) {
  try {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.desktop && window.desktop.saveSettings) {
    window.desktop.saveSettings({ aiConfig: cfg }).catch(() => {});
  }
}

export async function fetchProviderModels(provider) {
  if (!provider || !provider.baseUrl) {
    return { ok: false, models: provider?.models || [], error: 'Missing Base URL' };
  }
  const tpl = PROVIDER_TEMPLATES.find((t) => t.id === provider.preset);
  const fallback = tpl?.defaultModels || [];

  try {
    if (typeof window !== 'undefined' && window.desktop && window.desktop.aiModels) {
      const res = await window.desktop.aiModels({
        baseUrl: provider.baseUrl,
        apiKey: provider.apiKey,
        preset: provider.preset,
      });
      if (res && res.ok && Array.isArray(res.models) && res.models.length > 0) {
        return { ok: true, models: res.models, live: true };
      }
      return {
        ok: false,
        models: fallback.length > 0 ? fallback : provider.models || [],
        error: res?.error || 'Could not fetch live models',
      };
    }

    const res = await fetch('/api/ai/models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: String(provider.baseUrl || '').trim(),
        apiKey: String(provider.apiKey || '').trim(),
        preset: provider.preset,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && data.ok && Array.isArray(data.models) && data.models.length > 0) {
      return { ok: true, models: data.models, live: true };
    }
    return {
      ok: false,
      models: fallback.length > 0 ? fallback : provider.models || [],
      error: (data && data.error) || `HTTP ${res.status}`,
    };
  } catch (e) {
    return {
      ok: false,
      models: fallback.length > 0 ? fallback : provider.models || [],
      error: e.message,
    };
  }
}


// Approximate per-1M-token pricing (USD) for popular LLM providers/models
const USD_TO_INR_RATE = 84;
const MODEL_PRICING_PER_1M = [
  [/gpt-4o-mini/i, 0.15, 0.60],
  [/gpt-4o/i, 2.50, 10.00],
  [/gpt-4-turbo|gpt-4/i, 10.00, 30.00],
  [/o3-mini|o1-mini/i, 1.10, 4.40],
  [/o1/i, 15.00, 60.00],
  [/gemini-2\.5-pro|gemini-1\.5-pro/i, 1.25, 5.00],
  [/gemini-2\.5-flash|gemini-2\.0-flash|gemini-1\.5-flash/i, 0.10, 0.40],
  [/claude-3-5-sonnet|claude-3\.5-sonnet|claude-3-7-sonnet|claude-sonnet/i, 3.00, 15.00],
  [/claude-3-5-haiku|claude-haiku/i, 0.80, 4.00],
  [/claude-3-opus|claude-opus/i, 15.00, 75.00],
  [/deepseek-r1|deepseek-reasoner/i, 0.55, 2.19],
  [/deepseek-chat|deepseek-v3/i, 0.27, 1.10],
  [/llama-3\.3-70b|llama-3\.1-70b/i, 0.59, 0.79],
  [/llama-3\.1-8b|llama3/i, 0.05, 0.08],
  [/mixtral/i, 0.24, 0.24],
  [/mistral/i, 0.20, 0.60],
  [/qwen/i, 0.20, 0.60],
];

export function estimateTextTokens(text) {
  const s = String(text || '');
  if (!s) return 0;
  // Indic scripts (Bengali/Devanagari) average ~2.5 chars/token vs ~4 chars/token for Latin
  const indicCount = (s.match(/[\u0900-\u09FF]/g) || []).length;
  const ratio = indicCount / s.length > 0.25 ? 2.5 : 4;
  return Math.max(1, Math.ceil(s.length / ratio));
}

export function estimateTokenCost(provider, model, promptTokens, completionTokens) {
  const preset = String(provider?.preset || '').toLowerCase();
  const baseUrl = String(provider?.baseUrl || '').toLowerCase();
  // Local Ollama / localhost models have zero API cost
  if (preset === 'ollama' || /127\.0\.0\.1|localhost/.test(baseUrl)) {
    return { usd: 0, inr: 0, inputRate: 0, outputRate: 0, isFreeLocal: true };
  }
  const m = String(model || '').toLowerCase();
  let inputRate = 0.50;
  let outputRate = 1.50;
  for (const [re, inR, outR] of MODEL_PRICING_PER_1M) {
    if (re.test(m)) {
      inputRate = inR;
      outputRate = outR;
      break;
    }
  }
  const usd = (Number(promptTokens || 0) * inputRate + Number(completionTokens || 0) * outputRate) / 1_000_000;
  return {
    usd: Number(usd.toFixed(6)),
    inr: Number((usd * USD_TO_INR_RATE).toFixed(4)),
    inputRate,
    outputRate,
    isFreeLocal: false,
  };
}

export async function sendAiChatRequest(provider, apiMessages, meta = {}) {
  const startedAt = Date.now();
  const skipGate = Boolean(meta?.skipScriptGate || meta?._isScriptRewritePass || meta?.feature === 'self-scanner');
  const targetLang = skipGate ? 'en' : detectTargetLang(apiMessages, meta);
  const preparedMessages = !skipGate && (targetLang === 'bn' || targetLang === 'hi')
    ? injectStrictScriptDirective(apiMessages, targetLang)
    : apiMessages;
  const promptText = Array.isArray(preparedMessages)
    ? preparedMessages.map((m) => String(m?.content || '')).join('\n')
    : '';
  let result;
  if (typeof window !== 'undefined' && window.desktop && window.desktop.aiChat) {
    result = await window.desktop.aiChat({
      baseUrl: provider.baseUrl,
      apiKey: provider.apiKey,
      model: provider.model,
      preset: provider.preset,
      messages: preparedMessages,
    });
  } else {
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: meta?.signal,
        body: JSON.stringify({
          baseUrl: String(provider.baseUrl || '').trim(),
          apiKey: String(provider.apiKey || '').trim(),
          model: String(provider.model || '').trim(),
          preset: provider.preset,
          messages: preparedMessages,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data || !data.ok) {
        result = { ok: false, error: (data && data.error) || `HTTP ${res.status}` };
      } else {
        result = data;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') {
        return { ok: false, aborted: true, error: 'Cancelled by user' };
      }
      result = { ok: false, error: e.message || 'Network error' };
    }
  }

  const durationMs = Date.now() - startedAt;
  const rawUsage = result?.usage || {};
  const promptTokens = Number(rawUsage.prompt_tokens ?? rawUsage.input_tokens ?? 0) || estimateTextTokens(promptText);
  const completionTokens = Number(rawUsage.completion_tokens ?? rawUsage.output_tokens ?? 0) || estimateTextTokens(result?.content || '');
  const totalTokens = Number(rawUsage.total_tokens ?? 0) || (promptTokens + completionTokens);
  const usedModel = result?.model || provider?.model || 'unknown';
  const cost = estimateTokenCost(provider, usedModel, promptTokens, completionTokens);
  const isEstimated = !(rawUsage.total_tokens || rawUsage.prompt_tokens || rawUsage.input_tokens);

  try {
    trackUsage({
      eventType: 'ai_token_usage',
      feature: meta.feature || 'ai-chat',
      tabId: meta.feature || 'ai-chat',
      details: {
        provider: provider?.name || provider?.preset || 'AI',
        preset: provider?.preset || 'custom',
        model: usedModel,
        feature: meta.feature || 'ai-chat',
        label: String(meta.label || '').slice(0, 120),
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedCostUsd: cost.usd,
        estimatedCostInr: cost.inr,
        isEstimated,
        isFreeLocal: cost.isFreeLocal,
        durationMs,
        status: result?.ok ? 'ok' : 'error',
        error: result?.ok ? '' : String(result?.error || '').slice(0, 160),
      },
    });
  } catch {}

  // Token-Optimized Global Script Gate & Paragraph-Level Selective Rewriter
  if (!skipGate && result && result.ok && typeof result.content === 'string' && result.content.trim()) {
    const minRatio = typeof meta?.minScriptRatio === 'number' ? meta.minScriptRatio : 0.88;
    let cleaned = stripThinkingAndLeakage(result.content, targetLang);
    let check = evaluateScriptPurity(cleaned, targetLang, minRatio);
    let rewritten = false;
    let rewrittenParas = 0;

    if (!check.ok && (targetLang === 'bn' || targetLang === 'hi') && cleaned.length >= 25 && !meta?.signal?.aborted) {
      const { paragraphs, impure } = extractImpureParagraphs(cleaned, targetLang, minRatio);
      if (impure.length > 0) {
        const rwProvider = meta?.rewriteProvider
          || (provider?.rewriteModel ? { ...provider, model: provider.rewriteModel } : provider);
        try {
          const rwRes = await sendAiChatRequest(
            rwProvider,
            buildSelectiveRewriteMessages(impure, targetLang),
            {
              ...meta,
              feature: `${meta?.feature || 'ai-chat'}:script-rewrite`,
              label: `Selective rewrite (${impure.length}/${paragraphs.length}p · ${targetLang})`,
              targetLang,
              _isScriptRewritePass: true,
            }
          );
          if (rwRes && rwRes.ok && typeof rwRes.content === 'string' && rwRes.content.trim()) {
            const merged = mergeRewrittenParagraphs(paragraphs, impure, rwRes.content, targetLang, minRatio);
            if (merged.replaced > 0) {
              cleaned = merged.text;
              check = evaluateScriptPurity(cleaned, targetLang, minRatio);
              rewritten = true;
              rewrittenParas = merged.replaced;
            }
          }
        } catch {
          // Keep locally cleaned response if selective rewrite sub-call fails
        }
      }
    }

    result.content = cleaned;
    result.scriptGate = {
      targetLang,
      ratio: check.ratio,
      foreignCount: check.foreignCount,
      passed: check.ok,
      rewritten,
      rewrittenParas,
    };
  }

  if (result && typeof result === 'object') {
    result.usageSummary = {
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: cost.usd,
      estimatedCostInr: cost.inr,
      isEstimated,
      durationMs,
    };
  }
  return result;
}

export function getKundaliKey(life, profileSnapshot) {
  if (!life || !life.meta) return '';
  const m = life.meta;
  const name = ((profileSnapshot && profileSnapshot.name) || 'native').trim().toLowerCase();
  const birth = m.birthLocal || `${profileSnapshot?.date || ''}_${profileSnapshot?.time || ''}`;
  const loc = m.location || {};
  const coords =
    loc.lat != null && loc.lon != null
      ? `${Number(loc.lat).toFixed(3)},${Number(loc.lon).toFixed(3)}`
      : loc.name || profileSnapshot?.place || '';
  return `${name}__${birth}__${coords}`;
}

export function loadChatsForKundali(kundaliKey) {
  if (!kundaliKey) return [];
  try {
    const map = JSON.parse(localStorage.getItem(AI_CHATS_BY_KUNDALI_KEY)) || {};
    const list = map[kundaliKey];
    if (Array.isArray(list)) return list;
  } catch {
    // ignore
  }
  return [];
}

export function saveChatsForKundali(kundaliKey, chats) {
  if (!kundaliKey) return;
  try {
    const map = JSON.parse(localStorage.getItem(AI_CHATS_BY_KUNDALI_KEY)) || {};
    map[kundaliKey] = (chats || []).slice(0, 50);
    localStorage.setItem(AI_CHATS_BY_KUNDALI_KEY, JSON.stringify(map));
    if (typeof window !== 'undefined' && window.desktop && window.desktop.saveAiChats) {
      window.desktop.saveAiChats(map).catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function isProviderReady(provider) {
  if (!provider || !String(provider.baseUrl || '').trim()) return false;
  if (String(provider.apiKey || '').trim()) return true;
  const preset = String(provider.preset || '').toLowerCase();
  const base = String(provider.baseUrl || '').toLowerCase();
  return preset === 'ollama' || preset === 'lmstudio' || /localhost|127\.0\.0\.1/.test(base);
}

export function getActiveAiProvider(cfgOverride) {
  const cfg = cfgOverride || loadAiConfig();
  const providers = Array.isArray(cfg?.providers) ? cfg.providers : [];
  const active = providers.find((p) => p.id === cfg?.activeProviderId);
  if (active && isProviderReady(active)) return active;
  return providers.find((p) => isProviderReady(p)) || null;
}
