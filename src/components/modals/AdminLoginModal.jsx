import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

export const ADMIN_TOKEN_KEY = 'jyotish.adminToken.v1';

export default function AdminLoginModal({ open, onClose, onLoginSuccess }) {
  const { tr } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError(tr('ইউজারনেম এবং পাসওয়ার্ড দিন।'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(tr(data.message || 'ভুল ইউজারনেম বা পাসওয়ার্ড।'));
        return;
      }
      try {
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      } catch {}
      setUsername('');
      setPassword('');
      onLoginSuccess({ token: data.token, username: data.username });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-700">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              {tr('অ্যাডমিন লগইন')}
            </h2>
            <p className={`text-xs ${MUTED}`}>
              {tr('টিউটোরিয়াল ম্যানেজমেন্ট সিস্টেমে প্রবেশ করতে লগইন করুন।')}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2 py-1 text-xs">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="label">{tr('ইউজারনেম')}</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              autoFocus
            />
          </div>
          <div>
            <label className="label">{tr('পাসওয়ার্ড')}</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost px-4 py-1.5 text-xs">
              {tr('বাতিল')}
            </button>
            <button type="submit" disabled={loading} className="btn-primary px-5 py-1.5 text-xs">
              {loading ? tr('লগইন হচ্ছে…') : tr('লগইন করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
