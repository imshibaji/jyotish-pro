import React, { useState } from 'react';
import { postJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { Chip } from '../common/UiPrimitives';

const RATING_TONE = { excellent: 'green', good: 'lime', average: 'amber', poor: 'red' };
const BAR_COLOR = {
  excellent: 'bg-emerald-500',
  good: 'bg-lime-500',
  average: 'bg-amber-500',
  poor: 'bg-rose-500',
};
const KIND_TITLE = {
  vehicle: 'গাড়ির নম্বর',
  phone: 'ফোন নম্বর',
  property: 'সম্পত্তির নম্বর',
};

function PercentBar({ percent, rating }) {
  return (
    <div className="mt-1 h-2 w-full rounded-full bg-stone-200 dark:bg-slate-700">
      <div className={`h-2 rounded-full ${BAR_COLOR[rating] || 'bg-stone-400'}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

function ReasonsList({ rel }) {
  const { tr } = useI18n();
  if (!rel.reasons || !rel.reasons.length) return null;
  return (
    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
      {rel.reasons.map((r, idx) => (
        <li
          key={idx}
          className={
            r.code.startsWith('enemy')
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-emerald-700 dark:text-emerald-300'
          }
        >
          {tr(r.text)}
        </li>
      ))}
    </ul>
  );
}

export default function NumeroMatchTab() {
  const { profileSnapshot, form, numeroMatchInputs, setNumeroMatchInputs } = useApp();
  const { tr } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const updateInput = (key) => (e) => {
    setNumeroMatchInputs((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const runMatch = async () => {
    const p = profileSnapshot || form;
    setError('');
    if (!p.date) {
      setError(tr('মালিকের জন্মতারিখ প্রয়োজন, বাঁ দিকের ফর্মে দিন।'));
      return;
    }
    const { biz, veh, phone, prop } = numeroMatchInputs;
    if (![biz, veh, phone, prop].some((x) => (x || '').trim())) {
      setError(tr('অন্তত একটি ব্যবসার নাম বা নম্বর দিন।'));
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const r = await postJSON('numerology/match', {
        date: p.date,
        gender: p.gender,
        name: p.name,
        businessNames: biz,
        vehicles: veh,
        phones: phone,
        properties: prop,
      });
      if (!r || !r.success) {
        setError(tr((r && r.message) || 'মিলিয়ে দেখা যায়নি।'));
        return;
      }
      setResult(r);
    } catch (e) {
      setError(`${tr('ত্রুটি:')} ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h3 className="card-title">{tr('ব্যবসা, গাড়ি, ফোন ও সম্পত্তির নম্বর মিলান')}</h3>
        <p className={`text-xs leading-relaxed ${MUTED}`}>
          {tr('মালিকের মূলাঙ্ক, ভাগ্যাঙ্ক ও নামাঙ্কের সাথে ব্যবসার নাম এবং গাড়ি, ফোন বা সম্পত্তির নম্বর কতটা মেলে তা দেখুন। মালিকের জন্মতারিখ ও নাম বাঁ দিকের ফর্ম থেকে নেওয়া হয়।')}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{tr('ব্যবসার নাম (ইংরেজি অক্ষরে; একাধিক হলে নতুন লাইনে লিখুন)')}</span>
            <textarea
              id="nm-biz"
              rows={2}
              className="input"
              placeholder={tr('যেমন: Shibaji Infotech')}
              value={numeroMatchInputs.biz}
              onChange={updateInput('biz')}
            />
          </label>
          <label className="block">
            <span className="label">{tr('গাড়ির নম্বর')}</span>
            <textarea
              id="nm-veh"
              rows={2}
              className="input"
              placeholder={tr('যেমন: WB 02 AB 1234')}
              value={numeroMatchInputs.veh}
              onChange={updateInput('veh')}
            />
          </label>
          <label className="block">
            <span className="label">{tr('ফোন নম্বর')}</span>
            <textarea
              id="nm-phone"
              rows={2}
              className="input"
              placeholder={tr('যেমন: 9830012345')}
              value={numeroMatchInputs.phone}
              onChange={updateInput('phone')}
            />
          </label>
          <label className="block">
            <span className="label">{tr('জমি, বাড়ি বা ফ্ল্যাটের নম্বর')}</span>
            <textarea
              id="nm-prop"
              rows={2}
              className="input"
              placeholder={tr('যেমন: Flat 12B')}
              value={numeroMatchInputs.prop}
              onChange={updateInput('prop')}
            />
          </label>
        </div>
        <div>
          <button id="btn-nm-go" type="button" onClick={runMatch} disabled={loading} className="btn-primary">
            {tr('মিলিয়ে দেখুন')}
          </button>
        </div>
      </div>

      {loading && <div className={`card text-sm ${MUTED}`}>{tr('মিলিয়ে দেখা হচ্ছে…')}</div>}
      {error && <div className="card text-sm text-rose-600">{error}</div>}

      {result && !loading && (
        <div className="space-y-4">
          <div className="card">
            <h3 className="card-title">
              {tr('মালিকের সংখ্যা:')} {result.owner.name || ''}
            </h3>
            <div className="grid gap-2 text-center sm:grid-cols-3">
              <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                <div className={`text-xs ${MUTED}`}>{tr('মূলাঙ্ক')}</div>
                <div className="text-xl font-extrabold text-saffron-600 dark:text-saffron-400">
                  {result.owner.mulank}
                </div>
                <div className="text-xs">{tr(result.owner.mulankPlanet)}</div>
              </div>
              <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                <div className={`text-xs ${MUTED}`}>{tr('ভাগ্যাঙ্ক')}</div>
                <div className="text-xl font-extrabold text-saffron-600 dark:text-saffron-400">
                  {result.owner.bhagyank}
                </div>
                <div className="text-xs">{tr(result.owner.bhagyankPlanet)}</div>
              </div>
              <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                <div className={`text-xs ${MUTED}`}>{tr('নামাঙ্ক')}</div>
                <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {result.owner.nameNumber || '—'}
                </div>
              </div>
            </div>
            <p className="mt-2 text-xs">
              <strong>{tr('শুভ মূল সংখ্যা:')}</strong> {result.owner.luckyRoots.join(', ') || '—'} ·{' '}
              <strong>{tr('এড়ানো ভালো সংখ্যা:')}</strong> {result.owner.avoidRoots.join(', ') || '—'}
            </p>
          </div>

          {result.business.length > 0 && (
            <div className="card space-y-3">
              <h3 className="card-title">{tr('ব্যবসার নাম বিচার')}</h3>
              {result.business.map((b, idx) => (
                <div key={idx} className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold">{b.input}</h4>
                    <Chip tone={RATING_TONE[b.relation.rating] || 'slate'}>{tr(b.relation.ratingLabel)}</Chip>
                  </div>
                  <div className="mt-2 grid gap-2 text-center sm:grid-cols-4">
                    <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                      <div className={`text-xs ${MUTED}`}>{tr('ক্যালডিয়ান যোগফল')}</div>
                      <div className="text-lg font-extrabold text-saffron-600 dark:text-saffron-400">
                        {b.chaldean.sum}
                      </div>
                    </div>
                    <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                      <div className={`text-xs ${MUTED}`}>{tr('ক্যালডিয়ান মূল সংখ্যা')}</div>
                      <div className="text-lg font-extrabold text-saffron-600 dark:text-saffron-400">
                        {b.chaldean.root} <span className={`text-xs font-normal ${MUTED}`}>{tr(b.chaldean.info.planet)}</span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                      <div className={`text-xs ${MUTED}`}>{tr('পিথাগোরিয়ান মূল সংখ্যা')}</div>
                      <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                        {b.pythagorean.root} <span className={`text-xs font-normal ${MUTED}`}>({b.pythagorean.sum})</span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                      <div className={`text-xs ${MUTED}`}>{tr('মিলের হার')}</div>
                      <div className="text-lg font-extrabold">{b.relation.percent}%</div>
                      <PercentBar percent={b.relation.percent} rating={b.relation.rating} />
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{tr(b.verdict)}</p>
                  <ReasonsList rel={b.relation} />
                  <p className="mt-2 text-xs">
                    <strong>{tr('ব্যবসার ধরন যা এই সংখ্যার সাথে মানায়:')}</strong> {tr(b.suitedBusiness)}
                  </p>
                  {b.suggestedTotals && b.suggestedTotals.length > 0 && (
                    <p className="mt-1 text-xs">
                      <strong>{tr('নামের বানানের যোগফল এই সংখ্যাগুলোর কোনোটি হলে আরও ভালো:')}</strong>{' '}
                      {b.suggestedTotals.join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {result.items.length > 0 && (
            <div className="card space-y-3">
              <h3 className="card-title">{tr('গাড়ি, ফোন ও সম্পত্তির নম্বর বিচার')}</h3>
              {result.items.map((it, idx) => {
                const dom = it.dominantDigit ? `${it.dominantDigit.digit} (${it.dominantDigit.times}x)` : '—';
                return (
                  <div key={idx} className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold">
                        <span className={`font-normal ${MUTED}`}>{tr(KIND_TITLE[it.kind])}:</span> {it.input}
                      </h4>
                      <Chip tone={RATING_TONE[it.relation.rating] || 'slate'}>{tr(it.relation.ratingLabel)}</Chip>
                    </div>
                    <div className="mt-2 grid gap-2 text-center sm:grid-cols-5">
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                        <div className={`text-xs ${MUTED}`}>{tr('যোগফল')}</div>
                        <div className="text-lg font-extrabold text-saffron-600 dark:text-saffron-400">{it.total}</div>
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                        <div className={`text-xs ${MUTED}`}>{tr('মূল সংখ্যা')}</div>
                        <div className="text-lg font-extrabold text-saffron-600 dark:text-saffron-400">
                          {it.root} <span className={`text-xs font-normal ${MUTED}`}>{tr(it.info.planet)}</span>
                        </div>
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                        <div className={`text-xs ${MUTED}`}>{tr('শেষ অঙ্ক')}</div>
                        <div className="text-lg font-extrabold">{it.lastDigit == null ? '—' : it.lastDigit}</div>
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                        <div className={`text-xs ${MUTED}`}>{tr('বেশি আসা অঙ্ক')}</div>
                        <div className="text-lg font-extrabold">{dom}</div>
                      </div>
                      <div className="rounded-lg bg-stone-50 p-2 dark:bg-slate-800/60">
                        <div className={`text-xs ${MUTED}`}>{tr('মিলের হার')}</div>
                        <div className="text-lg font-extrabold">{it.relation.percent}%</div>
                        <PercentBar percent={it.relation.percent} rating={it.relation.rating} />
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed">{tr(it.verdict)}</p>
                    <ReasonsList rel={it.relation} />
                    <p className={`mt-1 text-xs ${MUTED}`}>
                      {tr('প্রতিকূল অঙ্কের হার:')} {it.hostileDigitShare}%
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <p className={`text-xs ${MUTED}`}>{tr(result.note)}</p>
        </div>
      )}
    </div>
  );
}
