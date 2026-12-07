import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { PLANETS_EN, RASHI_EN, NAKSHATRA_EN, MUTED } from '../../utils/constants';
import NorthChart from '../common/NorthChart';
import { parseVideoEmbed } from '../../utils/videoEmbed';

const EMPTY_LANG = { bn: '', en: '', hi: '' };

function normalizeLesson(lesson, defaultModuleId) {
  if (!lesson) {
    return {
      moduleId: defaultModuleId || '',
      title: { ...EMPTY_LANG },
      summary: { ...EMPTY_LANG },
      sections: [
        {
          heading: { bn: 'মূল বিষয়বস্তু', en: 'Core Concept', hi: 'मुख्य अवधारणा' },
          points: { bn: [''], en: [''], hi: [''] },
        },
      ],
      practice: { ...EMPTY_LANG },
      videoUrl: '',
      chartEnabled: false,
      chart: {
        lagnaRashi: 1,
        label: 'Tutorial Chart',
        planets: [],
        houseNotes: {},
      },
    };
  }
  const hasChart = Boolean(lesson.chart && lesson.chart.lagnaRashi);
  return {
    dbId: lesson.dbId,
    moduleId: lesson.moduleId || defaultModuleId || '',
    step: lesson.step,
    title: { ...EMPTY_LANG, ...(lesson.title || {}) },
    summary: { ...EMPTY_LANG, ...(lesson.summary || {}) },
    sections:
      Array.isArray(lesson.sections) && lesson.sections.length > 0
        ? lesson.sections.map((s) => ({
            heading: { ...EMPTY_LANG, ...(s.heading || {}) },
            points: {
              bn: Array.isArray(s.points?.bn) ? [...s.points.bn] : [''],
              en: Array.isArray(s.points?.en) ? [...s.points.en] : [''],
              hi: Array.isArray(s.points?.hi) ? [...s.points.hi] : [''],
            },
          }))
        : [
            {
              heading: { bn: 'মূল বিষয়বস্তু', en: 'Core Concept', hi: 'मुख्य अवधारणा' },
              points: { bn: [''], en: [''], hi: [''] },
            },
          ],
    practice: { ...EMPTY_LANG, ...(lesson.practice || {}) },
    videoUrl: lesson.videoUrl || '',
    chartEnabled: hasChart,
    chart: hasChart
      ? {
          lagnaRashi: lesson.chart.lagnaRashi || 1,
          label: lesson.chart.label || 'Tutorial Chart',
          planets: Array.isArray(lesson.chart.planets) ? [...lesson.chart.planets] : [],
          houseNotes: { ...(lesson.chart.houseNotes || {}) },
        }
      : {
          lagnaRashi: 1,
          label: 'Tutorial Chart',
          planets: [],
          houseNotes: {},
        },
  };
}

export default function TutorialEditorModal({
  open,
  onClose,
  lesson,
  modules,
  defaultModuleId,
  onSave,
}) {
  const { tr, bn } = useI18n();
  const [editLang, setEditLang] = useState('bn');
  const [draft, setDraft] = useState(() => normalizeLesson(lesson, defaultModuleId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDraft(normalizeLesson(lesson, defaultModuleId));
      setError('');
    }
  }, [open, lesson, defaultModuleId]);

  if (!open) return null;

  const setLangField = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      [field]: { ...prev[field], [editLang]: value },
    }));
  };

  const updateSectionHeading = (idx, val) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) =>
        i === idx ? { ...s, heading: { ...s.heading, [editLang]: val } } : s
      ),
    }));
  };

  const updateSectionPoints = (idx, text) => {
    const arr = text.split('\n');
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) =>
        i === idx ? { ...s, points: { ...s.points, [editLang]: arr } } : s
      ),
    }));
  };

  const addSection = () => {
    setDraft((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          heading: { bn: '', en: '', hi: '' },
          points: { bn: [''], en: [''], hi: [''] },
        },
      ],
    }));
  };

  const removeSection = (idx) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== idx),
    }));
  };

  const addPlanetRow = () => {
    setDraft((prev) => ({
      ...prev,
      chart: {
        ...prev.chart,
        planets: [
          ...prev.chart.planets,
          { name: 'Surya', house: 1, degree: 10, retro: false, nakshatra: 'Ashwini', pada: 1 },
        ],
      },
    }));
  };

  const updatePlanetRow = (pIdx, patch) => {
    setDraft((prev) => ({
      ...prev,
      chart: {
        ...prev.chart,
        planets: prev.chart.planets.map((p, i) => (i === pIdx ? { ...p, ...patch } : p)),
      },
    }));
  };

  const removePlanetRow = (pIdx) => {
    setDraft((prev) => ({
      ...prev,
      chart: {
        ...prev.chart,
        planets: prev.chart.planets.filter((_, i) => i !== pIdx),
      },
    }));
  };

  const handleSave = async () => {
    setError('');
    if (!draft.title.bn.trim() && !draft.title.en.trim()) {
      setError(tr('অধ্যায়ের শিরোনাম দিন।'));
      return;
    }
    setSaving(true);
    try {
      const cleanedSections = draft.sections.map((s) => ({
        heading: s.heading,
        points: {
          bn: (s.points.bn || []).map((x) => x.trim()).filter(Boolean),
          en: (s.points.en || []).map((x) => x.trim()).filter(Boolean),
          hi: (s.points.hi || []).map((x) => x.trim()).filter(Boolean),
        },
      }));
      await onSave({
        dbId: draft.dbId,
        moduleId: Number(draft.moduleId),
        step: draft.step,
        title: draft.title,
        summary: draft.summary,
        sections: cleanedSections,
        practice: draft.practice,
        videoUrl: String(draft.videoUrl || '').trim(),
        chart: draft.chartEnabled ? draft.chart : null,
      });
      onClose();
    } catch (e) {
      setError(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              {draft.dbId ? tr('টিউটোরিয়াল অধ্যায় সম্পাদনা') : tr('নতুন টিউটোরিয়াল অধ্যায়')}
            </h2>
            <p className={`text-xs ${MUTED}`}>
              {tr('বাংলা, ইংরেজি ও হিন্দিতে বিষয়বস্তু এবং চার্টের গ্রহ-নক্ষত্র-ভাব যুক্ত করুন।')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2.5 py-1 text-sm">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {/* Module + Language selector */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[220px]">
              <label className="label">{tr('মডিউল / বিভাগ')}</label>
              <select
                className="input"
                value={draft.moduleId}
                onChange={(e) => setDraft((prev) => ({ ...prev, moduleId: Number(e.target.value) }))}
              >
                {modules.map((m) => (
                  <option key={m.dbId} value={m.dbId}>
                    {m.title.bn || m.title.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-1 rounded-xl border border-stone-200 p-1 dark:border-slate-700">
              {[
                ['bn', 'বাংলা'],
                ['en', 'English'],
                ['hi', 'हिन्दी'],
              ].map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setEditLang(code)}
                  className={`tab px-3 py-1 text-xs ${editLang === code ? 'tab-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Title & Summary */}
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="label">
                {tr('শিরোনাম')} ({editLang.toUpperCase()})
              </label>
              <input
                className="input"
                value={draft.title[editLang] || ''}
                onChange={(e) => setLangField('title', e.target.value)}
                placeholder="Lesson title…"
              />
            </div>
            <div>
              <label className="label">
                {tr('সংক্ষিপ্ত বিবরণ')} ({editLang.toUpperCase()})
              </label>
              <input
                className="input"
                value={draft.summary[editLang] || ''}
                onChange={(e) => setLangField('summary', e.target.value)}
                placeholder="Short summary…"
              />
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                {tr('বিস্তারিত সেকশন')} ({editLang.toUpperCase()})
              </h3>
              <button type="button" onClick={addSection} className="btn-ghost px-3 py-1 text-xs">
                + {tr('সেকশন যোগ করুন')}
              </button>
            </div>

            {draft.sections.map((sec, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    className="input flex-1"
                    value={sec.heading[editLang] || ''}
                    onChange={(e) => updateSectionHeading(idx, e.target.value)}
                    placeholder={`${tr('সেকশন শিরোনাম')} (${editLang.toUpperCase()})`}
                  />
                  {draft.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      className="text-rose-600 hover:underline dark:text-rose-400"
                    >
                      {tr('মুছুন')}
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  className="input"
                  value={(sec.points[editLang] || []).join('\n')}
                  onChange={(e) => updateSectionPoints(idx, e.target.value)}
                  placeholder={tr('প্রতিটি লাইনে একটি করে পয়েন্ট লিখুন…')}
                />
              </div>
            ))}
          </div>

          {/* Practice Box */}
          <div>
            <label className="label">
              {tr('অনুশীলনের কাজ')} ({editLang.toUpperCase()})
            </label>
            <textarea
              rows={2}
              className="input"
              value={draft.practice[editLang] || ''}
              onChange={(e) => setLangField('practice', e.target.value)}
              placeholder="Practice instructions…"
            />
          </div>

          {/* Third-Party / YouTube Video Link (No Direct Upload) */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
            <label className="label">
              {tr('ভিডিও লিংক (YouTube বা থার্ড-পার্টি URL — ডাইরেক্ট আপলোড নয়)')}
            </label>
            <input
              type="url"
              className="input"
              value={draft.videoUrl || ''}
              onChange={(e) => setDraft((prev) => ({ ...prev, videoUrl: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=... অথবা https://youtu.be/..."
            />
            <p className={`mt-1 text-[11px] ${MUTED}`}>
              {tr('YouTube, Vimeo বা যেকোনো থার্ড-পার্টি ভিডিও লিংক দিন। সরাসরি কোনো ভিডিও ফাইল আপলোড হবে না।')}
            </p>
            {(() => {
              const parsed = parseVideoEmbed(draft.videoUrl);
              if (!parsed) return null;
              if (parsed.provider === 'youtube' || parsed.provider === 'vimeo' || parsed.provider === 'iframe') {
                return (
                  <div className="mt-2.5 overflow-hidden rounded-lg border border-stone-200 bg-black dark:border-slate-700">
                    <div className="aspect-video w-full max-w-md">
                      <iframe
                        src={parsed.embedUrl}
                        title="Video Preview"
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                );
              }
              return (
                <div className="mt-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  ✓ {tr('থার্ড-পার্টি ভিডিও লিংক যুক্ত হয়েছে')}: {parsed.originalUrl}
                </div>
              );
            })()}
          </div>

          {/* Interactive Chart Builder */}
          <div className="rounded-xl border border-saffron-200 bg-saffron-50/40 p-4 dark:border-saffron-800/50 dark:bg-saffron-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={draft.chartEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, chartEnabled: e.target.checked }))
                  }
                />
                <span>{tr('কুণ্ডলী চার্ট ও গ্রহ-নক্ষত্র-ভাব যুক্ত করুন')}</span>
              </label>
              {draft.chartEnabled && (
                <button type="button" onClick={addPlanetRow} className="btn-primary px-3 py-1 text-xs">
                  + {tr('গ্রহ যোগ করুন')}
                </button>
              )}
            </div>

            {draft.chartEnabled && (
              <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
                <div className="space-y-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="label">{tr('লগ্ন রাশি (১–১২)')}</label>
                      <select
                        className="input"
                        value={draft.chart.lagnaRashi}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            chart: { ...prev.chart, lagnaRashi: Number(e.target.value) },
                          }))
                        }
                      >
                        {RASHI_EN.map((r, i) => (
                          <option key={r} value={i + 1}>
                            {i + 1}. {bn(r)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">{tr('চার্ট লেবেল')}</label>
                      <input
                        className="input"
                        value={draft.chart.label}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            chart: { ...prev.chart, label: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  {/* Planet rows */}
                  <div className="space-y-2">
                    {draft.chart.planets.map((pl, pIdx) => (
                      <div
                        key={pIdx}
                        className="grid grid-cols-2 items-center gap-1.5 rounded-lg bg-white p-2 sm:grid-cols-6 dark:bg-slate-900"
                      >
                        <select
                          className="input py-1 text-[11px]"
                          value={pl.name}
                          onChange={(e) => updatePlanetRow(pIdx, { name: e.target.value })}
                        >
                          {PLANETS_EN.map((pn) => (
                            <option key={pn} value={pn}>
                              {bn(pn)}
                            </option>
                          ))}
                        </select>
                        <select
                          className="input py-1 text-[11px]"
                          value={pl.house}
                          onChange={(e) => updatePlanetRow(pIdx, { house: Number(e.target.value) })}
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                            <option key={h} value={h}>
                              H{h}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="30"
                          className="input py-1 text-[11px]"
                          value={pl.degree}
                          onChange={(e) =>
                            updatePlanetRow(pIdx, { degree: Number(e.target.value) })
                          }
                          placeholder="Deg"
                        />
                        <select
                          className="input py-1 text-[11px]"
                          value={pl.nakshatra || 'Ashwini'}
                          onChange={(e) => updatePlanetRow(pIdx, { nakshatra: e.target.value })}
                        >
                          {NAKSHATRA_EN.map((nk) => (
                            <option key={nk} value={nk}>
                              {bn(nk)}
                            </option>
                          ))}
                        </select>
                        <select
                          className="input py-1 text-[11px]"
                          value={pl.pada || 1}
                          onChange={(e) => updatePlanetRow(pIdx, { pada: Number(e.target.value) })}
                        >
                          {[1, 2, 3, 4].map((pd) => (
                            <option key={pd} value={pd}>
                              P{pd}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center justify-between gap-1">
                          <label className="flex items-center gap-1 text-[10px]">
                            <input
                              type="checkbox"
                              checked={Boolean(pl.retro)}
                              onChange={(e) => updatePlanetRow(pIdx, { retro: e.target.checked })}
                            />
                            R
                          </label>
                          <button
                            type="button"
                            onClick={() => removePlanetRow(pIdx)}
                            className="text-rose-600 hover:underline"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* House notes */}
                  <div>
                    <label className="label">{tr('ঘর / ভাব নোট (১ম, ৪র্থ, ৭ম, ১০ম ইত্যাদি)')}</label>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                        <input
                          key={h}
                          className="input py-1 text-[11px]"
                          value={draft.chart.houseNotes[h] || ''}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              chart: {
                                ...prev.chart,
                                houseNotes: { ...prev.chart.houseNotes, [h]: e.target.value },
                              },
                            }))
                          }
                          placeholder={`${tr(`${h}ম ভাব`)}…`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Chart Preview */}
                <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3 dark:bg-slate-900">
                  <div className="w-full max-w-[260px]">
                    <NorthChart
                      lagnaRashi={draft.chart.lagnaRashi}
                      planets={draft.chart.planets}
                      label={draft.chart.label}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-200 px-5 py-3 dark:border-slate-700">
          <button type="button" onClick={onClose} className="btn-ghost px-4 py-1.5 text-xs">
            {tr('বাতিল')}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-primary px-5 py-1.5 text-xs"
          >
            {saving ? tr('সংরক্ষণ হচ্ছে…') : tr('সংরক্ষণ করুন')}
          </button>
        </div>
      </div>
    </div>
  );
}
