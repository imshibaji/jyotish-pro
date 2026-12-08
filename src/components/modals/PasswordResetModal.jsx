import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';

export function generateStrongPassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!';
  const all = upper + lower + digits + symbols;
  const pick = (str) => str[Math.floor(Math.random() * str.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  for (let i = chars.length; i < length; i++) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export default function PasswordResetModal({
  open,
  onClose,
  targetUser,
  onSubmit,
}) {
  const { tr } = useI18n();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setNewPassword('');
      setConfirmPassword('');
      setShowPw(true);
      setCopied(false);
      setError('');
    }
  }, [open, targetUser]);

  if (!open || !targetUser) return null;

  const handleGenerate = () => {
    const gen = generateStrongPassword(12);
    setNewPassword(gen);
    setConfirmPassword(gen);
    setShowPw(true);
    setCopied(false);
    setError('');
  };

  const handleCopy = () => {
    if (!newPassword) return;
    navigator.clipboard?.writeText(newPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError(tr('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(tr('নতুন পাসওয়ার্ড দুটি মেলেনি।'));
      return;
    }
    setBusy(true);
    try {
      await onSubmit(targetUser, newPassword);
      onClose();
    } catch (err) {
      setError(err.message || tr('পাসওয়ার্ড রিসেট করা যায়নি।'));
    } finally {
      setBusy(false);
    }
  };

  const modalEl = (
    <div className="no-print fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#d9bd78] bg-[#fbf5e6] p-5 shadow-2xl dark:border-amber-700/50 dark:bg-[#211907]">
        <div className="mb-3 flex items-center justify-between border-b border-[#d9bd78]/60 pb-2.5 dark:border-amber-800/50">
          <div>
            <h3 className="text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
              🔑 {tr('কাস্টম পাসওয়ার্ড রিসেট')}
            </h3>
            <p className={`text-[11px] ${MUTED}`}>
              @{targetUser.username} {targetUser.displayName ? `(${targetUser.displayName})` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2 py-1 text-xs">
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-400/60 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="label">{tr('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')}</label>
            <div className="flex gap-1.5">
              <input
                required
                type={showPw ? 'text' : 'password'}
                minLength={6}
                className="input flex-1 font-mono text-xs"
                placeholder={tr('কাস্টম পাসওয়ার্ড লিখুন বা জেনারেট করুন')}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={handleGenerate}
                className="btn-ghost shrink-0 border border-[#cfa954] bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70"
                title={tr('অটোমেটিক শক্তিশালী পাসওয়ার্ড তৈরি করুন')}
              >
                🎲 {tr('জেনারেট')}
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="font-semibold text-saffron-700 underline dark:text-amber-300"
              >
                {showPw ? tr('পাসওয়ার্ড লুকান') : tr('পাসওয়ার্ড দেখুন')}
              </button>
              {newPassword && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="font-semibold text-emerald-700 underline dark:text-emerald-300"
                >
                  {copied ? tr('কপি হয়েছে ✓') : `📋 ${tr('পাসওয়ার্ড কপি করুন')}`}
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="label">{tr('নতুন পাসওয়ার্ড নিশ্চিত করুন')}</label>
            <input
              required
              type={showPw ? 'text' : 'password'}
              minLength={6}
              className="input font-mono text-xs"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost px-3 py-1.5 text-xs">
              {tr('বাতিল')}
            </button>
            <button type="submit" disabled={busy} className="btn-primary px-4 py-1.5 text-xs font-bold">
              {busy ? tr('সেভ হচ্ছে…') : tr('পাসওয়ার্ড সেভ করুন')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalEl, document.body) : modalEl;
}
