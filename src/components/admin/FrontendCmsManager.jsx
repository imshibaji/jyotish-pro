import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

const LANG_TABS = [
  { id: 'bn', label: 'বাংলা (BN)' },
  { id: 'hi', label: 'हिन्दी (HI)' },
  { id: 'en', label: 'English (EN)' },
];

export default function FrontendCmsManager({ adminToken }) {
  const { tr } = useI18n();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingSlug, setEditingSlug] = useState(null);
  const [draftI18n, setDraftI18n] = useState({});
  const [editLang, setEditLang] = useState('bn');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchPages = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch('/api/cms-pages', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && json.success && Array.isArray(json.pages)) {
          setPages(json.pages);
          setLoading(false);
          return;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 350));
    }
    setErrorMsg(tr('ফ্রন্টএন্ড পেজ ডেটা লোড করা যায়নি।'));
    setLoading(false);
  }, [tr]);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter((p) => {
      const blob = `${p.slug} ${p.routePath} ${JSON.stringify(p.i18n || {})}`.toLowerCase();
      return blob.includes(q);
    });
  }, [pages, search]);

  const startEdit = (page) => {
    setEditingSlug(page.slug);
    setDraftI18n(JSON.parse(JSON.stringify(page.i18n || {})));
    setEditLang('bn');
    setStatusMsg('');
    setErrorMsg('');
  };

  const updateField = (field, val) => {
    setDraftI18n((prev) => ({
      ...prev,
      [editLang]: {
        ...(prev[editLang] || {}),
        [field]: val,
      },
    }));
  };

  const handleSave = async () => {
    if (!editingSlug) return;
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/cms-pages/${encodeURIComponent(editingSlug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({ i18n: draftI18n }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      setPages((prev) => prev.map((p) => (p.slug === editingSlug ? json.page : p)));
      setEditingSlug(null);
      setStatusMsg(tr('ফ্রন্টএন্ড পেজ ও SEO কন্টেন্ট আপডেট হয়েছে এবং SSR-এ যুক্ত হয়েছে ✓'));
      window.dispatchEvent(new Event('jyotish:cms-pages-updated'));
    } catch (e) {
      setErrorMsg(e.message || tr('সেভ করা যায়নি।'));
    } finally {
      setSaving(false);
    }
  };

  const editingPage = pages.find((p) => p.slug === editingSlug);
  const curLangObj = (draftI18n && draftI18n[editLang]) || {};

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            🌐 {tr('ফ্রন্টএন্ড পেজ ও SEO কন্টেন্ট ম্যানেজার')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('প্রতিটি SSR URL-এর শিরোনাম, মেটা বিবরণ ও পেজ কন্টেন্ট এখান থেকে বাংলা, হিন্দি ও ইংরেজিতে পরিবর্তন করুন।')}
          </p>
        </div>
        <button type="button" onClick={fetchPages} className="btn-ghost px-3 py-1.5 text-xs">
          ↻ {tr('রিফ্রেশ')}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input flex-1 text-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr('পেজ বা URL খুঁজুন (যেমন: /vedic/chart, /kp/horary, /numerology)…')}
        />
        <span className={`text-xs font-semibold ${MUTED}`}>
          {filtered.length} {tr('টি পেজ')}
        </span>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-400/60 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-600/50 dark:bg-rose-950/40 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className={`py-8 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((p) => {
            const bnObj = (p.i18n && p.i18n.bn) || {};
            return (
              <div
                key={p.slug}
                onClick={() => startEdit(p)}
                className="cursor-pointer rounded-xl border border-[#d9bd78]/80 bg-white/65 p-3.5 transition hover:border-[#b87e0c] hover:shadow-md dark:border-amber-800/50 dark:bg-[#2a200a]/65"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-950 dark:bg-amber-900/50 dark:text-amber-200">
                    {p.routePath}
                  </code>
                  <button type="button" className="btn-ghost px-2.5 py-1 text-[11px]">
                    ✎ {tr('আপডেট করুন')}
                  </button>
                </div>
                <div className="mt-2 text-sm font-bold text-[#2b1c04] dark:text-amber-100">
                  {bnObj.heading || p.slug}
                </div>
                <p className={`mt-1 line-clamp-2 text-xs ${MUTED}`}>
                  {bnObj.metaDesc || bnObj.body || ''}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {editingPage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
          onClick={() => setEditingSlug(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-5 shadow-2xl dark:border-amber-700/50 dark:bg-[#211907]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
              <div>
                <code className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-950 dark:bg-amber-900/50 dark:text-amber-200">
                  {editingPage.routePath}
                </code>
                <h3 className="mt-1 text-base font-bold text-[#2b1c04] dark:text-amber-100">
                  {tr('পেজ ও SEO কন্টেন্ট এডিট করুন')}
                </h3>
              </div>
              <button type="button" onClick={() => setEditingSlug(null)} className="btn-ghost px-2.5 py-1 text-xs">
                ✕
              </button>
            </div>

            <div className="mb-3 flex gap-1.5">
              {LANG_TABS.map((lt) => (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => setEditLang(lt.id)}
                  className={`tab px-3 py-1 text-xs ${editLang === lt.id ? 'tab-active' : ''}`}
                >
                  {lt.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="label">{tr('SEO পেজ টাইটেল (<title>)')} ({editLang.toUpperCase()})</label>
                <input
                  className="input text-xs"
                  value={curLangObj.seoTitle || ''}
                  onChange={(e) => updateField('seoTitle', e.target.value)}
                />
              </div>
              <div>
                <label className="label">{tr('SEO মেটা বিবরণ (Meta Description)')} ({editLang.toUpperCase()})</label>
                <textarea
                  rows={2}
                  className="input text-xs"
                  value={curLangObj.metaDesc || ''}
                  onChange={(e) => updateField('metaDesc', e.target.value)}
                />
              </div>
              <div>
                <label className="label">{tr('পেজ হেডিং (H1)')} ({editLang.toUpperCase()})</label>
                <input
                  className="input text-xs"
                  value={curLangObj.heading || ''}
                  onChange={(e) => updateField('heading', e.target.value)}
                />
              </div>
              <div>
                <label className="label">{tr('পেজের বিবরণ / কন্টেন্ট')} ({editLang.toUpperCase()})</label>
                <textarea
                  rows={3}
                  className="input text-xs"
                  value={curLangObj.body || ''}
                  onChange={(e) => updateField('body', e.target.value)}
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSlug(null)} className="btn-ghost px-3 py-1.5 text-xs">
                {tr('বাতিল')}
              </button>
              <button type="button" disabled={saving} onClick={handleSave} className="btn-primary px-4 py-1.5 text-xs">
                {saving ? tr('সেভ হচ্ছে…') : tr('সেভ ও লাইভ আপডেট করুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
