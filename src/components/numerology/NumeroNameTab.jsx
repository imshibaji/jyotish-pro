import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { MUTED } from '../../utils/constants';
import { NumeroGate } from './NumeroMainTab';

function NameNumberDetailCard({ title, subtitle, number, sum, formula, info, accentCls }) {
  const { tr } = useI18n();
  if (!number || !info) return null;

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-200 pb-2.5 dark:border-slate-700">
        <div>
          <h4 className="text-base font-bold text-stone-900 dark:text-white">{tr(title)}</h4>
          <p className={`text-xs ${MUTED}`}>{tr(subtitle)}</p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-extrabold ${accentCls || 'text-saffron-600 dark:text-saffron-400'}`}>
            {number}
            {sum ? <span className={`ml-1 text-xs font-normal ${MUTED}`}>({tr('মোট')} {sum})</span> : null}
          </div>
          <div className="text-xs font-semibold text-stone-700 dark:text-slate-300">
            {tr('গ্রহ:')} {tr(info.planet)}
          </div>
        </div>
      </div>

      {formula && (
        <div className="rounded-xl border border-saffron-200 bg-saffron-50/40 px-3 py-2 text-xs dark:border-saffron-800/50 dark:bg-saffron-950/20">
          <div className="mb-0.5 font-bold text-saffron-800 dark:text-saffron-300">
            {tr('কেন ও কীভাবে এই সংখ্যাটি এসেছে:')}
          </div>
          <div className="font-mono text-[11px] leading-relaxed text-stone-800 dark:text-slate-200">
            {formula}
          </div>
        </div>
      )}

      <div className="grid gap-2 text-xs leading-relaxed sm:grid-cols-2">
        <div className="rounded-lg bg-stone-50 p-2.5 dark:bg-slate-800/50">
          <span className="font-bold text-stone-800 dark:text-white">{tr('মূল গুণাগুণ ও স্বভাব:')}</span>{' '}
          {tr(info.trait)}
        </div>
        <div className="rounded-lg bg-stone-50 p-2.5 dark:bg-slate-800/50">
          <span className="font-bold text-stone-800 dark:text-white">{tr('কর্ম ও পেশা:')}</span>{' '}
          {tr(info.career)}
        </div>
        <div className="rounded-lg bg-stone-50 p-2.5 dark:bg-slate-800/50">
          <span className="font-bold text-stone-800 dark:text-white">{tr('স্বাস্থ্য:')}</span>{' '}
          {tr(info.health)}
        </div>
        <div className="rounded-lg bg-stone-50 p-2.5 dark:bg-slate-800/50">
          <span className="font-bold text-stone-800 dark:text-white">{tr('সম্পর্ক ও প্রেম:')}</span>{' '}
          {tr(info.love)}
        </div>
      </div>

      {(info.good || info.moderate || info.bad) && (
        <div className="grid gap-2 text-xs leading-relaxed sm:grid-cols-3">
          {info.good && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 dark:border-emerald-800/50 dark:bg-emerald-950/25">
              <div className="mb-0.5 font-bold text-emerald-800 dark:text-emerald-300">{tr('ভালো গুণাগুণ')}</div>
              <div className="text-emerald-900 dark:text-emerald-100">{tr(info.good)}</div>
            </div>
          )}
          {info.moderate && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 dark:border-amber-800/50 dark:bg-amber-950/25">
              <div className="mb-0.5 font-bold text-amber-800 dark:text-amber-300">{tr('মাঝারি দিক')}</div>
              <div className="text-amber-900 dark:text-amber-100">{tr(info.moderate)}</div>
            </div>
          )}
          {info.bad && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-2.5 dark:border-rose-800/50 dark:bg-rose-950/25">
              <div className="mb-0.5 font-bold text-rose-800 dark:text-rose-300">{tr('সতর্কতা / দুর্বলতা')}</div>
              <div className="text-rose-900 dark:text-rose-100">{tr(info.bad)}</div>
            </div>
          )}
        </div>
      )}

      <div className={`flex flex-wrap gap-x-4 gap-y-1 text-xs ${MUTED}`}>
        <span><b>{tr('শুভ রং:')}</b> {tr(info.color)}</span>
        <span><b>{tr('শুভ বার:')}</b> {tr(info.day)}</span>
        <span><b>{tr('রত্ন:')}</b> {tr(info.gem)}</span>
      </div>
    </div>
  );
}

export default function NumeroNameTab() {
  const { tr, pick } = useI18n();
  const { maskName } = useApp();

  return (
    <NumeroGate>
      {(N) => {
        const nr = N.nameReport;
        if (!nr) {
          return (
            <div className="card text-sm">
              {tr('নাম সংখ্যাতত্ত্ব দেখার জন্য বাঁ দিকের ফর্মে ইংরেজি অক্ষরে নাম লিখে "গণনা করুন" চাপুন (যেমন: Shibaji)।')}
            </div>
          );
        }

        const chOk = nr.compatibleWithMulank;
        const C = nr.chaldean.info;
        const M = N.mulankInfo;

        return (
          <div className="space-y-4">
            <div className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="card-title mb-0!">
                    {tr('নাম সংখ্যাতত্ত্ব (Name Numerology):')} {maskName(nr.name)}
                  </h3>
                  <p className={`text-xs ${MUTED}`}>
                    {tr('ক্যালডিয়ান (Chaldean) ও পিথাগোরিয়ান (Pythagorean) পদ্ধতি')}
                  </p>
                </div>
                <span
                  className={`badge ${
                    chOk
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                  }`}
                >
                  {tr(chOk ? 'নামের সাথে মূলাঙ্কের শুভ মিল' : 'নামের কম্পন সাধারণ / পরিবর্তনযোগ্য')}
                </span>
              </div>

              <div className="grid gap-3 text-center sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className={`text-xs ${MUTED}`}>{tr('ক্যালডিয়ান নাম সংখ্যা')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">
                    {nr.chaldean.number}{' '}
                    <span className={`text-xs font-normal ${MUTED}`}>
                      ({tr('মোট')} {nr.chaldean.sum})
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className={`text-xs ${MUTED}`}>{tr('পিথাগোরিয়ান এক্সপ্রেশন')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-saffron-600 dark:text-saffron-400">
                    {nr.pythagorean.number}{' '}
                    <span className={`text-xs font-normal ${MUTED}`}>
                      ({tr('মোট')} {nr.pythagorean.sum})
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className={`text-xs ${MUTED}`}>{tr('সোল আর্জ (আত্মার ইচ্ছা)')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {nr.soulNumber || '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-stone-200 p-3 dark:border-slate-700">
                  <div className={`text-xs ${MUTED}`}>{tr('পার্সোনালিটি সংখ্যা')}</div>
                  <div className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {nr.personalityNumber || '—'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 p-3 text-xs leading-relaxed dark:bg-slate-800/60">
                {pick(
                  <>
                    <strong>নামের প্রভাব ও পূর্বাভাস ({tr(C.planet)}):</strong> আপনার নামের ক্যালডিয়ান সংখ্যা{' '}
                    <strong>{nr.chaldean.number}</strong>। এর প্রভাবে {tr(C.trait)} ফুটে ওঠে। মূলাঙ্ক ({N.mulank})-এর সাথে মিত্র সংখ্যাগুলো হলো:{' '}
                    <strong>{M.friends.join(', ')}</strong>।
                  </>,
                  <>
                    <strong>Influence &amp; forecast of the name ({tr(C.planet)}):</strong> the Chaldean number of your name is{' '}
                    <strong>{nr.chaldean.number}</strong>. Its influence brings out: {tr(C.trait)}. Numbers friendly to your Root number ({N.mulank}) are:{' '}
                    <strong>{M.friends.join(', ')}</strong>.
                  </>,
                  <>
                    <strong>नाम का प्रभाव और पूर्वानुमान ({tr(C.planet)}):</strong> आपके नाम का कैल्डियन अंक{' '}
                    <strong>{nr.chaldean.number}</strong> है। इसके प्रभाव से {tr(C.trait)} उभरता है। आपके मूलांक ({N.mulank}) के मित्र अंक हैं:{' '}
                    <strong>{M.friends.join(', ')}</strong>।
                  </>
                )}
              </div>
            </div>

            <NameNumberDetailCard
              title="ক্যালডিয়ান নাম সংখ্যা (Chaldean Name Number)"
              subtitle="নামের প্রতিটি ইংরেজি অক্ষরের ক্যালডিয়ান কম্পন মান যোগ করে প্রাপ্ত মূল নাম সংখ্যা"
              number={nr.chaldean.number}
              sum={nr.chaldean.sum}
              formula={nr.chaldean.formula}
              info={nr.chaldean.info}
              accentCls="text-saffron-600 dark:text-saffron-400"
            />

            <NameNumberDetailCard
              title="পিথাগোরিয়ান এক্সপ্রেশন সংখ্যা (Expression Number)"
              subtitle="নামের সব অক্ষরের পিথাগোরিয়ান মান (১–৯) যোগ করে প্রাপ্ত কর্মদক্ষতা ও প্রতিভার সংখ্যা"
              number={nr.pythagorean.number}
              sum={nr.pythagorean.sum}
              formula={nr.pythagorean.formula}
              info={nr.pythagorean.info}
              accentCls="text-saffron-600 dark:text-saffron-400"
            />

            {nr.soulInfo && (
              <NameNumberDetailCard
                title="সোল আর্জ / আত্মার ইচ্ছা সংখ্যা (Soul Urge Number)"
                subtitle="নামের স্বরবর্ণগুলো (Vowels: A, E, I, O, U) যোগ করে প্রাপ্ত অন্তরের প্রকৃত ইচ্ছা"
                number={nr.soulNumber}
                sum={nr.soulSum}
                formula={nr.soulFormula}
                info={nr.soulInfo}
                accentCls="text-indigo-600 dark:text-indigo-400"
              />
            )}

            {nr.personalityInfo && (
              <NameNumberDetailCard
                title="পার্সোনালিটি সংখ্যা (Personality Number)"
                subtitle="নামের ব্যঞ্জনবর্ণগুলো (Consonants) যোগ করে প্রাপ্ত বাহ্যিক ব্যক্তিত্ব ও প্রথম ছাপ"
                number={nr.personalityNumber}
                sum={nr.personalitySum}
                formula={nr.personalityFormula}
                info={nr.personalityInfo}
                accentCls="text-emerald-600 dark:text-emerald-400"
              />
            )}
          </div>
        );
      }}
    </NumeroGate>
  );
}
