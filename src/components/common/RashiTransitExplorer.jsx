import React, { useState, useEffect, useMemo } from 'react';
import { getJSON } from '../../api/client';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { MUTED, OUTLOOK_TONE } from '../../utils/constants';
import NorthChart from './NorthChart';
import PlaceSearchField from './PlaceSearchField';
import { Chip } from './UiPrimitives';

const ZODIAC_SYMBOLS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

const RANGES = [
  { id: '1d', label: 'দৈনিক' },
  { id: '7d', label: 'সাপ্তাহিক (৭ দিন)' },
  { id: '1m', label: 'মাসিক (২৮–৩১ দিন)' },
  { id: '3m', label: '৩ মাস' },
  { id: '6m', label: '৬ মাস' },
  { id: '1y', label: '১ বছর' },
];

export default function RashiTransitExplorer() {
  const { tr, bn } = useI18n();
  const { kpSettings, openTutorialSlug } = useApp();

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [range, setRange] = useState('6m');
  const [placeText, setPlaceText] = useState('Kolkata, West Bengal, India');
  const [pickedPlace, setPickedPlace] = useState({
    label: 'Kolkata, West Bengal, India',
    lat: 22.5726,
    lng: 88.3639,
    tz: 'Asia/Kolkata',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [viewSystem, setViewSystem] = useState('both'); // 'both' | 'parashari' | 'kp'
  const [dayFilter, setDayFilter] = useState('all'); // 'all' | 'favorable' | 'challenging'

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = {
      date,
      range,
      ayanamsa: kpSettings.ayanamsa,
      node: kpSettings.node,
      ...(pickedPlace
        ? { city: pickedPlace.label, lat: pickedPlace.lat, lng: pickedPlace.lng, tz: pickedPlace.tz }
        : {}),
    };
    getJSON('rashi-transit', params)
      .then((res) => {
        if (!active) return;
        if (!res || !res.success) {
          setError((res && res.message) || 'Could not load transit');
        } else {
          setData(res);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, range, pickedPlace, kpSettings.ayanamsa, kpSettings.node]);

  const selected = useMemo(() => {
    if (!data || !data.rashis) return null;
    return data.rashis[selectedIdx] || data.rashis[0];
  }, [data, selectedIdx]);

  const chartPlanets = useMemo(() => {
    if (!selected) return [];
    return selected.parashari.planets.map((p) => ({
      name: p.planet,
      house: p.houseFromRashi,
      degree: parseFloat(p.degree) || 0,
      retro: p.motion === 'Retrograde',
    }));
  }, [selected]);

  return (
    <div className="space-y-4">
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              {tr('আজকের গোচর ও ১২ রাশির তাৎক্ষণিক ফল (বিনা জন্মতথ্যে)')}
            </h2>
            <p className={`text-xs ${MUTED}`}>
              {tr('তারিখ, সময়ের ব্যবধান ও স্থান বেছে নিয়ে নিচের যেকোনো রাশিতে ট্যাপ করে পরাশরী ও KP ফল দেখুন।')}
            </p>
          </div>
          {data && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => openTutorialSlug('vedic-rashis')}
                className="btn-ghost border border-saffron-300 px-2.5 py-1 text-xs font-semibold text-saffron-700 dark:border-saffron-700 dark:text-saffron-300"
              >
                {tr('রাশি ও গোচর শিখুন')} →
              </button>
              <button
                type="button"
                onClick={() => setViewSystem('both')}
                className={`tab px-2.5 py-1 text-xs ${viewSystem === 'both' ? 'tab-active' : ''}`}
              >
                {tr('পরাশরী + KP')}
              </button>
              <button
                type="button"
                onClick={() => setViewSystem('parashari')}
                className={`tab px-2.5 py-1 text-xs ${viewSystem === 'parashari' ? 'tab-active' : ''}`}
              >
                {tr('পরাশরী')}
              </button>
              <button
                type="button"
                onClick={() => setViewSystem('kp')}
                className={`tab px-2.5 py-1 text-xs ${viewSystem === 'kp' ? 'tab-active' : ''}`}
              >
                {tr('KP প্রসেস')}
              </button>
            </div>
          )}
        </div>

        {/* Date, Duration & Place Controls */}
        <div className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3 lg:grid-cols-12 dark:border-slate-700 dark:bg-slate-800/40">
          <div className="min-w-0 lg:col-span-3">
            <label className="label" htmlFor="rashi-date">{tr('তারিখ নির্বাচন')}</label>
            <input
              id="rashi-date"
              type="date"
              className="input"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
            />
          </div>

          <div className="min-w-0 lg:col-span-5">
            <span className="label">{tr('সময়ের ব্যবধান (পূর্বাভাস)')}</span>
            <div className="flex flex-wrap gap-1.5">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={`tab whitespace-nowrap px-3 py-1.5 text-xs ${range === r.id ? 'tab-active' : 'bg-white dark:bg-slate-800 dark:text-slate-100'}`}
                >
                  {tr(r.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-4">
            <label className="label" htmlFor="rashi-place">{tr('স্থান পরিবর্তন / পিক করুন')}</label>
            <PlaceSearchField
              inputId="rashi-place"
              value={placeText}
              onChangeValue={(v) => setPlaceText(v)}
              pickedPlace={pickedPlace}
              onPickPlace={(p) => {
                setPlaceText(p.label);
                setPickedPlace(p);
              }}
              placeholder="যেমন: Kolkata, Delhi, Dhaka"
              compact
            />
          </div>
        </div>

        {loading && (
          <div className={`py-6 text-center text-sm ${MUTED}`}>
            {tr('বর্তমান গোচর ও ১২ রাশির হিসাব লোড হচ্ছে…')}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            {tr(error)}
          </div>
        )}

        {data && !loading && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {data.rashis.map((r) => {
              const active = r.idx === selectedIdx;
              const tone = OUTLOOK_TONE[r.overallCode] || 'amber';
              return (
                <button
                  key={r.idx}
                  type="button"
                  onClick={() => setSelectedIdx(r.idx)}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                    active
                      ? 'border-saffron-600 bg-saffron-50 text-stone-900 ring-2 ring-saffron-300 dark:border-saffron-400 dark:bg-saffron-800/50 dark:text-white dark:ring-saffron-500/60'
                      : 'border-stone-200 bg-white text-stone-900 hover:border-saffron-400 hover:bg-saffron-50/40 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:border-saffron-400 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="text-xl leading-none">{ZODIAC_SYMBOLS[r.idx]}</span>
                  <span className="mt-1 text-sm font-bold text-stone-900 dark:text-white">{bn(r.name)}</span>
                  <span className="text-[10px] text-stone-500 dark:text-slate-300">{bn(r.lord)}</span>
                  <Chip tone={tone} className="mt-1 text-[10px]!">
                    {r.favorableCount}
                  </Chip>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selected && !loading && (
        <div className="space-y-4">
          {/* Selected Rashi Summary Banner */}
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-saffron-100 text-2xl text-saffron-700 dark:bg-saffron-900/40 dark:text-saffron-300">
                {ZODIAC_SYMBOLS[selected.idx]}
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  {bn(selected.name)} {tr('রাশির বর্তমান গোচর ফল')}
                </h3>
                <p className={`text-xs ${MUTED}`}>
                  {tr('রাশিপতি:')} {bn(selected.lord)} · {tr('শুভ গ্রহ')} {selected.favorableCount} ·{' '}
                  {data.asOf} ({data.locationName})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={OUTLOOK_TONE[selected.overallCode] || 'amber'}>{tr(selected.overall)}</Chip>
              <Chip tone={selected.sadeSati.active ? 'orange' : 'green'}>
                {tr(selected.sadeSati.label)}
              </Chip>
            </div>
          </div>

          {/* PERIOD-BY-PERIOD FORECAST TIMELINE (1m / 3m / 6m / 1y) */}
          {selected.timeline && selected.timeline.length > 0 && (
            <div className="card">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="card-title mb-0!">
                    {range === '1d'
                      ? tr('দৈনিক রাশিফল ও গোচর')
                      : range === '7d'
                        ? tr('সাপ্তাহিক পূর্বাভাস (৭ দিনের প্রতিটি দিন)')
                        : range === '1m'
                          ? `${tr('মাসিক দিনভিত্তিক পূর্বাভাস')} (${selected.timeline.length} ${tr('দিন')})`
                          : tr('মাসভিত্তিক পূর্বাভাস')} ({tr(RANGES.find((x) => x.id === range)?.label || '')})
                  </h4>
                  <span className={`text-xs ${MUTED}`}>
                    {bn(selected.name)} {tr('রাশির জন্য কোন সময়ে কী হতে পারে')}
                  </span>
                </div>
                {selected.timeline.length >= 7 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      ['all', `${tr('সব')} (${selected.timeline.length})`],
                      ['favorable', `${tr('শুভ')} (${selected.timeline.filter((s) => s.overallCode === 'favorable').length})`],
                      ['challenging', `${tr('সতর্কতা')} (${selected.timeline.filter((s) => s.overallCode === 'challenging').length})`],
                    ].map(([fid, flabel]) => (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => setDayFilter(fid)}
                        className={`tab px-2.5 py-1 text-[11px] ${dayFilter === fid ? 'tab-active' : ''}`}
                      >
                        {flabel}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {selected.timeline
                  .filter((step) => dayFilter === 'all' || step.overallCode === dayFilter)
                  .map((step, idx) => (
                  <div key={idx} className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-stone-900 dark:text-white">{bn(step.label)}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-semibold ${MUTED}`}>{step.favorableCount}</span>
                        <Chip tone={OUTLOOK_TONE[step.overallCode] || 'amber'}>{tr(step.overall)}</Chip>
                      </div>
                    </div>
                    {step.isDaily && step.moonRashi && (
                      <div className="mt-1 text-[11px] font-medium text-saffron-800 dark:text-saffron-300">
                        {bn('Chandra')}: {bn(step.moonRashi)} ({bn(step.moonNakshatra)}) · {tr(`${step.chandraHouse}ম ভাব`)}
                      </div>
                    )}
                    <div className={`mt-1 text-[11px] ${MUTED}`}>
                      {tr('গুরু')} {tr(`${step.guruHouse}ম`)} · {tr('শনি')} {tr(`${step.shaniHouse}ম`)} ·{' '}
                      {bn('Surya')} {tr(`${step.suryaHouse}ম`)} · {bn('Mangal')} {tr(`${step.mangalHouse}ম`)}
                    </div>
                    {step.highlights && step.highlights.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs leading-snug">
                        {step.highlights.map((hl, hidx) => (
                          <li
                            key={hidx}
                            className={
                              hl.tone === 'good'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {hl.tone === 'good' ? '✓ ' : '! '}
                            {tr(hl.text)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PARASHARI SECTION */}
          {(viewSystem === 'both' || viewSystem === 'parashari') && (
            <div className="space-y-4">
              <div className="grid gap-4 xl:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
                <div className="card flex flex-col items-center">
                  <h4 className="card-title self-start">
                    {bn(selected.name)} {tr('রাশি কুণ্ডলী (পরাশরী গোচর)')}
                  </h4>
                  <div className="w-full max-w-[320px]">
                    <NorthChart
                      lagnaRashi={selected.idx + 1}
                      planets={chartPlanets}
                      label={`${selected.name} Transit Chart`}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="card">
                    <h4 className="card-title text-emerald-700 dark:text-emerald-400">
                      {tr('ভালো দিক (অনুকূল গোচর)')}
                    </h4>
                    {selected.parashari.good.length > 0 ? (
                      <ul className="space-y-2 text-xs leading-relaxed">
                        {selected.parashari.good.map((g) => (
                          <li key={g.planet} className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/30">
                            <span className="font-bold text-emerald-800 dark:text-emerald-300">
                              {bn(g.planet)} ({tr(`${g.house}ম ভাব`)}):
                            </span>{' '}
                            {tr(g.note)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`text-xs ${MUTED}`}>{tr('এই মুহূর্তে বড় কোনো শুভ গোচর সক্রিয় নেই।')}</p>
                    )}
                  </div>

                  <div className="card">
                    <h4 className="card-title text-rose-700 dark:text-rose-400">
                      {tr('সতর্কতা ও চ্যালেঞ্জ (মন্দ/মিশ্র গোচর)')}
                    </h4>
                    {selected.parashari.bad.length > 0 ? (
                      <ul className="space-y-2 text-xs leading-relaxed">
                        {selected.parashari.bad.map((b) => (
                          <li key={b.planet} className="rounded-lg bg-rose-50 p-2 dark:bg-rose-950/30">
                            <span className="font-bold text-rose-800 dark:text-rose-300">
                              {bn(b.planet)} ({tr(`${b.house}ম ভাব`)}):
                            </span>{' '}
                            {tr(b.note)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={`text-xs ${MUTED}`}>{tr('বড় কোনো অশুভ গোচর নেই।')}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="card overflow-x-auto">
                <h4 className="card-title">{tr('পরাশরী গোচর অবস্থান টেবিল')}</h4>
                <table className="min-w-full divide-y divide-stone-200 text-xs dark:divide-slate-700">
                  <thead>
                    <tr>
                      <th className="th">{tr('গ্রহ')}</th>
                      <th className="th">{tr('রাশি')}</th>
                      <th className="th">{tr('ডিগ্রি')}</th>
                      <th className="th">{bn(selected.name)} {tr('থেকে ভাব')}</th>
                      <th className="th">{tr('গতি')}</th>
                      <th className="th">{tr('ফল')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                    {selected.parashari.planets.map((p) => (
                      <tr key={p.planet}>
                        <td className="td font-bold">{bn(p.planet)}</td>
                        <td className="td">{bn(p.rashi)}</td>
                        <td className="td">{p.degree}</td>
                        <td className="td">{tr(`${p.houseFromRashi}ম`)}</td>
                        <td className="td">
                          <Chip tone={p.motion === 'Retrograde' ? 'amber' : 'slate'}>
                            {tr(p.motion === 'Retrograde' ? 'বক্রী' : 'সরল')}
                          </Chip>
                        </td>
                        <td className="td">
                          <Chip tone={p.favorable ? 'green' : 'orange'}>
                            {tr(p.favorable ? 'অনুকূল' : 'মিশ্র/কঠিন')}
                          </Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* KP PROCESS SECTION */}
          {(viewSystem === 'both' || viewSystem === 'kp') && (
            <div className="space-y-4">
              <div className="card">
                <h4 className="card-title">{tr('KP অ্যাস্ট্রোলজি গোচর প্রসেস (নক্ষত্রপতি ও সাব-লর্ড বিচার)')}</h4>
                <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                  <li>{tr('ধাপ ১ (গ্রহ অবস্থান): প্রতিটি গোচর গ্রহ রাশি থেকে কোন ভাবে আছে তা দেখা হয়।')}</li>
                  <li>{tr('ধাপ ২ (নক্ষত্রপতি / Star-Lord): KP-তে গ্রহ নিজে নয়, তার নক্ষত্রপতি যে ভাবে থাকে সেই ভাবের ফল দেয়।')}</li>
                  <li>{tr('ধাপ ৩ (সাব-লর্ড ও রুলিং প্ল্যানেট): সাব-লর্ড যদি অনুকূল ভাবে থাকে ও রুলিং প্ল্যানেটের সাথে মেলে, তবে ভালো ফল নিশ্চিত হয়; প্রতিকূল ভাবে থাকলে বাধা বা বিলম্ব আসে।')}</li>
                </ol>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {selected.kp.topicOutlook.map((tp) => (
                    <div key={tp.topic} className="rounded-xl border border-stone-200 p-2.5 text-xs dark:border-slate-700">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold">{tr(tp.label)}</span>
                        <Chip tone={OUTLOOK_TONE[tp.code] || 'amber'}>{tr(tp.verdict)}</Chip>
                      </div>
                      {tp.favPlanets.length > 0 && (
                        <div className="mt-1 text-emerald-700 dark:text-emerald-400">
                          ✓ {tp.favPlanets.map(bn).join(', ')}
                        </div>
                      )}
                      {tp.badPlanets.length > 0 && (
                        <div className="mt-0.5 text-rose-700 dark:text-rose-400">
                          ! {tp.badPlanets.map(bn).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                <div className="card overflow-x-auto">
                  <h4 className="card-title">{tr('KP গোচর নক্ষত্রপতি ও সাব-লর্ড টেবিল')}</h4>
                  <table className="min-w-full divide-y divide-stone-200 text-xs dark:divide-slate-700">
                    <thead>
                      <tr>
                        <th className="th">{tr('গ্রহ')}</th>
                        <th className="th">{tr('রাশি')}</th>
                        <th className="th">{tr('ভাব')}</th>
                        <th className="th">{tr('নক্ষত্রপতি')}</th>
                        <th className="th">{tr('সাব-লর্ড')}</th>
                        <th className="th">{tr('গতি')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                      {selected.kp.planets.map((p) => (
                        <tr key={p.planet}>
                          <td className="td font-bold">{bn(p.planet)}</td>
                          <td className="td">{bn(p.rashi)} {p.degree}</td>
                          <td className="td">{tr(`${p.houseFromRashi}ম`)}</td>
                          <td className="td">
                            {bn(p.starLord)}{' '}
                            <span className={MUTED}>({tr(`${p.starLordHouse}ম`)})</span>
                          </td>
                          <td className="td font-semibold text-saffron-700 dark:text-saffron-400">
                            {bn(p.subLord)}{' '}
                            <span className={`font-normal ${MUTED}`}>({tr(`${p.subLordHouse}ম`)})</span>
                          </td>
                          <td className="td">
                            <Chip tone={p.motion === 'Retrograde' ? 'amber' : 'slate'}>
                              {tr(p.motion === 'Retrograde' ? 'বক্রী' : 'সরল')}
                            </Chip>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {data.rulingPlanets && (
                  <div className="card">
                    <h4 className="card-title">{tr('বর্তমান রুলিং প্ল্যানেট')}</h4>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {data.rulingPlanets.list.map((x) => (
                        <Chip key={x.planet} tone={x.count >= 2 ? 'green' : 'slate'}>
                          {bn(x.planet)} ×{x.count}
                        </Chip>
                      ))}
                    </div>
                    <table className="min-w-full text-xs">
                      <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                        {data.rulingPlanets.roles.map((r, idx) => (
                          <tr key={idx}>
                            <td className={`py-1 pr-2 ${MUTED}`}>{tr(r.role)}</td>
                            <td className="py-1 font-semibold">{bn(r.planet)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
