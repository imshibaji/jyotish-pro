import React, { useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

export default function AdminBackupManager({ adminToken }) {
  const { tr } = useI18n();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleExport = async () => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/admin/export', {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Export failed');
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jyotish-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice(tr('সম্পূর্ণ ডেটাবেস ব্যাকআপ JSON ফাইল হিসেবে ডাউনলোড হয়েছে ✓'));
    } catch (e) {
      setError(e.message || tr('এক্সপোর্ট করা যায়নি।'));
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Import failed');
      setNotice(tr('ডেটাবেস ইমপোর্ট সম্পন্ন হয়েছে! নতুন তথ্যগুলো লাইভ যুক্ত হয়েছে ✓'));
      window.dispatchEvent(new Event('jyotish:prediction-rules-updated'));
      window.dispatchEvent(new Event('jyotish:cms-pages-updated'));
    } catch (err) {
      setError(err.message || tr('ইমপোর্ট ব্যর্থ হয়েছে।'));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
          💾 {tr('ডেটা এক্সপোর্ট ও ইমপোর্ট (ব্যাকআপ)')}
        </h2>
        <p className={`text-xs ${MUTED}`}>
          {tr('অ্যাপের সমস্ত টিউটোরিয়াল, প্রেডিকশন রুলস ও CMS ডেটা একটি JSON ফাইলে ব্যাকআপ রাখুন অথবা নতুন সার্ভারে ইমপোর্ট করুন।')}
        </p>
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

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#d9bd78] bg-white/65 p-5 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
          <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
            ⬇ {tr('ডেটা এক্সপোর্ট করুন')}
          </h3>
          <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>
            {tr('সমস্ত টিউটোরিয়াল মডিউল, অধ্যায় ও প্রেডিকশন ডেটার পূর্ণাঙ্গ JSON ব্যাকআপ ডাউনলোড করুন।')}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="btn-primary mt-4 px-4 py-2 text-xs"
          >
            ⬇ {tr('JSON ব্যাকআপ ডাউনলোড করুন')}
          </button>
        </div>

        <div className="rounded-2xl border border-[#d9bd78] bg-white/65 p-5 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
          <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
            ⬆ {tr('ডেটা ইমপোর্ট করুন')}
          </h3>
          <p className={`mt-1 text-xs leading-relaxed ${MUTED}`}>
            {tr('আগে এক্সপোর্ট করা JSON ব্যাকআপ ফাইল সিলেক্ট করে ডেটাবেসে রিস্টোর করুন।')}
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current && fileRef.current.click()}
            className="btn-ghost mt-4 px-4 py-2 text-xs"
          >
            ⬆ {tr('JSON ফাইল নির্বাচন ও ইমপোর্ট')}
          </button>
        </div>
      </div>
    </main>
  );
}
