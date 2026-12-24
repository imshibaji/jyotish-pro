import React, { useState, useEffect, useCallback } from 'react';
import { getJSON } from '../../api/client';
import { MUTED } from '../../utils/constants';
import { useI18n } from '../../context/I18nContext';

export default function PlaceSearchField({
  inputId,
  value,
  onChangeValue,
  pickedPlace,
  onPickPlace,
  placeholder = 'যেমন: Bhatpara, West Bengal',
  required = false,
  externalTrigger = 0,
  disabledEnterSearch = false,
  compact = false,
}) {
  const { tr } = useI18n();
  const [msg, setMsg] = useState(null); // { type: 'info' | 'ok' | 'err', text: string }
  const [candidates, setCandidates] = useState([]);

  const runSearch = useCallback(async () => {
    const q = (value || '').trim();
    if (!q) {
      if (compact) setMsg({ type: 'info', text: tr('আগে জায়গার নাম লিখুন।') });
      return;
    }
    setMsg({ type: 'info', text: tr('খুঁজছি…') });
    setCandidates([]);
    try {
      let r = null;
      let list = [];
      let isAmbiguous = false;
      let backendFailed = false;

      // 1. Primary: Backend API (/api/place or VITE_API_BASE_URL/api/place)
      try {
        r = await getJSON('place', { city: q });
        if (r && r.success) {
          list =
            r.candidates && r.candidates.length
              ? r.candidates
              : r.location
              ? [r.location]
              : [];
          isAmbiguous = Boolean(r.ambiguous);
        } else if (r && (r.code === 'HTML_RESPONSE' || r.code === 'INVALID_JSON')) {
          backendFailed = true;
        }
      } catch {
        backendFailed = true;
        r = null;
      }

      // 2. Online Fallback #1: Open-Meteo Geocoding API (HTTPS, CORS-friendly, no key)
      if (!list.length && (backendFailed || !r || !r.success)) {
        try {
          const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`;
          const omRes = await fetch(omUrl);
          if (omRes.ok) {
            const omData = await omRes.json();
            if (Array.isArray(omData?.results) && omData.results.length > 0) {
              list = omData.results.map((item) => ({
                name: item.name || q,
                state: item.admin1 || item.admin2 || '',
                country: item.country || item.country_code || '',
                latitude: item.latitude,
                longitude: item.longitude,
                timezone: item.timezone || 'UTC',
              }));
              isAmbiguous = list.length > 1;
              r = { success: true, ambiguous: isAmbiguous, candidates: list };
            }
          }
        } catch {
          // continue to secondary fallback
        }
      }

      // 3. Online Fallback #2: OpenStreetMap Nominatim (HTTPS, CORS-friendly, no key)
      if (!list.length && (backendFailed || !r || !r.success)) {
        try {
          const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=6&addressdetails=1&q=${encodeURIComponent(q)}`;
          const nomRes = await fetch(nomUrl, { headers: { Accept: 'application/json' } });
          if (nomRes.ok) {
            const nomData = await nomRes.json();
            if (Array.isArray(nomData) && nomData.length > 0) {
              list = nomData.map((item) => {
                const addr = item.address || {};
                const country = addr.country || '';
                const tzGuess = /india/i.test(country)
                  ? 'Asia/Kolkata'
                  : /bangladesh/i.test(country)
                  ? 'Asia/Dhaka'
                  : 'UTC';
                return {
                  name: item.name || addr.city || addr.town || addr.village || q,
                  state: addr.state || addr.county || '',
                  country,
                  latitude: Number(item.lat),
                  longitude: Number(item.lon),
                  timezone: tzGuess,
                };
              });
              isAmbiguous = list.length > 1;
              r = { success: true, ambiguous: isAmbiguous, candidates: list };
            }
          }
        } catch {
          // handled gracefully below
        }
      }

      if (!r || !r.success || !list.length) {
        const errText = backendFailed
          ? tr('জায়গা খোঁজা যায়নি — ইন্টারনেট কানেকশন বা সার্ভার URL (VITE_API_BASE_URL) চেক করুন।')
          : tr((r && (r.message || r.error)) || 'জায়গা পাওয়া যায়নি।');
        setMsg({ type: 'err', text: errText });
        return;
      }
      if (!list.length) {
        setMsg({ type: 'err', text: tr('জায়গা পাওয়া যায়নি।') });
        return;
      }
      if (list.length === 1 && !isAmbiguous) {
        const c = list[0];
        const label = [c.name, c.state, c.country].filter(Boolean).join(', ');
        onPickPlace({ label, lat: c.latitude, lng: c.longitude, tz: c.timezone });
        setMsg({
          type: 'ok',
          text: `✓ ${label} · ${Number(c.latitude).toFixed(4)}, ${Number(c.longitude).toFixed(4)} · ${c.timezone}`,
        });
        return;
      }
      setMsg({
        type: 'info',
        text: tr('একাধিক জায়গা মিলেছে, সঠিকটি বেছে নিন:'),
      });
      setCandidates(list);
    } catch (e) {
      setMsg({ type: 'err', text: tr('জায়গা খোঁজা যায়নি — ইন্টারনেট কানেকশন বা সার্ভার URL চেক করুন।') });
    }
  }, [value, compact, onPickPlace, tr]);

  useEffect(() => {
    if (externalTrigger > 0) {
      runSearch();
    }
  }, [externalTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectCandidate = (c) => {
    const label = [c.name, c.state, c.country].filter(Boolean).join(', ');
    onPickPlace({ label, lat: c.latitude, lng: c.longitude, tz: c.timezone });
    setCandidates([]);
    setMsg({
      type: 'ok',
      text: `✓ ${label} · ${Number(c.latitude).toFixed(4)}, ${Number(c.longitude).toFixed(4)} · ${c.timezone}`,
    });
  };

  return (
    <div className="w-full min-w-0">
      <div className="flex min-w-0 gap-2">
        <input
          id={inputId}
          className="input min-w-0 flex-1"
          value={value}
          placeholder={tr(placeholder)}
          required={required}
          onChange={(e) => {
            onChangeValue(e.target.value);
            setMsg(null);
            setCandidates([]);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !disabledEnterSearch) {
              e.preventDefault();
              runSearch();
            }
          }}
        />
        <button
          type="button"
          onClick={runSearch}
          className={`btn-ghost shrink-0 ${compact ? 'px-2.5 text-xs' : 'px-3'}`}
          title={tr('জায়গা খুঁজুন')}
        >
          {tr('খুঁজুন')}
        </button>
      </div>
      {msg ? (
        <div
          className={`mt-1 text-xs ${
            msg.type === 'ok'
              ? 'text-emerald-700 dark:text-emerald-400'
              : msg.type === 'err'
              ? 'text-rose-700 dark:text-rose-300'
              : MUTED
          }`}
        >
          {msg.text}
        </div>
      ) : pickedPlace ? (
        <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
          {tr('✓ সংরক্ষিত স্থান ব্যবহার হবে')}
        </div>
      ) : null}
      {candidates.length > 0 && (
        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
          {candidates.map((c, idx) => {
            const label = [c.name, c.state, c.country].filter(Boolean).join(', ');
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => handleSelectCandidate(c)}
                  className="w-full rounded-lg border border-stone-200 px-3 py-2 text-left text-xs transition hover:border-saffron-500 hover:bg-saffron-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <span className="font-semibold">{label}</span>
                  <span className={`block ${MUTED}`}>
                    {Number(c.latitude).toFixed(3)}, {Number(c.longitude).toFixed(3)} · {c.timezone}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
