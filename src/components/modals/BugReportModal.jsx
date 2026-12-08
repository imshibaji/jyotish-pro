import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { APP_META } from '../../config/appMeta';
import { MUTED } from '../../utils/constants';
import {
  getCapturedBugs,
  clearCapturedBugs,
  buildGithubIssueMarkdown,
} from '../../utils/bugTracker';

export default function BugReportModal({ open, onClose }) {
  const { tr } = useI18n();
  const [bugs, setBugs] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('bug');
  const [comment, setComment] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [sysInfo, setSysInfo] = useState({
    version: APP_META.version,
    platform: typeof navigator !== 'undefined' ? navigator.platform : '',
    arch: '',
    osRelease: '',
    isDesktop: Boolean(typeof window !== 'undefined' && window.desktop),
  });
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const list = getCapturedBugs();
    setBugs(list);
    setResultMsg(null);
    if (list.length > 0 && !title) {
      setTitle(`[Bug] ${list[0].message.slice(0, 80)}`);
    }
    if (window.desktop && window.desktop.getSystemInfo) {
      window.desktop
        .getSystemInfo()
        .then((info) => {
          if (info) setSysInfo({ ...info, isDesktop: true });
        })
        .catch(() => {});
    }
  }, [open]);

  if (!open) return null;

  const repoBase = (APP_META.githubRepoUrl || 'https://github.com/imshibaji/jyotish-pro').replace(
    /\/+$/,
    ''
  );
  const markdownBody = buildGithubIssueMarkdown({
    title: title || 'Bug Report',
    category,
    comment,
    includeDiagnostics,
    sysInfo,
    bugs,
  });

  const openPreFilledGithubIssue = (savedToDb = false) => {
    const issueTitle = title.trim() || 'Bug Report from Jyotish Pro';
    const truncatedBody = markdownBody.slice(0, 3500);
    const url = `${repoBase}/issues/new?title=${encodeURIComponent(
      issueTitle
    )}&labels=${encodeURIComponent(category)}&body=${encodeURIComponent(truncatedBody)}`;

    if (window.desktop && window.desktop.openExternal) {
      window.desktop.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    setResultMsg({
      ok: true,
      text: savedToDb
        ? tr('বাগ রিপোর্টটি ডেটাবেসে সেভ হয়েছে এবং ব্রাউজারে GitHub Issue ফর্ম খোলা হয়েছে — সেখানে Submit চাপুন।')
        : tr('ব্রাউজারে GitHub Issue ফর্ম খোলা হয়েছে — সেখানে Submit চাপুন।'),
    });
  };

  const handleSubmitBug = async () => {
    setSubmitting(true);
    setResultMsg(null);

    const issueTitle = title.trim() || 'Bug Report from Jyotish Pro';
    const payload = {
      title: issueTitle,
      category,
      comment,
      body: markdownBody,
      labels: [category],
      appVersion: sysInfo.version || '',
      platform: sysInfo.platform || '',
    };

    try {
      // Always persist to SQLite database first, then post to GitHub Issues
      let res = null;
      try {
        const r = await fetch('/api/report-bug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        res = await r.json().catch(() => null);
      } catch {
        res = null;
      }

      if (!res && window.desktop && window.desktop.submitGithubIssue) {
        res = await window.desktop.submitGithubIssue(payload);
      }

      if (res && res.ok) {
        setResultMsg({
          ok: true,
          text: res.savedToDb
            ? `${tr('ডেটাবেসে সেভ হয়েছে ও GitHub Issue তৈরি হয়েছে:')} #${res.number}`
            : `${tr('GitHub Issue সফলভাবে তৈরি হয়েছে:')} #${res.number}`,
          url: res.url,
        });
        setTitle('');
        setComment('');
      } else {
        openPreFilledGithubIssue(Boolean(res && res.savedToDb));
      }
    } catch {
      openPreFilledGithubIssue(false);
    } finally {
      setSubmitting(false);
    }
  };

  const copyMarkdown = () => {
    navigator.clipboard?.writeText(`# ${title}\n\n${markdownBody}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              {tr('বাগ রিপোর্ট ও GitHub ইস্যু ট্র্যাকার')}
            </h2>
            <p className={`text-xs ${MUTED}`}>
              {tr('যেকোনো সমস্যা বা এরর সরাসরি GitHub Issues-এ পাঠান যাতে দ্রুত ফিক্স করা যায়।')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2.5 py-1 text-sm">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label">{tr('সমস্যার শিরোনাম')}</label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr('যেমন: KP চার্ট লোড হচ্ছে না বা অ্যাপ ক্র্যাশ করেছে')}
              />
            </div>
            <div>
              <label className="label">{tr('ধরন')}</label>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="bug">{tr('বাগ / এরর')}</option>
                <option value="crash">{tr('ক্র্যাশ / স্ক্রিন সমস্যা')}</option>
                <option value="auto-update">{tr('অটো-আপডেট সমস্যা')}</option>
                <option value="enhancement">{tr('নতুন ফিচার / উন্নতি')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">{tr('আপনার মন্তব্য ও বিবরণ')}</label>
            <textarea
              rows={4}
              className="input"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={tr('কীভাবে সমস্যাটি হলো, কোন ট্যাবে ছিলেন বা কী ফিক্স দরকার তা লিখুন…')}
            />
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-stone-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={includeDiagnostics}
                  onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                />
                <span>
                  {tr('সিস্টেম তথ্য ও স্বয়ংক্রিয় এরর লগ যুক্ত করুন')} (v{sysInfo.version} ·{' '}
                  {sysInfo.platform})
                </span>
              </label>
              {bugs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearCapturedBugs();
                    setBugs([]);
                  }}
                  className="text-[11px] text-rose-600 hover:underline dark:text-rose-400"
                >
                  {tr('লগ মুছুন')} ({bugs.length})
                </button>
              )}
            </div>

            {bugs.length > 0 ? (
              <div className="mt-2 max-h-28 space-y-1 overflow-y-auto rounded bg-white p-2 font-mono text-[11px] text-rose-700 dark:bg-slate-950 dark:text-rose-300">
                {bugs.slice(0, 5).map((b) => (
                  <div key={b.id} className="truncate">
                    • [{b.source}] {b.message}
                  </div>
                ))}
              </div>
            ) : (
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                {tr('এই সেশনে কোনো স্বয়ংক্রিয় এরর ধরা পড়েনি, তবে আপনি ম্যানুয়ালি রিপোর্ট করতে পারবেন।')}
              </p>
            )}
          </div>

          {resultMsg && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                resultMsg.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              <span>{resultMsg.text}</span>
              {resultMsg.url && (
                <button
                  type="button"
                  onClick={() =>
                    window.desktop?.openExternal
                      ? window.desktop.openExternal(resultMsg.url)
                      : window.open(resultMsg.url, '_blank', 'noopener,noreferrer')
                  }
                  className="ml-2 font-bold underline"
                >
                  {tr('Issue দেখুন')} ↗
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-5 py-3 dark:border-slate-700">
          <button type="button" onClick={copyMarkdown} className="btn-ghost px-3 py-1.5 text-xs">
            {copied ? tr('কপি হয়েছে ✓') : tr('রিপোর্ট কপি করুন')}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmitBug}
            className="btn-primary px-5 py-1.5 text-xs"
          >
            {submitting ? tr('সাবমিট হচ্ছে…') : tr('GitHub Issues-এ সাবমিট করুন')}
          </button>
        </div>
      </div>
    </div>
  );
}
