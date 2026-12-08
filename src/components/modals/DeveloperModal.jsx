import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { PROVIDER_TEMPLATES, loadAiConfig, saveAiConfig, fetchProviderModels, hydrateAiConfigFromDesktop } from '../../utils/aiProviders';
import { Chip } from '../common/UiPrimitives';
import { APP_META } from '../../config/appMeta';

const ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/rashi-transit?range=6m&city=Kolkata&lang=bn',
    desc: '১২ রাশির বর্তমান গোচর ও মাসভিত্তিক পূর্বাভাস (বিনা জন্মতথ্য)',
  },
  {
    method: 'GET',
    path: '/api/horoscope?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn',
    desc: 'লগ্ন ও ৯ গ্রহের অবস্থান (জন্মকুণ্ডলী)',
  },
  {
    method: 'GET',
    path: '/api/prediction?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn',
    desc: 'বৈদিক ভবিষ্যৎফল, দশা ও গোচর বিচার',
  },
  {
    method: 'GET',
    path: '/api/life-report?city=Kolkata&date=1995-03-14&time=06:30:00&lang=bn',
    desc: 'সম্পূর্ণ বৈদিক রিপোর্ট (১২ ভাব, যোগ, দশা, গোচর)',
  },
  {
    method: 'POST',
    path: '/api/ask',
    body: '{"city":"Kolkata","date":"1995-03-14","time":"06:30:00","question":"কবে বিয়ে হবে?","lang":"bn"}',
    desc: 'বিষয়ভিত্তিক প্রশ্ন ও সময় নির্ণয়',
  },
  {
    method: 'GET',
    path: '/api/kp?city=Kolkata&date=1995-03-14&time=06:30:00&ayanamsa=kp&node=mean&lang=bn',
    desc: 'KP কাস্প, সাব-লর্ড, সিগনিফিকেটর, দশা ও প্রমিস',
  },
  {
    method: 'GET',
    path: '/api/kp/horary?number=108&topic=marriage&city=Kolkata&lang=bn',
    desc: 'KP হোরারি (১–২৪৯ নম্বর প্রশ্ন-কুণ্ডলী)',
  },
  {
    method: 'GET',
    path: '/api/numerology?date=1995-03-14&name=Shibaji&gender=male&lang=bn',
    desc: 'লু-শু গ্রিড, বৈদিক সংখ্যাতত্ত্ব ও নাম বিচার',
  },
  {
    method: 'POST',
    path: '/api/matchmaking',
    body: '{"boy":{"name":"A","date":"1994-05-10","time":"08:30:00","place":"Kolkata"},"girl":{"name":"B","date":"1997-08-22","time":"14:15:00","place":"Kolkata"}}',
    desc: 'অষ্টকূট (৩৬ গুণ), KP ও সংখ্যাতত্ত্ব মিলন',
  },
  {
    method: 'GET',
    path: '/api/place?city=Kolkata',
    desc: 'শহর/গ্রামের অক্ষাংশ, দ্রাঘিমাংশ ও টাইমজোন অনুসন্ধান',
  },
];

export default function DeveloperModal({ open, onClose, onAiConfigChange }) {
  const { tr } = useI18n();
  const [section, setSection] = useState('ai'); // 'ai' | 'api' | 'mcp'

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

  // Multiple AI Providers state
  const [aiCfg, setAiCfg] = useState(loadAiConfig);
  const [savedToast, setSavedToast] = useState(false);
  const [loadingModelsId, setLoadingModelsId] = useState('');
  const [modelNotice, setModelNotice] = useState({});
  const [appVerInfo, setAppVerInfo] = useState({ version: APP_META.version, isPackaged: false });
  const [updStatusMsg, setUpdStatusMsg] = useState('');
  const [updCheckResult, setUpdCheckResult] = useState(null);
  const [updChecking, setUpdChecking] = useState(false);
  const [updLive, setUpdLive] = useState(null);

  const hasDesktopDev = Boolean(typeof window !== 'undefined' && window.desktop && window.desktop.devServerStatus);

  useEffect(() => {
    if (!open) return;
    setAiCfg(loadAiConfig());
    if (hasDesktopDev) {
      window.desktop
        .devServerStatus()
        .then((s) => {
          if (s) {
            setStatus(s);
            setPortInput(String(s.port || 3457));
          }
        })
        .catch(() => {});
    }
    if (typeof window !== 'undefined' && window.desktop) {
      window.desktop.getAppVersion?.().then((v) => {
        if (v && v.version) setAppVerInfo(v);
      }).catch(() => {});
      const applyLive = (d) => {
        if (!d) return;
        setUpdLive(d);
        if (d.status === 'available' || d.status === 'fallback-available') {
          setUpdCheckResult((prev) => prev || { ok: true, available: true, version: d.version, releaseUrl: d.releaseUrl });
          setUpdStatusMsg((prev) => prev || `${tr('নতুন ভার্সন পাওয়া গেছে:')} v${d.version}`);
        }
      };
      window.desktop.getUpdateStatus?.().then(applyLive).catch(() => {});
      const unsub = window.desktop.onUpdateStatus?.(applyLive);
      return () => { if (typeof unsub === 'function') unsub(); };
    }
  }, [open, hasDesktopDev]);

  if (!open) return null;

  const toggleServer = async () => {
    if (!hasDesktopDev) return;
    setBusy(true);
    setError('');
    try {
      const next = status.running
        ? await window.desktop.devServerStop()
        : await window.desktop.devServerStart(Number(portInput) || 3457);
      setStatus(next);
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
        [prov.id]: res.live ? `✓ ${list.length}টি লাইভ মডেল লোড` : `✓ ${list.length}টি মডেল`,
      }));
    } else if (res.error) {
      setModelNotice((prev) => ({ ...prev, [prov.id]: res.error }));
    }
  };

  // Multi-provider CRUD handlers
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
    const next = {
      ...aiCfg,
      activeProviderId: newId,
      providers: [...aiCfg.providers, newProv],
    };
    setAiCfg(next);
    if (tpl.id === 'ollama') {
      loadModelsForProvider(newProv);
    }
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

  const handleSaveAiConfig = () => {
    saveAiConfig(aiCfg);
    if (onAiConfigChange) onAiConfigChange(aiCfg);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        jyotish: {
          command: status.mcpCommand || 'node',
          args: [status.mcpScriptPath || 'server/mcp.js'],
          ...(status.mcpEnv ? { env: status.mcpEnv } : {}),
        },
      },
    },
    null,
    2
  );

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              {tr('ডেভেলপার অপশনস ও AI সেটিংস')}
            </h2>
            <p className={`text-xs ${MUTED}`}>
              {tr('মাল্টিপল AI প্রোভাইডার সংরক্ষণ করুন, API সার্ভার অন/অফ করুন এবং MCP কানেক্ট করুন।')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2.5 py-1 text-sm">
            ✕
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-stone-200 px-5 py-2.5 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setSection('ai')}
            className={`tab px-3 py-1.5 text-xs ${section === 'ai' ? 'tab-active' : ''}`}
          >
            {tr('AI ও OpenAPI প্রোভাইডার')}
          </button>
          <button
            type="button"
            onClick={() => setSection('api')}
            className={`tab px-3 py-1.5 text-xs ${section === 'api' ? 'tab-active' : ''}`}
          >
            {tr('API সার্ভার ও এন্ডপয়েন্ট')}
          </button>
          <button
            type="button"
            onClick={() => setSection('mcp')}
            className={`tab px-3 py-1.5 text-xs ${section === 'mcp' ? 'tab-active' : ''}`}
          >
            {tr('MCP সার্ভার')}
          </button>
          <button
            type="button"
            onClick={() => setSection('update')}
            className={`tab px-3 py-1.5 text-xs ${section === 'update' ? 'tab-active' : ''}`}
          >
            {tr('অটো-আপডেট')}
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* SECTION 1: MULTIPLE AI PROVIDERS */}
          {section === 'ai' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="card-title mb-0!">{tr('সংরক্ষিত AI প্রোভাইডার তালিকা (একবার সেভ করুন)')}</h3>
                  <p className={`text-xs ${MUTED}`}>
                    {tr('একাধিক AI প্রোভাইডার (OpenAI, Anthropic Claude, Groq, OpenRouter, Gemini, Ollama) যোগ করে রাখুন।')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <select
                    className="input w-auto py-1 text-xs"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addProvider(e.target.value);
                        e.target.value = '';
                      }
                    }}
                  >
                    <option value="">+ {tr('নতুন প্রোভাইডার যোগ করুন')}</option>
                    {PROVIDER_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={handleSaveAiConfig} className="btn-primary px-4 py-1.5 text-xs">
                    {savedToast ? tr('সংরক্ষিত হয়েছে ✓') : tr('সব সেভ করুন')}
                  </button>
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
                            name="active-ai-provider"
                            checked={isActive}
                            onChange={() => setAiCfg((prev) => ({ ...prev, activeProviderId: p.id }))}
                          />
                          <input
                            className="input w-44 py-1 text-xs font-bold"
                            value={p.name}
                            onChange={(e) => updateProvider(p.id, { name: e.target.value })}
                            placeholder="Provider Name"
                          />
                          {isActive && <Chip tone="green">{tr('সক্রিয়')}</Chip>}
                        </div>
                        {aiCfg.providers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteProvider(p.id)}
                            className="rounded px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            {tr('মুছুন')}
                          </button>
                        )}
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="label">Base URL</label>
                          <input
                            className="input py-1.5 text-xs"
                            value={p.baseUrl}
                            onChange={(e) => updateProvider(p.id, { baseUrl: e.target.value })}
                            placeholder="https://api.openai.com/v1"
                          />
                        </div>
                        <div>
                          <label className="label">API Key</label>
                          <input
                            type="password"
                            className="input py-1.5 text-xs"
                            value={p.apiKey}
                            onChange={(e) => updateProvider(p.id, { apiKey: e.target.value })}
                            onBlur={() => {
                              if (p.apiKey && p.apiKey.trim().length >= 8) loadModelsForProvider(p);
                            }}
                            placeholder={p.preset === 'anthropic' ? 'sk-ant-...' : 'sk-...'}
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="label">{tr('মডেল নাম (Model)')}</label>
                            <button
                              type="button"
                              onClick={() => loadModelsForProvider(p)}
                              disabled={loadingModelsId === p.id}
                              className="text-[11px] font-semibold text-saffron-700 hover:underline dark:text-saffron-400"
                            >
                              {loadingModelsId === p.id ? tr('লোড হচ্ছে…') : tr('↻ মডেল লোড')}
                            </button>
                          </div>
                          {Array.isArray(p.models) && p.models.length > 0 ? (
                            <select
                              className="input py-1.5 text-xs"
                              value={p.models.includes(p.model) ? p.model : '__custom__'}
                              onChange={(e) => {
                                if (e.target.value !== '__custom__') {
                                  updateProvider(p.id, { model: e.target.value });
                                }
                              }}
                            >
                              {p.models.map((mId) => (
                                <option key={mId} value={mId}>
                                  {mId}
                                </option>
                              ))}
                              {!p.models.includes(p.model) && p.model && (
                                <option value="__custom__">{p.model}</option>
                              )}
                            </select>
                          ) : (
                            <input
                              className="input py-1.5 text-xs"
                              value={p.model}
                              onChange={(e) => updateProvider(p.id, { model: e.target.value })}
                              placeholder="gpt-4o-mini"
                            />
                          )}
                          {modelNotice[p.id] && (
                            <div className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-400">
                              {modelNotice[p.id]}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 2: API SERVER & ENDPOINTS */}
          {section === 'api' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold">{tr('API ও MCP HTTP সার্ভার')}</span>
                    <Chip tone={status.running ? 'green' : 'slate'}>
                      {status.running ? tr('চালু (Running)') : tr('বন্ধ (Stopped)')}
                    </Chip>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold" htmlFor="dev-port">
                      {tr('পোর্ট:')}
                    </label>
                    <input
                      id="dev-port"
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
                        status.running
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {status.running ? tr('সার্ভার বন্ধ করুন') : tr('সার্ভার চালু করুন')}
                    </button>
                  </div>
                </div>

                {status.running && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className={MUTED}>{tr('বেস URL:')}</span>
                    <code className="rounded bg-white px-2 py-0.5 font-mono text-saffron-700 dark:bg-slate-900 dark:text-saffron-400">
                      {status.url}
                    </code>
                    <button
                      type="button"
                      onClick={() => openInBrowser(`${status.url}/api/rashi-transit?range=6m&lang=bn`)}
                      className="btn-ghost px-2 py-0.5 text-[11px]"
                    >
                      {tr('ব্রাউজারে খুলুন')} ↗
                    </button>
                  </div>
                )}
                {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
              </div>

              <div>
                <h3 className="card-title">{tr('প্রেডিকশন ও জ্যোতিষ API এন্ডপয়েন্টস')}</h3>
                <div className="space-y-2">
                  {ENDPOINTS.map((ep, idx) => {
                    const fullUrl = `${status.running ? status.url : window.location.origin}${ep.path}`;
                    return (
                      <div key={idx} className="rounded-xl border border-stone-200 p-3 text-xs dark:border-slate-700">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <Chip tone={ep.method === 'GET' ? 'green' : 'indigo'}>{ep.method}</Chip>
                            <code className="truncate font-mono font-semibold text-stone-800 dark:text-slate-200">
                              {ep.path}
                            </code>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {ep.method === 'GET' && status.running && (
                              <button
                                type="button"
                                onClick={() => openInBrowser(fullUrl)}
                                className="btn-ghost px-2 py-1 text-[11px]"
                              >
                                {tr('ব্রাউজারে দেখুন')} ↗
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => copyText(fullUrl, `ep-${idx}`)}
                              className="btn-ghost px-2 py-1 text-[11px]"
                            >
                              {copied === `ep-${idx}` ? tr('কপি হয়েছে ✓') : tr('কপি')}
                            </button>
                            <button
                              type="button"
                              onClick={() => testEndpoint(ep)}
                              className="btn-primary px-2.5 py-1 text-[11px]"
                            >
                              {tr('টেস্ট')}
                            </button>
                          </div>
                        </div>
                        <p className={`mt-1 ${MUTED}`}>{tr(ep.desc)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {previewJson && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <h4 className="text-xs font-bold">{tr('লাইভ API আউটপুট প্রিভিউ')}</h4>
                    <button type="button" onClick={() => setPreviewJson('')} className="text-xs underline">
                      {tr('বন্ধ করুন')}
                    </button>
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] text-emerald-300">
                    {previewJson}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: MCP SERVER */}
          {section === 'mcp' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-800/60 dark:bg-indigo-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-300">
                  {tr('MCP সার্ভার (Model Context Protocol — AI ডাইরেক্ট ইন্টিগ্রেশন)')}
                </h3>
                <button
                  type="button"
                  onClick={() => copyText(mcpConfigJson, 'mcp-cfg')}
                  className="btn-ghost px-2.5 py-1 text-xs"
                >
                  {copied === 'mcp-cfg' ? tr('কনফিগ কপি হয়েছে ✓') : tr('MCP কনফিগ কপি করুন')}
                </button>
              </div>
              <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>
                {tr('Claude Desktop, Cursor বা VS Code-এ নিচের MCP কনফিগারেশনটি যোগ করলে AI সরাসরি এই অ্যাপের জ্যোতিষ, KP, সংখ্যাতত্ত্ব ও গোচর টুল কল করে উত্তর দিতে পারবে।')}
              </p>
              {status.running && (
                <div className="mt-2 text-xs">
                  <span className={MUTED}>{tr('HTTP JSON-RPC 2.0 MCP এন্ডপয়েন্ট:')}</span>{' '}
                  <code className="rounded bg-white px-2 py-0.5 font-mono text-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
                    {status.mcpUrl}
                  </code>
                </div>
              )}
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-[11px] text-slate-200">
                {mcpConfigJson}
              </pre>
            </div>
          )}

          {/* SECTION 4: AUTO-UPDATE (GITHUB RELEASES) */}
          {section === 'update' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                      {tr('অটো-আপডেট')}
                    </h3>
                    <p className={`mt-0.5 text-xs ${MUTED}`}>
                      {tr('অ্যাপ চালু হলেই স্বয়ংক্রিয়ভাবে নতুন ভার্সন চেক ও ডাউনলোড করা হয়।')}
                    </p>
                  </div>
                  <Chip tone="green">v{appVerInfo.version}</Chip>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={updChecking}
                    onClick={async () => {
                      setUpdChecking(true);
                      setUpdStatusMsg(tr('আপডেট চেক করা হচ্ছে…'));
                      try {
                        setUpdCheckResult(null);
                        if (window.desktop?.checkForUpdates) {
                          const r = await window.desktop.checkForUpdates();
                          setUpdCheckResult(r);
                          if (r.ok) {
                            setUpdStatusMsg(
                              r.upToDate
                                ? `✓ ${tr('আপনি সর্বশেষ ভার্সন ব্যবহার করছেন')} (v${r.version})`
                                : `${tr('নতুন ভার্সন পাওয়া গেছে:')} v${r.version}`
                            );
                          } else {
                            setUpdStatusMsg(r.error || tr('আপডেট চেক ব্যর্থ হয়েছে'));
                          }
                        } else {
                          openInBrowser(`${APP_META.githubRepoUrl}/releases/latest`);
                          setUpdStatusMsg('');
                        }
                      } finally {
                        setUpdChecking(false);
                      }
                    }}
                    className="btn-primary px-4 py-1.5 text-xs"
                  >
                    {updChecking ? tr('চেক হচ্ছে…') : tr('এখনই আপডেট চেক করুন')}
                  </button>
                  {updLive && updLive.status === 'progress' && (
                    <div className="w-full space-y-1">
                      <div className="text-xs font-semibold text-saffron-700 dark:text-saffron-300">
                        {tr('আপডেট ডাউনলোড হচ্ছে…')} {updLive.percent}%
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                        <div className="h-full bg-saffron-600 transition-all" style={{ width: `${updLive.percent || 0}%` }} />
                      </div>
                    </div>
                  )}
                  {updLive && updLive.status === 'downloaded' && (
                    <button
                      type="button"
                      onClick={() => window.desktop?.installUpdate?.()}
                      className="btn-primary px-4 py-1.5 text-xs"
                    >
                      {tr('রিস্টার্ট ও আপডেট করুন')} (v{updLive.version})
                    </button>
                  )}
                  {updStatusMsg && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                      {updCheckResult && updCheckResult.available && updCheckResult.releaseUrl ? (
                        <>
                          <span className="font-bold text-saffron-700 dark:text-saffron-300">
                            {updStatusMsg}
                          </span>
                          <a
                            href={updCheckResult.releaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (window.desktop?.openExternal) {
                                e.preventDefault();
                                window.desktop.openExternal(updCheckResult.releaseUrl);
                              }
                            }}
                            className="btn-ghost border border-stone-300 px-3 py-1 text-xs font-semibold dark:border-slate-600"
                          >
                            {tr('ডাউনলোড করুন')} ↗
                          </a>
                          <button
                            type="button"
                            onClick={() => window.desktop?.downloadUpdate?.()}
                            className="btn-primary px-3 py-1 text-xs font-bold"
                          >
                            {tr('ডাউনলোড ও অটো-ইনস্টল করুন')}
                          </button>
                        </>
                      ) : (
                        <span className="text-saffron-700 dark:text-saffron-300">{updStatusMsg}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
