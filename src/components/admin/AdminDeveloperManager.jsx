import React, { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import {
  PROVIDER_TEMPLATES,
  loadAiConfig,
  saveAiConfig,
  fetchProviderModels,
  hydrateAiConfigFromDesktop,
} from '../../utils/aiProviders';
import { Chip } from '../common/UiPrimitives';
import { APP_META } from '../../config/appMeta';
import { postJSON } from '../../api/client';

const ENDPOINTS = [
  { method: 'GET', path: '/api/rashi-transit?range=6m&city=Kolkata&lang=bn', desc: '১২ রাশির বর্তমান গোচর ও মাসভিত্তিক পূর্বাভাস (বিনা জন্মতথ্য)' },
  { method: 'GET', path: '/api/horoscope?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn', desc: 'লগ্ন ও ৯ গ্রহের অবস্থান (জন্মকুণ্ডলী)' },
  { method: 'GET', path: '/api/prediction?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn', desc: 'বৈদিক ভবিষ্যৎফল, দশা ও গোচর বিচার' },
  { method: 'GET', path: '/api/life-report?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn', desc: 'সম্পূর্ণ বৈদিক রিপোর্ট (১২ ভাব, যোগ, দশা, গোচর)' },
  { method: 'POST', path: '/api/ask', body: '{"city":"Kolkata","date":"1995-03-14","time":"06:30:00","question":"কবে বিয়ে হবে?","lang":"bn"}', desc: 'বিষয়ভিত্তিক প্রশ্ন ও সময় নির্ণয়' },
  { method: 'GET', path: '/api/kp?city=Kolkata&date=1995-03-14&time=06:30:00&ayanamsa=kp&node=mean&lang=bn', desc: 'KP কাস্প, সাব-লর্ড, সিগনিফিকেটর, দশা ও প্রমিস' },
  { method: 'GET', path: '/api/kp/horary?number=108&topic=marriage&city=Kolkata&lang=bn', desc: 'KP হোরারি (১–২৪৯ নম্বর প্রশ্ন-কুণ্ডলী)' },
  { method: 'GET', path: '/api/numerology?date=1995-03-14&name=Shibaji&gender=male&lang=bn', desc: 'লু-শু গ্রিড, বৈদিক সংখ্যাতত্ত্ব ও নাম বিচার' },
  { method: 'POST', path: '/api/matchmaking', body: '{"boy":{"name":"A","date":"1994-05-10","time":"08:30:00","place":"Kolkata"},"girl":{"name":"B","date":"1997-08-22","time":"14:15:00","place":"Kolkata"}}', desc: 'অষ্টকূট (৩৬ গুণ), KP ও সংখ্যাতত্ত্ব মিলন' },
  { method: 'POST', path: '/api/web-search', body: '{"question":"কোন ব্যবসা ভালো হবে?","provider":"sandbox","region":"India","maxResults":3}', desc: 'লোকাল রিসার্চ স্যান্ডবক্স ও মার্কেট ট্রেন্ড ওয়েব সার্চ' },
  { method: 'GET', path: '/api/place?city=Kolkata', desc: 'শহর/গ্রামের অক্ষাংশ, দ্রাঘিমাংশ ও টাইমজোন অনুসন্ধান' },
];

export default function AdminDeveloperManager() {
  const { tr } = useI18n();
  const [section, setSection] = useState('ai'); // 'ai' | 'apis' | 'mcp' | 'updates'

  // API Server state
  const [status, setStatus] = useState({
    running: false,
    port: 3457,
    url: 'http://127.0.0.1:3457',
    mcpUrl: 'http://127.0.0.1:3457/mcp',
    mcpScriptPath: 'server/mcp.js',
  });
  const [portInput, setPortInput] = useState('3457');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [previewJson, setPreviewJson] = useState('');

  // Unified AI + Web Search + 3rd Party APIs + MCP Tools + Plugins Config
  const [aiCfg, setAiCfg] = useState(loadAiConfig);
  const [savedToast, setSavedToast] = useState(false);
  const [loadingModelsId, setLoadingModelsId] = useState('');
  const [modelNotice, setModelNotice] = useState({});
  const [wsTestMsg, setWsTestMsg] = useState('');
  const [apiTestResult, setApiTestResult] = useState({});

  // Updates state
  const [appVerInfo, setAppVerInfo] = useState({ version: APP_META.version, isPackaged: false });
  const [updStatusMsg, setUpdStatusMsg] = useState('');
  const [updCheckResult, setUpdCheckResult] = useState(null);
  const [updChecking, setUpdChecking] = useState(false);
  const [updLive, setUpdLive] = useState(null);

  const hasDesktopDev = Boolean(typeof window !== 'undefined' && window.desktop && window.desktop.devServerStatus);

  useEffect(() => {
    setAiCfg(loadAiConfig());
    hydrateAiConfigFromDesktop().then((c) => {
      if (c) setAiCfg(loadAiConfig());
    });
    if (hasDesktopDev) {
      window.desktop.devServerStatus().then((s) => {
        if (s) {
          setStatus(s);
          setPortInput(String(s.port || 3457));
        }
      }).catch(() => {});
    }
    if (typeof window !== 'undefined' && window.desktop) {
      window.desktop.getAppVersion?.().then((v) => {
        if (v && v.version) setAppVerInfo(v);
      }).catch(() => {});
      window.desktop.getUpdateStatus?.().then((d) => {
        if (d) setUpdLive(d);
      }).catch(() => {});
    }
  }, [hasDesktopDev]);

  const handleSaveAll = (nextCfg = aiCfg) => {
    saveAiConfig(nextCfg);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('jyotish:ai-config-updated'));
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const toggleServer = async () => {
    if (!hasDesktopDev) return;
    setBusy(true);
    setError('');
    try {
      const next = status.running
        ? await window.desktop.devServerStop()
        : await window.desktop.devServerStart(Number(portInput) || 3457);
      if (next) setStatus(next);
    } catch (e) {
      setError(e.message || 'Failed to toggle server');
    } finally {
      setBusy(false);
    }
  };

  const openInBrowser = (url) => {
    if (window.desktop && window.desktop.openExternal) {
      window.desktop.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const copyText = (text, key) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(''), 1800);
    });
  };

  const testEndpoint = async (ep) => {
    setPreviewJson(tr('লোড হচ্ছে…'));
    try {
      const targetUrl = status.running ? `${status.url}${ep.path}` : ep.path;
      const res = await fetch(
        targetUrl,
        ep.method === 'POST'
          ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ep.body }
          : undefined
      );
      const data = await res.json();
      setPreviewJson(JSON.stringify(data, null, 2).slice(0, 3500));
    } catch (e) {
      setPreviewJson(`Error: ${e.message}`);
    }
  };

  const loadModelsForProvider = async (prov) => {
    if (!prov || !prov.baseUrl) return;
    setLoadingModelsId(prov.id);
    const res = await fetchProviderModels(prov);
    setLoadingModelsId('');
    const list = res.models || [];
    if (list.length > 0) {
      setAiCfg((prev) => ({
        ...prev,
        providers: prev.providers.map((item) => {
          if (item.id !== prov.id) return item;
          const nextModel = list.includes(item.model) ? item.model : list[0];
          return { ...item, models: list, model: nextModel };
        }),
      }));
      setModelNotice((prev) => ({
        ...prev,
        [prov.id]: res.live
          ? `✓ ${list.length}টি লাইভ মডেল লোড`
          : `✓ ${list.length}টি মডেল`,
      }));
    } else if (res.error) {
      setModelNotice((prev) => ({ ...prev, [prov.id]: res.error }));
    }
  };

  const addProvider = (templateId = 'openai') => {
    const tpl = PROVIDER_TEMPLATES.find((t) => t.id === templateId) || PROVIDER_TEMPLATES[0];
    const newId = `prov-${Date.now()}`;
    const initialModels = Array.isArray(tpl.defaultModels) ? [...tpl.defaultModels] : (tpl.model ? [tpl.model] : []);
    const newProv = {
      id: newId,
      name: tpl.name,
      preset: tpl.id,
      baseUrl: tpl.baseUrl,
      apiKey: '',
      model: tpl.model || initialModels[0] || '',
      models: initialModels,
    };
    setAiCfg((prev) => ({
      ...prev,
      activeProviderId: newId,
      providers: [...prev.providers, newProv],
    }));
    if (tpl.id === 'ollama') loadModelsForProvider(newProv);
  };

  const updateProvider = (id, patch) => {
    setAiCfg((prev) => ({
      ...prev,
      providers: prev.providers.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deleteProvider = (id) => {
    setAiCfg((prev) => {
      const remaining = prev.providers.filter((p) => p.id !== id);
      const activeProviderId =
        prev.activeProviderId === id ? (remaining[0] && remaining[0].id) || '' : prev.activeProviderId;
      return { ...prev, providers: remaining, activeProviderId };
    });
  };

  // Third-Party APIs CRUD
  const addThirdPartyApi = () => {
    const entry = {
      id: `api-${Date.now()}`,
      name: 'New Third-Party API',
      baseUrl: 'https://api.example.com/v1',
      apiKey: '',
      authHeader: 'Authorization: Bearer',
      testPath: '',
      enabled: true,
    };
    setAiCfg((prev) => ({ ...prev, thirdPartyApis: [...(prev.thirdPartyApis || []), entry] }));
  };

  const updateThirdPartyApi = (id, patch) => {
    setAiCfg((prev) => ({
      ...prev,
      thirdPartyApis: (prev.thirdPartyApis || []).map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const deleteThirdPartyApi = (id) => {
    setAiCfg((prev) => ({
      ...prev,
      thirdPartyApis: (prev.thirdPartyApis || []).filter((a) => a.id !== id),
    }));
  };

  const testThirdPartyApi = async (api) => {
    setApiTestResult((prev) => ({ ...prev, [api.id]: tr('টেস্ট হচ্ছে…') }));
    try {
      const url = `${api.baseUrl.replace(/\/+$/, '')}${api.testPath || ''}`;
      const headers = {};
      if (api.apiKey) {
        if ((api.authHeader || '').toLowerCase().includes('bearer')) {
          headers.Authorization = `Bearer ${api.apiKey}`;
        } else if (api.authHeader) {
          headers[api.authHeader.split(':')[0].trim()] = api.apiKey;
        }
      }
      const res = await fetch(url, { headers });
      setApiTestResult((prev) => ({
        ...prev,
        [api.id]: res.ok ? `✓ HTTP ${res.status} OK` : `⚠ HTTP ${res.status}`,
      }));
    } catch (e) {
      setApiTestResult((prev) => ({ ...prev, [api.id]: `⚠ ${e.message}` }));
    }
  };

  // Third-Party MCP Tools & Custom Tools CRUD
  const addMcpTool = () => {
    const entry = {
      id: `mcp-${Date.now()}`,
      name: 'websearch-mcp',
      transport: 'stdio',
      endpointOrCmd: 'npx -y websearch-mcp',
      apiKey: '',
      scope: 'Web Search & Research',
      enabled: true,
    };
    setAiCfg((prev) => ({ ...prev, mcpTools: [...(prev.mcpTools || []), entry] }));
  };

  const updateMcpTool = (id, patch) => {
    setAiCfg((prev) => ({
      ...prev,
      mcpTools: (prev.mcpTools || []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const deleteMcpTool = (id) => {
    setAiCfg((prev) => ({
      ...prev,
      mcpTools: (prev.mcpTools || []).filter((m) => m.id !== id),
    }));
  };

  // Custom Plugins CRUD
  const addPlugin = () => {
    const entry = {
      id: `plg-${Date.now()}`,
      name: 'Custom Plugin',
      type: 'Web Search',
      endpoint: '',
      configJson: '{}',
      enabled: true,
    };
    setAiCfg((prev) => ({ ...prev, plugins: [...(prev.plugins || []), entry] }));
  };

  const updatePlugin = (id, patch) => {
    setAiCfg((prev) => ({
      ...prev,
      plugins: (prev.plugins || []).map((pl) => (pl.id === id ? { ...pl, ...patch } : pl)),
    }));
  };

  const deletePlugin = (id) => {
    setAiCfg((prev) => ({
      ...prev,
      plugins: (prev.plugins || []).filter((pl) => pl.id !== id),
    }));
  };

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        jyotish: {
          command: status.mcpCommand || 'node',
          args: [status.mcpScriptPath || 'server/mcp.js'],
          ...(status.mcpEnv ? { env: status.mcpEnv } : {}),
        },
        ...Object.fromEntries(
          (aiCfg.mcpTools || [])
            .filter((m) => m.enabled)
            .map((m) => [
              m.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
              m.transport === 'http'
                ? { url: m.endpointOrCmd }
                : {
                    command: m.endpointOrCmd.split(' ')[0] || 'npx',
                    args: m.endpointOrCmd.split(' ').slice(1),
                    ...(m.apiKey ? { env: { API_KEY: m.apiKey } } : {}),
                  },
            ])
        ),
      },
    },
    null,
    2
  );

  return (
    <div className="min-w-0 w-full max-w-full flex-1 space-y-4 overflow-hidden">
      {/* Header */}
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="card-title mb-0!">🛠️ {tr('অ্যাডমিন ডেভেলপার, API, MCP ও প্লাগিনস সেটআপ')}</h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('AI প্রোভাইডার API Key, ওয়েব সার্চ স্যান্ডবক্স, থার্ড-পার্টি API, MCP টুল, প্লাগিনস এবং রেস্ট এন্ডপয়েন্টস এখান থেকে পরিচালনা করুন।')}
          </p>
        </div>
        <button type="button" onClick={() => handleSaveAll()} className="btn-primary px-4 py-2 text-xs">
          {savedToast ? tr('সব সেভ হয়েছে ✓') : tr('সব সেটিংস সেভ করুন')}
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'ai', label: '🤖 AI প্রোভাইডার ও ওয়েব স্যান্ডবক্স' },
          { id: 'apis', label: '🔑 থার্ড-পার্টি API ও টেস্টার' },
          { id: 'mcp', label: '🔌 MCP টুলস ও প্লাগিনস' },
          { id: 'updates', label: `🔄 অ্যাপ আপডেট (v${appVerInfo.version || APP_META.version})` },
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setSection(tb.id)}
            className={`tab px-3.5 py-2 text-xs ${section === tb.id ? 'tab-active' : ''}`}
          >
            {tr(tb.label)}
          </button>
        ))}
      </div>

      {/* SECTION 1: AI PROVIDERS & LIVE WEB SANDBOX */}
      {section === 'ai' && (
        <div className="space-y-4">
          <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="card-title mb-0!">{tr('সংরক্ষিত AI প্রোভাইডার তালিকা')}</h3>
              <div className="flex flex-wrap gap-1.5">
                {PROVIDER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => addProvider(tpl.id)}
                    className="btn-ghost px-2.5 py-1 text-[11px]"
                  >
                    + {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800/40">
              <input
                type="checkbox"
                checked={Boolean(aiCfg.includeChart)}
                onChange={(e) => setAiCfg((prev) => ({ ...prev, includeChart: e.target.checked }))}
              />
              <span>{tr('চ্যাটবটে বর্তমান জন্মকুণ্ডলী ও দশার তথ্য যুক্ত রাখুন')}</span>
            </label>

            {/* Live Web Search & Local Browser Sandbox */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-3 dark:border-sky-800/60 dark:bg-sky-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-sky-900 dark:text-sky-200">
                  <input
                    type="checkbox"
                    checked={aiCfg.webSearch?.enabled !== false}
                    onChange={(e) =>
                      setAiCfg((prev) => ({
                        ...prev,
                        webSearch: { ...(prev.webSearch || {}), enabled: e.target.checked },
                      }))
                    }
                  />
                  <span>🌐 {tr('লাইভ ওয়েব সার্চ ও লোকাল ব্রাউজার স্যান্ডবক্স (Astro-GPT)')}</span>
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    setWsTestMsg(tr('টেস্ট করা হচ্ছে…'));
                    try {
                      const ws = aiCfg.webSearch || {};
                      const prov = ws.provider || 'sandbox';
                      const res =
                        (prov === 'electron-sandbox' || prov === 'sandbox') &&
                        typeof window !== 'undefined' &&
                        window.desktop?.webSearchSandbox
                          ? await window.desktop.webSearchSandbox({
                              query: `profitable small business market trends ${ws.region || 'India'} 2026`,
                              region: ws.region || 'India',
                              maxResults: 3,
                            })
                          : await postJSON('web-search', {
                              query: `profitable small business market trends ${ws.region || 'India'} 2026`,
                              provider: prov,
                              apiKey: ws.apiKey || '',
                              region: ws.region || 'India',
                              maxResults: 3,
                            });
                      setWsTestMsg(
                        res && res.ok
                          ? `✓ ${res.results.length} টি লাইভ রেজাল্ট (${res.engine || prov})`
                          : `⚠ ${(res && res.error) || tr('অফলাইন বা কোনো রেজাল্ট মেলেনি')}`
                      );
                    } catch (err) {
                      setWsTestMsg(`⚠ ${err.message}`);
                    }
                  }}
                  className="btn-ghost px-2.5 py-1 text-[11px]"
                >
                  🔍 {tr('স্যান্ডবক্স সার্চ টেস্ট')}
                </button>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold">{tr('সার্চ ইঞ্জিন / স্যান্ডবক্স')}</label>
                  <select
                    className="input py-1 text-xs"
                    value={aiCfg.webSearch?.provider || 'sandbox'}
                    onChange={(e) =>
                      setAiCfg((prev) => ({
                        ...prev,
                        webSearch: { ...(prev.webSearch || {}), provider: e.target.value },
                      }))
                    }
                  >
                    <option value="sandbox">Local Research Sandbox (Built-in / No Key)</option>
                    <option value="electron-sandbox">Electron Chromium Browser Sandbox</option>
                    <option value="duckduckgo">DuckDuckGo + News RSS (Free)</option>
                    <option value="tavily">Tavily AI Search (3rd-Party API Key)</option>
                    <option value="serper">Serper Google Search (3rd-Party API Key)</option>
                    <option value="brave">Brave Search (3rd-Party API Key)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold">{tr('মার্কেট অঞ্চল (Region)')}</label>
                  <input
                    className="input py-1 text-xs"
                    value={aiCfg.webSearch?.region ?? 'India'}
                    onChange={(e) =>
                      setAiCfg((prev) => ({
                        ...prev,
                        webSearch: { ...(prev.webSearch || {}), region: e.target.value },
                      }))
                    }
                  />
                </div>
                {aiCfg.webSearch?.provider &&
                  !['sandbox', 'electron-sandbox', 'duckduckgo'].includes(aiCfg.webSearch.provider) && (
                    <div>
                      <label className="mb-1 block text-[10px] font-bold">{tr('Web Search API Key')}</label>
                      <input
                        type="password"
                        className="input py-1 text-xs"
                        value={aiCfg.webSearch?.apiKey || ''}
                        onChange={(e) =>
                          setAiCfg((prev) => ({
                            ...prev,
                            webSearch: { ...(prev.webSearch || {}), apiKey: e.target.value },
                          }))
                        }
                        placeholder="tvly-... / api key"
                      />
                    </div>
                  )}
              </div>
              {wsTestMsg && <div className="mt-1.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300">{wsTestMsg}</div>}
            </div>

            {/* Providers List */}
            <div className="space-y-3">
              {aiCfg.providers.map((p) => {
                const isActive = aiCfg.activeProviderId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3.5 ${
                      isActive
                        ? 'border-saffron-500 bg-saffron-50/40 dark:border-saffron-400 dark:bg-saffron-950/20'
                        : 'border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="admin-active-ai-provider"
                          checked={isActive}
                          onChange={() => setAiCfg((prev) => ({ ...prev, activeProviderId: p.id }))}
                        />
                        <input
                          className="input w-44 py-1 text-xs font-bold"
                          value={p.name}
                          onChange={(e) => updateProvider(p.id, { name: e.target.value })}
                        />
                        <Chip tone={isActive ? 'amber' : 'slate'}>{p.preset}</Chip>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadModelsForProvider(p)}
                          disabled={loadingModelsId === p.id}
                          className="btn-ghost px-2.5 py-1 text-[11px]"
                        >
                          {loadingModelsId === p.id ? tr('লোড হচ্ছে…') : tr('মডেল লোড করুন')}
                        </button>
                        {aiCfg.providers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteProvider(p.id)}
                            className="btn-ghost px-2 py-1 text-[11px] text-rose-600"
                          >
                            {tr('মুছুন')}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold">Base URL</label>
                        <input
                          className="input py-1.5 text-xs"
                          value={p.baseUrl}
                          onChange={(e) => updateProvider(p.id, { baseUrl: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold">API Key</label>
                        <input
                          type="password"
                          className="input py-1.5 text-xs"
                          value={p.apiKey}
                          onChange={(e) => updateProvider(p.id, { apiKey: e.target.value })}
                          placeholder="sk-..."
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold">{tr('মডেল')}</label>
                        {Array.isArray(p.models) && p.models.length > 0 ? (
                          <select
                            className="input py-1.5 text-xs"
                            value={p.models.includes(p.model) ? p.model : '__custom__'}
                            onChange={(e) => {
                              if (e.target.value !== '__custom__') updateProvider(p.id, { model: e.target.value });
                            }}
                          >
                            {p.models.map((mId) => (
                              <option key={mId} value={mId}>{mId}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            className="input py-1.5 text-xs"
                            value={p.model}
                            onChange={(e) => updateProvider(p.id, { model: e.target.value })}
                          />
                        )}
                        {modelNotice[p.id] && (
                          <div className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-400">{modelNotice[p.id]}</div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: THIRD-PARTY APIS & BUILT-IN REST ENDPOINTS */}
      {section === 'apis' && (
        <div className="space-y-4">
          {/* Third-Party APIs Registry */}
          <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="card-title mb-0!">🔑 {tr('থার্ড-পার্টি ও কাস্টম API কী ম্যানেজার')}</h3>
                <p className={`text-xs ${MUTED}`}>
                  {tr('যেকোনো থার্ড-পার্টি API (মার্কেট ডেটা, আবহাওয়া, পেমেন্ট, কাস্টম মাইক্রোসার্ভিস) যোগ ও টেস্ট করুন।')}
                </p>
              </div>
              <button type="button" onClick={addThirdPartyApi} className="btn-primary px-3 py-1.5 text-xs">
                + {tr('নতুন API যোগ করুন')}
              </button>
            </div>

            {(aiCfg.thirdPartyApis || []).length === 0 ? (
              <p className={`text-xs ${MUTED}`}>{tr('এখনো কোনো অতিরিক্ত থার্ড-পার্টি API যোগ করা হয়নি।')}</p>
            ) : (
              <div className="space-y-2.5">
                {(aiCfg.thirdPartyApis || []).map((api) => (
                  <div key={api.id} className="rounded-xl border border-stone-200 p-3 text-xs dark:border-slate-700">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-bold">
                        <input
                          type="checkbox"
                          checked={Boolean(api.enabled)}
                          onChange={(e) => updateThirdPartyApi(api.id, { enabled: e.target.checked })}
                        />
                        <input
                          className="input w-48 py-1 text-xs font-bold"
                          value={api.name}
                          onChange={(e) => updateThirdPartyApi(api.id, { name: e.target.value })}
                        />
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => testThirdPartyApi(api)} className="btn-ghost px-2.5 py-1 text-[11px]">
                          🧪 {tr('টেস্ট API')}
                        </button>
                        <button type="button" onClick={() => deleteThirdPartyApi(api.id)} className="btn-ghost px-2 py-1 text-[11px] text-rose-600">
                          {tr('মুছুন')}
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        className="input py-1 text-xs"
                        value={api.baseUrl}
                        onChange={(e) => updateThirdPartyApi(api.id, { baseUrl: e.target.value })}
                        placeholder="https://api.example.com/v1"
                      />
                      <input
                        type="password"
                        className="input py-1 text-xs"
                        value={api.apiKey}
                        onChange={(e) => updateThirdPartyApi(api.id, { apiKey: e.target.value })}
                        placeholder="API Key"
                      />
                      <input
                        className="input py-1 text-xs"
                        value={api.authHeader}
                        onChange={(e) => updateThirdPartyApi(api.id, { authHeader: e.target.value })}
                        placeholder="Authorization: Bearer"
                      />
                    </div>
                    {apiTestResult[api.id] && (
                      <div className="mt-1.5 max-w-full break-all text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {apiTestResult[api.id]}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Built-in API Server & Endpoints */}
          <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-bold">{tr('বিল্ট-ইন জ্যোতিষ API ও MCP HTTP সার্ভার')}</span>
                <Chip tone={status.running ? 'green' : 'slate'}>
                  {status.running ? tr('চালু (Running)') : tr('বন্ধ (Stopped)')}
                </Chip>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1024"
                  max="65535"
                  disabled={status.running || busy}
                  value={portInput}
                  onChange={(e) => setPortInput(e.target.value)}
                  className="input w-24 py-1 text-xs"
                />
                <button
                  type="button"
                  disabled={busy || !hasDesktopDev}
                  onClick={toggleServer}
                  className={`btn px-4 py-1.5 text-xs ${
                    status.running ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {status.running ? tr('সার্ভার বন্ধ করুন') : tr('সার্ভার চালু করুন')}
                </button>
              </div>
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}

            <div className="space-y-2">
              {ENDPOINTS.map((ep, idx) => {
                const fullUrl = `${status.running ? status.url : window.location.origin}${ep.path}`;
                return (
                  <div key={idx} className="rounded-xl border border-stone-200 p-2.5 text-xs dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <Chip tone={ep.method === 'GET' ? 'green' : 'indigo'}>{ep.method}</Chip>
                        <code className="truncate font-mono font-semibold">{ep.path}</code>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {ep.method === 'GET' && status.running && (
                          <button type="button" onClick={() => openInBrowser(fullUrl)} className="btn-ghost px-2 py-1 text-[11px]">
                            ↗
                          </button>
                        )}
                        <button type="button" onClick={() => copyText(fullUrl, `ep-${idx}`)} className="btn-ghost px-2 py-1 text-[11px]">
                          {copied === `ep-${idx}` ? '✓' : tr('কপি')}
                        </button>
                        <button type="button" onClick={() => testEndpoint(ep)} className="btn-primary px-2.5 py-1 text-[11px]">
                          {tr('টেস্ট')}
                        </button>
                      </div>
                    </div>
                    <p className={`mt-1 ${MUTED}`}>{tr(ep.desc)}</p>
                  </div>
                );
              })}
            </div>

            {previewJson && (
              <div className="min-w-0 w-full max-w-full overflow-hidden">
                <div className="mb-1 flex items-center justify-between">
                  <h4 className="text-xs font-bold">{tr('লাইভ API আউটপুট প্রিভিউ')}</h4>
                  <button type="button" onClick={() => setPreviewJson('')} className="text-xs underline">{tr('বন্ধ করুন')}</button>
                </div>
                <pre className="max-h-60 w-full max-w-full overflow-auto whitespace-pre-wrap break-all rounded-xl bg-slate-950 p-3 text-[11px] text-emerald-300">{previewJson}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: THIRD-PARTY MCP TOOLS & PLUGINS */}
      {section === 'mcp' && (
        <div className="space-y-4">
          {/* Third-Party MCP Tools */}
          <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="card-title mb-0!">🔌 {tr('থার্ড-পার্টি MCP সার্ভার ও কাস্টম টুলস ইন্টিগ্রেশন')}</h3>
                <p className={`text-xs ${MUTED}`}>
                  {tr('websearch-mcp বা যেকোনো কাস্টম MCP সার্ভার (stdio বা HTTP/SSE) ও টুলস এখানে যুক্ত করুন।')}
                </p>
              </div>
              <button type="button" onClick={addMcpTool} className="btn-primary px-3 py-1.5 text-xs">
                + {tr('MCP টুল যোগ করুন')}
              </button>
            </div>

            {(aiCfg.mcpTools || []).length === 0 ? (
              <p className={`text-xs ${MUTED}`}>{tr('অ্যাপের বিল্ট-ইন web_research_sandbox টুল সক্রিয় আছে; অতিরিক্ত MCP যোগ করতে "+ MCP টুল যোগ করুন" চাপুন।')}</p>
            ) : (
              <div className="space-y-2.5">
                {(aiCfg.mcpTools || []).map((m) => (
                  <div key={m.id} className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-3 text-xs dark:border-indigo-800/60 dark:bg-indigo-950/20">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-bold">
                        <input
                          type="checkbox"
                          checked={Boolean(m.enabled)}
                          onChange={(e) => updateMcpTool(m.id, { enabled: e.target.checked })}
                        />
                        <input
                          className="input w-44 py-1 text-xs font-bold"
                          value={m.name}
                          onChange={(e) => updateMcpTool(m.id, { name: e.target.value })}
                        />
                      </label>
                      <button type="button" onClick={() => deleteMcpTool(m.id)} className="btn-ghost px-2 py-1 text-[11px] text-rose-600">
                        {tr('মুছুন')}
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <select
                        className="input py-1 text-xs"
                        value={m.transport}
                        onChange={(e) => updateMcpTool(m.id, { transport: e.target.value })}
                      >
                        <option value="stdio">stdio (npx / node)</option>
                        <option value="http">HTTP / SSE Endpoint</option>
                      </select>
                      <input
                        className="input py-1 text-xs sm:col-span-2"
                        value={m.endpointOrCmd}
                        onChange={(e) => updateMcpTool(m.id, { endpointOrCmd: e.target.value })}
                        placeholder="npx -y websearch-mcp বা https://..."
                      />
                      <input
                        type="password"
                        className="input py-1 text-xs"
                        value={m.apiKey}
                        onChange={(e) => updateMcpTool(m.id, { apiKey: e.target.value })}
                        placeholder="API Key (Optional)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Plugins Integration */}
          <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="card-title mb-0!">🧩 {tr('প্লাগিনস ও এক্সটেনশন ইন্টিগ্রেশন')}</h3>
                <p className={`text-xs ${MUTED}`}>{tr('অ্যাস্ট্রোলজি রুলস, ওয়েব সার্চ বা ওয়েবহুক প্লাগিনস যুক্ত ও ম্যানেজ করুন।')}</p>
              </div>
              <button type="button" onClick={addPlugin} className="btn-primary px-3 py-1.5 text-xs">
                + {tr('প্লাগিন যোগ করুন')}
              </button>
            </div>
            {(aiCfg.plugins || []).map((pl) => (
              <div key={pl.id} className="rounded-xl border border-stone-200 p-3 text-xs dark:border-slate-700">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(pl.enabled)}
                      onChange={(e) => updatePlugin(pl.id, { enabled: e.target.checked })}
                    />
                    <input
                      className="input w-44 py-1 text-xs font-bold"
                      value={pl.name}
                      onChange={(e) => updatePlugin(pl.id, { name: e.target.value })}
                    />
                  </label>
                  <button type="button" onClick={() => deletePlugin(pl.id)} className="btn-ghost px-2 py-1 text-[11px] text-rose-600">
                    {tr('মুছুন')}
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <select className="input py-1 text-xs" value={pl.type} onChange={(e) => updatePlugin(pl.id, { type: e.target.value })}>
                    <option value="Web Search">Web Search</option>
                    <option value="AI Tool">AI Tool</option>
                    <option value="Astrology Rule">Astrology Rule</option>
                    <option value="Webhook">Webhook</option>
                  </select>
                  <input
                    className="input py-1 text-xs sm:col-span-2"
                    value={pl.endpoint}
                    onChange={(e) => updatePlugin(pl.id, { endpoint: e.target.value })}
                    placeholder="Endpoint URL or Handler"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Built-in MCP Config JSON */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-800/60 dark:bg-indigo-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-300">
                {tr('বিল্ট-ইন MCP কনফিগারেশন (jyotish + web_research_sandbox)')}
              </h3>
              <button type="button" onClick={() => copyText(mcpConfigJson, 'mcp-cfg')} className="btn-ghost px-2.5 py-1 text-xs">
                {copied === 'mcp-cfg' ? tr('কপি হয়েছে ✓') : tr('MCP কনফিগ কপি করুন')}
              </button>
            </div>
            <pre className="mt-2 w-full max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-slate-950 p-3 text-[11px] text-slate-200">{mcpConfigJson}</pre>
          </div>
        </div>
      )}

      {/* SECTION 4: APP UPDATES */}
      {section === 'updates' && (
        <div className="card min-w-0 w-full max-w-full space-y-3 overflow-hidden">
          <h3 className="card-title mb-0!">🔄 {tr('অ্যাপ ভার্সন ও আপডেট')}</h3>
          <p className="text-xs">
            {tr('বর্তমান ভার্সন')}: <strong>v{appVerInfo.version || APP_META.version}</strong>
          </p>
          {typeof window !== 'undefined' && window.desktop?.checkForUpdates ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={updChecking}
                onClick={async () => {
                  setUpdChecking(true);
                  setUpdStatusMsg(tr('আপডেট খোঁজা হচ্ছে…'));
                  try {
                    const r = await window.desktop.checkForUpdates();
                    setUpdCheckResult(r);
                    setUpdStatusMsg(r?.available ? `নতুন ভার্সন: v${r.version}` : tr('আপনি সর্বশেষ ভার্সন ব্যবহার করছেন ✓'));
                  } catch (e) {
                    setUpdStatusMsg(e.message);
                  } finally {
                    setUpdChecking(false);
                  }
                }}
                className="btn-primary px-4 py-1.5 text-xs"
              >
                {updChecking ? tr('চেক হচ্ছে…') : tr('আপডেট চেক করুন')}
              </button>
              {updCheckResult?.releaseUrl && (
                <button type="button" onClick={() => openInBrowser(updCheckResult.releaseUrl)} className="btn-ghost px-3 py-1.5 text-xs">
                  {tr('রিলিজ পেজ দেখুন')} ↗
                </button>
              )}
              {updStatusMsg && <span className="text-xs font-semibold">{updStatusMsg}</span>}
              {updLive?.status && <span className={`text-xs ${MUTED}`}>({updLive.status})</span>}
            </div>
          ) : (
            <p className={`text-xs ${MUTED}`}>{tr('ওয়েব মোডে ভার্সন স্বয়ংক্রিয়ভাবে সার্ভার থেকে পরিবেশিত হয়।')}</p>
          )}
        </div>
      )}
    </div>
  );
}
