import React, { useEffect, useState } from 'react';
import { APP_META } from '../../config/appMeta';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { DEFAULT_HEADER_MENU, DEFAULT_MODE_MENU, mergeMenuConfig } from '../../utils/menuConfig';
import defaultLogo from '../../assets/logo.png';

const EMPTY_I18N = () => ({ bn: '', en: '', hi: '' });

function toI18nObj(val, fallbackStr = '') {
  if (val && typeof val === 'object') {
    return {
      bn: val.bn || '',
      en: val.en || '',
      hi: val.hi || '',
    };
  }
  const s = String(val || fallbackStr || '');
  return { bn: s, en: s, hi: s };
}

export default function AdminSettingsManager({ adminToken }) {
  const { tr } = useI18n();
  const [form, setForm] = useState({
    appNameI18n: { bn: 'জ্যোতিষ', en: APP_META.appName || 'Jyotish Pro', hi: 'ज्योतिष' },
    appSubI18n: { bn: 'বৈদিক কুণ্ডলী, KP ও সংখ্যাতত্ত্ব', en: 'Vedic Kundali, KP & Numerology', hi: 'वैदिक कुंडली, KP और अंकज्योतिष' },
    developerNameI18n: { bn: APP_META.developerName || '', en: APP_META.developerName || '', hi: APP_META.developerName || '' },
    logoDataUrl: '',
    websiteUrl: APP_META.websiteUrl || '',
    websiteLabel: APP_META.websiteLabel || '',
    astrologerNameI18n: EMPTY_I18N(),
    specialtyI18n: EMPTY_I18N(),
    phone: '',
    email: '',
    addressI18n: EMPTY_I18N(),
    chamberAddressI18n: EMPTY_I18N(),
    chamberHoursI18n: EMPTY_I18N(),
    smtpHost: '',
    smtpPort: '587',
    smtpSecure: 'starttls',
    smtpUser: '',
    smtpPass: '',
    smtpFrom: '',
    headerMenu: DEFAULT_HEADER_MENU.map((x) => ({ ...x })),
    modeMenu: DEFAULT_MODE_MENU.map((x) => ({ ...x })),
  });
  const [saving, setSaving] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/site-settings', {
        headers: { Authorization: `Bearer ${adminToken || ''}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/contact-info').then((r) => r.json()).catch(() => null),
    ]).then(([sRes, cRes]) => {
      const s = (sRes && sRes.settings) || {};
      const c = (cRes && cRes.info) || {};
      setForm((prev) => ({
        ...prev,
        logoDataUrl: s.logoDataUrl || prev.logoDataUrl,
        websiteUrl: s.websiteUrl || prev.websiteUrl,
        websiteLabel: s.websiteLabel || prev.websiteLabel,
        phone: s.phone || c.phone || prev.phone,
        email: s.email || c.email || prev.email,
        appNameI18n: s.appNameI18n ? toI18nObj(s.appNameI18n) : s.appName ? toI18nObj(s.appName) : prev.appNameI18n,
        appSubI18n: s.appSubI18n ? toI18nObj(s.appSubI18n) : s.appSub ? toI18nObj(s.appSub) : prev.appSubI18n,
        developerNameI18n: s.developerNameI18n ? toI18nObj(s.developerNameI18n) : s.developerName ? toI18nObj(s.developerName) : prev.developerNameI18n,
        astrologerNameI18n: toI18nObj(s.astrologerNameI18n || c.astrologerName || s.astrologerName),
        specialtyI18n: toI18nObj(s.specialtyI18n || c.specialty || s.specialty),
        addressI18n: toI18nObj(s.addressI18n || c.address || s.address),
        chamberAddressI18n: toI18nObj(s.chamberAddressI18n || c.chamberAddress || s.chamberAddress),
        chamberHoursI18n: toI18nObj(s.chamberHoursI18n || c.chamberHours || s.chamberHours),
        smtpHost: s.smtpHost || '',
        smtpPort: s.smtpPort !== undefined && s.smtpPort !== '' ? String(s.smtpPort) : prev.smtpPort,
        smtpSecure: s.smtpSecure || prev.smtpSecure,
        smtpUser: s.smtpUser || '',
        smtpPass: s.smtpPass || '',
        smtpFrom: s.smtpFrom || '',
        headerMenu: mergeMenuConfig(s.headerMenu, DEFAULT_HEADER_MENU),
        modeMenu: mergeMenuConfig(s.modeMenu, DEFAULT_MODE_MENU),
      }));
    });
  }, [adminToken]);

  const setI18nField = (key, langKey, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || EMPTY_I18N()), [langKey]: value },
    }));
  };

  const handleIconUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoDataUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const moveMenuItem = (listKey, idx, dir) => {
    setForm((prev) => {
      const arr = [...(prev[listKey] || [])];
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= arr.length) return prev;
      [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
      return { ...prev, [listKey]: arr };
    });
  };

  const toggleMenuVisible = (listKey, idx) => {
    setForm((prev) => {
      const arr = [...(prev[listKey] || [])];
      arr[idx] = { ...arr[idx], visible: arr[idx].visible === false };
      return { ...prev, [listKey]: arr };
    });
  };

  const updateMenuLabel = (listKey, idx, field, val) => {
    setForm((prev) => {
      const arr = [...(prev[listKey] || [])];
      arr[idx] = { ...arr[idx], [field]: val };
      return { ...prev, [listKey]: arr };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const payload = {
        ...form,
        appName: form.appNameI18n.bn || form.appNameI18n.en || APP_META.appName,
        appSub: form.appSubI18n.bn || form.appSubI18n.en || '',
        developerName: form.developerNameI18n.en || form.developerNameI18n.bn || APP_META.developerName,
        astrologerName: form.astrologerNameI18n.bn || form.astrologerNameI18n.en || '',
        specialty: form.specialtyI18n.bn || form.specialtyI18n.en || '',
        address: form.addressI18n.bn || form.addressI18n.en || '',
        chamberAddress: form.chamberAddressI18n.bn || form.chamberAddressI18n.en || '',
        chamberHours: form.chamberHoursI18n.bn || form.chamberHoursI18n.en || '',
        smtpPort: form.smtpPort ? Number(form.smtpPort) : '',
      };
      const res = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Save failed');
      setNotice(tr('অ্যাপের সেটিংস, ত্রিমাত্রিক ব্র্যান্ডিং, মেনু ও SMTP কনফিগারেশন ডেটাবেসে সেভ হয়েছে ✓'));
      window.dispatchEvent(new Event('jyotish:site-settings-updated'));
    } catch (err) {
      setError(err.message || tr('সেভ করা যায়নি।'));
    } finally {
      setSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/admin/test-smtp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({
          smtpHost: form.smtpHost,
          smtpPort: Number(form.smtpPort) || 587,
          smtpSecure: form.smtpSecure || 'starttls',
          smtpUser: form.smtpUser,
          smtpPass: form.smtpPass,
          smtpFrom: form.smtpFrom,
          email: form.email,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'SMTP test failed');
      setNotice(tr('টেস্ট ইমেইল সফলভাবে পাঠানো হয়েছে ✓'));
    } catch (err) {
      setError(`${tr('SMTP টেস্ট ব্যর্থ হয়েছে:')} ${err.message}`);
    } finally {
      setTestingSmtp(false);
    }
  };

  const applyPortPreset = (port, secure) => {
    setForm((p) => ({ ...p, smtpPort: String(port), smtpSecure: secure }));
  };

  const renderTrilingualRow = (label, fieldKey, placeholder = '') => (
    <div className="space-y-1.5 rounded-xl border border-[#d9bd78]/50 bg-white/55 p-3 dark:border-amber-800/40 dark:bg-[#211907]/55">
      <div className="text-xs font-bold text-[#2b1c04] dark:text-amber-100">{label}</div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <label className={`text-[10px] font-semibold ${MUTED}`}>English</label>
          <input
            className="input text-xs"
            placeholder={placeholder}
            value={(form[fieldKey] && form[fieldKey].en) || ''}
            onChange={(e) => setI18nField(fieldKey, 'en', e.target.value)}
          />
        </div>
        <div>
          <label className={`text-[10px] font-semibold ${MUTED}`}>বাংলা</label>
          <input
            className="input text-xs"
            placeholder={placeholder}
            value={(form[fieldKey] && form[fieldKey].bn) || ''}
            onChange={(e) => setI18nField(fieldKey, 'bn', e.target.value)}
          />
        </div>
        <div>
          <label className={`text-[10px] font-semibold ${MUTED}`}>हिन्दी</label>
          <input
            className="input text-xs"
            placeholder={placeholder}
            value={(form[fieldKey] && form[fieldKey].hi) || ''}
            onChange={(e) => setI18nField(fieldKey, 'hi', e.target.value)}
          />
        </div>
      </div>
    </div>
  );

  const renderMenuEditor = (title, desc, listKey, defaultList) => (
    <div className="rounded-2xl border border-[#d9bd78] bg-white/65 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">{title}</h3>
          <p className={`text-[11px] ${MUTED}`}>{desc}</p>
        </div>
        <button
          type="button"
          onClick={() => setForm((p) => ({ ...p, [listKey]: defaultList.map((x) => ({ ...x })) }))}
          className="btn-ghost px-2.5 py-1 text-[11px]"
        >
          ↺ {tr('ডিফল্ট মেনু রিসেট')}
        </button>
      </div>
      <div className="space-y-2">
        {(form[listKey] || []).map((item, idx) => (
          <div
            key={item.id}
            className={`grid items-center gap-2 rounded-xl border p-2.5 text-xs sm:grid-cols-[auto_1fr_1fr_1fr_auto] ${
              item.visible !== false
                ? 'border-[#d9bd78]/70 bg-white/80 dark:border-amber-800/50 dark:bg-[#211907]/70'
                : 'border-stone-300/60 bg-stone-100/70 opacity-65 dark:border-slate-700 dark:bg-slate-900/50'
            }`}
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveMenuItem(listKey, idx, -1)}
                className="rounded border border-[#d9bd78] bg-white px-1.5 py-0.5 text-[11px] font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                title={tr('ওপরে নিন')}
              >
                ▲
              </button>
              <button
                type="button"
                disabled={idx === (form[listKey] || []).length - 1}
                onClick={() => moveMenuItem(listKey, idx, 1)}
                className="rounded border border-[#d9bd78] bg-white px-1.5 py-0.5 text-[11px] font-bold disabled:opacity-35 dark:border-amber-800 dark:bg-slate-800"
                title={tr('নিচে নিন')}
              >
                ▼
              </button>
              <span className="ml-1 font-mono text-[10px] font-bold text-saffron-700 dark:text-amber-300">
                {item.id}
              </span>
            </div>
            <input
              className="input py-1 text-xs"
              placeholder="English"
              value={item.labelEn || ''}
              onChange={(e) => updateMenuLabel(listKey, idx, 'labelEn', e.target.value)}
            />
            <input
              className="input py-1 text-xs"
              placeholder="বাংলা"
              value={item.labelBn || ''}
              onChange={(e) => updateMenuLabel(listKey, idx, 'labelBn', e.target.value)}
            />
            <input
              className="input py-1 text-xs"
              placeholder="हिन्दी"
              value={item.labelHi || ''}
              onChange={(e) => updateMenuLabel(listKey, idx, 'labelHi', e.target.value)}
            />
            <button
              type="button"
              onClick={() => toggleMenuVisible(listKey, idx)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                item.visible !== false
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200'
                  : 'bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-200'
              }`}
            >
              {item.visible !== false ? tr('চালু (On)') : tr('বন্ধ (Off)')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
          ⚙ {tr('অ্যাপ সেটিংস, ত্রিমাত্রিক কন্টাক্ট, মেনু ও SMTP কনফিগারেশন')}
        </h2>
        <p className={`text-xs ${MUTED}`}>
          {tr('এখান থেকে অ্যাপের নাম, ঠিকানা ও কন্টাক্ট তথ্য ৩ ভাষায় (English, বাংলা, हिन्दी), ফ্রন্টএন্ড মেনু এবং SMTP পরিচালনা করুন।')}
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

          <form onSubmit={handleSave} className="space-y-4">
            {/* APP ICON & TRILINGUAL IDENTITY */}
            <div className="space-y-3 rounded-2xl border border-[#d9bd78] bg-white/65 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
              <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
                {tr('অ্যাপের নাম, আইকন ও ব্র্যান্ডিং (EN · বাংলা · हिन्दी)')}
              </h3>
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={form.logoDataUrl || defaultLogo}
                  alt="App Logo Preview"
                  className="h-16 w-16 rounded-2xl border border-[#cfa954] object-cover shadow"
                />
                <div className="flex flex-col gap-2">
                  <label className="btn-ghost cursor-pointer px-3 py-1.5 text-xs">
                    📷 {tr('নতুন আইকন / লোগো আপলোড করুন')}
                    <input type="file" accept="image/*" onChange={handleIconUpload} className="hidden" />
                  </label>
                  {form.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, logoDataUrl: '' }))}
                      className="text-left text-[11px] font-semibold text-rose-700 underline dark:text-rose-300"
                    >
                      {tr('ডিফল্ট লোগোতে ফিরুন')}
                    </button>
                  )}
                </div>
              </div>

              {renderTrilingualRow(tr('অ্যাপের নাম'), 'appNameI18n')}
              {renderTrilingualRow(tr('অ্যাপের উপশিরোনাম (Subtitle)'), 'appSubI18n')}
              {renderTrilingualRow(tr('ডেভেলপার / প্রতিষ্ঠানের নাম'), 'developerNameI18n')}

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">{tr('ওয়েবসাইট URL অ্যাড্রেস')}</label>
                  <input className="input text-xs" value={form.websiteUrl} onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('ওয়েবসাইট প্রদর্শিত নাম')}</label>
                  <input className="input text-xs" value={form.websiteLabel} onChange={(e) => setForm((p) => ({ ...p, websiteLabel: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('লোগো URL (ঐচ্ছিক)')}</label>
                  <input className="input text-xs" placeholder="https://..." value={form.logoDataUrl.startsWith('data:') ? '' : form.logoDataUrl} onChange={(e) => setForm((p) => ({ ...p, logoDataUrl: e.target.value }))} />
                </div>
              </div>
            </div>

            {/* TRILINGUAL CONTACT & LOCATION */}
            <div className="space-y-3 rounded-2xl border border-[#d9bd78] bg-white/65 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
              <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
                {tr('জ্যোতিষী, ঠিকানা ও কন্টাক্ট ইনফরমেশন (EN · বাংলা · हिन्दी)')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{tr('ফোন নম্বর')}</label>
                  <input className="input text-xs" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('ইমেইল আইডি')}</label>
                  <input type="email" className="input text-xs" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
              {renderTrilingualRow(tr('জ্যোতিষীর নাম'), 'astrologerNameI18n')}
              {renderTrilingualRow(tr('বিশেষজ্ঞতা (Specialty)'), 'specialtyI18n')}
              {renderTrilingualRow(tr('ঠিকানা / লোকেশন'), 'addressI18n')}
              {renderTrilingualRow(tr('চেম্বারের ঠিকানা'), 'chamberAddressI18n')}
              {renderTrilingualRow(tr('চেম্বারের সময়সূচি'), 'chamberHoursI18n')}
            </div>

            {/* FRONTEND MENU CUSTOMIZATION */}
            {renderMenuEditor(
              `🧭 ${tr('হেডার মেনু কাস্টমাইজেশন (Header Menu)')}`,
              tr('ফ্রন্টএন্ড হেডারের মেনুগুলো ▲/▼ দিয়ে আগে-পিছে করুন বা চালু/বন্ধ করুন।'),
              'headerMenu',
              DEFAULT_HEADER_MENU
            )}

            {renderMenuEditor(
              `📑 ${tr('প্রধান মোড ট্যাব কাস্টমাইজেশন (Mode Tabs)')}`,
              tr('বৈদিক, KP, সংখ্যাতত্ত্ব ও ম্যাচমেকিং ট্যাবের ক্রম ও দৃশ্যমানতা ঠিক করুন।'),
              'modeMenu',
              DEFAULT_MODE_MENU
            )}

            {/* SMTP EMAIL CONFIGURATION */}
            <div className="rounded-2xl border border-[#d9bd78] bg-white/65 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/65">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
                    ✉ {tr('SMTP ইমেইল সার্ভার ও পোর্ট সেটিংস')}
                  </h3>
                  <p className={`text-[11px] ${MUTED}`}>
                    {tr('কনসালটেশন ফর্ম থেকে সরাসরি আপনার ইমেইলে মেসেজ পাঠাতে SMTP হোস্ট ও পোর্ট সেট করুন।')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => applyPortPreset(587, 'starttls')} className="btn-ghost px-2 py-1 text-[11px]">
                    Port 587 (STARTTLS)
                  </button>
                  <button type="button" onClick={() => applyPortPreset(465, 'tls')} className="btn-ghost px-2 py-1 text-[11px]">
                    Port 465 (SSL/TLS)
                  </button>
                  <button type="button" onClick={() => applyPortPreset(25, 'none')} className="btn-ghost px-2 py-1 text-[11px]">
                    Port 25 (Plain)
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">{tr('SMTP হোস্ট (Host)')}</label>
                  <input className="input text-xs" placeholder="smtp.gmail.com" value={form.smtpHost || ''} onChange={(e) => setForm((p) => ({ ...p, smtpHost: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('SMTP পোর্ট (Port)')}</label>
                  <input type="number" min="1" max="65535" className="input text-xs" placeholder="587" value={form.smtpPort || ''} onChange={(e) => setForm((p) => ({ ...p, smtpPort: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('সিকিউরিটি (Encryption)')}</label>
                  <select className="input text-xs" value={form.smtpSecure || 'starttls'} onChange={(e) => setForm((p) => ({ ...p, smtpSecure: e.target.value }))}>
                    <option value="starttls">STARTTLS (Port 587)</option>
                    <option value="tls">SSL / TLS (Port 465)</option>
                    <option value="none">{tr('কোনোটিই নয় (Plain / Port 25)')}</option>
                  </select>
                </div>
                <div>
                  <label className="label">{tr('SMTP ইউজারনেম / ইমেইল')}</label>
                  <input className="input text-xs" placeholder="you@gmail.com" value={form.smtpUser || ''} onChange={(e) => setForm((p) => ({ ...p, smtpUser: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('SMTP পাসওয়ার্ড / App Password')}</label>
                  <input type="password" className="input text-xs" placeholder="••••••••" value={form.smtpPass || ''} onChange={(e) => setForm((p) => ({ ...p, smtpPass: e.target.value }))} />
                </div>
                <div>
                  <label className="label">{tr('প্রেরকের ইমেইল (From Email)')}</label>
                  <input className="input text-xs" placeholder="noreply@yourdomain.com" value={form.smtpFrom || ''} onChange={(e) => setForm((p) => ({ ...p, smtpFrom: e.target.value }))} />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className={`text-[11px] ${MUTED}`}>
                  {tr('Gmail ব্যবহার করলে ২-স্টেপ ভেরিফিকেশন চালু করে App Password ব্যবহার করুন (পোর্ট 587 বা 465)।')}
                </span>
                <button
                  type="button"
                  disabled={testingSmtp || !form.smtpHost || !form.smtpPort}
                  onClick={handleTestSmtp}
                  className="btn-ghost px-3 py-1.5 text-xs font-bold"
                >
                  {testingSmtp ? tr('টেস্ট হচ্ছে…') : tr('✉ টেস্ট ইমেইল পাঠান')}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="btn-primary px-6 py-2 text-xs font-bold">
                {saving ? tr('সেভ হচ্ছে…') : tr('সমস্ত সেটিংস সেভ করুন')}
              </button>
            </div>
          </form>
    </main>
  );
}
