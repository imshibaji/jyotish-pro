import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

const CATEGORIES = [
  { id: 'all', label: 'সব' },
  { id: 'nakshatra', label: 'নক্ষত্র ও ৪ পাদ (২৭)' },
  { id: 'numerology', label: 'নিউমেরোলজি সংখ্যা (৯)' },
  { id: 'numerology_plane', label: 'লো-শু প্লেন (৮)' },
  { id: 'house', label: 'ভাব (১২)' },
  { id: 'planet', label: 'গ্রহ ও প্রতিকার (৯)' },
  { id: 'topic', label: 'জীবনের বিষয় (১১)' },
  { id: 'kp_topic', label: 'কেপি বিষয় (৮)' },
  { id: 'transit', label: 'গোচর নোট (৯)' },
];

const LANG_TABS = [
  { id: 'en', label: 'English (EN)' },
  { id: 'bn', label: 'বাংলা (BN)' },
  { id: 'hi', label: 'हिन्दी (HI)' },
];

const FIELD_DEFS = {
  house: [
    { key: 'theme', label: 'ভাবের মূল বিষয় (Theme)', type: 'text' },
    { key: 'good', label: 'ভালো / শুভ ফল (Good - প্রতি লাইনে একটি)', type: 'lines' },
    { key: 'moderate', label: 'মাঝারি / মিশ্র ফল (Moderate - প্রতি লাইনে একটি)', type: 'lines' },
    { key: 'bad', label: 'মন্দ / অশুভ ফল (Bad - প্রতি লাইনে একটি)', type: 'lines' },
    { key: 'note', label: 'বিশেষ নোট (Note)', type: 'textarea' },
  ],
  planet: [
    { key: 'nature', label: 'গ্রহের স্বভাব (Nature)', type: 'textarea' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
    { key: 'mantra', label: 'মন্ত্র (Mantra)', type: 'text' },
    { key: 'daan', label: 'দান (Donation)', type: 'text' },
    { key: 'habit', label: 'জীবনযাত্রার প্রতিকার (Habit)', type: 'textarea' },
  ],
  topic: [
    { key: 'title', label: 'বিষয়ের শিরোনাম (Title)', type: 'text' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
    { key: 'practical', label: 'বাস্তব পরামর্শ (Practical - প্রতি লাইনে একটি)', type: 'lines' },
  ],
  kp_topic: [
    { key: 'label', label: 'কেপি শিরোনাম (Label)', type: 'text' },
    { key: 'rule', label: 'কেপি নিয়ম (KP Rule)', type: 'textarea' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
  ],
  transit: [
    { key: 'goodNote', label: 'ভালো গোচর নোট (Good Transit Note)', type: 'textarea' },
    { key: 'moderateNote', label: 'মাঝারি গোচর নোট (Moderate Transit Note)', type: 'textarea' },
    { key: 'badNote', label: 'মন্দ গোচর নোট (Challenging Transit Note)', type: 'textarea' },
  ],
  nakshatra: [
    { key: 'lord', label: 'নক্ষত্রপতি (Lord)', type: 'text' },
    { key: 'gana', label: 'গণ (Gana)', type: 'text' },
    { key: 'deity', label: 'দেবতা (Deity)', type: 'text' },
    { key: 'symbol', label: 'প্রতীক (Symbol)', type: 'text' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
  ],
  numerology: [
    { key: 'planet', label: 'অধিপতি গ্রহ (Planet)', type: 'text' },
    { key: 'trait', label: 'মূল বৈশিষ্ট্য (Trait)', type: 'textarea' },
    { key: 'career', label: 'কর্ম ও পেশা (Career)', type: 'textarea' },
    { key: 'health', label: 'স্বাস্থ্য (Health)', type: 'textarea' },
    { key: 'love', label: 'সম্পর্ক ও প্রেম (Love)', type: 'textarea' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
    { key: 'color', label: 'শুভ রং (Color)', type: 'text' },
    { key: 'day', label: 'শুভ বার (Day)', type: 'text' },
    { key: 'gem', label: 'রত্ন (Gemstone)', type: 'text' },
    { key: 'missingRemedy', label: 'ঘাটতি সংখ্যার প্রতিকার (Missing Remedy)', type: 'textarea' },
    { key: 'yearForecast', label: 'ব্যক্তিগত বর্ষের ফল (Year Forecast)', type: 'textarea' },
  ],
  numerology_plane: [
    { key: 'name', label: 'প্লেনের নাম (Plane Name)', type: 'text' },
    { key: 'desc', label: 'মূল বিবরণ (Description)', type: 'textarea' },
    { key: 'good', label: 'ভালো প্রেডিকশন (Good)', type: 'textarea' },
    { key: 'moderate', label: 'মাঝারি প্রেডিকশন (Moderate)', type: 'textarea' },
    { key: 'bad', label: 'মন্দ প্রেডিকশন (Bad)', type: 'textarea' },
  ],
};

function fmtDisplay(val) {
  if (Array.isArray(val)) return val.join(' · ');
  return val || '—';
}

function isBlankVal(v) {
  if (Array.isArray(v)) return v.filter((x) => String(x || '').trim()).length === 0;
  return !String(v || '').trim();
}

function getMissingSummary(rule) {
  const fields = FIELD_DEFS[rule.category] || [];
  const data = rule.data || {};
  const byLang = { en: 0, bn: 0, hi: 0 };
  for (const f of fields) {
    if (isBlankVal(data[f.key])) byLang.en++;
    if (isBlankVal(data.i18n?.bn?.[f.key])) byLang.bn++;
    if (isBlankVal(data.i18n?.hi?.[f.key])) byLang.hi++;
  }
  if (rule.category === 'nakshatra' && data.padas) {
    for (const p of ['1', '2', '3', '4']) {
      const pd = data.padas[p] || {};
      for (const pk of ['good', 'moderate', 'bad']) {
        if (isBlankVal(pd[pk])) byLang.en++;
        if (isBlankVal(pd.i18n?.bn?.[pk])) byLang.bn++;
        if (isBlankVal(pd.i18n?.hi?.[pk])) byLang.hi++;
      }
    }
  }
  const total = byLang.en + byLang.bn + byLang.hi;
  const langs = Object.entries(byLang).filter(([, c]) => c > 0).map(([l]) => l.toUpperCase());
  return { total, byLang, langs };
}

export default function PredictionRulesManager({ adminToken }) {
  const { tr } = useI18n();
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [onlyBlank, setOnlyBlank] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftData, setDraftData] = useState({});
  const [editLang, setEditLang] = useState('en');
  const [activePada, setActivePada] = useState('1');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchRules = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    let lastErr = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch('/api/prediction-rules', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && json.success && Array.isArray(json.rules)) {
          setRules(json.rules);
          setLoading(false);
          return;
        }
        lastErr = (json && json.message) || 'Failed to load prediction rules';
      } catch (e) {
        lastErr = (e && e.message) || 'Network error';
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    setErrorMsg(lastErr || 'প্রেডিকশন ডেটা লোড করা যায়নি।');
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const incompleteCount = useMemo(
    () => rules.filter((r) => getMissingSummary(r).total > 0).length,
    [rules]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (onlyBlank && getMissingSummary(r).total === 0) return false;
      if (!q) return true;
      const blob = `${r.title} ${r.ruleKey} ${r.category} ${JSON.stringify(r.data || {})}`.toLowerCase();
      return blob.includes(q);
    });
  }, [rules, category, onlyBlank, search]);

  const startEdit = (rule) => {
    if (editingId === rule.id) {
      setEditingId(null);
      return;
    }
    setEditingId(rule.id);
    const cloned = JSON.parse(JSON.stringify(rule.data || {}));
    const fields = FIELD_DEFS[rule.category] || [];
    for (const f of fields) {
      if (f.type === 'lines') {
        if (Array.isArray(cloned[f.key])) {
          cloned[f.key] = cloned[f.key].join('\n');
        }
        if (cloned.i18n) {
          for (const lc of ['bn', 'hi']) {
            if (cloned.i18n[lc] && Array.isArray(cloned.i18n[lc][f.key])) {
              cloned.i18n[lc][f.key] = cloned.i18n[lc][f.key].join('\n');
            }
          }
        }
      }
    }
    setDraftData(cloned);
    setEditLang('en');
    setActivePada('1');
    setStatusMsg('');
    setErrorMsg('');
  };

  const getFieldVal = (key) => {
    if (editLang === 'en') return draftData[key] || '';
    return (draftData.i18n && draftData.i18n[editLang] && draftData.i18n[editLang][key]) || '';
  };

  const setFieldVal = (key, val) => {
    if (editLang === 'en') {
      setDraftData((prev) => ({ ...prev, [key]: val }));
      return;
    }
    setDraftData((prev) => {
      const i18n = { ...(prev.i18n || {}) };
      i18n[editLang] = { ...(i18n[editLang] || {}), [key]: val };
      return { ...prev, i18n };
    });
  };

  const getPadaFieldVal = (padaData, key) => {
    if (editLang === 'en') return padaData[key] || '';
    return (padaData.i18n && padaData.i18n[editLang] && padaData.i18n[editLang][key]) || '';
  };

  const updatePadaField = (padaKey, fieldKey, value) => {
    setDraftData((prev) => {
      const padas = { ...(prev.padas || {}) };
      const curPada = { ...(padas[padaKey] || {}) };
      if (editLang === 'en') {
        curPada[fieldKey] = value;
      } else {
        const i18n = { ...(curPada.i18n || {}) };
        i18n[editLang] = { ...(i18n[editLang] || {}), [fieldKey]: value };
        curPada.i18n = i18n;
      }
      padas[padaKey] = curPada;
      return { ...prev, padas };
    });
  };

  const hasLangContent = (lc) => {
    if (lc === 'en') return true;
    const topHas = draftData.i18n && draftData.i18n[lc] && Object.values(draftData.i18n[lc]).some((v) => String(v || '').trim());
    const padaHas = draftData.padas && Object.values(draftData.padas).some((pd) => pd && pd.i18n && pd.i18n[lc] && Object.values(pd.i18n[lc]).some((v) => String(v || '').trim()));
    return Boolean(topHas || padaHas);
  };

  const handleSave = async (rule) => {
    setSaving(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const payloadData = JSON.parse(JSON.stringify(draftData));
      const fields = FIELD_DEFS[rule.category] || [];
      for (const f of fields) {
        if (f.type === 'lines') {
          if (typeof payloadData[f.key] === 'string') {
            payloadData[f.key] = payloadData[f.key]
              .split(/\r?\n/)
              .map((x) => x.trim())
              .filter(Boolean);
          }
          if (payloadData.i18n) {
            for (const lc of ['bn', 'hi']) {
              if (payloadData.i18n[lc] && typeof payloadData.i18n[lc][f.key] === 'string') {
                payloadData.i18n[lc][f.key] = payloadData.i18n[lc][f.key]
                  .split(/\r?\n/)
                  .map((x) => x.trim())
                  .filter(Boolean);
              }
            }
          }
        }
      }

      const res = await fetch(`/api/prediction-rules/${rule.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({ data: payloadData }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update rule');
      }
      setRules((prev) => prev.map((r) => (r.id === rule.id ? json.rule : r)));
      setEditingId(null);
      setStatusMsg(tr('প্রেডিকশন ডেটা আপডেট হয়েছে এবং মূল চার্টে যুক্ত হয়েছে।'));
      window.dispatchEvent(new Event('jyotish:prediction-rules-updated'));
    } catch (e) {
      setErrorMsg(e.message || tr('আপডেট করা যায়নি।'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:h-full lg:max-h-full lg:overflow-y-auto dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-slate-700">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded-full bg-saffron-100 px-2.5 py-0.5 text-[11px] font-bold text-saffron-800 dark:bg-saffron-900/40 dark:text-saffron-300">
              {tr('সিস্টেম ডেটা (শুধুমাত্র আপডেট)')}
            </span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 dark:text-white">
            {tr('মূল চার্টের প্রেডিকশন ডেটা ম্যানেজার')}
          </h1>
          <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>
            {tr('এখান থেকে ২৭টি নক্ষত্র ও ৪ পাদ, নিউমেরোলজি, ভাব, গ্রহ, প্রতিকার, জীবন-বিষয়, কেপি নিয়ম বা গোচর নোটের ভালো-মাঝারি-মন্দ প্রেডিকশন ইংরেজি, বাংলা ও হিন্দিতে আপডেট করলে তা সাথে সাথে SQLite ডেটাবেসে সেভ হবে এবং মূল চার্টের রিপোর্টে দেখা যাবে।')}
          </p>
        </div>
      </div>

      {/* PROMINENT SEARCH BOX FOR DIRECT QUICK EDIT */}
      <div className="mb-3 rounded-xl border border-saffron-200 bg-saffron-50/40 p-3 dark:border-saffron-800/50 dark:bg-saffron-950/20">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1">
            <input
              className="input w-full bg-white py-2 pr-8 text-xs dark:bg-slate-900"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('প্রেডিকশন রুল খুঁজুন ও সরাসরি আপডেট করুন (যেমন: Ashwini, House 7, Shani, marriage, Numerology 5)…')}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-stone-700 dark:hover:text-white"
                title="Clear"
              >
                ✕
              </button>
            )}
          </div>
          <span className={`text-[11px] font-semibold ${MUTED}`}>
            {filtered.length} {tr('টি পাওয়া গেছে')}
          </span>
          {filtered.length === 1 && editingId !== filtered[0].id && (
            <button
              type="button"
              onClick={() => startEdit(filtered[0])}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              ✎ {tr('সরাসরি এডিট করুন')}
            </button>
          )}
        </div>
      </div>

      {/* CATEGORY FILTER PILLS */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              category === c.id
                ? 'bg-saffron-600 text-white shadow-xs'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {tr(c.label)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOnlyBlank((v) => !v)}
          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            onlyBlank
              ? 'bg-rose-600 text-white shadow-xs'
              : 'border border-rose-300 bg-rose-50/70 text-rose-800 hover:bg-rose-100 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-900/70'
          }`}
        >
          ⚠ {tr('শুধু ফাঁকা দেখান')} ({incompleteCount})
        </button>
      </div>

      {statusMsg && (
        <div className="mb-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          ✓ {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-3 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className={`py-8 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((rule) => {
            const isEditing = editingId === rule.id;
            const fields = FIELD_DEFS[rule.category] || [];
            const missing = getMissingSummary(rule);

            return (
              <div
                key={rule.id}
                className={`rounded-xl border p-4 transition ${
                  missing.total > 0
                    ? 'border-amber-400/90 bg-amber-50/45 dark:border-amber-600/60 dark:bg-amber-950/20'
                    : 'border-stone-200 bg-stone-50/70 dark:border-slate-700 dark:bg-slate-800/40'
                }`}
              >
                <div
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-2"
                  onClick={() => startEdit(rule)}
                >
                  <div>
                    <span className="mr-2 rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-stone-700 dark:bg-slate-700 dark:text-slate-200">
                      {rule.category} · {rule.ruleKey}
                    </span>
                    <span className="text-sm font-bold text-stone-900 dark:text-white">
                      {rule.title}
                    </span>
                    {missing.total > 0 ? (
                      <span className="ml-2 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-900/50 dark:text-rose-200">
                        ⚠ {missing.total} {tr('ফাঁকা')} ({missing.langs.join('/')})
                      </span>
                    ) : (
                      <span className="ml-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                        ✓ {tr('সম্পূর্ণ')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startEdit(rule);
                    }}
                    className="btn-ghost border border-saffron-400 px-3 py-1 text-xs font-semibold text-saffron-700 dark:text-saffron-300"
                  >
                    {isEditing ? tr('বন্ধ করুন') : `✎ ${tr('আপডেট করুন')}`}
                  </button>
                </div>

                <div className="mt-2 grid gap-1.5 text-xs text-stone-700 sm:grid-cols-2 dark:text-slate-300">
                    {fields.map((f) => (
                      <div key={f.key} className="truncate">
                        <span className="font-semibold text-stone-500 dark:text-slate-400">
                          {tr(f.label.split(' (')[0])}:
                        </span>{' '}
                        <span>{fmtDisplay(rule.data && rule.data[f.key])}</span>
                      </div>
                    ))}
                    {rule.category === 'nakshatra' && rule.data && rule.data.padas && (
                      <div className="sm:col-span-2 text-[11px] text-saffron-700 dark:text-saffron-400">
                        {tr('৪টি পাদ')}:{' '}
                        {['1', '2', '3', '4']
                          .map((p) => {
                            const pd = rule.data.padas[p];
                            return pd ? `P${p}: ${pd.navamsha} (${pd.syllable})` : '';
                          })
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className={`py-6 text-center text-xs ${MUTED}`}>
              <p>{tr('কোনো প্রেডিকশন ডেটা পাওয়া যায়নি।')}</p>
              <button
                type="button"
                onClick={fetchRules}
                className="btn-ghost mt-2 border border-stone-300 px-3 py-1 text-xs dark:border-slate-600"
              >
                ↻ {tr('পুনরায় লোড করুন')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* DEDICATED CENTERED EDIT MODAL */}
      {editingId && (() => {
        const rule = rules.find((r) => r.id === editingId);
        if (!rule) return null;
        const fields = FIELD_DEFS[rule.category] || [];
        const padaData =
          rule.category === 'nakshatra' && draftData.padas
            ? draftData.padas[activePada] || {}
            : {};
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
            onClick={() => setEditingId(null)}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-4 shadow-2xl sm:p-6 dark:border-amber-700/50 dark:bg-[#211907]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
                <div>
                  <span className="mr-2 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                    {rule.category} · {rule.ruleKey}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-[#2b1c04] dark:text-amber-100">
                    {rule.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="btn-ghost px-2.5 py-1 text-xs"
                >
                  ✕ {tr('বন্ধ করুন')}
                </button>
              </div>
              <div className="space-y-3">

                  <div className="mt-3 space-y-3 border-t border-stone-200 pt-3 dark:border-slate-700">
                    {/* MULTILINGUAL LANGUAGE TABS */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2 dark:bg-slate-900">
                      <div className="flex gap-1">
                        {LANG_TABS.map((lt) => (
                          <button
                            key={lt.id}
                            type="button"
                            onClick={() => setEditLang(lt.id)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                              editLang === lt.id
                                ? 'bg-saffron-600 text-white'
                                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {lt.label} {lt.id !== 'en' && hasLangContent(lt.id) ? '✓' : ''}
                          </button>
                        ))}
                      </div>
                      <span className={`text-[11px] ${MUTED}`}>
                        {tr('ইংরেজি, বাংলা ও হিন্দি—তিন ভাষাতেই লিখতে পারেন')}
                      </span>
                    </div>

                    {fields.map((f) => {
                      const val = getFieldVal(f.key);
                      const enPlaceholder =
                        editLang !== 'en' && draftData[f.key]
                          ? `${tr('ইংরেজি মূল লেখা')}: ${String(draftData[f.key]).slice(0, 120)}`
                          : '';
                      const isFieldBlank = isBlankVal(val);
                      const blankCls = isFieldBlank
                        ? 'border-rose-400! bg-rose-50/40! dark:border-rose-500/70! dark:bg-rose-950/20!'
                        : '';
                      return (
                        <div key={f.key}>
                          <label className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-stone-700 dark:text-slate-300">
                            <span>{tr(f.label)} ({editLang.toUpperCase()})</span>
                            {isFieldBlank && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-900/60 dark:text-rose-200">
                                {tr('ফাঁকা আছে')}
                              </span>
                            )}
                          </label>
                          {f.type === 'textarea' || f.type === 'lines' ? (
                            <textarea
                              rows={f.type === 'lines' ? 3 : 2}
                              className={`input w-full text-xs ${blankCls}`}
                              value={val}
                              placeholder={enPlaceholder}
                              onChange={(e) => setFieldVal(f.key, e.target.value)}
                            />
                          ) : (
                            <input
                              className={`input w-full text-xs ${blankCls}`}
                              value={val}
                              placeholder={enPlaceholder}
                              onChange={(e) => setFieldVal(f.key, e.target.value)}
                            />
                          )}
                        </div>
                      );
                    })}

                    {rule.category === 'nakshatra' && draftData.padas && (
                      <div className="rounded-xl border border-saffron-200 bg-white p-3 dark:border-saffron-800/50 dark:bg-slate-900">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-saffron-800 dark:text-saffron-300">
                            {tr('নক্ষত্রের ৪ পাদ কনফিগারেশন')} ({editLang.toUpperCase()})
                          </span>
                          <div className="flex gap-1">
                            {['1', '2', '3', '4'].map((pKey) => (
                              <button
                                key={pKey}
                                type="button"
                                onClick={() => setActivePada(pKey)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                  activePada === pKey
                                    ? 'bg-saffron-600 text-white'
                                    : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {tr('পাদ')} {pKey}
                              </button>
                            ))}
                          </div>
                        </div>

                        {editLang === 'en' && (
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold">{tr('নবাংশ রাশি')}</label>
                              <input
                                className="input w-full text-xs"
                                value={padaData.navamsha || ''}
                                onChange={(e) => updatePadaField(activePada, 'navamsha', e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold">{tr('নামাক্ষর (Syllable)')}</label>
                              <input
                                className="input w-full text-xs"
                                value={padaData.syllable || ''}
                                onChange={(e) => updatePadaField(activePada, 'syllable', e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold">{tr('পুরুষার্থ')}</label>
                              <input
                                className="input w-full text-xs"
                                value={padaData.purushartha || ''}
                                onChange={(e) => updatePadaField(activePada, 'purushartha', e.target.value)}
                              />
                            </div>
                          </div>
                        )}

                        <div className="mt-2 space-y-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {tr('পাদের ভালো প্রেডিকশন (Good)')} ({editLang.toUpperCase()})
                            </label>
                            <textarea
                              rows={2}
                              className="input w-full text-xs"
                              value={getPadaFieldVal(padaData, 'good')}
                              placeholder={editLang !== 'en' ? padaData.good || '' : ''}
                              onChange={(e) => updatePadaField(activePada, 'good', e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                              {tr('পাদের মাঝারি প্রেডিকশন (Moderate)')} ({editLang.toUpperCase()})
                            </label>
                            <textarea
                              rows={2}
                              className="input w-full text-xs"
                              value={getPadaFieldVal(padaData, 'moderate')}
                              placeholder={editLang !== 'en' ? padaData.moderate || '' : ''}
                              onChange={(e) => updatePadaField(activePada, 'moderate', e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                              {tr('পাদের মন্দ প্রেডিকশন (Bad)')} ({editLang.toUpperCase()})
                            </label>
                            <textarea
                              rows={2}
                              className="input w-full text-xs"
                              value={getPadaFieldVal(padaData, 'bad')}
                              placeholder={editLang !== 'en' ? padaData.bad || '' : ''}
                              onChange={(e) => updatePadaField(activePada, 'bad', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn-ghost px-3 py-1.5 text-xs"
                      >
                        {tr('বাতিল')}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(rule)}
                        className="btn-primary px-4 py-1.5 text-xs"
                      >
                        {saving ? tr('সেভ হচ্ছে…') : tr('সেভ ও লাইভ আপডেট করুন')}
                      </button>
                    </div>
                  </div>

              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
