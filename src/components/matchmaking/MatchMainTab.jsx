import React, { useState, useEffect } from 'react';
import { postJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { formatExactAge } from '../../utils/age';
import NorthChart from '../common/NorthChart';
import { Grid3x3 } from '../numerology/NumeroMainTab';
import { KpChartSvg } from '../kp/KpShared';
import PlaceSearchField from '../common/PlaceSearchField';

function SideForm({
  title,
  gender,
  data,
  setData,
  profiles,
  onSaveProfile,
  savedNotice,
  inputPrefix,
}) {
  const { tr } = useI18n();
  const { maskName } = useApp();

  const handleLoadProfile = (id) => {
    if (!id) return;
    const p = profiles.find((x) => x.id === id);
    if (!p) return;
    setData({
      name: p.name || '',
      date: p.date || '',
      time: p.time || '',
      place: p.place || (p.pick && p.pick.name) || '',
      pick: p.pick || (p.lat && p.lng ? { label: p.place, lat: p.lat, lng: p.lng, tz: p.tz } : null),
    });
  };

  return (
    <div className="space-y-2 rounded-xl border border-stone-200 p-3 dark:border-slate-700">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold text-saffron-700 dark:text-saffron-400">{tr(title)}</div>
        <button type="button" onClick={onSaveProfile} className="btn-ghost px-2 py-0.5 text-xs">
          {tr('সংরক্ষণ')}
        </button>
      </div>
      <select
        className="input text-xs"
        defaultValue=""
        onChange={(e) => handleLoadProfile(e.target.value)}
      >
        <option value="">{tr('সংরক্ষিত কুণ্ডলী থেকে লোড করুন…')}</option>
        {profiles.map((p) => (
          <option key={p.id} value={p.id}>
            {maskName(p.name || p.label, tr('জাতক'))} ({p.date || ''})
          </option>
        ))}
      </select>
      <div>
        <label className="label">{tr('নাম')}</label>
        <input
          id={`${inputPrefix}-name`}
          className="input"
          value={data.name}
          onChange={(e) => setData((prev) => ({ ...prev, name: e.target.value }))}
          placeholder={tr(gender === 'male' ? 'পাত্রের নাম' : 'পাত্রীর নাম')}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label">{tr('জন্ম তারিখ')}</label>
          <input
            id={`${inputPrefix}-date`}
            type="date"
            className="input"
            required
            value={data.date}
            onChange={(e) => setData((prev) => ({ ...prev, date: e.target.value }))}
          />
          {data.date && formatExactAge(data.date, tr) && (
            <div className="mt-1 text-[11px] font-medium text-saffron-700 dark:text-saffron-400">
              {tr('বয়স:')} {formatExactAge(data.date, tr)}
            </div>
          )}
        </div>
        <div>
          <label className="label">{tr('জন্ম সময়')}</label>
          <input
            id={`${inputPrefix}-time`}
            type="time"
            className="input"
            required
            value={data.time}
            onChange={(e) => setData((prev) => ({ ...prev, time: e.target.value }))}
          />
        </div>
      </div>
      <div>
        <label className="label">{tr('জন্মস্থান')}</label>
        <PlaceSearchField
          inputId={`${inputPrefix}-place`}
          value={data.place}
          onChangeValue={(val) => setData((prev) => ({ ...prev, place: val, pick: null }))}
          pickedPlace={data.pick}
          onPickPlace={(pick) => setData((prev) => ({ ...prev, place: pick.label, pick }))}
          required
          compact
        />
        {savedNotice && (
          <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
            {tr('✓ প্রোফাইলে সংরক্ষিত হয়েছে')}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MatchMainTab() {
  const { profileSnapshot, form, profiles, addProfile, maskName } = useApp();
  const { tr, bn } = useI18n();

  const p = profileSnapshot || form || {};
  const defDate = p.date || '1995-03-14';
  const defTime = p.time || '06:30';
  const defPlace = p.place || 'Kolkata';

  const [boy, setBoy] = useState(() => ({
    name: p.gender === 'male' ? p.name || '' : '',
    date: p.gender === 'male' ? defDate : '1994-05-10',
    time: p.gender === 'male' ? defTime : '08:30',
    place: p.gender === 'male' ? defPlace : 'Kolkata',
    pick: p.gender === 'male' ? p.pick || null : null,
  }));

  const [girl, setGirl] = useState(() => ({
    name: p.gender === 'female' ? p.name || '' : '',
    date: p.gender === 'female' ? defDate : '1997-08-22',
    time: p.gender === 'female' ? defTime : '14:15',
    place: p.gender === 'female' ? defPlace : 'Kolkata',
    pick: p.gender === 'female' ? p.pick || null : null,
  }));

  const [savedNotice, setSavedNotice] = useState({ b: false, g: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!profileSnapshot) return;
    if (profileSnapshot.gender === 'male') {
      setBoy((prev) => ({
        ...prev,
        name: profileSnapshot.name || '',
        date: profileSnapshot.date || prev.date,
        time: profileSnapshot.time || prev.time,
        place: profileSnapshot.place || prev.place,
        pick: profileSnapshot.pick || null,
      }));
    } else if (profileSnapshot.gender === 'female') {
      setGirl((prev) => ({
        ...prev,
        name: profileSnapshot.name || '',
        date: profileSnapshot.date || prev.date,
        time: profileSnapshot.time || prev.time,
        place: profileSnapshot.place || prev.place,
        pick: profileSnapshot.pick || null,
      }));
    }
  }, [profileSnapshot]);

  const handleSaveSide = (side, gender, sideData) => {
    if (!sideData.date) return;
    addProfile({
      id: String(Date.now() + (side === 'g' ? 1 : 0)),
      label: sideData.name || `${sideData.date} ${sideData.place}`.trim(),
      name: sideData.name.trim(),
      gender,
      date: sideData.date,
      time: sideData.time,
      place: sideData.place.trim(),
      lat: sideData.pick ? String(sideData.pick.lat) : '',
      lng: sideData.pick ? String(sideData.pick.lng) : '',
      tz: sideData.pick ? sideData.pick.tz : '',
      pick: sideData.pick || null,
      status: 'unmarried',
      marriageDate: '',
    });
    setSavedNotice((prev) => ({ ...prev, [side]: true }));
    setTimeout(() => setSavedNotice((prev) => ({ ...prev, [side]: false })), 2500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await postJSON('matchmaking', {
        boy: {
          name: boy.name.trim(),
          date: boy.date,
          time: boy.time,
          place: boy.place.trim(),
          lat: boy.pick ? boy.pick.lat : undefined,
          lng: boy.pick ? boy.pick.lng : undefined,
          tz: boy.pick ? boy.pick.tz : undefined,
        },
        girl: {
          name: girl.name.trim(),
          date: girl.date,
          time: girl.time,
          place: girl.place.trim(),
          lat: girl.pick ? girl.pick.lat : undefined,
          lng: girl.pick ? girl.pick.lng : undefined,
          tz: girl.pick ? girl.pick.tz : undefined,
        },
      });
      if (!res.success) {
        setError(tr(res.message || 'মেলানো যায়নি।'));
        return;
      }
      setResult(res);
    } catch (err) {
      setError(`${tr('ত্রুটি:')} ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="card-title">{tr('কুণ্ডলী মেলানো (ছেলে ও মেয়ের পাশাপাশি মিলন)')}</h3>
        <form id="match-form" className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <SideForm
              title="ছেলের তথ্য (পাত্র)"
              gender="male"
              data={boy}
              setData={setBoy}
              profiles={profiles}
              onSaveProfile={() => handleSaveSide('b', 'male', boy)}
              savedNotice={savedNotice.b}
              inputPrefix="m-b"
            />
            <SideForm
              title="মেয়ের তথ্য (পাত্রী)"
              gender="female"
              data={girl}
              setData={setGirl}
              profiles={profiles}
              onSaveProfile={() => handleSaveSide('g', 'female', girl)}
              savedNotice={savedNotice.g}
              inputPrefix="m-g"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full sm:w-auto">
            {tr('মিলন দেখুন (বৈদিক + KP + সংখ্যাতত্ত্ব)')}
          </button>
        </form>
      </div>

      {loading && <div className={`card text-sm ${MUTED}`}>{tr('মেলানো হচ্ছে…')}</div>}
      {error && <div className="card text-sm text-rose-600">{error}</div>}

      {result && !loading && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="card">
              <div className={`text-xs ${MUTED}`}>{tr('বৈদিক অষ্টকূট মিলন')}</div>
              <div className="mt-1 text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">
                {result.vedic.total} / {result.vedic.max}
              </div>
              <div className="text-xs font-semibold">{tr(result.vedic.verdict)}</div>
            </div>
            <div className="card">
              <div className={`text-xs ${MUTED}`}>{tr('KP অ্যাস্ট্রোলজি মিলন')}</div>
              <div
                className={`mt-1 text-lg font-extrabold ${
                  result.kpMatch.compatible ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                }`}
              >
                {tr(result.kpMatch.compatible ? 'অনুকূল মিলন' : 'সতর্কতা প্রয়োজন')}
              </div>
              <div className="text-xs">{tr(result.kpMatch.summary)}</div>
            </div>
            <div className="card">
              <div className={`text-xs ${MUTED}`}>{tr('সংখ্যাতত্ত্ব মিলন')}</div>
              <div
                className={`mt-1 text-lg font-extrabold ${
                  result.numeroMatch.mulankMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                }`}
              >
                {tr(result.numeroMatch.mulankMatch ? 'শুভ মিত্র সমন্বয়' : 'ভারসাম্যপূর্ণ সমন্বয়')}
              </div>
              <div className="text-xs">{tr(result.numeroMatch.summary)}</div>
            </div>
          </div>

          <div className="card">
            <h4 className="card-title">{tr('পাশাপাশি কুণ্ডলী (ছেলে ও মেয়ে)')}</h4>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex flex-col items-center">
                <div className="mb-1 text-sm font-bold">
                  {maskName(result.boy.name)}{formatExactAge(boy.date, tr) ? ` (${formatExactAge(boy.date, tr)})` : ''} · {tr('লগ্ন')} {bn(result.boy.chart.lagnaName)}
                </div>
                <div className="w-full max-w-[300px]">
                  <NorthChart
                    lagnaRashi={result.boy.chart.lagnaRashi}
                    planets={result.boy.chart.planets}
                    label={`${maskName(result.boy.name)} (ছেলে)`}
                  />
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="mb-1 text-sm font-bold">
                  {maskName(result.girl.name)}{formatExactAge(girl.date, tr) ? ` (${formatExactAge(girl.date, tr)})` : ''} · {tr('লগ্ন')} {bn(result.girl.chart.lagnaName)}
                </div>
                <div className="w-full max-w-[300px]">
                  <NorthChart
                    lagnaRashi={result.girl.chart.lagnaRashi}
                    planets={result.girl.chart.planets}
                    label={`${maskName(result.girl.name)} (মেয়ে)`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SIDE-BY-SIDE KP BHAVA-CHALIT CHARTS */}
          {result.boy.kpChart && result.girl.kpChart && (
            <div className="card">
              <h4 className="card-title">{tr('পাশাপাশি KP ভাব-চলিত কুণ্ডলী (ছেলে ও মেয়ে)')}</h4>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col items-center">
                  <div className="mb-1 text-sm font-bold">
                    {maskName(result.boy.name)} · {tr('৭ম সাব-লর্ড:')} {bn(result.boy.kp?.csl || '—')}{' '}
                    <span className={`text-xs font-normal ${MUTED}`}>({tr(result.boy.kp?.verdict || '—')})</span>
                  </div>
                  <div className="w-full max-w-[300px]">
                    <KpChartSvg data={{ bhavaChart: result.boy.kpChart }} label={`${maskName(result.boy.name)} KP`} />
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="mb-1 text-sm font-bold">
                    {maskName(result.girl.name)} · {tr('৭ম সাব-লর্ড:')} {bn(result.girl.kp?.csl || '—')}{' '}
                    <span className={`text-xs font-normal ${MUTED}`}>({tr(result.girl.kp?.verdict || '—')})</span>
                  </div>
                  <div className="w-full max-w-[300px]">
                    <KpChartSvg data={{ bhavaChart: result.girl.kpChart }} label={`${maskName(result.girl.name)} KP`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SIDE-BY-SIDE LO SHU GRID CHARTS */}
          {result.boy.num && result.girl.num && (
            <div className="card">
              <h4 className="card-title">{tr('পাশাপাশি লো-শু গ্রিড চার্ট (Lo Shu Grid — ছেলে ও মেয়ে)')}</h4>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col items-center space-y-2">
                  <div className="text-sm font-bold">
                    {maskName(result.boy.name)} · {tr('মূলাঙ্ক')} {result.boy.num.mulank}, {tr('ভাগ্যাঙ্ক')} {result.boy.num.bhagyank}, {tr('কুয়া')} {result.boy.num.kua}
                  </div>
                  <Grid3x3
                    layout={[[4, 9, 2], [3, 5, 7], [8, 1, 6]]}
                    countsMap={result.boy.num.loshuGridCounts || {}}
                    title="লো-শু গ্রিড (পাত্র)"
                  />
                  {result.boy.num.activePlanes && result.boy.num.activePlanes.length > 0 && (
                    <div className={`text-center text-xs ${MUTED}`}>
                      <b>{tr('সক্রিয় প্লেন:')}</b> {result.boy.num.activePlanes.map((pl) => tr(pl.name)).join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-center space-y-2">
                  <div className="text-sm font-bold">
                    {maskName(result.girl.name)} · {tr('মূলাঙ্ক')} {result.girl.num.mulank}, {tr('ভাগ্যাঙ্ক')} {result.girl.num.bhagyank}, {tr('কুয়া')} {result.girl.num.kua}
                  </div>
                  <Grid3x3
                    layout={[[4, 9, 2], [3, 5, 7], [8, 1, 6]]}
                    countsMap={result.girl.num.loshuGridCounts || {}}
                    title="লো-শু গ্রিড (পাত্রী)"
                  />
                  {result.girl.num.activePlanes && result.girl.num.activePlanes.length > 0 && (
                    <div className={`text-center text-xs ${MUTED}`}>
                      <b>{tr('সক্রিয় প্লেন:')}</b> {result.girl.num.activePlanes.map((pl) => tr(pl.name)).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="card-title mb-0!">{tr('বৈদিক অষ্টকূট বিস্তারিত (৩৬ গুণ)')}</h4>
              <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                {tr(result.vedic.manglikNote)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-left dark:border-slate-700">
                    <th className="py-1.5 pr-3">{tr('কূট')}</th>
                    <th className="py-1.5 pr-3">{tr('প্রাপ্ত / সর্বোচ্চ')}</th>
                    <th className="py-1.5">{tr('বিস্তারিত কারণ')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                  {result.vedic.kootas.map((k) => (
                    <tr key={k.name}>
                      <td className="py-1.5 pr-3 font-semibold">{tr(k.name)}</td>
                      <td className="py-1.5 pr-3 font-bold">
                        {k.score} / {k.max}
                      </td>
                      <td className="py-1.5">{tr(k.reason)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="card space-y-1.5 text-xs">
              <h4 className="card-title">{tr('KP অ্যাস্ট্রোলজি মিলন বিশ্লেষণ')}</h4>
              <p>
                <strong>{tr('ছেলের ৭ম CSL:')}</strong> {bn(result.boy.kp.csl)} (
                {tr(result.boy.kp.verdictText || result.boy.kp.verdict)})
              </p>
              <p>
                <strong>{tr('মেয়ের ৭ম CSL:')}</strong> {bn(result.girl.kp.csl)} (
                {tr(result.girl.kp.verdictText || result.girl.kp.verdict)})
              </p>
              <p className={MUTED}>{tr(result.kpMatch.summary)}</p>
            </div>

            <div className="card space-y-2 text-xs">
              <h4 className="card-title">{tr('সংখ্যাতত্ত্ব মিলন বিশ্লেষণ (Numerology Match)')}</h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                  <div className="font-bold text-saffron-700 dark:text-saffron-400">{maskName(result.boy.name)}</div>
                  <div>{tr('মূলাঙ্ক:')} <strong>{result.boy.num.mulank}</strong> ({tr(result.boy.num.mulankInfo.planet)})</div>
                  <div>{tr('ভাগ্যাঙ্ক:')} <strong>{result.boy.num.bhagyank}</strong> · {tr('কুয়া:')} <strong>{result.boy.num.kua}</strong></div>
                  <div>{tr('শুভ সংখ্যা:')} {result.boy.num.luckyNumbers.join(', ')}</div>
                </div>
                <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                  <div className="font-bold text-saffron-700 dark:text-saffron-400">{maskName(result.girl.name)}</div>
                  <div>{tr('মূলাঙ্ক:')} <strong>{result.girl.num.mulank}</strong> ({tr(result.girl.num.mulankInfo.planet)})</div>
                  <div>{tr('ভাগ্যাঙ্ক:')} <strong>{result.girl.num.bhagyank}</strong> · {tr('কুয়া:')} <strong>{result.girl.num.kua}</strong></div>
                  <div>{tr('শুভ সংখ্যা:')} {result.girl.num.luckyNumbers.join(', ')}</div>
                </div>
              </div>
              <p>
                <strong>{tr('যৌথ শুভ সংখ্যা:')}</strong>{' '}
                {result.boy.num.luckyNumbers.filter((n) => result.girl.num.luckyNumbers.includes(n)).join(', ') ||
                  tr('পারস্পরিক সমন্বয়')}
              </p>
              <p className={MUTED}>{tr(result.numeroMatch.summary)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
