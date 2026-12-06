import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { MUTED } from '../../utils/constants';
import { NumeroGate } from './NumeroMainTab';

export default function NumeroNameTab() {
  const { tr, pick } = useI18n();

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
                    {tr('নাম সংখ্যাতত্ত্ব (Name Numerology):')} {nr.name}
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
                  </>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </NumeroGate>
  );
}
