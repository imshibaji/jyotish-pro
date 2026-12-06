// =====================================================================
//  test/e2e/tier4.js — Tier 4 Real-World Electron Application Scenarios
//  Full end-to-end workflows across EN / BN / HI, charts, KP, Match, Numero, PDF.
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

const fs = require('fs');
const path = require('path');

const LANGS = ['en', 'bn', 'hi', 'en'];

const BN_AUTONYM = '\u09AC\u09BE\u0982\u09B2\u09BE';
const HI_AUTONYM = '\u0939\u093F\u0928\u094D\u0926\u0940';

const BN_LAGNA_ABBR = '\u09B2';
const HI_LAGNA_ABBR = '\u0932';
const BN_RETRO_BADGE = '(\u09AC)';
const HI_RETRO_BADGE = '(\u0935)';

const KOLKATA_ALLOW = ['Kolkata', 'West', 'Bengal', 'India', 'Asia/Kolkata', 'Asia'];
const MATCH_ALLOW = ['Rahul', 'Priya', 'Mumbai', 'Maharashtra', 'New', 'Delhi', 'India', 'Asia/Kolkata', 'Asia', 'Kolkata', 'West', 'Bengal'];
const NUMERO_ALLOW = ['Shibaji', ...KOLKATA_ALLOW];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForEval(app, fn, args = [], opts = {}) {
  const timeoutMs = opts.timeoutMs || 15000;
  const intervalMs = opts.intervalMs || 100;
  const message = opts.message || 'condition';
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const val = await app.eval(fn, ...args);
      if (val) return val;
    } catch (err) {
      lastErr = err;
    }
    await sleep(intervalMs);
  }
  const extra = lastErr ? ` (last error: ${lastErr.message})` : '';
  throw new Error(`waitForEval timed out after ${timeoutMs}ms waiting for: ${message}${extra}`);
}

function validateScriptForLang(helpers, text, lang, ctx, allow = []) {
  const str = String(text || '');
  helpers.assert(str.trim().length > 0, `${ctx}: expected non-empty text`);
  if (lang === 'en') {
    helpers.assertNoBengali(str, ctx);
    helpers.assert(!helpers.DEVANAGARI_RE.test(str), `${ctx}: unexpected Devanagari in English output`);
  } else if (lang === 'bn') {
    helpers.assertHasBengali(str, ctx);
    helpers.assert(!helpers.DEVANAGARI_RE.test(str), `${ctx}: unexpected Devanagari in Bengali output`);
  } else if (lang === 'hi') {
    helpers.assertNoLeftoverEnglishInHindi(str, ctx, { allow });
  } else {
    throw new Error(`${ctx}: unsupported lang ${lang}`);
  }
}

async function switchLangAndWait(app, lang, readySelector = null, ctx = '') {
  await app.select('#lang-select', lang);
  await waitForEval(
    app,
    (targetLang) => {
      const sel = document.querySelector('#lang-select');
      return document.documentElement.lang === targetLang && sel && sel.value === targetLang;
    },
    [lang],
    { timeoutMs: 10000, message: `${ctx} document.documentElement.lang=${lang}` }
  );
  if (readySelector) {
    try {
      await waitForEval(
        app,
        (sel, targetLang) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const txt = (el.textContent || '').trim();
          if (!txt) return false;
          const hasBn = /[\u0980-\u09FF]/.test(txt);
          const hasHi = /[\u0900-\u097F]/.test(txt);
          if (targetLang === 'bn') return hasBn && !hasHi;
          if (targetLang === 'hi') return hasHi && !hasBn;
          return !hasBn && !hasHi;
        },
        [readySelector, lang],
        { timeoutMs: 6000, message: `${ctx} ${readySelector} script=${lang}` }
      );
    } catch {
      // Allow subsequent validateScriptForLang() to report exact offending text snippet
    }
  }
  await sleep(150);
}

async function fillAndComputeHoroscope(app, opts = {}) {
  const {
    name = '',
    gender = 'male',
    date = '1995-03-14',
    time = '06:30:00',
    place = 'Kolkata',
    status = '',
    marriageDate = '',
    kpAyanamsa = '',
    kpNode = '',
  } = opts;

  if (name) await app.fill('#name', name);
  if (gender !== undefined) await app.select('#gender', gender);
  await app.fill('#date', date);
  await app.fill('#time', time);
  await app.fill('#place', place);
  if (status) await app.select('#status', status);
  if (marriageDate) await app.fill('#marriageDate', marriageDate);
  if (kpAyanamsa) await app.select('#kp-ayanamsa', kpAyanamsa);
  if (kpNode) await app.select('#kp-node', kpNode);

  await app.click('#btn-go');
  await waitForEval(
    app,
    () => {
      const res = document.querySelector('#results');
      return Boolean(res && !res.classList.contains('hidden') && document.querySelector('#chart-box svg'));
    },
    [],
    { timeoutMs: 20000, message: '#results visible with chart SVG' }
  );
}

function getTests() {
  return [
    {
      id: 'T4-01',
      tier: 4,
      feature: 'EF1',
      title: 'Scenario 1: Fresh Launch -> Default English -> Full Birth Chart & All Classic Tabs Exploration',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();

          // 1. Default English launch & ordered language selector
          const launchState = await app.eval(() => ({
            htmlLang: document.documentElement.lang,
            selectedLang: document.querySelector('#lang-select')?.value,
            options: Array.from(document.querySelectorAll('#lang-select option')).map((o) => ({
              value: o.value,
              text: o.textContent.trim(),
            })),
            emptyVisible: !document.querySelector('#empty')?.classList.contains('hidden'),
            chromeText: [
              document.title,
              ...Array.from(document.querySelectorAll('[data-i18n]')).map((e) => e.textContent.trim()),
              document.querySelector('#empty')?.textContent || '',
            ].join('\n'),
          }));
          helpers.assertEqual(launchState.htmlLang, 'en', 'T4-01 default <html lang>');
          helpers.assertEqual(launchState.selectedLang, 'en', 'T4-01 default #lang-select value');
          helpers.assertDeepEqual(
            launchState.options,
            [
              { value: 'en', text: 'English' },
              { value: 'bn', text: BN_AUTONYM },
              { value: 'hi', text: HI_AUTONYM },
            ],
            'T4-01 #lang-select options order'
          );
          helpers.assert(launchState.emptyVisible, 'T4-01 #empty state visible on fresh launch');
          validateScriptForLang(helpers, launchState.chromeText, 'en', 'T4-01 initial chrome', KOLKATA_ALLOW);

          // 2. Compute Kolkata Horoscope
          await fillAndComputeHoroscope(app, {
            gender: 'male',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
          });

          // 3. Explore all 10 Classic tabs in English
          const classicTabs = [
            'chart', 'varga', 'vedic-extra', 'ashtakavarga',
            'houses', 'planets', 'dasha', 'transit', 'predict', 'ask',
          ];
          for (const tabId of classicTabs) {
            await app.click(`#tabs button[data-tab="${tabId}"]`);
            await waitForEval(
              app,
              (tid) => {
                const p = document.getElementById(`panel-${tid}`);
                return Boolean(p && !p.classList.contains('hidden') && (p.textContent || '').trim().length > 0);
              },
              [tabId],
              { timeoutMs: 10000, message: `T4-01 #panel-${tabId} visible` }
            );

            if (tabId === 'varga') {
              for (const v of ['D9', 'D10']) {
                await app.click(`[data-varga="${v}"]`);
                await waitForEval(
                  app,
                  (vid) => Boolean(document.querySelector(`[data-varga="${vid}"]`)?.classList.contains('tab-active')),
                  [v],
                  { message: `T4-01 varga ${v} active` }
                );
              }
            } else if (tabId === 'vedic-extra') {
              const svgCnt = await app.count('#panel-vedic-extra svg');
              helpers.assert(svgCnt >= 2, `T4-01 expected >=2 SVGs in vedic-extra (Moon & Chalit), got ${svgCnt}`);
            } else if (tabId === 'ashtakavarga') {
              const tblCnt = await app.count('#panel-ashtakavarga table');
              helpers.assert(tblCnt >= 3, `T4-01 expected >=3 tables in ashtakavarga (Shadbala/Ashtakavarga/Maitri), got ${tblCnt}`);
            } else if (tabId === 'houses') {
              const cardCnt = await app.count('#panel-houses article.card');
              helpers.assertEqual(cardCnt, 12, 'T4-01 12 house cards');
            } else if (tabId === 'planets') {
              const pCnt = await app.count('#panel-planets article.card');
              helpers.assertEqual(pCnt, 9, 'T4-01 9 planet cards');
            } else if (tabId === 'dasha') {
              await app.click('#panel-dasha [data-drill]');
              await waitForEval(
                app,
                () => document.querySelectorAll('#panel-dasha [data-loaded="1"]').length >= 1,
                [],
                { timeoutMs: 15000, message: 'T4-01 dasha drill loaded' }
              );
            } else if (tabId === 'ask') {
              await app.fill('#ask-q', 'How is my career and marriage?');
              await app.click('#btn-ask');
              await waitForEval(
                app,
                () => document.querySelectorAll('#ask-out details').length >= 1,
                [],
                { timeoutMs: 15000, message: 'T4-01 ask response rendered' }
              );
            }

            const panelText = await app.text(`#panel-${tabId}`);
            validateScriptForLang(helpers, panelText, 'en', `T4-01 #panel-${tabId}`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T4-01');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T4-02',
      tier: 4,
      feature: 'EF12',
      title: 'Scenario 2: Full Live In-Place Language Tour (EN -> BN -> HI -> EN) across Transit, Dasha Drill & Ask Q&A',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, {
            gender: 'male',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
          });

          // 1. Activate Transit chart mode on Chart tab
          await app.click('[data-chart="transit"]');
          await waitForEval(
            app,
            () => Boolean(document.querySelector('[data-chart="transit"]')?.classList.contains('tab-active')),
            [],
            { message: 'T4-02 transit chart mode active' }
          );

          // 2. Open Dasha drill-down down to Sookshma
          await app.click('#tabs button[data-tab="dasha"]');
          await waitForEval(app, () => Boolean(document.querySelector('#panel-dasha [data-drill]')), [], {
            message: 'T4-02 dasha tab ready',
          });
          await app.click('#panel-dasha [data-drill]');
          await waitForEval(
            app,
            () => Boolean(document.querySelector('#panel-dasha [data-drill][data-level="sookshma"]')),
            [],
            { timeoutMs: 15000, message: 'T4-02 pratyantar drill loaded' }
          );
          await app.click('#panel-dasha [data-drill][data-level="sookshma"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-dasha [data-loaded="1"]').length >= 2,
            [],
            { timeoutMs: 15000, message: 'T4-02 sookshma drill loaded' }
          );

          // 3. Submit Classic Ask Q&A
          await app.click('#tabs button[data-tab="ask"]');
          const q = 'When will marriage happen and foreign work?';
          await app.fill('#ask-q', q);
          await app.click('#btn-ask');
          await waitForEval(app, () => document.querySelectorAll('#ask-out details').length >= 1, [], {
            timeoutMs: 15000,
            message: 'T4-02 #ask-out rendered',
          });

          // 4. Full Live Language Tour EN -> BN -> HI -> EN while staying on active results
          const expectedMarks = {
            en: { lagna: 'As', retro: '(R)' },
            bn: { lagna: BN_LAGNA_ABBR, retro: BN_RETRO_BADGE },
            hi: { lagna: HI_LAGNA_ABBR, retro: HI_RETRO_BADGE },
          };

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#ask-out', `T4-02 ${lang}`);
            }
            try {
              await waitForEval(
                app,
                (targetLang) => {
                  const check = (sel) => {
                    const t = (document.querySelector(sel)?.textContent || '').trim();
                    if (!t) return false;
                    const bn = /[\u0980-\u09FF]/.test(t);
                    const hi = /[\u0900-\u097F]/.test(t);
                    if (targetLang === 'bn') return bn && !hi;
                    if (targetLang === 'hi') return hi && !bn;
                    return !bn && !hi;
                  };
                  return check('#panel-chart') && check('#panel-dasha') && check('#ask-out');
                },
                [lang],
                { timeoutMs: 6000, message: `T4-02 all active panels in ${lang}` }
              );
            } catch {
              // Fall through to validateScriptForLang() for exact mismatch details
            }
            const snap = await app.eval(() => ({
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              transitActive: Boolean(document.querySelector('[data-chart="transit"]')?.classList.contains('tab-active')),
              chartText: document.querySelector('#panel-chart')?.textContent || '',
              chartSvgText: Array.from(document.querySelectorAll('#chart-box svg text tspan')).map((t) => t.textContent).join(' '),
              chartCaption: document.querySelector('#chart-caption')?.textContent || '',
              dashaOpenDrills: document.querySelectorAll('#panel-dasha [data-loaded="1"]:not(.hidden)').length,
              dashaText: document.querySelector('#panel-dasha')?.textContent || '',
              askQVal: document.querySelector('#ask-q')?.value || '',
              askOutText: document.querySelector('#ask-out')?.textContent || '',
            }));

            helpers.assertEqual(snap.activeTab, 'ask', `T4-02 activeTab preserved in ${lang}`);
            helpers.assert(snap.transitActive, `T4-02 transit chartMode preserved in ${lang}`);
            helpers.assert(snap.dashaOpenDrills >= 2, `T4-02 open dasha drill-downs preserved in ${lang}`);
            helpers.assertEqual(snap.askQVal, q, `T4-02 #ask-q preserved in ${lang}`);
            helpers.assertIncludes(snap.chartSvgText, expectedMarks[lang].lagna, `T4-02 SVG Lagna in ${lang}`);

            validateScriptForLang(helpers, snap.chartCaption, lang, `T4-02 #chart-caption (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, snap.chartText, lang, `T4-02 #panel-chart (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, snap.dashaText, lang, `T4-02 #panel-dasha (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, snap.askOutText, lang, `T4-02 #ask-out (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T4-02');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T4-03',
      tier: 4,
      feature: 'EF8',
      title: 'Scenario 3: Full KP Astrology (kpnew/true) & KP Horary #108 Session + Live EN/BN/HI Switching',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, {
            gender: 'male',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
            kpAyanamsa: 'kpnew',
            kpNode: 'true',
          });

          // 1. Switch to KP mode & verify kp-chart (12 cusps, 9 planets)
          await app.click('#mode-tabs [data-mode="kp"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-kp-chart table').length >= 2 &&
              document.querySelectorAll('#panel-kp-chart svg').length === 1,
            [],
            { timeoutMs: 20000, message: 'T4-03 KP chart loaded' }
          );
          const kpChartCounts = await app.eval(() => {
            const tables = document.querySelectorAll('#panel-kp-chart table');
            return {
              cusps: tables[0]?.querySelectorAll('tbody tr').length || 0,
              planets: tables[1]?.querySelectorAll('tbody tr').length || 0,
            };
          });
          helpers.assertEqual(kpChartCounts.cusps, 12, 'T4-03 KP chart 12 cusps');
          helpers.assertEqual(kpChartCounts.planets, 9, 'T4-03 KP chart 9 planets');

          // 2. Verify kp-sig (4 tables: houses, planets, CSLs, promise)
          await app.click('#tabs button[data-tab="kp-sig"]');
          await waitForEval(app, () => document.querySelectorAll('#panel-kp-sig table').length >= 4, [], {
            message: 'T4-03 kp-sig 4 tables',
          });

          // 3. Verify kp-predict + Ruling Planets + #kp-q/#btn-kp-ask
          await app.click('#tabs button[data-tab="kp-predict"]');
          await waitForEval(app, () => document.querySelectorAll('#kp-topics details').length >= 1, [], {
            message: 'T4-03 kp-predict topics loaded',
          });
          const kpQ = 'When will marriage happen?';
          await app.fill('#kp-q', kpQ);
          await app.click('#btn-kp-ask');
          await waitForEval(app, () => (document.querySelector('#kp-ask-out')?.textContent || '').trim().length > 20, [], {
            timeoutMs: 15000,
            message: 'T4-03 #kp-ask-out populated',
          });

          // 4. Verify kp-dasha drill-down
          await app.click('#tabs button[data-tab="kp-dasha"]');
          await app.click('#panel-kp-dasha [data-kpdrill]');
          await waitForEval(app, () => document.querySelectorAll('#panel-kp-dasha [data-loaded="1"]').length >= 1, [], {
            timeoutMs: 15000,
            message: 'T4-03 kp-dasha drill loaded',
          });

          // 5. Verify kp-horary #108
          await app.click('#tabs button[data-tab="kp-horary"]');
          await app.fill('#hor-no', '108');
          await waitForEval(app, () => (document.querySelector('#hor-preview')?.textContent || '').trim().length > 0, [], {
            timeoutMs: 10000,
            message: 'T4-03 #hor-preview loaded',
          });
          await app.select('#hor-topic', 'marriage');
          await app.click('#btn-hor-go');
          await waitForEval(
            app,
            () => document.querySelectorAll('#hor-out svg').length === 1 &&
              document.querySelectorAll('#hor-out table').length >= 2,
            [],
            { timeoutMs: 15000, message: 'T4-03 #hor-out SVG and tables rendered' }
          );

          // 6. Live EN -> BN -> HI -> EN across full KP & Horary session
          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#hor-out', `T4-03 ${lang}`);
            }
            try {
              await waitForEval(
                app,
                (targetLang) => {
                  const sels = ['#hor-preview', '#hor-out', '#panel-kp-chart', '#panel-kp-sig', '#kp-ask-out', '#panel-kp-dasha'];
                  return sels.every((s) => {
                    const t = (document.querySelector(s)?.textContent || '').trim();
                    if (!t) return false;
                    const bn = /[\u0980-\u09FF]/.test(t);
                    const hi = /[\u0900-\u097F]/.test(t);
                    if (targetLang === 'bn') return bn && !hi;
                    if (targetLang === 'hi') return hi && !bn;
                    return !bn && !hi;
                  });
                },
                [lang],
                { timeoutMs: 6000, message: `T4-03 all KP panels in ${lang}` }
              );
            } catch {
              // Fall through to validateScriptForLang() for exact mismatch details
            }
            const kpSnap = await app.eval(() => ({
              activeMode: document.querySelector('#mode-tabs button.tab-active')?.dataset.mode,
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              horNo: document.querySelector('#hor-no')?.value,
              horPreview: document.querySelector('#hor-preview')?.textContent || '',
              horOut: document.querySelector('#hor-out')?.textContent || '',
              horSvgCount: document.querySelectorAll('#hor-out svg').length,
              kpChart: document.querySelector('#panel-kp-chart')?.textContent || '',
              kpSig: document.querySelector('#panel-kp-sig')?.textContent || '',
              kpPredict: document.querySelector('#panel-kp-predict')?.textContent || '',
              kpAskOut: document.querySelector('#kp-ask-out')?.textContent || '',
              kpDasha: document.querySelector('#panel-kp-dasha')?.textContent || '',
              kpDashaOpen: document.querySelectorAll('#panel-kp-dasha [data-loaded="1"]:not(.hidden)').length,
            }));

            helpers.assertEqual(kpSnap.activeMode, 'kp', `T4-03 activeMode in ${lang}`);
            helpers.assertEqual(kpSnap.activeTab, 'kp-horary', `T4-03 activeTab in ${lang}`);
            helpers.assertEqual(kpSnap.horNo, '108', `T4-03 #hor-no preserved in ${lang}`);
            helpers.assertEqual(kpSnap.horSvgCount, 1, `T4-03 #hor-out SVG preserved in ${lang}`);
            helpers.assert(kpSnap.kpDashaOpen >= 1, `T4-03 kp-dasha drill preserved in ${lang}`);

            validateScriptForLang(helpers, kpSnap.horPreview, lang, `T4-03 #hor-preview (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.horOut, lang, `T4-03 #hor-out (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.kpChart, lang, `T4-03 #panel-kp-chart (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.kpSig, lang, `T4-03 #panel-kp-sig (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.kpPredict, lang, `T4-03 #panel-kp-predict (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.kpAskOut, lang, `T4-03 #kp-ask-out (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpSnap.kpDasha, lang, `T4-03 #panel-kp-dasha (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T4-03');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T4-04',
      tier: 4,
      feature: 'EF10',
      title: 'Scenario 4: Full Matchmaking Dual-Profile (Mumbai & New Delhi), 8 Kootas, Dual SVGs & Live Switching',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          await app.click('#mode-tabs [data-mode="match"]');
          await waitForEval(app, () => Boolean(document.querySelector('#match-form')), [], {
            message: 'T4-04 #match-form visible',
          });

          await app.fill('#m-b-name', 'Rahul');
          await app.fill('#m-b-date', '1994-05-10');
          await app.fill('#m-b-time', '08:30:00');
          await app.fill('#m-b-place', 'Mumbai');
          await app.click('#m-b-find');
          await waitForEval(
            app,
            () => (document.querySelector('#m-b-place-msg')?.textContent || '').includes('\u2713') ||
              !document.querySelector('#m-b-place-list')?.classList.contains('hidden'),
            [],
            { timeoutMs: 10000, message: 'T4-04 boy place search' }
          );
          if (await app.isVisible('#m-b-place-list [data-pick="b:0"]')) {
            await app.click('#m-b-place-list [data-pick="b:0"]');
          }

          await app.fill('#m-g-name', 'Priya');
          await app.fill('#m-g-date', '1997-08-22');
          await app.fill('#m-g-time', '14:15:00');
          await app.fill('#m-g-place', 'New Delhi');
          await app.click('#m-g-find');
          await waitForEval(
            app,
            () => (document.querySelector('#m-g-place-msg')?.textContent || '').includes('\u2713') ||
              !document.querySelector('#m-g-place-list')?.classList.contains('hidden'),
            [],
            { timeoutMs: 10000, message: 'T4-04 girl place search' }
          );
          if (await app.isVisible('#m-g-place-list [data-pick="g:0"]')) {
            await app.click('#m-g-place-list [data-pick="g:0"]');
          }

          await app.click('#match-form button[type="submit"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#match-result svg').length === 2 &&
              document.querySelectorAll('#match-result table tbody tr').length === 8,
            [],
            { timeoutMs: 20000, message: 'T4-04 #match-result 2 SVGs & 8 kootas rendered' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#match-result', `T4-04 ${lang}`);
            }
            const snap = await app.eval(() => ({
              activeMode: document.querySelector('#mode-tabs button.tab-active')?.dataset.mode,
              bDate: document.querySelector('#m-b-date')?.value,
              bTime: document.querySelector('#m-b-time')?.value,
              gDate: document.querySelector('#m-g-date')?.value,
              gTime: document.querySelector('#m-g-time')?.value,
              svgCount: document.querySelectorAll('#match-result svg').length,
              kootas: document.querySelectorAll('#match-result table tbody tr').length,
              svgTitles: Array.from(document.querySelectorAll('#match-result svg polygon > title')).map((t) => t.textContent).join('\n'),
              resText: document.querySelector('#match-result')?.textContent || '',
            }));
            helpers.assertEqual(snap.activeMode, 'match', `T4-04 activeMode in ${lang}`);
            helpers.assertEqual(snap.bDate, '1994-05-10', `T4-04 boy date preserved in ${lang}`);
            helpers.assertEqual(snap.gDate, '1997-08-22', `T4-04 girl date preserved in ${lang}`);
            helpers.assertEqual(snap.svgCount, 2, `T4-04 dual SVGs in ${lang}`);
            helpers.assertEqual(snap.kootas, 8, `T4-04 8 Ashtakoota rows in ${lang}`);

            validateScriptForLang(helpers, snap.svgTitles, lang, `T4-04 dual SVG tooltips (${lang})`, MATCH_ALLOW);
            validateScriptForLang(helpers, snap.resText, lang, `T4-04 #match-result (${lang})`, MATCH_ALLOW);
          }

          app.assertNoErrors('T4-04');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T4-05',
      tier: 4,
      feature: 'EF11',
      title: 'Scenario 5: Numerology Workflow + Save/Expand/Reload/Delete Profile Persistence across EN/BN/HI',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, {
            name: 'Shibaji',
            gender: 'male',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
          });

          // 1. Numerology main + name tabs
          await app.click('#mode-tabs [data-mode="numero"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-numero-main .grid.grid-cols-3').length === 2,
            [],
            { timeoutMs: 15000, message: 'T4-05 numero-main rendered' }
          );

          // 2. Save profile & verify profiles.json + expand [data-detail]
          await app.click('#btn-save');
          await waitForEval(app, () => document.querySelectorAll('#profiles [data-detail]').length === 1, [], {
            message: 'T4-05 saved profile rendered',
          });
          const savedList = app.readUserDataJson('profiles.json');
          helpers.assert(Array.isArray(savedList) && savedList.length === 1, 'T4-05 profiles.json persisted 1 item');
          helpers.assertEqual(savedList[0].name, 'Shibaji', 'T4-05 profiles.json[0].name');

          const savedId = savedList[0].id;
          await app.click(`#profiles [data-detail="${savedId}"]`);
          await waitForEval(
            app,
            () => (document.querySelector('#profiles')?.textContent || '').includes('1995-03-14'),
            [],
            { message: 'T4-05 profile detail expanded' }
          );

          // 3. Switch EN -> BN -> HI -> EN across numerology + saved profile
          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-numero-main .numero-body', `T4-05 ${lang}`);
            }
            const mainTxt = await app.text('#panel-numero-main .numero-body');
            const profTxt = await app.text('#profiles');
            validateScriptForLang(helpers, mainTxt, lang, `T4-05 numero-main (${lang})`, NUMERO_ALLOW);
            validateScriptForLang(helpers, profTxt, lang, `T4-05 #profiles (${lang})`, NUMERO_ALLOW);
          }

          await app.click('#tabs button[data-tab="numero-name"]');
          await waitForEval(
            app,
            () => (document.querySelector('#panel-numero-name .numero-body')?.textContent || '').includes('Shibaji'),
            [],
            { message: 'T4-05 numero-name rendered' }
          );
          for (const lang of ['bn', 'hi', 'en']) {
            await switchLangAndWait(app, lang, '#panel-numero-name .numero-body', `T4-05 name ${lang}`);
            validateScriptForLang(
              helpers,
              await app.text('#panel-numero-name .numero-body'),
              lang,
              `T4-05 numero-name (${lang})`,
              NUMERO_ALLOW
            );
          }

          // 4. Reload profile via [data-load] and then clean delete via [data-del]
          await app.click(`#profiles [data-load="${savedId}"]`);
          await waitForEval(app, () => (document.querySelector('#date')?.value || '') === '1995-03-14', [], {
            message: 'T4-05 profile reloaded',
          });
          await app.click(`#profiles [data-del="${savedId}"]`);
          await waitForEval(app, () => document.querySelectorAll('#profiles [data-detail]').length === 0, [], {
            message: 'T4-05 profile deleted',
          });
          const afterDel = app.readUserDataJson('profiles.json');
          helpers.assert(Array.isArray(afterDel) && afterDel.length === 0, 'T4-05 profiles.json empty after delete');

          app.assertNoErrors('T4-05');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T4-06',
      tier: 4,
      feature: 'EF3',
      title: 'Scenario 6: Electron Shell Chrome, Native Menu EN/BN/HI, PDF Export (Classic & KP) & Error Handling',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        let pdfClassic = null;
        let pdfKp = null;
        try {
          app = await helpers.launchElectronApp();
          pdfClassic = path.join(app.userDataDir, `jyotish-e2e-classic-${Date.now()}.pdf`);
          pdfKp = path.join(app.userDataDir, `jyotish-e2e-kp-${Date.now()}.pdf`);

          // 1. Verify native menu snapshot & window title across EN -> BN -> HI -> EN
          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, 'h1[data-i18n="appTitle"]', `T4-06 menu ${lang}`);
            }
            const snap = await app.getMenuSnapshot();
            const nonAppMenus = snap.items.filter((it, idx) => !(process.platform === 'darwin' && idx === 0));
            const topLabels = nonAppMenus.map((m) => m.label).join(' ');
            helpers.assert(nonAppMenus.length >= 3, `T4-06 expected File/Edit/View menus in ${lang}`);
            validateScriptForLang(helpers, snap.title, lang, `T4-06 window title (${lang})`);
            validateScriptForLang(helpers, topLabels, lang, `T4-06 top menu labels (${lang})`);
          }

          // 2. Compute chart & verify PDF export buttons (#btn-pdf & #btn-pdf-kp) via withMockSaveDialog
          await fillAndComputeHoroscope(app, {
            name: 'Shibaji',
            gender: 'male',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
          });
          helpers.assert(await app.isVisible('#btn-pdf'), 'T4-06 #btn-pdf visible in Electron');
          helpers.assert(await app.isVisible('#btn-pdf-kp'), 'T4-06 #btn-pdf-kp visible in Electron');

          // Export Classic PDF in Bengali to verify localized Save dialog title + real %PDF bytes
          await switchLangAndWait(app, 'bn', '#panel-chart', 'T4-06 bn before classic pdf');
          const classicRes = await app.withMockSaveDialog(pdfClassic, async () => {
            await app.click('#btn-pdf');
            const deadline = Date.now() + 15000;
            while (Date.now() < deadline && !fs.existsSync(pdfClassic)) {
              await sleep(100);
            }
          });
          helpers.assert(classicRes.calls.length === 1, 'T4-06 showSaveDialog called once for Classic PDF');
          helpers.assert(classicRes.exists && classicRes.isPdf && classicRes.size > 1000, 'T4-06 Classic PDF valid %PDF > 1000 bytes');
          validateScriptForLang(helpers, classicRes.lastCall?.title || '', 'bn', 'T4-06 Classic PDF dialog title (bn)');

          // Export KP PDF in Hindi
          await switchLangAndWait(app, 'hi', '#panel-chart', 'T4-06 hi before kp pdf');
          const kpRes = await app.withMockSaveDialog(pdfKp, async () => {
            await app.click('#btn-pdf-kp');
            const deadline = Date.now() + 20000;
            while (Date.now() < deadline && !fs.existsSync(pdfKp)) {
              await sleep(100);
            }
          });
          helpers.assert(kpRes.calls.length === 1, 'T4-06 showSaveDialog called once for KP PDF');
          helpers.assert(kpRes.exists && kpRes.isPdf && kpRes.size > 1000, 'T4-06 KP PDF valid %PDF > 1000 bytes');
          validateScriptForLang(helpers, kpRes.lastCall?.title || '', 'hi', 'T4-06 KP PDF dialog title (hi)', ['KP']);

          // 3. Error handling localization in EN, BN, HI: unknown place + invalid horary #300
          await switchLangAndWait(app, 'en', '#panel-chart', 'T4-06 back to en for errors');
          await app.click('#mode-tabs [data-mode="kp"]');
          await waitForEval(app, () => Boolean(document.querySelector('#tabs button[data-tab="kp-horary"]')), [], {
            timeoutMs: 20000,
            message: 'T4-06 kp-horary tab ready',
          });
          await app.click('#tabs button[data-tab="kp-horary"]');
          await app.fill('#hor-no', '300');
          await app.click('#btn-hor-go');
          await waitForEval(
            app,
            () => !document.querySelector('#hor-error')?.classList.contains('hidden'),
            [],
            { message: 'T4-06 #hor-error visible for #300' }
          );
          validateScriptForLang(helpers, await app.text('#hor-error'), 'en', 'T4-06 #hor-error (en)');

          await app.fill('#place', 'NonExistentCityXYZ123');
          await app.click('#btn-find');
          await waitForEval(
            app,
            () => (document.querySelector('#place-msg')?.textContent || '').trim().length > 0,
            [],
            { timeoutMs: 10000, message: 'T4-06 #place-msg visible for NonExistentCityXYZ123' }
          );
          for (const lang of ['en', 'bn', 'hi']) {
            if ((await app.lang()) !== lang) {
              await switchLangAndWait(app, lang, '#place-msg', `T4-06 error ${lang}`);
            }
            validateScriptForLang(
              helpers,
              await app.text('#place-msg'),
              lang,
              `T4-06 #place-msg (${lang})`,
              ['NonExistentCityXYZ123']
            );
          }

          app.assertNoErrors('T4-06');
        } finally {
          if (pdfClassic) fs.rmSync(pdfClassic, { force: true });
          if (pdfKp) fs.rmSync(pdfKp, { force: true });
          await helpers.closeElectronApp(app);
        }
      },
    },
  ];
}

function registerTests(suite) {
  const list = getTests();
  if (suite && typeof suite.add === 'function') {
    for (const t of list) suite.add(t);
  }
  return list;
}

module.exports = { getTests, registerTests };
