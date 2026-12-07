import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { APP_META } from '../../config/appMeta';
import { MUTED } from '../../utils/constants';
import {
  getCapturedBugs,
  clearCapturedBugs,
  buildGithubIssueMarkdown,
} from '../../utils/bugTracker';

const GITHUB_TOKEN_KEY = 'jyotish.githubIssueToken.v1';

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
  const [ghToken, setGhToken] = useState(() => {
    try {
      return localStorage.getItem(GITHUB_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showTokenBox, setShowTokenBox] = useState(false);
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

  const openPreFilledGithubIssue = () => {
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
      text: tr('ব্রাউজারে GitHub Issue ফর্ম খোলা হয়েছে — সেখানে Submit চাপুন।'),
    });
  };

  const handleDirectApiSubmit = async () => {
    if (!ghToken.trim()) {
      openPreFilledGithubIssue();
      return;
    }
    setSubmitting(true);
    setResultMsg(null);
    try {
      localStorage.setItem(GITHUB_TOKEN_KEY, ghToken.trim());
    } catch {}

    const issueTitle = title.trim() || 'Bug Report from Jyotish Pro';
    const payload = {
      title: issueTitle,
      body: markdownBody,
      labels: [category],
      token: ghToken.trim(),
    };

    try {
      let res;
      if (window.desktop && window.desktop.submitGithubIssue) {
        res = await window.desktop.submitGithubIssue(payload);
      } else {
        const m = repoBase.match(/github\.com\/([^/]+)\/([^/]+)/i);
        const owner = m ? m[1] : 'imshibaji';
        const repo = m ? m[2] : 'jyotish-pro';
        const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${ghToken.trim()}`,
          },
          body: JSON.stringify({
            title: payload.title,
            body: payload.body,
            labels: payload.labels,
          }),
        });
        const data = await r.json().catch(() => ({}));
        res = r.ok
          ? { ok: true, number: data.number, url: data.html_url }
          : { ok: false, error: data.message || `HTTP ${r.status}` };
      }

      if (res && res.ok) {
        setResultMsg({
          ok: true,
          text: `${tr('GitHub Issue সফলভাবে তৈরি হয়েছে:')} #${res.number}`,
          url: res.url,
        });
        setTitle('');
        setComment('');
      } else {
        setResultMsg({
          ok: false,
          text: (res && res.error) || tr('Issue সাবমিট করা যায়নি'),
        });
      }
    } catch (e) {
      setResultMsg({ ok: false, text: e.message });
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

          <div>
            <button
              type="button"
              onClick={() => setShowTokenBox((v) => !v)}
              className="text-[11px] font-semibold text-saffron-700 hover:underline dark:text-saffron-400"
            >
              {showTokenBox
                ? tr('সরাসরি API টোকেন সেটিং লুকান')
                : tr('ঐচ্ছিক: সরাসরি ১-ক্লিক API সাবমিশনের জন্য GitHub Token দিন')}
            </button>
            {showTokenBox && (
              <div className="mt-2">
                <input
                  type="password"
                  className="input text-xs"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="ghp_... (optional — leave blank to submit via GitHub browser page)"
                />
              </div>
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
          <div className="flex flex-wrap gap-2">
            {ghToken.trim() && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleDirectApiSubmit}
                className="btn-primary px-4 py-1.5 text-xs"
              >
                {submitting ? tr('সাবমিট হচ্ছে…') : tr('সরাসরি GitHub Issue তৈরি করুন')}
              </button>
            )}
            <button
              type="button"
              onClick={openPreFilledGithubIssue}
              className={ghToken.trim() ? 'btn-ghost px-4 py-1.5 text-xs' : 'btn-primary px-4 py-1.5 text-xs'}
            >
              {tr('GitHub Issues-এ সাবমিট করুন')} ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
