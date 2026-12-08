import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { parseVideoEmbed } from '../../utils/videoEmbed';
import NorthChart from '../common/NorthChart';
import TutorialEditorModal from './TutorialEditorModal';

export default function TutorialsCmsManager({ adminToken, onOpenPublicTutorials }) {
  const { lang, tr, bn } = useI18n();
  const l = lang === 'bn' || lang === 'hi' ? lang : 'en';

  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Module create/edit state
  const [showNewMod, setShowNewMod] = useState(false);
  const [newMod, setNewMod] = useState({ bn: '', en: '', hi: '' });
  const [editingMod, setEditingMod] = useState(null);

  // Lesson create/edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [defaultModId, setDefaultModId] = useState(null);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken || ''}`,
    }),
    [adminToken]
  );

  const fetchTutorials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tutorials', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to load tutorials');
      const list = Array.isArray(data.modules) ? data.modules : [];
      setModules(list);
      window.dispatchEvent(new Event('jyotish:tutorials-updated'));
    } catch (e) {
      setError(e.message || tr('টিউটোরিয়াল লোড করা যায়নি।'));
    } finally {
      setLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    fetchTutorials();
  }, [fetchTutorials]);

  const flatLessons = useMemo(() => {
    const out = [];
    for (const mod of modules) {
      for (const les of mod.lessons || []) {
        out.push({ ...les, moduleDbId: mod.dbId, moduleId: mod.id, moduleTitle: mod.title });
      }
    }
    return out;
  }, [modules]);

  useEffect(() => {
    if ((!selectedId || !flatLessons.some((x) => x.id === selectedId)) && flatLessons[0]) {
      setSelectedId(flatLessons[0].id);
    }
  }, [selectedId, flatLessons]);

  const selectedLesson = flatLessons.find((x) => x.id === selectedId) || flatLessons[0] || null;

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => ({
        ...mod,
        lessons: (mod.lessons || []).filter((les) => {
          const title = (les.title?.[l] || les.title?.en || '').toLowerCase();
          const summary = (les.summary?.[l] || les.summary?.en || '').toLowerCase();
          return title.includes(q) || summary.includes(q);
        }),
      }))
      .filter(
        (m) =>
          m.lessons.length > 0 ||
          (m.title?.[l] || m.title?.en || '').toLowerCase().includes(q)
      );
  }, [modules, query, l]);

  // --- MODULE CRUD & REORDER ---
  const handleCreateModule = async (e) => {
    e.preventDefault();
    const base = (newMod.bn || newMod.en || newMod.hi).trim();
    if (!base) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/tutorials/modules', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: {
            bn: newMod.bn.trim() || base,
            en: newMod.en.trim() || base,
            hi: newMod.hi.trim() || base,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('মডিউল তৈরি করা যায়নি।'));
      setNewMod({ bn: '', en: '', hi: '' });
      setShowNewMod(false);
      await fetchTutorials();
      setNotice(tr('নতুন মডিউল তৈরি হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateModule = async (e) => {
    e.preventDefault();
    if (!editingMod) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch(`/api/tutorials/modules/${editingMod.dbId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          title: {
            bn: editingMod.bn.trim(),
            en: editingMod.en.trim(),
            hi: editingMod.hi.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('মডিউল আপডেট করা যায়নি।'));
      setEditingMod(null);
      await fetchTutorials();
      setNotice(tr('মডিউল আপডেট হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteModule = async (mod) => {
    if (!mod.dbId || !window.confirm(tr('এই মডিউল ও এর সব অধ্যায় মুছে ফেলবেন?'))) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch(`/api/tutorials/modules/${mod.dbId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('মডিউল মুছে ফেলা যায়নি।'));
      await fetchTutorials();
      setNotice(tr('মডিউল মুছে ফেলা হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMoveModule = async (idx, dir) => {
    const arr = [...modules];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/tutorials/modules/reorder', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ orderedIds: arr.map((x) => x.dbId) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('রিঅর্ডার করা যায়নি।'));
      await fetchTutorials();
      setNotice(tr('মডিউলের ক্রম আপডেট হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  // --- LESSON CRUD & REORDER ---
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
    if (data.lesson && data.lesson.id) setSelectedId(data.lesson.id);
    setNotice(payload.dbId ? tr('অধ্যায় আপডেট হয়েছে ✓') : tr('নতুন অধ্যায় তৈরি হয়েছে ✓'));
  };

  const handleDeleteLesson = async (les) => {
    if (!les.dbId || !window.confirm(tr('এই অধ্যায়টি মুছে ফেলবেন?'))) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch(`/api/tutorials/lessons/${les.dbId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('মুছে ফেলা যায়নি।'));
      await fetchTutorials();
      setNotice(tr('অধ্যায় মুছে ফেলা হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMoveLesson = async (mod, idx, dir) => {
    const arr = [...(mod.lessons || [])];
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/tutorials/lessons/reorder', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ moduleId: mod.dbId, orderedIds: arr.map((x) => x.dbId) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || tr('রিঅর্ডার করা যায়নি।'));
      await fetchTutorials();
      setNotice(tr('অধ্যায়ের ক্রম আপডেট হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            📚 {tr('টিউটোরিয়াল CMS (CRUD ও মেনু অর্ডারিং)')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('এখান থেকে মডিউল ও অধ্যায় তৈরি, পড়া, এডিট, ডিলিট এবং মেনুবার থেকে ওপর-নিচে সাজান।')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowNewMod((v) => !v)}
            className="btn-ghost px-3 py-1.5 text-xs font-bold"
          >
            + {tr('নতুন মডিউল')}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingLesson(null);
              setDefaultModId(modules[0]?.dbId || null);
              setEditorOpen(true);
            }}
            className="btn-primary px-3 py-1.5 text-xs font-bold"
          >
            + {tr('নতুন অধ্যায়')}
          </button>
          {onOpenPublicTutorials && (
            <button
              type="button"
              onClick={onOpenPublicTutorials}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              ↗ {tr('পাবলিক ভিউ দেখুন')}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-400/60 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-600/50 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* NEW MODULE FORM */}
      {showNewMod && (
        <form
          onSubmit={handleCreateModule}
          className="grid gap-2 rounded-2xl border border-[#d9bd78] bg-white/75 p-4 sm:grid-cols-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75"
        >
          <input
            required
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (বাংলা)')}
            value={newMod.bn}
            onChange={(e) => setNewMod((p) => ({ ...p, bn: e.target.value }))}
          />
          <input
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (English)')}
            value={newMod.en}
            onChange={(e) => setNewMod((p) => ({ ...p, en: e.target.value }))}
          />
          <input
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (हिन्दी)')}
            value={newMod.hi}
            onChange={(e) => setNewMod((p) => ({ ...p, hi: e.target.value }))}
          />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 text-xs font-bold">
              {tr('তৈরি করুন')}
            </button>
            <button type="button" onClick={() => setShowNewMod(false)} className="btn-ghost px-3 text-xs">
              {tr('বাতিল')}
            </button>
          </div>
        </form>
      )}

      {/* EDIT MODULE MODAL / INLINE BAR */}
      {editingMod && (
        <form
          onSubmit={handleUpdateModule}
          className="grid gap-2 rounded-2xl border border-amber-500 bg-amber-50/90 p-4 sm:grid-cols-4 dark:border-amber-600 dark:bg-amber-950/40"
        >
          <input
            required
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (বাংলা)')}
            value={editingMod.bn}
            onChange={(e) => setEditingMod((p) => ({ ...p, bn: e.target.value }))}
          />
          <input
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (English)')}
            value={editingMod.en}
            onChange={(e) => setEditingMod((p) => ({ ...p, en: e.target.value }))}
          />
          <input
            className="input text-xs"
            placeholder={tr('মডিউল শিরোনাম (हिन्दी)')}
            value={editingMod.hi}
            onChange={(e) => setEditingMod((p) => ({ ...p, hi: e.target.value }))}
          />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 text-xs font-bold">
              {tr('আপডেট করুন')}
            </button>
            <button type="button" onClick={() => setEditingMod(null)} className="btn-ghost px-3 text-xs">
              {tr('বাতিল')}
            </button>
          </div>
        </form>
      )}

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        {/* LEFT MENU & REORDER PANE */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#d9bd78] bg-white/70 p-3 lg:col-span-5 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
          <input
            className="input py-1.5 text-xs"
            placeholder={tr('টপিক খুঁজুন…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          {loading ? (
            <div className={`py-8 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</div>
          ) : (
            <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
              {filteredModules.map((mod, mIdx) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-[#d9bd78]/70 bg-[#fbf5e6]/70 p-2.5 dark:border-amber-800/40 dark:bg-[#211907]/70"
                >
                  {/* MODULE HEADER + CRUD + UP/DOWN */}
                  <div className="mb-2 flex items-center justify-between gap-1 border-b border-[#d9bd78]/50 pb-1.5 dark:border-amber-800/40">
                    <span className="truncate text-xs font-extrabold text-[#2b1c04] dark:text-amber-200">
                      {mod.title?.[l] || mod.title?.en}
                    </span>
                    {mod.dbId && (
                      <div className="flex shrink-0 items-center gap-1 text-[11px]">
                        {!query && (
                          <>
                            <button
                              type="button"
                              disabled={mIdx === 0}
                              onClick={() => handleMoveModule(mIdx, -1)}
                              className="rounded border border-[#d9bd78] bg-white px-1.5 py-0.5 font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                              title={tr('ওপরে নিন')}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              disabled={mIdx === filteredModules.length - 1}
                              onClick={() => handleMoveModule(mIdx, 1)}
                              className="rounded border border-[#d9bd78] bg-white px-1.5 py-0.5 font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                              title={tr('নিচে নিন')}
                            >
                              ▼
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingMod({
                              dbId: mod.dbId,
                              bn: mod.title?.bn || '',
                              en: mod.title?.en || '',
                              hi: mod.title?.hi || '',
                            })
                          }
                          className="rounded border border-[#d9bd78] bg-white px-1.5 py-0.5 text-saffron-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-amber-900/60"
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
                          className="rounded border border-emerald-400 bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/70"
                          title={tr('নতুন অধ্যায়')}
                        >
                          +
                        </button>
                        {!mod.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDeleteModule(mod)}
                            className="rounded border border-rose-300 bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/70"
                            title={tr('মুছুন')}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* LESSONS LIST + CRUD + UP/DOWN */}
                  <div className="space-y-1.5">
                    {(mod.lessons || []).length === 0 ? (
                      <div className={`px-2 py-2 text-[11px] ${MUTED}`}>
                        {tr('এই মডিউলে কোনো অধ্যায় নেই।')}
                      </div>
                    ) : (
                      (mod.lessons || []).map((les, lIdx) => {
                        const active = selectedLesson && selectedLesson.id === les.id;
                        return (
                          <div
                            key={les.id}
                            className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-xs transition ${
                              active
                                ? 'border-amber-600 bg-amber-100/80 font-bold dark:border-amber-500 dark:bg-amber-950/50'
                                : 'border-[#d9bd78]/50 bg-white/80 hover:bg-amber-50/70 dark:border-amber-800/30 dark:bg-slate-900/60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedId(les.id)}
                              className="min-w-0 flex-1 truncate text-left text-[#2b1c04] dark:text-amber-100"
                            >
                              {les.step}. {les.title?.[l] || les.title?.en}
                            </button>
                            {les.dbId && (
                              <div className="flex shrink-0 items-center gap-1 text-[10px]">
                                {!query && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={lIdx === 0}
                                      onClick={() => handleMoveLesson(mod, lIdx, -1)}
                                      className="rounded border border-[#d9bd78]/70 bg-white px-1 py-0.5 font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                                      title={tr('ওপরে নিন')}
                                    >
                                      ▲
                                    </button>
                                    <button
                                      type="button"
                                      disabled={lIdx === (mod.lessons || []).length - 1}
                                      onClick={() => handleMoveLesson(mod, lIdx, 1)}
                                      className="rounded border border-[#d9bd78]/70 bg-white px-1 py-0.5 font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                                      title={tr('নিচে নিন')}
                                    >
                                      ▼
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingLesson(les);
                                    setDefaultModId(mod.dbId);
                                    setEditorOpen(true);
                                  }}
                                  className="rounded border border-[#d9bd78]/70 bg-white px-1.5 py-0.5 text-saffron-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-amber-900/60"
                                  title={tr('এডিট করুন')}
                                >
                                  ✎
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLesson(les)}
                                  className="rounded border border-rose-300 bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/70"
                                  title={tr('মুছুন')}
                                >
                                  ✕
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT PREVIEW & CONTENT PANE */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#d9bd78] bg-white/75 p-4 lg:col-span-7 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          {!selectedLesson ? (
            <div className={`py-12 text-center text-xs ${MUTED}`}>
              {tr('বাম দিক থেকে কোনো অধ্যায় নির্বাচন করুন বা নতুন অধ্যায় তৈরি করুন।')}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d9bd78]/60 pb-3 dark:border-amber-800/40">
                <div>
                  <div className="text-[11px] font-bold text-saffron-700 dark:text-amber-400">
                    {selectedLesson.moduleTitle?.[l] || selectedLesson.moduleTitle?.en} · {tr('ধাপ')}{' '}
                    {selectedLesson.step}
                  </div>
                  <h3 className="mt-0.5 text-base font-extrabold text-[#2b1c04] dark:text-amber-100">
                    {selectedLesson.title?.[l] || selectedLesson.title?.en}
                  </h3>
                  <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>
                    {selectedLesson.summary?.[l] || selectedLesson.summary?.en}
                  </p>
                </div>
                {selectedLesson.dbId && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLesson(selectedLesson);
                        setDefaultModId(selectedLesson.moduleDbId);
                        setEditorOpen(true);
                      }}
                      className="btn-primary px-3 py-1.5 text-xs font-bold"
                    >
                      ✎ {tr('এই অধ্যায় এডিট করুন')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(selectedLesson)}
                      className="rounded-xl border border-rose-300 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                    >
                      {tr('মুছুন')}
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-[58vh] space-y-3 overflow-y-auto pr-1 text-xs">
                {(() => {
                  const vid = parseVideoEmbed(selectedLesson.videoUrl);
                  if (!vid) return null;
                  return (
                    <div className="rounded-xl border border-[#d9bd78]/60 bg-amber-50/50 p-3 dark:border-amber-800/40 dark:bg-[#211907]/50">
                      <span className="font-bold">▶ {tr('ভিডিও টিউটোরিয়াল')}:</span>{' '}
                      <a href={vid.originalUrl} target="_blank" rel="noreferrer" className="underline">
                        {vid.originalUrl}
                      </a>
                    </div>
                  );
                })()}

                {selectedLesson.chart && selectedLesson.chart.lagnaRashi && (
                  <div className="flex flex-col items-center rounded-xl border border-[#d9bd78]/60 bg-white/80 p-3 dark:border-amber-800/40 dark:bg-slate-900">
                    <div className="w-full max-w-[220px]">
                      <NorthChart
                        lagnaRashi={selectedLesson.chart.lagnaRashi}
                        planets={selectedLesson.chart.planets || []}
                        label={selectedLesson.chart.label || 'Chart'}
                      />
                    </div>
                  </div>
                )}

                {(selectedLesson.sections || []).map((sec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#d9bd78]/60 bg-white/70 p-3 dark:border-amber-800/40 dark:bg-[#211907]/60"
                  >
                    <h4 className="mb-1.5 font-bold text-[#2b1c04] dark:text-amber-100">
                      {sec.heading?.[l] || sec.heading?.en}
                    </h4>
                    <ul className="list-disc space-y-1 pl-4 text-[#2b1c04]/90 dark:text-amber-100/90">
                      {(sec.points?.[l] || sec.points?.en || []).map((pt, pidx) => (
                        <li key={pidx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                ))}

                {selectedLesson.practice && (selectedLesson.practice[l] || selectedLesson.practice.en) && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
                    <div className="mb-1 font-bold text-emerald-900 dark:text-emerald-300">
                      {tr('অ্যাপে অনুশীলন করুন')}
                    </div>
                    <p className="text-emerald-900 dark:text-emerald-200">
                      {selectedLesson.practice[l] || selectedLesson.practice.en}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <TutorialEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        lesson={editingLesson}
        modules={modules}
        defaultModuleId={defaultModId || modules[0]?.dbId}
        onSave={handleSaveLesson}
      />
    </main>
  );
}
