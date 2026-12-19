import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { MUTED, profileGenderLabel, profileStatusLabel } from '../../utils/constants';
import { formatExactAge } from '../../utils/age';
import PlaceSearchField from '../common/PlaceSearchField';

export default function Sidebar() {
  const { t, tr } = useI18n();
  const {
    form,
    setForm,
    kpSettings,
    setKpSettings,
    resetKp,
    profiles,
    addProfile,
    deleteProfile,
    loading,
    formError,
    setFormError,
    placeTrigger,
    compute,
    life,
    activeTab,
    ensureKp,
    maskName,
    setSidebarOpen,
  } = useApp();

  const [expandedProfileId, setExpandedProfileId] = useState(null);

  const updateField = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSaveProfile = () => {
    if (!form.date) {
      setFormError(tr('আগে জন্ম তারিখ দিন।'));
      return;
    }
    addProfile({
      id: String(Date.now()),
      label: (form.name || '').trim() || form.place || form.date || tr('জাতক'),
      ...form,
    });
  };

  const handleLoadProfile = (p) => {
    const next = {
      name: p.name || '',
      gender: p.gender || '',
      date: p.date || '',
      time: p.time || '',
      place: p.place || '',
      lat: p.lat || '',
      lng: p.lng || '',
      tz: p.tz || '',
      status: p.status || '',
      marriageDate: p.marriageDate || '',
      pick: p.pick || null,
    };
    setForm(next);
    compute(next);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleKpSettingChange = (key, val) => {
    setKpSettings((prev) => ({ ...prev, [key]: val }));
    resetKp();
    if (life && activeTab && activeTab.startsWith('kp-')) {
      setTimeout(() => ensureKp().catch(() => {}), 0);
    }
  };

  return (
    <aside className="no-print w-full min-w-0 max-w-full space-y-4 lg:self-start">
      <form
        id="form"
        className="card w-full min-w-0 max-w-full space-y-3 overflow-hidden"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          compute();
          if (typeof window !== 'undefined' && window.innerWidth < 1024) setSidebarOpen(false);
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="card-title mb-0!">{t('birthInfo')}</h2>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="btn-ghost px-2 py-1 text-xs lg:hidden"
            aria-label={tr('বন্ধ করুন')}
          >
            ✕
          </button>
        </div>

        <div>
          <label className="label" htmlFor="name">{t('nameOpt')}</label>
          <input
            id="name"
            className="input"
            placeholder="e.g. Shibaji"
            value={form.name}
            onChange={updateField('name')}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="label" htmlFor="gender">{t('gender')}</label>
            <select id="gender" className="input w-full min-w-0 max-w-full" value={form.gender} onChange={updateField('gender')}>
              <option value="male">{t('male')}</option>
              <option value="female">{t('female')}</option>
              <option value="">{t('unspecified')}</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className="label" htmlFor="date">{t('birthDate')}</label>
            <input
              id="date"
              type="date"
              className="input w-full min-w-0 max-w-full"
              required
              value={form.date}
              onChange={updateField('date')}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="time">{tr('জন্মসময় (যত নিখুঁত, ফল তত নির্ভুল)')}</label>
          <input
            id="time"
            type="time"
            step="1"
            className="input w-full min-w-0 max-w-full"
            required
            value={form.time}
            onChange={updateField('time')}
          />
        </div>

        <div>
          <label className="label" htmlFor="place">{tr('জন্মস্থান (শহর বা গ্রাম, বিশ্বের যেকোনো জায়গা)')}</label>
          <PlaceSearchField
            inputId="place"
            value={form.place}
            onChangeValue={(val) => setForm((prev) => ({ ...prev, place: val, pick: null }))}
            pickedPlace={form.pick}
            onPickPlace={(pick) => setForm((prev) => ({ ...prev, place: pick.label, pick }))}
            required
            externalTrigger={placeTrigger}
            disabledEnterSearch={Boolean(form.lat)}
          />
        </div>

        <details className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
          <summary className="cursor-pointer text-xs font-semibold text-stone-600 dark:text-slate-300">
            {tr('উন্নত: সরাসরি অক্ষাংশ/দ্রাঘিমাংশ')}
          </summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="label" htmlFor="lat">{tr('অক্ষাংশ')}</label>
              <input id="lat" className="input w-full min-w-0" inputMode="decimal" placeholder="22.8667" value={form.lat} onChange={updateField('lat')} />
            </div>
            <div className="min-w-0">
              <label className="label" htmlFor="lng">{tr('দ্রাঘিমাংশ')}</label>
              <input id="lng" className="input w-full min-w-0" inputMode="decimal" placeholder="88.4167" value={form.lng} onChange={updateField('lng')} />
            </div>
            <div className="min-w-0">
              <label className="label" htmlFor="tz">Time zone</label>
              <input id="tz" className="input w-full min-w-0" placeholder="Asia/Kolkata" value={form.tz} onChange={updateField('tz')} />
            </div>
          </div>
          <p className={`mt-1 text-xs ${MUTED}`}>
            {tr('উত্তর ও পূর্ব ধনাত্মক। এগুলো দিলে জায়গার নাম অনুসন্ধান হয় না।')}
          </p>
        </details>

        <details className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
          <summary className="cursor-pointer text-xs font-semibold text-stone-600 dark:text-slate-300">
            {tr('বিয়ে সংক্রান্ত (ফল আরও মিলবে)')}
          </summary>
          <div className="mt-2 space-y-2">
            <div>
              <label className="label" htmlFor="status">{tr('বৈবাহিক অবস্থা')}</label>
              <select id="status" className="input" value={form.status} onChange={updateField('status')}>
                <option value="">{tr('উল্লেখ নেই')}</option>
                <option value="unmarried">{tr('অবিবাহিত')}</option>
                <option value="married">{tr('বিবাহিত')}</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="marriageDate">{tr('বিয়ের তারিখ (জানা থাকলে)')}</label>
              <input id="marriageDate" type="date" className="input" value={form.marriageDate} onChange={updateField('marriageDate')} />
            </div>
          </div>
        </details>

        <details className="rounded-lg border border-stone-200 p-2 dark:border-slate-700">
          <summary className="cursor-pointer text-xs font-semibold text-stone-600 dark:text-slate-300">
            {tr('KP সেটিং')}
          </summary>
          <div className="mt-2 space-y-2">
            <div>
              <label className="label" htmlFor="kp-ayanamsa">{tr('অয়নাংশ')}</label>
              <select
                id="kp-ayanamsa"
                className="input"
                value={kpSettings.ayanamsa}
                onChange={(e) => handleKpSettingChange('ayanamsa', e.target.value)}
              >
                <option value="kp">{tr('KP (প্রচলিত, Krishnamurti)')}</option>
                <option value="kpnew">{tr('KP নতুন (KPNA / VP291)')}</option>
                <option value="lahiri">{tr('লাহিড়ী (চিত্রপক্ষ)')}</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="kp-node">{tr('রাহু-কেতু')}</label>
              <select
                id="kp-node"
                className="input"
                value={kpSettings.node}
                onChange={(e) => handleKpSettingChange('node', e.target.value)}
              >
                <option value="mean">{tr('Mean (গড় অবস্থান)')}</option>
                <option value="true">{tr('True (প্রকৃত অবস্থান)')}</option>
              </select>
            </div>
            <p className={`text-xs leading-relaxed ${MUTED}`}>
              {tr('KP-তে দুই মতই চলে। রাহু সাব-লর্ডের সীমানার কাছে থাকলে ফল বদলাতে পারে। আপনার রেফারেন্স সফটওয়্যারের সাথে মিলিয়ে নিন।')}
            </p>
          </div>
        </details>

        <button id="btn-go" type="submit" disabled={loading} className="btn-primary w-full">
          {t('calculate')}
        </button>

        {formError && (
          <div
            id="form-error"
            className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {formError}
          </div>
        )}
        {!formError && <div id="form-error" className="hidden" />}
      </form>

      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="card-title mb-0!">{t('savedCharts')}</h2>
          <button id="btn-save" type="button" onClick={handleSaveProfile} className="btn-ghost px-2 py-1 text-xs">
            {t('save')}
          </button>
        </div>
        <ul id="profiles" className="space-y-1">
          {profiles.map((p) => {
            const open = expandedProfileId === p.id;
            const latLng = p.lat && p.lng ? `${p.lat}, ${p.lng}` : p.pick ? `${p.pick.lat}, ${p.pick.lng}` : '—';
            const tz = p.tz || (p.pick && p.pick.tz) || '—';
            return (
              <li key={p.id} className="rounded-lg border border-stone-200 px-2.5 py-2 dark:border-slate-700">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleLoadProfile(p)}
                    className="min-w-0 flex-1 text-left text-sm hover:text-saffron-700 dark:hover:text-saffron-400"
                  >
                    <span className="block truncate font-semibold">{maskName(p.name || p.label, tr('জাতক'))}</span>
                    <span className={`block truncate text-xs ${MUTED}`}>
                      {p.date || '—'}{p.time ? ` · ${p.time}` : ''}{(p.place || (p.pick && p.pick.name)) ? ` · ${p.place || (p.pick && p.pick.name)}` : ''}
                    </span>
                    {p.date && formatExactAge(p.date, tr) && (
                      <span className="mt-0.5 block truncate text-[11px] font-medium text-saffron-700 dark:text-saffron-400">
                        {tr('বয়স:')} {formatExactAge(p.date, tr)}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedProfileId(open ? null : p.id)}
                    className="rounded px-1.5 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    title={tr('বিস্তারিত দেখুন')}
                  >
                    {open ? tr('লুকান') : tr('বিস্তারিত')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (expandedProfileId === p.id) setExpandedProfileId(null);
                      deleteProfile(p.id);
                    }}
                    className="rounded p-1 text-stone-400 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-900/40"
                    aria-label={tr('মুছুন')}
                  >
                    ✕
                  </button>
                </div>
                {open && (
                  <div className="mt-2 space-y-1 border-t border-stone-200 pt-2 text-xs dark:border-slate-700">
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                      <div><span className={MUTED}>{tr('নাম:')}</span> <span className="font-medium">{maskName(p.name, '—')}</span></div>
                      <div><span className={MUTED}>{tr('লিঙ্গ:')}</span> <span className="font-medium">{tr(profileGenderLabel(p.gender))}</span></div>
                      <div><span className={MUTED}>{tr('তারিখ:')}</span> <span className="font-medium">{p.date || '—'}</span></div>
                      <div><span className={MUTED}>{tr('সময়:')}</span> <span className="font-medium">{p.time || '—'}</span></div>
                      <div className="col-span-2">
                        <span className={MUTED}>{tr('জন্মস্থান:')}</span>{' '}
                        <span className="font-medium">{p.place || (p.pick && p.pick.name) || '—'}</span>
                      </div>
                      <div><span className={MUTED}>{tr('অক্ষাংশ/দ্রাঘিমা:')}</span> <span className="font-medium">{latLng}</span></div>
                      <div><span className={MUTED}>{tr('টাইমজোন:')}</span> <span className="font-medium">{tz}</span></div>
                      <div><span className={MUTED}>{tr('বৈবাহিক অবস্থা:')}</span> <span className="font-medium">{tr(profileStatusLabel(p.status))}</span></div>
                      {p.marriageDate && (
                        <div><span className={MUTED}>{tr('বিয়ের তারিখ:')}</span> <span className="font-medium">{p.marriageDate}</span></div>
                      )}
                    </div>
                    <div className="pt-1">
                      <button type="button" onClick={() => handleLoadProfile(p)} className="btn-primary w-full py-1 text-xs">
                        {tr('লোড ও গণনা করুন')}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {profiles.length === 0 && (
          <p id="profiles-empty" className={`text-xs ${MUTED}`}>
            {tr('এখনো কিছু সংরক্ষিত নেই। গণনার পর "সংরক্ষণ" চাপুন।')}
          </p>
        )}
      </div>
    </aside>
  );
}
