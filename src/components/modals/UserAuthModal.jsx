import React, { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { getDeviceId, getUserToken, setUserToken, trackUsage } from '../../utils/deviceTracker';

export default function UserAuthModal({ open, onClose, currentUser, onAuthChange }) {
  const { tr } = useI18n();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetNote, setResetNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && currentUser) {
      trackUsage({
        eventType: 'profile_open',
        feature: 'user_profile',
        viewType: 'user_profile',
        profileName: currentUser.username,
      });
    }
    if (open) {
      setError('');
      setResetNote('');
    }
  }, [open, currentUser]);

  if (!open) return null;

  const deviceId = getDeviceId();

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          password,
          deviceId,
          platform: navigator.platform || '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || tr('লগইন ব্যর্থ হয়েছে।'));
      setUserToken(data.token);
      onAuthChange(data.user);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          displayName: displayName || username,
          email,
          phone,
          password,
          deviceId,
          platform: navigator.platform || '',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || tr('রেজিস্ট্রেশন ব্যর্থ হয়েছে।'));
      setUserToken(data.token);
      onAuthChange(data.user);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResetNote('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || tr('অনুরোধ পাঠানো যায়নি।'));
      if (data.emailed) {
        setResetSent(true);
        setResetNote(tr('আপনার ইমেইলে ৬-অঙ্কের ভেরিফিকেশন কোড পাঠানো হয়েছে। কোড ও নতুন পাসওয়ার্ড দিন।'));
      } else {
        setResetSent(false);
        const contactHint = data.adminContactEmail ? ` (${data.adminContactEmail})` : '';
        setResetNote(
          `${tr('SMTP ইমেইল সেট করা নেই। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন — অ্যাডমিন প্যানেল থেকে সরাসরি আপনার পাসওয়ার্ড রিসেট করে দিতে পারবেন।')}${contactHint}`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, code: resetCode, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || tr('পাসওয়ার্ড রিসেট করা যায়নি।'));
      setResetSent(false);
      setResetCode('');
      setPassword('');
      setMode('login');
      setResetNote(tr('পাসওয়ার্ড রিসেট হয়েছে ✓ এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    const tok = getUserToken();
    if (tok) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'x-user-token': tok },
      }).catch(() => {});
    }
    setUserToken('');
    onAuthChange(null);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-5 shadow-2xl dark:border-amber-700/50 dark:bg-[#211907]">
        <div className="mb-4 flex items-center justify-between border-b border-[#d9bd78]/60 pb-3 dark:border-amber-800/50">
          <h2 className="text-base font-extrabold text-[#2b1c04] dark:text-amber-100">
            👤 {currentUser ? tr('আপনার ইউজার প্রোফাইল') : tr('ইউজার অ্যাকাউন্ট / রেজিস্ট্রেশন')}
          </h2>
          <button type="button" onClick={onClose} className="btn-ghost px-2 py-1 text-xs">
            ✕
          </button>
        </div>

        {currentUser ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[#d9bd78] bg-white/75 p-4 space-y-2 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
              <div>
                <span className={MUTED}>{tr('ইউজারনেম')}:</span>{' '}
                <strong className="text-[#2b1c04] dark:text-amber-100">@{currentUser.username}</strong>
              </div>
              <div>
                <span className={MUTED}>{tr('নাম')}:</span>{' '}
                <strong className="text-[#2b1c04] dark:text-amber-100">{currentUser.displayName}</strong>
              </div>
              <div>
                <span className={MUTED}>{tr('ইমেইল আইডি')}:</span>{' '}
                <strong className="text-[#2b1c04] dark:text-amber-100">{currentUser.email}</strong>
              </div>
              <div>
                <span className={MUTED}>{tr('মোবাইল নম্বর')}:</span>{' '}
                <strong className="text-[#2b1c04] dark:text-amber-100">{currentUser.phone}</strong>
              </div>
              <div className={`pt-1 text-[10px] ${MUTED}`}>
                {tr('ডিভাইস আইডি')}: <code className="font-mono">{deviceId}</code>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={handleLogout} className="rounded-xl border border-rose-300 px-4 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300">
                {tr('লগআউট')}
              </button>
              <button type="button" onClick={onClose} className="btn-primary px-4 py-1.5 text-xs font-bold">
                {tr('বন্ধ করুন')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex gap-1.5">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setResetNote(''); }}
                className={`tab flex-1 py-1.5 text-xs font-bold ${mode === 'login' ? 'tab-active' : ''}`}
              >
                {tr('লগইন')}
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); setResetNote(''); }}
                className={`tab flex-1 py-1.5 text-xs font-bold ${mode === 'register' ? 'tab-active' : ''}`}
              >
                {tr('নতুন রেজিস্ট্রেশন')}
              </button>
              <button
                type="button"
                onClick={() => { setMode('forgot'); setError(''); setResetNote(''); setResetSent(false); }}
                className={`tab flex-1 py-1.5 text-xs font-bold ${mode === 'forgot' ? 'tab-active' : ''}`}
              >
                {tr('পাসওয়ার্ড রিসেট')}
              </button>
            </div>

            {resetNote && (
              <div className="mb-3 rounded-xl border border-emerald-400/60 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">
                {resetNote}
              </div>
            )}
            {error && (
              <div className="mb-3 rounded-xl border border-rose-400/60 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
                {error}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-3 text-xs">
                <div>
                  <label className="label">{tr('ইউজারনেম / ইমেইল / মোবাইল নম্বর')}</label>
                  <input
                    required
                    className="input"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="username / email / phone"
                  />
                </div>
                <div>
                  <label className="label">{tr('পাসওয়ার্ড')}</label>
                  <input
                    required
                    type="password"
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setResetNote(''); }}
                    className="text-[11px] font-semibold text-saffron-700 underline dark:text-amber-300"
                  >
                    {tr('পাসওয়ার্ড ভুলে গেছেন?')}
                  </button>
                </div>
                <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-xs font-bold">
                  {busy ? tr('যাচাই হচ্ছে…') : tr('লগইন করুন')}
                </button>
              </form>
            ) : mode === 'forgot' ? (
              !resetSent ? (
                <form onSubmit={handleRequestReset} className="space-y-3 text-xs">
                  <div>
                    <label className="label">{tr('আপনার ইউজারনেম / ইমেইল / মোবাইল নম্বর দিন')}</label>
                    <input
                      required
                      className="input"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="username / email / phone"
                    />
                  </div>
                  <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-xs font-bold">
                    {busy ? tr('পাঠানো হচ্ছে…') : tr('রিসেট কোড পাঠান')}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-3 text-xs">
                  <div>
                    <label className="label">{tr('৬-অঙ্কের ভেরিফিকেশন কোড')}</label>
                    <input
                      required
                      className="input"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="123456"
                    />
                  </div>
                  <div>
                    <label className="label">{tr('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}</label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      className="input"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" disabled={busy} className="btn-primary w-full py-2 text-xs font-bold">
                    {busy ? tr('আপডেট হচ্ছে…') : tr('নতুন পাসওয়ার্ড সেট করুন')}
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleRegister} className="space-y-2.5 text-xs">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="label">{tr('ইউজারনেম (User ID)')} *</label>
                    <input
                      required
                      className="input"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. rahul99"
                    />
                  </div>
                  <div>
                    <label className="label">{tr('পুরো নাম')}</label>
                    <input
                      className="input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={tr('আপনার নাম')}
                    />
                  </div>
                </div>
                <div>
                  <label className="label">{tr('ইমেইল আইডি')} *</label>
                  <input
                    required
                    type="email"
                    className="input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="label">{tr('মোবাইল নম্বর')} *</label>
                  <input
                    required
                    type="tel"
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98300 00000"
                  />
                </div>
                <div>
                  <label className="label">{tr('পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')} *</label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-primary mt-1 w-full py-2 text-xs font-bold">
                  {busy ? tr('তৈরি হচ্ছে…') : tr('রেজিস্টার করুন')}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
