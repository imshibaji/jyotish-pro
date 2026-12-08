import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import PasswordResetModal from '../modals/PasswordResetModal';

export const PERMISSION_DEFS = [
  { key: 'overview', label: 'ড্যাশবোর্ড' },
  { key: 'pages', label: 'পেজ CMS' },
  { key: 'predictions', label: 'প্রেডিকশন' },
  { key: 'pdf', label: 'PDF বুক' },
  { key: 'tutorials', label: 'টিউটোরিয়াল' },
  { key: 'backup', label: 'ব্যাকআপ' },
  { key: 'settings', label: 'সেটিংস' },
  { key: 'bugs', label: 'বাগ ট্র্যাকার' },
  { key: 'analytics', label: 'ইউজার ট্র্যাকিং' },
  { key: 'users', label: 'ইউজার' },
];

export default function AdminUsersManager({ adminToken }) {
  const { tr } = useI18n();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pwTargetUser, setPwTargetUser] = useState(null);
  const [error, setError] = useState('');
  const [newForm, setNewForm] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'sub_admin',
    permissions: { overview: true, pages: true, predictions: true, pdf: true, tutorials: true, backup: false, settings: false, users: false },
  });

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken || ''}`,
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${adminToken || ''}` }, cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load users');
      setUsers(json.users || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers,
        body: JSON.stringify(newForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to create user');
      setUsers((prev) => [...prev, json.user]);
      setNewForm({
        username: '',
        displayName: '',
        password: '',
        role: 'sub_admin',
        permissions: { overview: true, pages: true, predictions: true, pdf: true, tutorials: true, backup: false, settings: false, users: false },
      });
      setNotice(tr('নতুন সাব-ইউজার তৈরি হয়েছে ✓'));
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePerm = async (user, permKey) => {
    const nextPerms = { ...(user.permissions || {}), [permKey]: !(user.permissions && user.permissions[permKey]) };
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ permissions: nextPerms }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      setUsers((prev) => prev.map((u) => (u.id === user.id ? json.user : u)));
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (user) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      setUsers((prev) => prev.map((u) => (u.id === user.id ? json.user : u)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetSubPassword = (u) => {
    setError('');
    setNotice('');
    setPwTargetUser(u);
  };

  const handleConfirmSubPasswordReset = async (u, np) => {
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ password: np }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Reset failed');
    setNotice(`${tr('পাসওয়ার্ড রিসেট হয়েছে ✓')} (@${u.username})`);
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`${user.username} ${tr('ইউজারটি মুছে ফেলবেন?')}`)) return;
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE', headers });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Delete failed');
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
          👥 {tr('ইউজার ম্যানেজমেন্ট ও পারমিশন টেবিল')}
        </h2>
        <p className={`text-xs ${MUTED}`}>
          {tr('নতুন সাব-ইউজার তৈরি করুন এবং পারমিশন টেবিল থেকে কার কোন ফিচার অ্যাক্সেস থাকবে তা নির্ধারণ করুন।')}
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

      {/* CREATE SUB-USER FORM */}
      <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-[#d9bd78] bg-white/65 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
        <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
          + {tr('নতুন সাব-ইউজার তৈরি করুন')}
        </h3>
        <div className="grid gap-2 sm:grid-cols-4">
          <input
            required
            className="input text-xs"
            placeholder={tr('ইউজার আইডি (যেমন: editor1)')}
            value={newForm.username}
            onChange={(e) => setNewForm((f) => ({ ...f, username: e.target.value }))}
          />
          <input
            className="input text-xs"
            placeholder={tr('প্রদর্শিত নাম')}
            value={newForm.displayName}
            onChange={(e) => setNewForm((f) => ({ ...f, displayName: e.target.value }))}
          />
          <input
            required
            type="password"
            className="input text-xs"
            placeholder={tr('পাসওয়ার্ড')}
            value={newForm.password}
            onChange={(e) => setNewForm((f) => ({ ...f, password: e.target.value }))}
          />
          <button type="submit" className="btn-primary text-xs">
            + {tr('ইউজার যোগ করুন')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {PERMISSION_DEFS.map((p) => (
            <label
              key={p.key}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d9bd78]/70 bg-white/70 px-2.5 py-1 text-[11px] font-semibold dark:border-amber-800/50 dark:bg-[#211907]/70"
            >
              <input
                type="checkbox"
                checked={Boolean(newForm.permissions[p.key])}
                onChange={() =>
                  setNewForm((f) => ({
                    ...f,
                    permissions: { ...f.permissions, [p.key]: !f.permissions[p.key] },
                  }))
                }
              />
              <span>{tr(p.label)}</span>
            </label>
          ))}
        </div>
      </form>

      {/* PERMISSION MATRIX TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-[#d9bd78] bg-white/70 dark:border-amber-800/50 dark:bg-[#2a200a]/70">
        <table className="min-w-full divide-y divide-[#d9bd78]/50 text-xs dark:divide-amber-800/40">
          <thead>
            <tr>
              <th className="th">{tr('ইউজার')}</th>
              <th className="th">{tr('স্ট্যাটাস')}</th>
              {PERMISSION_DEFS.map((p) => (
                <th key={p.key} className="th text-center">{tr(p.label)}</th>
              ))}
              <th className="th text-right">{tr('অ্যাকশন')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d9bd78]/30 dark:divide-amber-800/30">
            {loading ? (
              <tr><td colSpan={PERMISSION_DEFS.length + 3} className="td text-center">{tr('লোড হচ্ছে…')}</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={PERMISSION_DEFS.length + 3} className="td text-center">{tr('কোনো সাব-ইউজার নেই।')}</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td className="td font-bold">
                    <div>{u.displayName}</div>
                    <div className={`text-[10px] font-normal ${MUTED}`}>@{u.username}</div>
                  </td>
                  <td className="td">
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        u.isActive
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                      }`}
                    >
                      {u.isActive ? tr('সক্রিয়') : tr('নিষ্ক্রিয়')}
                    </button>
                  </td>
                  {PERMISSION_DEFS.map((p) => (
                    <td key={p.key} className="td text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(u.permissions && u.permissions[p.key])}
                        onChange={() => togglePerm(u, p.key)}
                        className="h-4 w-4 cursor-pointer accent-amber-600"
                      />
                    </td>
                  ))}
                  <td className="td space-x-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleResetSubPassword(u)}
                      className="rounded border border-[#cfa954] bg-amber-50 px-2 py-1 text-[10px] font-bold text-[#2b1c04] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/70"
                    >
                      🔑 {tr('পাসওয়ার্ড রিসেট')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(u)}
                      className="rounded px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950/50"
                    >
                      {tr('মুছুন')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PasswordResetModal
        open={Boolean(pwTargetUser)}
        onClose={() => setPwTargetUser(null)}
        targetUser={pwTargetUser}
        onSubmit={handleConfirmSubPasswordReset}
      />
    </main>
  );
}
