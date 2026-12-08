import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { TUTORIAL_MODULES } from '../../data/tutorials';
import { MUTED } from '../../utils/constants';
import NorthChart from '../common/NorthChart';
import TutorialEditorModal from './TutorialEditorModal';
import { parseVideoEmbed } from '../../utils/videoEmbed';

const PROGRESS_KEY = 'jyotish.tutorialProgress.v1';

function loadCompleted() {
  try {
    const arr = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function TutorialView({ onExit, onBackToAdmin, adminUser, adminToken }) {
  const { lang, tr, bn } = useI18n();
  const { tutorialSlug, setTutorialSlug } = useApp();
  const l = lang === 'bn' || lang === 'hi' ? lang : 'en';
  const isAdmin = Boolean(adminUser && adminToken);

  const [modules, setModules] = useState(TUTORIAL_MODULES);
  const [loadingDb, setLoadingDb] = useState(true);
  const [query, setQuery] = useState('');
  const [completed, setCompleted] = useState(loadCompleted);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [defaultModId, setDefaultModId] = useState(null);
  const [newModName, setNewModName] = useState('');
  const [showNewMod, setShowNewMod] = useState(false);
  const [cmsTab, setCmsTab] = useState('tutorials');
  const [cmsNotice, setCmsNotice] = useState('');
  const importInputRef = useRef(null);

  const fetchTutorials = useCallback(async () => {
    try {
      const res = await fetch('/api/tutorials', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.modules) && data.modules.length > 0) {
        setModules(data.modules);
        window.dispatchEvent(new Event('jyotish:tutorials-updated'));
      }
    } catch {
      // keep static fallback if server offline
    } finally {
      setLoadingDb(false);
    }
  }, []);

  useEffect(() => {
    fetchTutorials();
    window.addEventListener('jyotish:tutorials-updated', fetchTutorials);
    return () => window.removeEventListener('jyotish:tutorials-updated', fetchTutorials);
  }, [fetchTutorials]);

  const flatLessons = useMemo(() => {
    const out = [];
    for (const mod of modules.filter(Boolean)) {
      for (const les of mod.lessons || []) {
        out.push({ ...les, moduleDbId: mod.dbId, moduleId: mod.id, moduleTitle: mod.title });
      }
    }
    return out;
  }, [modules]);

  const [activeId, setActiveId] = useState(() => tutorialSlug || flatLessons[0]?.id || '');

  useEffect(() => {
    if (tutorialSlug && flatLessons.some((x) => x.id === tutorialSlug)) {
      setActiveId(tutorialSlug);
    }
  }, [tutorialSlug, flatLessons]);

  useEffect(() => {
    if ((!activeId || !flatLessons.some((x) => x.id === activeId)) && flatLessons[0]) {
      setActiveId(flatLessons[0].id);
    }
  }, [activeId, flatLessons]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(completed));
    } catch {}
  }, [completed]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => ({
        ...mod,
        lessons: (mod.lessons || []).filter((les) => {
          const title = (les.title[l] || les.title.en || '').toLowerCase();
          const summary = (les.summary[l] || les.summary.en || '').toLowerCase();
          return title.includes(q) || summary.includes(q);
        }),
      }))
      .filter((m) => m.lessons.length > 0);
  }, [modules, query, l]);

  const activeIdx = Math.max(
    0,
    flatLessons.findIndex((x) => x.id === activeId)
  );
  const current = flatLessons[activeIdx] || flatLessons[0];

  // Sync SEO-friendly URL (/tutorials/:slug), document.title, and meta description in web mode
  useEffect(() => {
    if (!current || typeof window === 'undefined') return;
    const lessonTitle = current.title?.[l] || current.title?.en || '';
    const lessonSummary = current.summary?.[l] || current.summary?.en || '';
    if (lessonTitle) {
      document.title = `${lessonTitle} — Jyotish Pro`;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && lessonSummary) {
      metaDesc.setAttribute('content', lessonSummary);
    }
    if (/^https?:$/i.test(window.location.protocol)) {
      const targetPath = `/tutorials/${encodeURIComponent(current.id)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tutorial: current.id }, '', targetPath);
      }
    }
    setTutorialSlug(current.id);
  }, [current, l, setTutorialSlug]);
  const prevLesson = activeIdx > 0 ? flatLessons[activeIdx - 1] : null;
  const nextLesson = activeIdx < flatLessons.length - 1 ? flatLessons[activeIdx + 1] : null;

  const isDone = (id) => completed.includes(id);
  const toggleDone = (id) => {
    setCompleted((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const progressPct = flatLessons.length
    ? Math.round((completed.length / flatLessons.length) * 100)
    : 0;

  // Admin API helpers
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken || ''}`,
  };

  const handleSaveLesson = async (payload) => {
    const url = payload.dbId ? `/api/tutorials/lessons/${payload.dbId}` : '/api/tutorials/lessons';
    const method = payload.dbId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message || 'Failed to save lesson');
    await fetchTutorials();
    if (data.lesson && data.lesson.id) setActiveId(data.lesson.id);
  };

  const handleDeleteLesson = async (les) => {
    if (!les.dbId || !window.confirm(tr('এই অধ্যায়টি মুছে ফেলবেন?'))) return;
    setCmsNotice('');
    const res = await fetch(`/api/tutorials/lessons/${les.dbId}`, { method: 'DELETE', headers: authHeaders });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('মুছে ফেলা যায়নি।'));
      return;
    }
    await fetchTutorials();
    setCmsNotice(tr('✓ অধ্যায় মুছে ফেলা হয়েছে।'));
  };

  const handleMoveLesson = async (mod, idx, dir) => {
    const arr = [...(mod.lessons || [])];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setCmsNotice('');
    const res = await fetch('/api/tutorials/lessons/reorder', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ moduleId: mod.dbId, orderedIds: arr.map((x) => x.dbId) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('রিঅর্ডার করা যায়নি।'));
      return;
    }
    await fetchTutorials();
  };

  const handleCreateModule = async () => {
    if (!newModName.trim()) return;
    setCmsNotice('');
    const res = await fetch('/api/tutorials/modules', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: { bn: newModName.trim(), en: newModName.trim(), hi: newModName.trim() },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('মডিউল তৈরি করা যায়নি।'));
      return;
    }
    setNewModName('');
    setShowNewMod(false);
    await fetchTutorials();
  };

  const handleRenameModule = async (mod) => {
    const curTitle = mod.title[l] || mod.title.en || '';
    const nextName = window.prompt(tr('মডিউলের নতুন নাম দিন:'), curTitle);
    if (!nextName || !nextName.trim()) return;
    setCmsNotice('');
    const res = await fetch(`/api/tutorials/modules/${mod.dbId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        title: { ...mod.title, [l]: nextName.trim() },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('মডিউল আপডেট করা যায়নি।'));
      return;
    }
    await fetchTutorials();
    setCmsNotice(tr('✓ মডিউল আপডেট হয়েছে।'));
  };

  const handleMoveModule = async (idx, dir) => {
    const arr = [...modules];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setCmsNotice('');
    const res = await fetch('/api/tutorials/modules/reorder', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ orderedIds: arr.map((x) => x.dbId) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('রিঅর্ডার করা যায়নি।'));
      return;
    }
    await fetchTutorials();
  };

  const handleExportCms = async () => {
    setCmsNotice('');
    try {
      const res = await fetch('/api/admin/export', {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Export failed');
      const { success: _s, ...bundle } = data;
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jyotish-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setCmsNotice(tr('✓ ডেটাবেস ব্যাকআপ ডাউনলোড হয়েছে।'));
    } catch (e) {
      setCmsNotice(e.message || tr('এক্সপোর্ট করা যায়নি।'));
    }
  };

  const handleImportCms = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setCmsNotice('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Import failed');
      await fetchTutorials();
      window.dispatchEvent(new Event('jyotish:prediction-rules-updated'));
      const imp = data.imported || {};
      setCmsNotice(
        `✓ ${tr('ইমপোর্ট সম্পন্ন:')} ${imp.modules || 0} ${tr('মডিউল')}, ${imp.lessons || 0} ${tr('অধ্যায়')}, ${imp.predictionRules || 0} ${tr('প্রেডিকশন রুল')}`
      );
    } catch (err) {
      setCmsNotice(err.message || tr('ইমপোর্ট করা যায়নি।'));
    }
  };

  const handleDeleteModule = async (mod) => {
    if (!mod.dbId || !window.confirm(tr('এই মডিউল ও এর সব অধ্যায় মুছে ফেলবেন?'))) return;
    setCmsNotice('');
    const res = await fetch(`/api/tutorials/modules/${mod.dbId}`, { method: 'DELETE', headers: authHeaders });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      setCmsNotice(data.message || tr('মডিউল মুছে ফেলা যায়নি।'));
      return;
    }
    await fetchTutorials();
    setCmsNotice(tr('✓ মডিউল মুছে ফেলা হয়েছে।'));
  };

  return (
    <div className="no-print mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-4 p-4 lg:h-[calc(100vh-130px)] lg:max-h-[calc(100vh-130px)] lg:flex-none lg:flex-row lg:overflow-hidden">
      {/* LEFT TOPICS SIDEBAR */}
      <aside className="flex min-h-0 w-full shrink-0 flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm lg:h-full lg:max-h-full lg:w-84 lg:overflow-hidden dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              {tr('জ্যোতিষ শিক্ষা একাডেমি')}
            </h2>
            <p className={`text-[11px] ${MUTED}`}>
              {completed.length}/{flatLessons.length} {tr('অধ্যায় সম্পন্ন')} ({progressPct}%)
            </p>
          </div>
          <button type="button" onClick={() => {
            if (isAdmin && onBackToAdmin) {
              onBackToAdmin();
              return;
            }
            if (/^https?:$/i.test(window.location.protocol) && window.location.pathname.startsWith('/tutorials')) {
              window.history.pushState({}, '', '/');
            }
            onExit();
          }} className="btn-ghost px-2.5 py-1 text-xs">
            ← {isAdmin && onBackToAdmin ? tr('অ্যাডমিন প্যানেল') : tr('ফিরুন')}
          </button>
        </div>

        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full bg-saffron-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {isAdmin && (
          <div className="mb-3 space-y-2 rounded-xl border border-saffron-300 bg-saffron-50/60 p-2.5 text-xs dark:border-saffron-700 dark:bg-saffron-950/30">
            <div className="flex items-center justify-between font-bold text-saffron-800 dark:text-saffron-300">
              <span>CMS ({adminUser})</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setShowNewMod((v) => !v)}
                  className="rounded bg-white px-2 py-0.5 text-[11px] shadow-xs dark:bg-slate-800"
                >
                  + {tr('মডিউল')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingLesson(null);
                    setDefaultModId(modules[0]?.dbId || null);
                    setEditorOpen(true);
                  }}
                  className="rounded bg-saffron-600 px-2 py-0.5 text-[11px] text-white"
                >
                  + {tr('অধ্যায়')}
                </button>
              </div>
            </div>


            {cmsNotice && (
              <div className="rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-slate-900 dark:text-emerald-400">
                {cmsNotice}
              </div>
            )}
            {showNewMod && (
              <div className="flex gap-1">
                <input
                  className="input py-1 text-xs"
                  value={newModName}
                  onChange={(e) => setNewModName(e.target.value)}
                  placeholder={tr('মডিউলের নাম…')}
                />
                <button type="button" onClick={handleCreateModule} className="btn-primary px-2.5 py-1 text-[11px]">
                  {tr('যোগ')}
                </button>
              </div>
            )}
          </div>
        )}

        <input
          className="input mb-3 py-1.5 text-xs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('টপিক খুঁজুন…')}
        />

        {loadingDb && (
          <p className={`py-2 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</p>
        )}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          {filteredModules.map((mod, mIdx) => (
            <div key={mod.id}>
              <div className="mb-1.5 flex items-center justify-between gap-1 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-700 dark:text-saffron-400">
                  {mod.title[l] || mod.title.en}
                </span>
                {isAdmin && mod.dbId && !query && (
                  <div className="flex items-center gap-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleMoveModule(mIdx, -1)}
                      className="rounded px-1 hover:bg-stone-200 dark:hover:bg-slate-700"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveModule(mIdx, 1)}
                      className="rounded px-1 hover:bg-stone-200 dark:hover:bg-slate-700"
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRenameModule(mod)}
                      className="rounded px-1 text-saffron-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/60"
                      title={tr('মডিউল এডিট করুন')}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLesson(null);
                        setDefaultModId(mod.dbId);
                        setEditorOpen(true);
                      }}
                      className="rounded px-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
                      title="Add lesson"
                    >
                      +
                    </button>
                    {!mod.isSystem && (
                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod)}
                        className="rounded px-1 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60"
                        title="Delete module"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-1">
                {(mod.lessons || []).map((les, lIdx) => {
                  const active = current && les.id === current.id;
                  const done = isDone(les.id);
                  return (
                    <div key={les.id} className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { setActiveId(les.id); setCmsTab('tutorials'); }}
                        className={`flex flex-1 items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                          active
                            ? 'bg-saffron-50 font-semibold text-saffron-900 ring-1 ring-saffron-300 dark:bg-saffron-900/30 dark:text-saffron-200 dark:ring-saffron-700'
                            : 'text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {done ? '✓' : les.step}
                        </span>
                        <span className="leading-snug">{les.title[l] || les.title.en}{les.videoUrl ? ' ▶' : ''}</span>
                      </button>
                      {isAdmin && les.dbId && (
                        <div className="flex items-center gap-0.5 text-[10px] opacity-80 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLesson(les);
                              setDefaultModId(mod.dbId);
                              setEditorOpen(true);
                            }}
                            className="rounded px-1 text-saffron-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/60"
                            title={tr('এডিট করুন')}
                          >
                            ✎
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(les)}
                            className="rounded px-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                            title={tr('মুছুন')}
                          >
                            ✕
                          </button>
                          {!query && (
                            <div className="flex flex-col leading-none">
                              <button type="button" onClick={() => handleMoveLesson(mod, lIdx, -1)} className="hover:text-saffron-600">↑</button>
                              <button type="button" onClick={() => handleMoveLesson(mod, lIdx, 1)} className="hover:text-saffron-600">↓</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT MAIN LESSON CONTENT OR PREDICTION RULES CMS */}
      {!current ? (
        <main className="flex w-full min-w-0 flex-1 flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm lg:h-full dark:border-slate-700 dark:bg-slate-900">
          <p className={`text-sm ${MUTED}`}>{tr('কোনো অধ্যায় পাওয়া যায়নি।')}</p>
          <button type="button" onClick={fetchTutorials} className="btn-primary mt-3 px-4 py-1.5 text-xs">
            ↻ {tr('পুনরায় লোড করুন')}
          </button>
        </main>
      ) : (
        (
        <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:h-full lg:max-h-full lg:overflow-y-auto dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-700">
            <div>
              <div className="mb-1 text-xs font-semibold text-saffron-700 dark:text-saffron-400">
                {current.moduleTitle[l] || current.moduleTitle.en} · {tr('ধাপ')} {current.step}
              </div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-white">
                {current.title[l] || current.title.en}
              </h1>
              <p className={`mt-1.5 text-sm leading-relaxed ${MUTED}`}>
                {current.summary[l] || current.summary.en}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && current.dbId && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLesson(current);
                      setDefaultModId(current.moduleDbId);
                      setEditorOpen(true);
                    }}
                    className="btn-ghost border border-saffron-400 px-3 py-1.5 text-xs font-semibold text-saffron-700 dark:text-saffron-300"
                  >
                    ✎ {tr('এই অধ্যায় এডিট করুন')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLesson(current)}
                    className="btn-ghost px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-400"
                  >
                    {tr('মুছুন')}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => toggleDone(current.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isDone(current.id)
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {isDone(current.id) ? `✓ ${tr('পড়া সম্পন্ন')}` : tr('সম্পন্ন হিসেবে চিহ্নিত করুন')}
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-5">
            {/* Third-Party / YouTube Video Player (when attached) */}
            {(() => {
              const vid = parseVideoEmbed(current.videoUrl);
              if (!vid) return null;
              return (
                <section className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-saffron-700 dark:text-saffron-400">
                      ▶ {tr('ভিডিও টিউটোরিয়াল')}
                    </h3>
                    <a
                      href={vid.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-saffron-700 underline hover:text-saffron-800 dark:text-saffron-400"
                    >
                      {tr('মূল লিংকে দেখুন')} ↗
                    </a>
                  </div>
                  {(vid.provider === 'youtube' || vid.provider === 'vimeo' || vid.provider === 'iframe') && (
                    <div className="overflow-hidden rounded-xl border border-stone-200 bg-black dark:border-slate-700">
                      <div className="aspect-video w-full">
                        <iframe
                          src={vid.embedUrl}
                          title={current.title[l] || current.title.en}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  )}
                  {vid.provider === 'video' && (
                    <video
                      src={vid.embedUrl}
                      controls
                      className="aspect-video w-full rounded-xl border border-stone-200 bg-black dark:border-slate-700"
                    />
                  )}
                  {vid.provider === 'external' && (
                    <a
                      href={vid.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-saffron-600 px-4 py-2 text-xs font-semibold text-white hover:bg-saffron-700"
                    >
                      ▶ {tr('ভিডিও দেখুন')} ({vid.originalUrl}) ↗
                    </a>
                  )}
                </section>
              );
            })()}
            {/* Attached Interactive North Indian Chart (when present) */}
            {current.chart && current.chart.lagnaRashi && (
              <section className="grid gap-4 rounded-xl border border-saffron-200 bg-saffron-50/40 p-4 lg:grid-cols-[280px_minmax(0,1fr)] dark:border-saffron-800/50 dark:bg-saffron-950/20">
                <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3 dark:bg-slate-900">
                  <div className="w-full max-w-[260px]">
                    <NorthChart
                      lagnaRashi={current.chart.lagnaRashi}
                      planets={current.chart.planets || []}
                      label={current.chart.label || 'Tutorial Chart'}
                    />
                  </div>
                </div>
                <div className="space-y-3 text-xs">
                  {Array.isArray(current.chart.planets) && current.chart.planets.length > 0 && (
                    <div>
                      <h4 className="mb-1.5 font-bold text-stone-900 dark:text-white">
                        {tr('চার্টে গ্রহ, ভাব, নক্ষত্র ও পদ')}
                      </h4>
                      <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                        <table className="w-full text-left text-[11px]">
                          <thead className="border-b border-stone-200 bg-stone-50 dark:border-slate-700 dark:bg-slate-800">
                            <tr>
                              <th className="px-2.5 py-1.5">{tr('গ্রহ')}</th>
                              <th className="px-2.5 py-1.5">{tr('ভাব')}</th>
                              <th className="px-2.5 py-1.5">{tr('ডিগ্রি')}</th>
                              <th className="px-2.5 py-1.5">{tr('নক্ষত্র')}</th>
                              <th className="px-2.5 py-1.5">{tr('পদ')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                            {current.chart.planets.map((p, pidx) => (
                              <tr key={pidx}>
                                <td className="px-2.5 py-1.5 font-semibold">
                                  {bn(p.name)} {p.retro ? '(R)' : ''}
                                </td>
                                <td className="px-2.5 py-1.5">{tr(`${p.house}ম ভাব`)}</td>
                                <td className="px-2.5 py-1.5">{p.degree}°</td>
                                <td className="px-2.5 py-1.5">{bn(p.nakshatra || '')}</td>
                                <td className="px-2.5 py-1.5">{p.pada || 1}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  {current.chart.houseNotes && Object.values(current.chart.houseNotes).some(Boolean) && (
                    <div>
                      <h4 className="mb-1 font-bold text-stone-900 dark:text-white">
                        {tr('ঘর / ভাব বিশ্লেষণ')}
                      </h4>
                      <ul className="space-y-1 text-stone-700 dark:text-slate-300">
                        {Object.entries(current.chart.houseNotes)
                          .filter(([, note]) => Boolean(note))
                          .map(([h, note]) => (
                            <li key={h}>
                              <strong>{tr(`${h}ম ভাব`)}:</strong> {note}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {(current.sections || []).map((sec, idx) => (
              <section
                key={idx}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-slate-700/80 dark:bg-slate-800/40"
              >
                <h3 className="mb-2.5 text-sm font-bold text-stone-900 dark:text-white">
                  {sec.heading[l] || sec.heading.en}
                </h3>
                <ul className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                  {(sec.points[l] || sec.points.en || []).map((pt, pidx) => (
                    <li key={pidx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron-600 dark:bg-saffron-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {current.practice && (current.practice[l] || current.practice.en) && (
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/20">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  {tr('অ্যাপে অনুশীলন করুন')}
                </div>
                <p className="text-sm leading-relaxed text-emerald-900 dark:text-emerald-200">
                  {current.practice[l] || current.practice.en}
                </p>
              </section>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && setActiveId(prevLesson.id)}
              className="btn-ghost px-4 py-2 text-xs disabled:opacity-40"
            >
              ← {prevLesson ? prevLesson.title[l] || prevLesson.title.en : tr('পূর্ববর্তী')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isDone(current.id)) toggleDone(current.id);
                if (nextLesson) setActiveId(nextLesson.id);
              }}
              className="btn-primary px-5 py-2 text-xs"
            >
              {nextLesson
                ? `${tr('সম্পন্ন ও পরবর্তী:')} ${nextLesson.title[l] || nextLesson.title.en} →`
                : `✓ ${tr('সব অধ্যায় সম্পন্ন হয়েছে')}`}
            </button>
          </div>
        </main>
        )
      )}

      {isAdmin && (
        <TutorialEditorModal
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          lesson={editingLesson}
          modules={modules}
          defaultModuleId={defaultModId || modules[0]?.dbId}
          onSave={handleSaveLesson}
        />
      )}
    </div>
  );
}
