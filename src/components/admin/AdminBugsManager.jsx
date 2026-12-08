import React, { useCallback, useEffect, useState } from 'react';
import { APP_META } from '../../config/appMeta';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

const STATUS_META = {
  open: { label: 'Open', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200' },
  in_progress: { label: 'In Progress', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200' },
  resolved: { label: 'Resolved', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' },
};

const GH_META = {
  posted: { label: 'GitHub Posted', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' },
  manual_redirect: { label: 'GitHub Manual', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200' },
  failed: { label: 'GitHub Failed', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200' },
  pending: { label: 'Pending', cls: 'bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300' },
};

export default function AdminBugsManager({ adminToken }) {
  const { tr } = useI18n();
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadBugs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/bug-reports', {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load bug reports');
      const list = Array.isArray(json.bugs) ? json.bugs : [];
      setBugs(list);
      setSelectedId((prev) => (prev && list.some((b) => b.id === prev) ? prev : list[0]?.id || null));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadBugs();
  }, [loadBugs]);

  const handleStatusChange = async (bug, nextStatus) => {
    setNotice('');
    setError('');
    try {
      const res = await fetch(`/api/admin/bug-reports/${bug.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      setBugs((prev) => prev.map((b) => (b.id === bug.id ? json.bug : b)));
      setNotice(tr('বাগ স্ট্যাটাস আপডেট হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (bug) => {
    if (!window.confirm(tr('এই বাগ রিপোর্টটি মুছে ফেলতে চান?'))) return;
    setNotice('');
    setError('');
    try {
      const res = await fetch(`/api/admin/bug-reports/${bug.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Delete failed');
      const remaining = bugs.filter((b) => b.id !== bug.id);
      setBugs(remaining);
      if (selectedId === bug.id) setSelectedId(remaining[0]?.id || null);
      setNotice(tr('বাগ রিপোর্ট মুছে ফেলা হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = bugs.filter((b) => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        String(b.title || '').toLowerCase().includes(q) ||
        String(b.comment || '').toLowerCase().includes(q) ||
        String(b.category || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedBug = filtered.find((b) => b.id === selectedId) || filtered[0] || null;

  const counts = {
    all: bugs.length,
    open: bugs.filter((b) => b.status === 'open').length,
    in_progress: bugs.filter((b) => b.status === 'in_progress').length,
    resolved: bugs.filter((b) => b.status === 'resolved').length,
  };

  const repoBase = (APP_META.githubRepoUrl || 'https://github.com/imshibaji/jyotish-pro').replace(/\/+$/, '');

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            🐞 {tr('বাগ ট্র্যাকিং ও রিপোর্ট ম্যানেজার')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('ইউজারদের পাঠানো সমস্ত বাগ রিপোর্ট GitHub Issues-এ যাওয়ার আগেই এখানে ডেটাবেসে সেভ হয়।')}
          </p>
        </div>
        <button type="button" onClick={loadBugs} className="btn-ghost px-3 py-1.5 text-xs">
          ↻ {tr('রিফ্রেশ')}
        </button>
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

      {/* FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `${tr('সব')} (${counts.all})` },
            { id: 'open', label: `Open (${counts.open})` },
            { id: 'in_progress', label: `In Progress (${counts.in_progress})` },
            { id: 'resolved', label: `Resolved (${counts.resolved})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`tab px-3 py-1 text-xs font-bold ${statusFilter === f.id ? 'tab-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          className="input w-full text-xs sm:w-64"
          placeholder={tr('বাগ খুঁজুন…')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className={`py-8 text-center text-xs ${MUTED}`}>{tr('লোড হচ্ছে…')}</div>
      ) : filtered.length === 0 ? (
        <div className={`rounded-2xl border border-[#d9bd78] bg-white/60 p-8 text-center text-xs dark:border-amber-800/50 dark:bg-[#2a200a]/60 ${MUTED}`}>
          {tr('কোনো বাগ রিপোর্ট পাওয়া যায়নি।')}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* LIST */}
          <div className="space-y-2 lg:col-span-5">
            {filtered.map((b) => {
              const st = STATUS_META[b.status] || STATUS_META.open;
              const gh = GH_META[b.githubStatus] || GH_META.pending;
              const active = selectedBug && selectedBug.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-amber-600 bg-amber-50/90 shadow-sm dark:border-amber-500 dark:bg-amber-950/40'
                      : 'border-[#d9bd78] bg-white/70 hover:bg-amber-50/50 dark:border-amber-800/50 dark:bg-[#2a200a]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-1 text-xs font-bold text-[#2b1c04] dark:text-amber-100">
                      #{b.id} · {b.title}
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="rounded bg-stone-200 px-1.5 py-0.5 font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                      {b.category}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 font-semibold ${gh.cls}`}>
                      {b.githubIssueNumber ? `GH #${b.githubIssueNumber}` : gh.label}
                    </span>
                    {b.appVersion && (
                      <span className={MUTED}>v{b.appVersion}</span>
                    )}
                    <span className={`ml-auto ${MUTED}`}>
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* DETAIL */}
          {selectedBug && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#d9bd78] bg-white/75 p-4 lg:col-span-7 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d9bd78]/60 pb-3 dark:border-amber-800/40">
                <div>
                  <div className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
                    #{selectedBug.id} — {selectedBug.title}
                  </div>
                  <div className={`mt-1 text-[11px] ${MUTED}`}>
                    {selectedBug.category} · v{selectedBug.appVersion || '—'} · {selectedBug.platform || 'Web'} ·{' '}
                    {selectedBug.createdAt ? new Date(selectedBug.createdAt).toLocaleString() : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    className="input py-1 text-xs"
                    value={selectedBug.status}
                    onChange={(e) => handleStatusChange(selectedBug, e.target.value)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedBug)}
                    className="rounded-lg border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                  >
                    {tr('মুছুন')}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {selectedBug.githubIssueUrl ? (
                  <a
                    href={selectedBug.githubIssueUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-emerald-100 px-3 py-1 font-bold text-emerald-900 underline dark:bg-emerald-900/50 dark:text-emerald-200"
                  >
                    GitHub Issue #{selectedBug.githubIssueNumber} ↗
                  </a>
                ) : (
                  <a
                    href={`${repoBase}/issues/new?title=${encodeURIComponent(selectedBug.title)}&labels=${encodeURIComponent(selectedBug.category)}&body=${encodeURIComponent((selectedBug.body || '').slice(0, 3500))}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-sky-100 px-3 py-1 font-bold text-sky-900 underline dark:bg-sky-900/50 dark:text-sky-200"
                  >
                    GitHub Issues-এ খুলুন ↗
                  </a>
                )}
                {selectedBug.githubError && (
                  <span className="text-[11px] text-rose-700 dark:text-rose-300">
                    ({selectedBug.githubError})
                  </span>
                )}
              </div>

              {selectedBug.comment && (
                <div className="rounded-xl border border-[#d9bd78]/60 bg-amber-50/50 p-3 text-xs dark:border-amber-800/40 dark:bg-[#211907]/50">
                  <div className="mb-1 text-[11px] font-bold text-[#2b1c04] dark:text-amber-200">
                    {tr('ইউজারের মন্তব্য:')}
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed text-[#2b1c04] dark:text-amber-100">
                    {selectedBug.comment}
                  </p>
                </div>
              )}

              <div>
                <div className="mb-1 text-[11px] font-bold text-[#2b1c04] dark:text-amber-200">
                  {tr('সম্পূর্ণ ডায়াগনস্টিক্স ও মার্কডাউন রিপোর্ট:')}
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl border border-[#d9bd78]/60 bg-white/80 p-3 font-mono text-[11px] whitespace-pre-wrap text-stone-800 dark:border-amber-800/40 dark:bg-slate-950/80 dark:text-slate-200">
                  {selectedBug.body || selectedBug.comment || '—'}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
