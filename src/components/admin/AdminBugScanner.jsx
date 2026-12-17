import React, { useMemo, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { loadAiConfig, sendAiChatRequest } from '../../utils/aiProviders';

const SEVERITY_META = {
  HIGH_RISK: {
    label: 'হাই রিস্ক',
    cls: 'border-red-400 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200',
  },
  WARNING: {
    label: 'ওয়ার্নিং',
    cls: 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
  },
  STANDARD: {
    label: 'স্ট্যান্ডার্ড',
    cls: 'border-sky-400 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200',
  },
};

const SCANNER_AI_SELECTION_KEY = 'jyotish.scannerAiSelection.v1';

function readSavedScannerAi() {
  try {
    const raw = localStorage.getItem(SCANNER_AI_SELECTION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveScannerAi(providerId, model) {
  try {
    localStorage.setItem(SCANNER_AI_SELECTION_KEY, JSON.stringify({ providerId, model }));
  } catch {
    // ignore storage errors
  }
}

export default function AdminBugScanner({ adminToken }) {
  const { tr } = useI18n();
  const aiCfg = useMemo(() => loadAiConfig(), []);
  const savedAi = useMemo(() => readSavedScannerAi(), []);
  const [selectedProviderId, setSelectedProviderId] = useState(() => {
    if (savedAi?.providerId && aiCfg.providers?.some((p) => p.id === savedAi.providerId)) {
      return savedAi.providerId;
    }
    return aiCfg.activeProviderId || aiCfg.providers?.[0]?.id || '';
  });
  const activeProv = useMemo(() => {
    return (
      aiCfg.providers?.find((p) => p.id === selectedProviderId) ||
      aiCfg.providers?.[0] ||
      null
    );
  }, [aiCfg, selectedProviderId]);
  const [selectedModel, setSelectedModel] = useState(() => {
    if (savedAi?.providerId === selectedProviderId && savedAi?.model) return savedAi.model;
    return activeProv?.model || '';
  });

  const [scopes, setScopes] = useState({
    db: true,
    i18n: true,
    modules: true,
    aiTranslate: true,
  });

  const [scanning, setScanning] = useState(false);
  const [aiEnriching, setAiEnriching] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [findings, setFindings] = useState([]);
  const [draftFixes, setDraftFixes] = useState({});
  const [rowState, setRowState] = useState({}); // id -> 'applying' | 'fixed' | 'dismissed' | 'error'
  const [rowMsg, setRowMsg] = useState({});
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [showReport, setShowReport] = useState(true);
  const [diffFinding, setDiffFinding] = useState(null);
  const abortRef = useRef(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
  });

  const getAiProviderWithModel = () => {
    if (!activeProv) return null;
    return {
      ...activeProv,
      model: (selectedModel || activeProv.model || '').trim(),
    };
  };

  const canUseAi = () => {
    const prov = getAiProviderWithModel();
    return Boolean(prov && prov.baseUrl && (prov.preset === 'ollama' || prov.apiKey));
  };

  const requestAiSuggestionForFinding = async (finding, signal = null) => {
    const prov = getAiProviderWithModel();
    if (!prov || !canUseAi()) return '';
    const isTrans = finding.category === 'translation' && finding.needsAiTranslation;
    const tLang = finding.targetLang || finding.fixAction?.targetLang || finding.fixAction?.lang || 'bn';
    const langFull = tLang === 'hi' ? 'Hindi (हिन्दी)' : tLang === 'en' ? 'English' : 'Bengali (বাংলা)';
    const sysPrompt = isTrans
      ? `You are a precise ${langFull} translator for an astrology app. Translate the given text into natural, clean, grammatically correct ${langFull}. Return ONLY the translated text—no quotes, no explanations.`
      : 'You are a senior JavaScript/React engineer reviewing a bug finding. Provide a concise, actionable Bengali fix suggestion (1-2 sentences). Return ONLY the suggestion text.';
    const userPrompt = isTrans
      ? `Text to translate to ${langFull}:\n${finding.fixAction?.sourceText || finding.currentValue}`
      : `Target: ${finding.target}\nIssue: ${finding.title}\nDescription: ${finding.description}\nCurrent value: ${finding.currentValue}`;
    const res = await sendAiChatRequest(
      prov,
      [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userPrompt },
      ],
      { feature: 'self-scanner', label: finding.target, signal }
    );
    if (res && res.ok && res.content) {
      return String(res.content).trim().replace(/^["'`]+|["'`]+$/g, '');
    }
    return '';
  };

  const handleStopScan = () => {
    try {
      abortRef.current?.abort();
    } catch {
      // ignore
    }
    setAiEnriching(false);
    setScanning(false);
    setStatusMsg(`⏹ ${tr('স্ক্যান/AI সাজেশন প্রসেস থামানো হয়েছে।')}`);
  };

  const handleRunScan = async () => {
    abortRef.current = typeof AbortController !== 'undefined' ? new AbortController() : null;
    setScanning(true);
    setAiEnriching(false);
    setStatusMsg(`🔍 ${tr('ডেটাবেস, বাংলা অনুবাদ ও সব মডিউল স্ক্যান করা হচ্ছে…')}`);
    setRowState({});
    setRowMsg({});

    try {
      const res = await fetch('/api/admin/scanner/scan', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          scopes: {
            db: scopes.db,
            i18n: scopes.i18n,
            modules: scopes.modules,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg(`⚠ ${data.error || tr('স্ক্যান ব্যর্থ হয়েছে')}`);
        setScanning(false);
        return;
      }

      const list = Array.isArray(data.findings) ? data.findings : [];
      setScanResult(data);
      setFindings(list);
      const initDrafts = {};
      for (const f of list) {
        if (f.suggestedFix) initDrafts[f.id] = f.suggestedFix;
      }
      setDraftFixes(initDrafts);
      setStatusMsg(
        `✅ ${tr('স্ক্যান সম্পন্ন')}: ${data.summary?.totalScannedFiles || 0} ${tr('টি ফাইল')}, ${data.summary?.totalDbRecords || 0} ${tr('টি DB রেকর্ড')} — ${data.summary?.totalIssues || 0} ${tr('টি ইস্যু পাওয়া গেছে')}`
      );
      setScanning(false);

      // Optional AI Bengali translation suggestions (up to first 12 missing/English-in-BN rows)
      if (scopes.aiTranslate && canUseAi()) {
        const transTargets = list.filter((f) => f.needsAiTranslation).slice(0, 12);
        if (transTargets.length > 0) {
          setAiEnriching(true);
          for (let i = 0; i < transTargets.length; i += 1) {
            if (abortRef.current?.signal?.aborted) break;
            const item = transTargets[i];
            setStatusMsg(
              `🤖 ${tr('AI দিয়ে বাংলা অনুবাদের সাজেশন তৈরি হচ্ছে')} (${i + 1}/${transTargets.length}): ${item.target}`
            );
            const sug = await requestAiSuggestionForFinding(item, abortRef.current?.signal);
            if (sug) {
              setDraftFixes((prev) => ({ ...prev, [item.id]: sug }));
              setFindings((prev) =>
                prev.map((x) => (x.id === item.id ? { ...x, suggestedFix: sug } : x))
              );
            }
          }
          setAiEnriching(false);
          setStatusMsg(`✅ ${tr('স্ক্যান ও AI বাংলা সাজেশন সম্পন্ন! যেটা ফিক্স করতে চান শুধু সেটাতেই "এক্সেপ্ট ও ফিক্স" চাপুন।')}`);
        }
      }
    } catch (e) {
      setStatusMsg(`⚠ ${e.message || tr('স্ক্যান করার সময় ত্রুটি ঘটেছে')}`);
      setScanning(false);
      setAiEnriching(false);
    }
  };

  const handleGenerateSingleAiFix = async (finding) => {
    if (!canUseAi()) {
      setRowMsg((p) => ({ ...p, [finding.id]: tr('প্রথমে AI প্রোভাইডার ও API কী সেট করুন।') }));
      return;
    }
    setRowState((p) => ({ ...p, [finding.id]: 'applying' }));
    const sug = await requestAiSuggestionForFinding(finding);
    if (sug) {
      setDraftFixes((p) => ({ ...p, [finding.id]: sug }));
      setFindings((p) => p.map((x) => (x.id === finding.id ? { ...x, suggestedFix: sug } : x)));
      setRowMsg((p) => ({ ...p, [finding.id]: tr('AI সাজেশন প্রস্তুত — যাচাই করে এক্সেপ্ট করুন।') }));
    } else {
      setRowMsg((p) => ({ ...p, [finding.id]: tr('AI সাজেশন পাওয়া যায়নি।') }));
    }
    setRowState((p) => ({ ...p, [finding.id]: '' }));
  };

  const handleAcceptFix = async (finding) => {
    const val = draftFixes[finding.id] ?? finding.suggestedFix ?? '';
    setRowState((p) => ({ ...p, [finding.id]: 'applying' }));
    try {
      const res = await fetch('/api/admin/scanner/apply-fix', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ finding, approvedValue: val }),
      });
      const data = await res.json();
      if (data && data.success) {
        setRowState((p) => ({ ...p, [finding.id]: 'fixed' }));
        setRowMsg((p) => ({ ...p, [finding.id]: data.message || tr('সফলভাবে ফিক্স করা হয়েছে!') }));
      } else {
        setRowState((p) => ({ ...p, [finding.id]: 'error' }));
        setRowMsg((p) => ({ ...p, [finding.id]: data.error || tr('ফিক্স করা যায়নি') }));
      }
    } catch (e) {
      setRowState((p) => ({ ...p, [finding.id]: 'error' }));
      setRowMsg((p) => ({ ...p, [finding.id]: e.message || tr('নেটওয়ার্ক ত্রুটি') }));
    }
  };

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      if (rowState[f.id] === 'dismissed') return false;
      if (severityFilter === 'ALL') return true;
      if (severityFilter === 'TRANSLATION') return f.category === 'translation';
      if (severityFilter === 'LANG_BN') return f.targetLang === 'bn';
      if (severityFilter === 'LANG_HI') return f.targetLang === 'hi';
      if (severityFilter === 'LANG_EN') return f.targetLang === 'en';
      return f.severity === severityFilter;
    });
  }, [findings, severityFilter, rowState]);

  const sum = scanResult?.summary || null;

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            🩺 {tr('AI সেলফ-টেস্টিং ও বাগ ফিক্স স্ক্যানার')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('ডেটাবেস, বাংলা/হিন্দি/ইংরেজি অনুবাদ, সব মডিউল ও সোর্স ফাইল স্ক্যান করে স্ট্যান্ডার্ড / ওয়ার্নিং / হাই রিস্ক ফ্ল্যাগসহ শুধু আপনার অনুমোদিত ফিক্সগুলোই প্রয়োগ করবে।')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {scanning || aiEnriching ? (
            <button
              type="button"
              onClick={handleStopScan}
              className="rounded-lg border border-red-400 bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-700"
            >
              ⏹ {tr('থামান')}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunScan}
              className="btn-primary px-4 py-1.5 text-xs"
            >
              🔍 {tr('স্ক্যান শুরু করুন')}
            </button>
          )}
        </div>
      </div>

      {/* Controls: AI Provider + Scopes */}
      <div className="grid gap-3 rounded-xl border border-[#d9bd78]/70 bg-white/70 p-3 sm:grid-cols-2 dark:border-amber-800/50 dark:bg-[#2a2009]/70">
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold text-[#422006] dark:text-amber-200">
            🤖 {tr('AI প্রোভাইডার ও মডেল (শেষ ব্যবহৃত সেটিং অটো-সেভ থাকে)')}
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedProviderId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedProviderId(id);
                const found = aiCfg.providers?.find((p) => p.id === id);
                const nextModel = found?.model || '';
                setSelectedModel(nextModel);
                saveScannerAi(id, nextModel);
              }}
              className="rounded-lg border border-[#d9bd78] bg-white px-2.5 py-1 text-xs dark:border-amber-700 dark:bg-[#1a1405] dark:text-amber-100"
            >
              {(aiCfg.providers || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || p.preset}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={selectedModel}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedModel(next);
                saveScannerAi(selectedProviderId, next);
              }}
              placeholder={tr('মডেলের নাম…')}
              className="min-w-[160px] flex-1 rounded-lg border border-[#d9bd78] bg-white px-2.5 py-1 text-xs dark:border-amber-700 dark:bg-[#1a1405] dark:text-amber-100"
            />
          </div>
          {!canUseAi() && (
            <div className="text-[11px] text-amber-800 dark:text-amber-300">
              {tr('API কী সেট না থাকলেও ডেটাবেস/কোড/অনুবাদ স্ক্যানার কাজ করবে। AI সাজেশনের জন্য AI সেটিংসে কী দিন।')}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-bold text-[#422006] dark:text-amber-200">
            🗂 {tr('স্ক্যানিং স্কোপ (যেগুলো চেক হবে)')}
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {[
              ['db', 'DB ও প্রেডিকশন রুলস'],
              ['i18n', 'বাংলা / হিন্দি / ইংরেজি (BN/HI/EN)'],
              ['modules', 'সব মডিউল ও সোর্স ফাইল'],
              ['aiTranslate', 'AI অনুবাদ সাজেশন অটো'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(scopes[k])}
                  onChange={(e) => setScopes((p) => ({ ...p, [k]: e.target.checked }))}
                />
                <span>{tr(lbl)}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Live Status Message */}
      {statusMsg && (
        <div className="rounded-lg border border-[#d9bd78] bg-[#fff8e6] px-3 py-2 text-xs font-semibold text-[#422006] dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100">
          {statusMsg}
        </div>
      )}

      {/* Summary KPI Cards */}
      {sum && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {[
            ['স্ক্যান ফাইল', sum.totalScannedFiles, 'text-[#422006] dark:text-amber-100'],
            ['DB রেকর্ড', sum.totalDbRecords, 'text-[#422006] dark:text-amber-100'],
            ['মোট ইস্যু', sum.totalIssues, 'text-purple-800 dark:text-purple-200'],
            ['হাই রিস্ক', sum.highRisk, 'text-red-700 dark:text-red-300'],
            ['ওয়ার্নিং', sum.warning, 'text-amber-700 dark:text-amber-300'],
            ['স্ট্যান্ডার্ড', sum.standard, 'text-sky-700 dark:text-sky-300'],
          ].map(([label, val, cls]) => (
            <div
              key={label}
              className="rounded-xl border border-[#d9bd78]/70 bg-white/80 p-2.5 text-center dark:border-amber-800/50 dark:bg-[#2a2009]/70"
            >
              <div className={`text-lg font-extrabold ${cls}`}>{val}</div>
              <div className={`text-[11px] ${MUTED}`}>{tr(label)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Scanning Report (List of Scanned Files/DB Tables/Modules) */}
      {scanResult?.report?.length > 0 && (
        <div className="rounded-xl border border-[#d9bd78]/80 bg-white/75 p-3 dark:border-amber-800/50 dark:bg-[#2a2009]/60">
          <button
            type="button"
            onClick={() => setShowReport((v) => !v)}
            className="flex w-full items-center justify-between text-left text-xs font-bold text-[#422006] dark:text-amber-100"
          >
            <span>
              📋 {tr('স্ক্যানিং রিপোর্ট — স্ক্যানকৃত সব ফাইল, মডিউল ও ডেটাবেস')} ({scanResult.report.length})
            </span>
            <span>{showReport ? '▲' : '▼'}</span>
          </button>
          {showReport && (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-[#e6d19e] dark:border-amber-800/40">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-[#fbf2da] text-[#422006] dark:bg-amber-950 dark:text-amber-100">
                  <tr>
                    <th className="px-2.5 py-1.5">{tr('ধরন')}</th>
                    <th className="px-2.5 py-1.5">{tr('মডিউল / ফাইল / DB টেবিল')}</th>
                    <th className="px-2.5 py-1.5 text-right">{tr('চেকড')}</th>
                    <th className="px-2.5 py-1.5 text-right">{tr('ইস্যু')}</th>
                    <th className="px-2.5 py-1.5">{tr('স্ট্যাটাস')}</th>
                  </tr>
                </thead>
                <tbody>
                  {scanResult.report.map((r, i) => (
                    <tr
                      key={`${r.target}-${i}`}
                      className="border-t border-[#efe2c2] dark:border-amber-900/40"
                    >
                      <td className="px-2.5 py-1 uppercase font-mono text-[10px]">{r.type}</td>
                      <td className="px-2.5 py-1 font-mono">{r.target}</td>
                      <td className="px-2.5 py-1 text-right">{r.checkedCount}</td>
                      <td className="px-2.5 py-1 text-right font-bold">{r.issueCount}</td>
                      <td className="px-2.5 py-1">
                        {r.status === 'ok' ? (
                          <span className="text-emerald-700 dark:text-emerald-300">✅ OK</span>
                        ) : r.status === 'risk' ? (
                          <span className="font-bold text-red-700 dark:text-red-300">🚨 হাই রিস্ক</span>
                        ) : (
                          <span className="font-bold text-amber-700 dark:text-amber-300">⚠ ওয়ার্নিং</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Findings Filter & Table */}
      {scanResult && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['ALL', `${tr('সব')} (${findings.length})`],
              ['HIGH_RISK', `🚨 ${tr('হাই রিস্ক')} (${sum?.highRisk || 0})`],
              ['WARNING', `⚠ ${tr('ওয়ার্নিং')} (${sum?.warning || 0})`],
              ['STANDARD', `ℹ ${tr('স্ট্যান্ডার্ড')} (${sum?.standard || 0})`],
              ['TRANSLATION', `🌐 ${tr('সব ভাষা')} (${sum?.translationIssues || 0})`],
              ['LANG_BN', `BN (${sum?.bnIssues || 0})`],
              ['LANG_HI', `HI (${sum?.hiIssues || 0})`],
              ['LANG_EN', `EN (${sum?.enIssues || 0})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSeverityFilter(key)}
                className={`tab px-3 py-1 text-xs font-bold ${severityFilter === key ? 'tab-active' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredFindings.length === 0 ? (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">
              ✅ {tr('এই ফিল্টারে কোনো বাগ বা বাকি ফিক্স নেই!')}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#d9bd78] bg-white/85 dark:border-amber-800/50 dark:bg-[#231b08]/85">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#fbf2da] text-[#422006] dark:bg-amber-950 dark:text-amber-100">
                  <tr>
                    <th className="px-3 py-2">{tr('ফ্ল্যাগ')}</th>
                    <th className="px-3 py-2">{tr('টার্গেট / মডিউল')}</th>
                    <th className="px-3 py-2">{tr('সমস্যা ও বর্তমান মান')}</th>
                    <th className="px-3 py-2">{tr('প্রস্তাবিত ফিক্স / অনুবাদ')}</th>
                    <th className="px-3 py-2">{tr('অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFindings.map((f) => {
                    const meta = SEVERITY_META[f.severity] || SEVERITY_META.STANDARD;
                    const st = rowState[f.id] || '';
                    const isFixable = f.fixAction && f.fixAction.type !== 'advisory';
                    return (
                      <tr
                        key={f.id}
                        className={`border-t border-[#efe2c2] align-top dark:border-amber-900/40 ${
                          st === 'fixed' ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''
                        }`}
                      >
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.cls}`}>
                            {tr(meta.label)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] max-w-[180px] break-words">
                          <div className="font-bold text-[#2b1c04] dark:text-amber-100">{f.target}</div>
                          <div className={`text-[10px] ${MUTED}`}>{f.field}</div>
                        </td>
                        <td className="px-3 py-2.5 max-w-[260px]">
                          <div className="font-bold text-[#2b1c04] dark:text-amber-100">{f.title}</div>
                          <div className={`mt-0.5 text-[11px] ${MUTED}`}>{f.description}</div>
                          {f.currentValue && (
                            <div className="mt-1 rounded bg-[#f6eed9] p-1.5 text-[10.5px] font-mono text-[#4a2a04] dark:bg-amber-950/60 dark:text-amber-200">
                              {f.currentValue}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 min-w-[230px]">
                          {isFixable ? (
                            <textarea
                              rows={2}
                              value={draftFixes[f.id] ?? f.suggestedFix ?? ''}
                              onChange={(e) => setDraftFixes((p) => ({ ...p, [f.id]: e.target.value }))}
                              placeholder={tr('এখানে অনুবাদ বা সংশোধিত মান লিখুন বা AI সাজেশন নিন…')}
                              disabled={st === 'fixed'}
                              className="w-full rounded-lg border border-[#d9bd78] bg-white p-1.5 text-[11px] dark:border-amber-700 dark:bg-[#1a1405] dark:text-amber-100"
                            />
                          ) : (
                            <div className="text-[11px] text-[#422006] dark:text-amber-200">
                              {draftFixes[f.id] || f.suggestedFix}
                            </div>
                          )}
                          {rowMsg[f.id] && (
                            <div className="mt-1 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300">
                              {rowMsg[f.id]}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {st === 'fixed' ? (
                              <span className="rounded bg-emerald-100 px-2 py-1 text-center text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                                ✅ {tr('ফিক্স হয়েছে')}
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setDiffFinding(f)}
                                  className="rounded-lg border border-sky-400 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200"
                                >
                                  👁 {tr('ডিফ দেখুন')}
                                </button>
                                {isFixable && (
                                  <button
                                    type="button"
                                    disabled={st === 'applying'}
                                    onClick={() => handleAcceptFix(f)}
                                    className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    {st === 'applying' ? '…' : `✅ ${tr('এক্সেপ্ট ও ফিক্স')}`}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={st === 'applying'}
                                  onClick={() => handleGenerateSingleAiFix(f)}
                                  className="rounded-lg border border-amber-500 bg-amber-100 px-2.5 py-1 text-[10.5px] font-bold text-amber-950 hover:bg-amber-200 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100"
                                >
                                  🤖 {tr('AI সাজেশন')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRowState((p) => ({ ...p, [f.id]: 'dismissed' }))}
                                  className="rounded-lg border border-[#d9bd78] px-2.5 py-0.5 text-[10px] hover:bg-[#f6eed9] dark:border-amber-800 dark:hover:bg-amber-900/40"
                                >
                                  ✕ {tr('বাদ দিন')}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Color-Coded File / DB Diff Preview Modal */}
      {diffFinding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col gap-3 overflow-hidden rounded-2xl border border-[#d9bd78] bg-[#fffdf7] p-5 shadow-2xl dark:border-amber-700 dark:bg-[#1e1706]">
            <div className="flex items-start justify-between gap-3 border-b border-[#d9bd78]/60 pb-2.5 dark:border-amber-800/50">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${(SEVERITY_META[diffFinding.severity] || SEVERITY_META.STANDARD).cls}`}>
                    {tr((SEVERITY_META[diffFinding.severity] || SEVERITY_META.STANDARD).label)}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
                    👁 {tr('পরিবর্তনের প্রিভিউ (কালার-কোডেড ডিফ)')}
                  </h3>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#6b4508] dark:text-amber-300">
                  {diffFinding.target} · {diffFinding.field}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDiffFinding(null)}
                className="rounded-lg border border-[#d9bd78] px-2.5 py-1 text-xs font-bold hover:bg-[#f6eed9] dark:border-amber-800 dark:hover:bg-amber-900/40"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto pr-1 text-xs">
              <div className="rounded-lg border border-[#e6d19e] bg-white/80 p-2.5 dark:border-amber-800/50 dark:bg-[#2a2009]/60">
                <div className="font-bold text-[#2b1c04] dark:text-amber-100">{diffFinding.title}</div>
                <div className={`mt-0.5 text-[11px] ${MUTED}`}>{diffFinding.description}</div>
              </div>

              {/* BEFORE (Red) */}
              <div className="overflow-hidden rounded-xl border border-red-300 dark:border-red-800">
                <div className="bg-red-100 px-3 py-1.5 text-[11px] font-bold text-red-900 dark:bg-red-950/70 dark:text-red-200">
                  − {tr('আগে যা ছিল (অপসারণ)')}
                </div>
                <pre className="whitespace-pre-wrap break-words bg-red-50/90 p-3 font-mono text-[11.5px] text-red-950 dark:bg-red-950/35 dark:text-red-100">
{`- ${diffFinding.fixAction?.oldVal ?? diffFinding.fixAction?.oldText ?? diffFinding.currentValue ?? ''}`}
                </pre>
              </div>

              {/* AFTER (Green) */}
              <div className="overflow-hidden rounded-xl border border-emerald-300 dark:border-emerald-800">
                <div className="bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
                  + {tr('যা পরিবর্তন হবে (নতুন)')}
                </div>
                <div className="bg-emerald-50/90 p-3 dark:bg-emerald-950/35">
                  {diffFinding.fixAction && diffFinding.fixAction.type !== 'advisory' ? (
                    <textarea
                      rows={4}
                      value={draftFixes[diffFinding.id] ?? diffFinding.suggestedFix ?? ''}
                      onChange={(e) => setDraftFixes((p) => ({ ...p, [diffFinding.id]: e.target.value }))}
                      placeholder={tr('এখানে অনুবাদ বা সংশোধিত মান লিখুন বা AI সাজেশন নিন…')}
                      className="w-full rounded-lg border border-emerald-400 bg-white p-2 font-mono text-[11.5px] text-emerald-950 dark:border-emerald-700 dark:bg-[#101c14] dark:text-emerald-100"
                    />
                  ) : (
                    <pre className="whitespace-pre-wrap break-words font-mono text-[11.5px] text-emerald-950 dark:text-emerald-100">
{`+ ${draftFixes[diffFinding.id] || diffFinding.suggestedFix || ''}`}
                    </pre>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#d9bd78]/60 pt-3 dark:border-amber-800/50">
              <button
                type="button"
                onClick={() => handleGenerateSingleAiFix(diffFinding)}
                className="rounded-lg border border-amber-500 bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-200 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100"
              >
                🤖 {tr('AI সাজেশন')}
              </button>
              {diffFinding.fixAction && diffFinding.fixAction.type !== 'advisory' && rowState[diffFinding.id] !== 'fixed' && (
                <button
                  type="button"
                  onClick={async () => {
                    await handleAcceptFix(diffFinding);
                    setDiffFinding(null);
                  }}
                  className="rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
                >
                  ✅ {tr('অনুমোদন ও ফিক্স করুন')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDiffFinding(null)}
                className="btn-ghost px-3.5 py-1.5 text-xs"
              >
                {tr('বন্ধ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
