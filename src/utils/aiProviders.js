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

export function loadAiConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(AI_CONFIG_KEY));
    if (raw && Array.isArray(raw.providers) && raw.providers.length > 0) {
      return raw;
    }
  } catch {
    // ignore
  }
  return {
    activeProviderId: 'default-openai',
    includeChart: true,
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

    const cleanBase = provider.baseUrl.replace(/\/+$/, '');
    const isAnthropic = isAnthropicProvider(provider);
    const headers = { 'Content-Type': 'application/json' };
    if (isAnthropic) {
      if (provider.apiKey) headers['x-api-key'] = provider.apiKey;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (provider.apiKey) {
      headers.Authorization = `Bearer ${provider.apiKey}`;
    }

    const endpoint = cleanBase.endsWith('/models') ? cleanBase : `${cleanBase}/models`;
    const res = await fetch(endpoint, { method: 'GET', headers });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data?.data) && data.data.length > 0) {
      const models = Array.from(new Set(data.data.map((m) => m.id || m.name).filter(Boolean)));
      return { ok: true, models, live: true };
    }
    return {
      ok: false,
      models: fallback.length > 0 ? fallback : provider.models || [],
      error: data?.error?.message || `HTTP ${res.status}`,
    };
  } catch (e) {
    return {
      ok: false,
      models: fallback.length > 0 ? fallback : provider.models || [],
      error: e.message,
    };
  }
}

export async function sendAiChatRequest(provider, apiMessages) {
  if (typeof window !== 'undefined' && window.desktop && window.desktop.aiChat) {
    return window.desktop.aiChat({
      baseUrl: provider.baseUrl,
      apiKey: provider.apiKey,
      model: provider.model,
      preset: provider.preset,
      messages: apiMessages,
    });
  }

  const cleanBase = provider.baseUrl.replace(/\/+$/, '');
  const isAnthropic = isAnthropicProvider(provider);

  if (isAnthropic) {
    const endpoint = cleanBase.endsWith('/messages') ? cleanBase : `${cleanBase}/messages`;
    const systemText = apiMessages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const chatMsgs = apiMessages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(provider.apiKey ? { 'x-api-key': provider.apiKey } : {}),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: provider.model || 'claude-3-7-sonnet-latest',
        max_tokens: 4096,
        ...(systemText ? { system: systemText } : {}),
        messages: chatMsgs,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data?.error?.message || `HTTP ${res.status}` };
    }
    const blocks = Array.isArray(data?.content) ? data.content : [];
    const reasoning = blocks.filter((b) => b.type === 'thinking').map((b) => b.thinking || b.text || '').join('\n').trim();
    const content = blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n').trim();
    return { ok: true, content, reasoning, model: data?.model || provider.model };
  }

  const endpoint = cleanBase.endsWith('/chat/completions')
    ? cleanBase
    : `${cleanBase}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
    },
    body: JSON.stringify({ model: provider.model, messages: apiMessages }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data?.error?.message || `HTTP ${res.status}` };
  }
  const msg = data?.choices?.[0]?.message || {};
  let content = msg.content || '';
  let reasoning = msg.reasoning_content || msg.reasoning || '';
  const tm = content.match(/<think>([\s\S]*?)<\/think>/i);
  if (tm) {
    reasoning = (reasoning ? reasoning + '\n' : '') + tm[1].trim();
    content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  }
  return { ok: true, content, reasoning, model: data?.model || provider.model };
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
