import React, { useState, useRef } from 'react';
import { getJSON } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, RASHI_BN, VERDICT_TONE } from '../../utils/constants';
import { BulletList, Chip } from '../common/UiPrimitives';
import {
  HouseChips,
  KpChartSvg,
  KpCuspTable,
  KpPanelGate,
  KpPlanetTable,
  KpRulingPlanetsBlock,
  KpWinBlock,
} from './KpShared';

export default function KpHoraryTab() {
  const { life, form, kpSettings, kpHorary, setKpHorary, buildPlaceParams } = useApp();
  const { tr, bn } = useI18n();

  const [horNo, setHorNo] = useState('');
  const [topic, setTopic] = useState('');
  const [horDate, setHorDate] = useState('');
  const [horTime, setHorTime] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const subTableRef = useRef(null);

  const loadSubTable = async () => {
    if (subTableRef.current) return subTableRef.current;
    const r = await getJSON('kp/subtable', {});
    subTableRef.current = r.rows;
    return subTableRef.current;
  };

  const handleNumberChange = async (val) => {
    setHorNo(val);
    const n = parseInt(val, 10);
    if (!(n >= 1 && n <= 249)) {
      setPreview(null);
      return;
    }
    const rows = await loadSubTable();
    setPreview({ n, row: rows[n - 1] });
  };

  const runHorary = async (d) => {
    const n = parseInt(horNo, 10);
    setError('');
    if (!(n >= 1 && n <= 249)) {
      setError(tr('নম্বর ১ থেকে ২৪৯ এর মধ্যে দিন।'));
      return;
    }
    setLoading(true);
    try {
      const selectedTopic = topic || (d.meta.topics[0] && d.meta.topics[0].key) || 'marriage';
      const r = await getJSON('kp/horary', {
        ...buildPlaceParams(form),
        ...kpSettings,
        number: n,
        topic: selectedTopic,
        date: horDate,
        time: horTime && horTime.length === 5 ? `${horTime}:00` : horTime,
      });
      if (!r.success) {
        setError(tr(r.message || 'গণনা করা যায়নি'));
        return;
      }
      setKpHorary(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KpPanelGate>
      {(d) => {
        const loc = life.meta.location || {};
        const selectedTopic = topic || (d.meta.topics[0] && d.meta.topics[0].key) || '';
        const r = kpHorary;
        const tInfo = r ? d.meta.topics.find((x) => x.key === r.topic) || { good: [], bad: [] } : null;

        return (
          <div>
            <div className="card no-print mb-4">
              <h3 className="card-title">{tr('হোরারি (প্রশ্ন-কুণ্ডলী): ১ থেকে ২৪৯ নম্বরে উত্তর')}</h3>
              <p className="mb-3 text-sm leading-relaxed">
                {tr('মনে মনে প্রশ্ন ভেবে ১–২৪৯ এর মধ্যে একটি নম্বর বেছে নিন। সেই নম্বরের সাব-বিভাগ থেকে লগ্ন ঠিক হয়, গ্রহ ধরা হয় প্রশ্নের মুহূর্তের। জন্মসময় লাগে না।')}
              </p>
              <div className="grid gap-3 md:grid-cols-4">
                <div>
                  <label className="label" htmlFor="hor-no">{tr('নম্বর (১–২৪৯)')}</label>
                  <div className="flex gap-2">
                    <input
                      id="hor-no"
                      type="number"
                      min="1"
                      max="249"
                      className="input"
                      placeholder={tr('যেমন 108')}
                      value={horNo}
                      onChange={(e) => handleNumberChange(e.target.value)}
                    />
                    <button
                      type="button"
                      id="btn-hor-rand"
                      onClick={() => handleNumberChange(String(1 + Math.floor(Math.random() * 249)))}
                      className="btn-ghost shrink-0 px-3"
                      title={tr('এলোমেলো নম্বর')}
                    >
                      {tr('এলোমেলো')}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="hor-topic">{tr('প্রশ্নের বিষয়')}</label>
                  <select
                    id="hor-topic"
                    className="input"
                    value={selectedTopic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    {d.meta.topics.map((tp) => (
                      <option key={tp.key} value={tp.key}>
                        {tr(tp.label)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="hor-date">{tr('তারিখ (খালি = এখন)')}</label>
                  <input id="hor-date" type="date" className="input" value={horDate} onChange={(e) => setHorDate(e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="hor-time">{tr('সময় (খালি = এখন)')}</label>
                  <input id="hor-time" type="time" step="1" className="input" value={horTime} onChange={(e) => setHorTime(e.target.value)} />
                </div>
              </div>

              {preview && (
                <p id="hor-preview" className={`mt-2 text-xs leading-relaxed ${MUTED}`}>
                  {tr('নম্বর')} <b>{preview.n}</b>: {tr(RASHI_BN[preview.row.signIdx])} {tr('রাশি')} {preview.row.from} – {preview.row.to} ·{' '}
                  {tr('নক্ষত্র')} {bn(preview.row.nakshatra)} · {tr('নক্ষত্রপতি')} <b>{bn(preview.row.starLord)}</b> · {tr('সাব-লর্ড')}{' '}
                  <b>{bn(preview.row.subLord)}</b>
                </p>
              )}

              <p className={`mt-1 text-xs ${MUTED}`}>
                {tr('স্থান: জন্মস্থানের ফর্মে দেওয়া জায়গাই ধরা হবে')} (
                {bn([loc.name, loc.country].filter(Boolean).join(', '))})।
              </p>
              <div className="mt-3">
                <button id="btn-hor-go" type="button" onClick={() => runHorary(d)} className="btn-primary">
                  {tr('বিচার করুন')}
                </button>
              </div>
              {error && (
                <div
                  id="hor-error"
                  className="mt-2 rounded-lg border border-rose-300 bg-rose-50 p-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
            </div>

            {loading && <div className={`card text-sm ${MUTED}`}>{tr('হোরারি কুণ্ডলী গণনা চলছে…')}</div>}

            {r && !loading && (
              <div id="hor-out">
                <div className="card mb-4">
                  <h3 className="card-title">
                    {tr('হোরারি নম্বর')} {r.horary.number}: {tr(r.meta.topic)}
                  </h3>
                  <p className="text-sm leading-relaxed">
                    {tr('লগ্ন:')} {tr(RASHI_BN[r.horary.signIdx])} {tr('রাশি')} {r.horary.from} – {r.horary.to} ·{' '}
                    {tr('নক্ষত্র')} {bn(r.horary.nakshatra)} · {tr('নক্ষত্রপতি')} {bn(r.horary.starLord)} ·{' '}
                    {tr('সাব-লর্ড')} {bn(r.horary.subLord)}
                  </p>
                  <p className={`mt-1 text-xs ${MUTED}`}>
                    {tr('প্রশ্নের মুহূর্ত:')} {bn(r.meta.at)} · {r.meta.ayanamsa.label} · {r.meta.houseSystem}
                  </p>

                  <div className="mt-4 rounded-2xl border border-saffron-300 bg-saffron-50/60 p-4 dark:border-saffron-700/60 dark:bg-saffron-700/10">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold">{tr('রায়:')}</span>
                      <Chip tone={VERDICT_TONE[r.answer.promise.code] || 'slate'}>
                        {tr(r.answer.promise.verdict)}
                      </Chip>
                    </div>
                    <p className="text-sm leading-relaxed">
                      {tr(`${r.answer.promise.cusp}ম কাস্পের সাব-লর্ড`)} <b>{bn(r.answer.promise.csl)}</b> (
                      {tr('নক্ষত্রপতি')} {bn(r.answer.promise.cslStar)}) {tr('সূচিত ভাব:')}{' '}
                      <HouseChips list={r.answer.promise.signifies} good={tInfo.good} bad={tInfo.bad} />
                    </p>
                    <p className="mt-2 text-sm">
                      <Chip
                        tone={
                          r.confirmation.cslIsRulingPlanet || r.confirmation.cslStarIsRulingPlanet ? 'green' : 'amber'
                        }
                      >
                        {tr(r.confirmation.text)}
                      </Chip>
                    </p>
                  </div>

                  <div className="mt-3 rounded-xl bg-stone-50 p-3 dark:bg-slate-800/60">
                    <div className="mb-1 text-xs font-bold">{tr('বিচারের কারণ')}</div>
                    <BulletList items={r.answer.promise.reasons} />
                  </div>

                  {r.answer.note && (
                    <div className="mt-3 rounded-lg bg-amber-50 p-2 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      {tr(r.answer.note)}
                    </div>
                  )}

                  <KpWinBlock
                    title="ঘটনার সম্ভাব্য সময় (আগামী ৫ বছরে)"
                    arr={r.answer.windows.future}
                    cls="text-emerald-700 dark:text-emerald-400"
                  />
                  {r.answer.caution && (
                    <KpWinBlock
                      title={r.answer.cautionLabel}
                      arr={r.answer.caution.future}
                      cls="text-rose-700 dark:text-rose-400"
                    />
                  )}
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(340px,480px)_minmax(0,1fr)]">
                  <div className="card">
                    <h3 className="card-title">{tr('হোরারি চার্ট')}</h3>
                    <div className="mx-auto max-w-[460px]">
                      <KpChartSvg data={r} label="হোরারি কুণ্ডলী, নর্থ ইন্ডিয়ান" />
                    </div>
                  </div>
                  <KpRulingPlanetsBlock rp={r.rulingPlanets} />
                </div>

                <div className="card mt-4">
                  <h3 className="card-title">{tr('হোরারি কাস্প টেবিল')}</h3>
                  <KpCuspTable rows={r.cusps} />
                </div>

                <div className="card mt-4">
                  <h3 className="card-title">{tr('গ্রহ টেবিল (প্রশ্নের মুহূর্ত)')}</h3>
                  <KpPlanetTable rows={r.planets} />
                </div>
              </div>
            )}
          </div>
        );
      }}
    </KpPanelGate>
  );
}
