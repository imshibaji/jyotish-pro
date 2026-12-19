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
      const r = await getJSON('place', { city: q });
      if (!r.success) {
        setMsg({ type: 'err', text: tr(r.message || 'জায়গা পাওয়া যায়নি।') });
        return;
      }
      const list =
        r.candidates && r.candidates.length
          ? r.candidates
          : r.location
          ? [r.location]
          : [];
      if (!list.length) {
        setMsg({ type: 'err', text: tr('জায়গা পাওয়া যায়নি।') });
        return;
      }
      if (list.length === 1 && !r.ambiguous) {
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
      setMsg({ type: 'err', text: `${tr('অনুসন্ধান করা গেল না: ')}${e.message}` });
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
