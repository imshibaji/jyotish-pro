import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';

export default function PrintHeader() {
  const { life, kp, profileSnapshot, printMode, maskName } = useApp();
  const { tr, bn } = useI18n();

  if (!life) return <div id="print-header" className="print-header card" />;

  const p = profileSnapshot || {};
  const m = life.meta;
  const loc = m.location || {};
  const kpMeta = kp && kp.meta;
  const mode = printMode || 'classic';

  return (
    <div id="print-header" className="print-header card">
      <h2 className="text-xl font-bold">
        {maskName(p.name, tr('জাতক'))} —{' '}
        {mode === 'kp' ? tr('KP (কৃষ্ণমূর্তি পদ্ধতি) প্রতিবেদন') : tr('বৈদিক কুণ্ডলী প্রতিবেদন')}
      </h2>
      <p className="mt-1 text-sm">
        {tr('জন্ম:')} {m.birthLocal} · {tr('স্থান:')}{' '}
        {bn([loc.name, loc.state, loc.country].filter(Boolean).join(', '))} (
        {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}) · {loc.timezone}
      </p>
      {mode === 'kp' && kpMeta ? (
        <p className="text-sm">
          {tr('অয়নাংশ:')} {kpMeta.ayanamsa.label} ({kpMeta.ayanamsa.value}°) · {tr('রাহু-কেতু:')}{' '}
          {kpMeta.node === 'true' ? tr('True') : tr('Mean')} · {tr('ভাব পদ্ধতি:')} {kpMeta.houseSystem}
        </p>
      ) : (
        <p className="text-sm">
          {tr('অয়নাংশ: লাহিড়ী')} ({m.ayanamshaUsed}°)
        </p>
      )}
      <p className="text-xs text-stone-500">
        {tr('প্রস্তুতের তারিখ:')} {bn(life.transits.asOf)}
      </p>
    </div>
  );
}
