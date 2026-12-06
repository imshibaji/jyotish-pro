// =====================================================================
//  test/e2e/tier3.js — Tier 3 Cross-Feature Pairwise E2E Tests
//  Covers live EN -> BN -> HI -> EN switching & cross-feature pairings.
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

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
const PROFILE_ALLOW = ['Ananya', 'Shibaji', ...KOLKATA_ALLOW];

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

async function waitForTextInLang(helpers, app, selector, lang, ctx, timeoutMs = 6000) {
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
      [selector, lang],
      { timeoutMs, message: `${ctx} (${selector} in ${lang})` }
    );
  } catch {
    // Allow subsequent validateScriptForLang() to report exact offending text snippet
  }
  return app.text(selector);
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
      id: 'T3-01',
      tier: 3,
      feature: 'EF7',
      title: 'Pairwise: Classic Horoscope + Ask Q&A preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          helpers.assertEqual(await app.lang(), 'en', 'T3-01 initial lang');

          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });
          await app.click('#tabs button[data-tab="ask"]');
          await waitForEval(app, () => {
            const p = document.querySelector('#panel-ask');
            return Boolean(p && !p.classList.contains('hidden'));
          }, [], { message: 'T3-01 #panel-ask visible' });

          const question = 'When will marriage happen and what about career?';
          await app.fill('#ask-q', question);
          await app.click('#btn-ask');
          await waitForEval(app, () => document.querySelectorAll('#ask-out details').length >= 1, [], {
            timeoutMs: 15000,
            message: 'T3-01 #ask-out details rendered',
          });

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#ask-out', `T3-01 ${lang}`);
            }
            const activeTab = await app.eval(() => {
              const b = document.querySelector('#tabs button.tab-active');
              return b ? b.dataset.tab : null;
            });
            helpers.assertEqual(activeTab, 'ask', `T3-01 activeTab in ${lang}`);
            const qVal = await app.eval(() => document.querySelector('#ask-q').value);
            helpers.assertEqual(qVal, question, `T3-01 question preserved in ${lang}`);
            const cardCount = await app.count('#ask-out details');
            helpers.assert(cardCount >= 1, `T3-01 expected #ask-out cards >= 1 in ${lang}, got ${cardCount}`);
            const askOutText = await waitForTextInLang(helpers, app, '#ask-out', lang, `T3-01 #ask-out ${lang}`);
            validateScriptForLang(helpers, askOutText, lang, `T3-01 #ask-out (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-01');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-02',
      tier: 3,
      feature: 'EF6',
      title: 'Pairwise: Classic Horoscope + Dasha 3-level drill-down preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });
          await app.click('#tabs button[data-tab="dasha"]');
          await waitForEval(app, () => {
            const p = document.querySelector('#panel-dasha');
            return Boolean(p && !p.classList.contains('hidden') && document.querySelector('#panel-dasha [data-drill]'));
          }, [], { message: 'T3-02 #panel-dasha visible with drill button' });

          // Level 1: Pratyantar (inside ongoing/highlighted Antardasha card if present, else first drill)
          await app.eval(() => {
            const card = Array.from(document.querySelectorAll('#panel-dasha .rounded-xl.border'))
              .find((c) => c.className.includes('border-saffron-500'));
            const btn = (card && card.querySelector('[data-drill]')) || document.querySelector('#panel-dasha [data-drill]');
            if (!btn) throw new Error('Missing pratyantar drill button');
            btn.click();
          });
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-dasha [data-loaded="1"]').length >= 1 &&
              document.querySelector('#panel-dasha [data-drill][data-level="sookshma"]'),
            [],
            { timeoutMs: 15000, message: 'T3-02 pratyantar drill loaded' }
          );

          // Level 2: Sookshma
          await app.click('#panel-dasha [data-drill][data-level="sookshma"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-dasha [data-loaded="1"]').length >= 2 &&
              document.querySelector('#panel-dasha [data-drill][data-level="prana"]'),
            [],
            { timeoutMs: 15000, message: 'T3-02 sookshma drill loaded' }
          );

          // Level 3: Prana
          await app.click('#panel-dasha [data-drill][data-level="prana"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-dasha [data-loaded="1"]').length >= 3,
            [],
            { timeoutMs: 15000, message: 'T3-02 prana drill loaded' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-dasha', `T3-02 ${lang}`);
            }
            const state = await app.eval(() => {
              const p = document.querySelector('#panel-dasha');
              const loaded = Array.from(document.querySelectorAll('#panel-dasha [data-loaded="1"]'));
              const openLoaded = loaded.filter((el) => !el.classList.contains('hidden'));
              const activeTab = document.querySelector('#tabs button.tab-active')?.dataset.tab;
              return {
                activeTab,
                panelVisible: Boolean(p && !p.classList.contains('hidden')),
                openCount: openLoaded.length,
                drillText: openLoaded.map((el) => el.textContent).join('\n'),
              };
            });
            helpers.assertEqual(state.activeTab, 'dasha', `T3-02 activeTab in ${lang}`);
            helpers.assert(state.panelVisible, `T3-02 #panel-dasha visible in ${lang}`);
            helpers.assert(
              state.openCount >= 3,
              `T3-02 expected 3 open drill-down containers in ${lang}, got ${state.openCount}`
            );
            const fullDashaText = await waitForTextInLang(helpers, app, '#panel-dasha', lang, `T3-02 #panel-dasha ${lang}`);
            validateScriptForLang(helpers, fullDashaText, lang, `T3-02 #panel-dasha (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, state.drillText, lang, `T3-02 drill-down text (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-02');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-03',
      tier: 3,
      feature: 'EF5',
      title: 'Pairwise: Classic Horoscope + Transit chart mode preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          await app.click('[data-chart="transit"]');
          await waitForEval(
            app,
            () => document.querySelector('[data-chart="transit"]')?.classList.contains('tab-active'),
            [],
            { message: 'T3-03 transit chart button active' }
          );
          const transitCaptionEn = await app.text('#chart-caption');

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-chart', `T3-03 ${lang}`);
            }
            const info = await app.eval(() => ({
              transitActive: Boolean(document.querySelector('[data-chart="transit"]')?.classList.contains('tab-active')),
              natalActive: Boolean(document.querySelector('[data-chart="natal"]')?.classList.contains('tab-active')),
              svgCount: document.querySelectorAll('#chart-box svg').length,
              caption: document.querySelector('#chart-caption')?.textContent || '',
              ariaLabel: document.querySelector('#chart-box svg')?.getAttribute('aria-label') || '',
              panelText: document.querySelector('#panel-chart')?.textContent || '',
            }));
            helpers.assert(info.transitActive && !info.natalActive, `T3-03 transit mode must stay active in ${lang}`);
            helpers.assertEqual(info.svgCount, 1, `T3-03 SVG count in ${lang}`);
            if (lang === 'en') {
              helpers.assertEqual(info.caption, transitCaptionEn, 'T3-03 transit caption in EN');
            }
            validateScriptForLang(helpers, info.caption, lang, `T3-03 #chart-caption (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, info.ariaLabel, lang, `T3-03 SVG aria-label (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, info.panelText, lang, `T3-03 #panel-chart (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-03');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-04',
      tier: 3,
      feature: 'EF5',
      title: 'Pairwise: Classic active tab (Varga D10, Vedic Extra, Ashtakavarga) preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          // Part A: Varga tab with D10 selected
          await app.click('#tabs button[data-tab="varga"]');
          await waitForEval(app, () => Boolean(document.querySelector('[data-varga="D10"]')), [], {
            message: 'T3-04 D10 button present',
          });
          await app.click('[data-varga="D10"]');
          await waitForEval(
            app,
            () => Boolean(document.querySelector('[data-varga="D10"]')?.classList.contains('tab-active')),
            [],
            { message: 'T3-04 D10 active' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-varga', `T3-04 varga ${lang}`);
            }
            const vState = await app.eval(() => ({
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              d10Active: Boolean(document.querySelector('[data-varga="D10"]')?.classList.contains('tab-active')),
              svgCount: document.querySelectorAll('#panel-varga svg').length,
              text: document.querySelector('#panel-varga')?.textContent || '',
            }));
            helpers.assertEqual(vState.activeTab, 'varga', `T3-04 activeTab=varga in ${lang}`);
            helpers.assert(vState.d10Active, `T3-04 D10 must stay active in ${lang}`);
            helpers.assert(vState.svgCount >= 18, `T3-04 expected >=18 SVGs in varga tab, got ${vState.svgCount}`);
            validateScriptForLang(helpers, vState.text, lang, `T3-04 #panel-varga (${lang})`, KOLKATA_ALLOW);
          }

          // Part B: Ashtakavarga (Shadbala + Maitri) tab preservation across EN -> BN -> HI -> EN
          await app.click('#tabs button[data-tab="ashtakavarga"]');
          await waitForEval(
            app,
            () => !document.querySelector('#panel-ashtakavarga')?.classList.contains('hidden'),
            [],
            { message: 'T3-04 #panel-ashtakavarga visible' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-ashtakavarga', `T3-04 ashtakavarga ${lang}`);
            }
            const aState = await app.eval(() => ({
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              tableCount: document.querySelectorAll('#panel-ashtakavarga table').length,
              text: document.querySelector('#panel-ashtakavarga')?.textContent || '',
            }));
            helpers.assertEqual(aState.activeTab, 'ashtakavarga', `T3-04 activeTab=ashtakavarga in ${lang}`);
            helpers.assert(aState.tableCount >= 3, `T3-04 expected >=3 tables in ashtakavarga, got ${aState.tableCount}`);
            validateScriptForLang(helpers, aState.text, lang, `T3-04 #panel-ashtakavarga (${lang})`, KOLKATA_ALLOW);
          }

          // Part C: Vedic Extra (Panchang + Ghatak) in HI and back to EN
          await app.click('#tabs button[data-tab="vedic-extra"]');
          await switchLangAndWait(app, 'hi', '#panel-vedic-extra', 'T3-04 vedic-extra hi');
          helpers.assertEqual(
            await app.eval(() => document.querySelector('#tabs button.tab-active')?.dataset.tab),
            'vedic-extra',
            'T3-04 activeTab=vedic-extra in hi'
          );
          validateScriptForLang(
            helpers,
            await app.text('#panel-vedic-extra'),
            'hi',
            'T3-04 #panel-vedic-extra (hi)',
            KOLKATA_ALLOW
          );
          await switchLangAndWait(app, 'en', '#panel-vedic-extra', 'T3-04 vedic-extra en');
          helpers.assertEqual(
            await app.eval(() => document.querySelector('#tabs button.tab-active')?.dataset.tab),
            'vedic-extra',
            'T3-04 activeTab=vedic-extra in en'
          );
          validateScriptForLang(
            helpers,
            await app.text('#panel-vedic-extra'),
            'en',
            'T3-04 #panel-vedic-extra (en)',
            KOLKATA_ALLOW
          );

          app.assertNoErrors('T3-04');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-05',
      tier: 3,
      feature: 'EF5',
      title: 'Pairwise: North Indian SVG Chart tooltips, Lagna, retrograde badge & legend across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          // 1995-03-14 06:30 Kolkata has retrograde Mangal (non-node retrograde planet)
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          const expectedMarks = {
            en: { lagna: 'As', retro: '(R)' },
            bn: { lagna: BN_LAGNA_ABBR, retro: BN_RETRO_BADGE },
            hi: { lagna: HI_LAGNA_ABBR, retro: HI_RETRO_BADGE },
          };

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-chart', `T3-05 ${lang}`);
            }
            const svgData = await app.eval(() => {
              const svg = document.querySelector('#chart-box svg');
              if (!svg) return null;
              const titles = Array.from(svg.querySelectorAll('polygon > title')).map((t) => t.textContent || '');
              const tspans = Array.from(svg.querySelectorAll('text tspan')).map((t) => t.textContent || '');
              const legend = document.querySelector('#panel-chart .card')?.textContent || '';
              return {
                ariaLabel: svg.getAttribute('aria-label') || '',
                titleCount: titles.length,
                titlesText: titles.join('\n'),
                tspansText: tspans.join(' '),
                legend,
              };
            });
            helpers.assert(svgData && svgData.titleCount === 12, `T3-05 expected 12 polygon tooltips in ${lang}`);
            const marks = expectedMarks[lang];
            helpers.assertIncludes(svgData.tspansText, marks.lagna, `T3-05 SVG Lagna abbr in ${lang}`);
            helpers.assertIncludes(svgData.tspansText, marks.retro, `T3-05 SVG retrograde badge in ${lang}`);
            helpers.assertIncludes(svgData.legend, marks.retro, `T3-05 chart legend retrograde badge in ${lang}`);
            validateScriptForLang(helpers, svgData.ariaLabel, lang, `T3-05 SVG aria-label (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, svgData.titlesText, lang, `T3-05 SVG tooltips (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, svgData.legend, lang, `T3-05 chart legend (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-05');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-06',
      tier: 3,
      feature: 'EF8',
      title: 'Pairwise: KP Chart (kpnew/true) + Significators + KP Ask + KP Dasha across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, {
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata',
            kpAyanamsa: 'kpnew',
            kpNode: 'true',
          });

          await app.click('#mode-tabs [data-mode="kp"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-kp-chart table').length >= 2 &&
              document.querySelectorAll('#panel-kp-chart svg').length === 1,
            [],
            { timeoutMs: 20000, message: 'T3-06 KP chart loaded' }
          );

          // Open KP Dasha drill-down
          await app.click('#tabs button[data-tab="kp-dasha"]');
          await waitForEval(app, () => Boolean(document.querySelector('#panel-kp-dasha [data-kpdrill]')), [], {
            message: 'T3-06 KP dasha drill button present',
          });
          await app.click('#panel-kp-dasha [data-kpdrill]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-kp-dasha [data-loaded="1"]').length >= 1,
            [],
            { timeoutMs: 15000, message: 'T3-06 KP dasha drill loaded' }
          );

          // Ask a KP question in kp-predict
          await app.click('#tabs button[data-tab="kp-predict"]');
          await waitForEval(app, () => Boolean(document.querySelector('#kp-q')), [], {
            message: 'T3-06 #kp-q present',
          });
          const kpQuestion = 'When will marriage happen?';
          await app.fill('#kp-q', kpQuestion);
          await app.click('#btn-kp-ask');
          await waitForEval(app, () => (document.querySelector('#kp-ask-out')?.textContent || '').trim().length > 20, [], {
            timeoutMs: 15000,
            message: 'T3-06 #kp-ask-out populated',
          });

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#kp-ask-out', `T3-06 ${lang}`);
            }
            try {
              await waitForEval(
                app,
                (targetLang) => {
                  const sels = ['#panel-kp-chart', '#panel-kp-sig', '#panel-kp-dasha'];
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
                { timeoutMs: 6000, message: `T3-06 KP panels in ${lang}` }
              );
            } catch {
              // Fall through to validateScriptForLang() for exact mismatch details
            }
            const kpState = await app.eval(() => ({
              activeMode: document.querySelector('#mode-tabs button.tab-active')?.dataset.mode,
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              ayanamsaVal: document.querySelector('#kp-ayanamsa')?.value,
              nodeVal: document.querySelector('#kp-node')?.value,
              kpQ: document.querySelector('#kp-q')?.value,
              kpAskOut: document.querySelector('#kp-ask-out')?.textContent || '',
              kpChartText: document.querySelector('#panel-kp-chart')?.textContent || '',
              kpSigText: document.querySelector('#panel-kp-sig')?.textContent || '',
              kpDashaLoadedCount: document.querySelectorAll('#panel-kp-dasha [data-loaded="1"]:not(.hidden)').length,
              kpDashaText: document.querySelector('#panel-kp-dasha')?.textContent || '',
            }));
            helpers.assertEqual(kpState.activeMode, 'kp', `T3-06 activeMode in ${lang}`);
            helpers.assertEqual(kpState.activeTab, 'kp-predict', `T3-06 activeTab in ${lang}`);
            helpers.assertEqual(kpState.ayanamsaVal, 'kpnew', `T3-06 ayanamsa preserved in ${lang}`);
            helpers.assertEqual(kpState.nodeVal, 'true', `T3-06 node preserved in ${lang}`);
            helpers.assertEqual(kpState.kpQ, kpQuestion, `T3-06 #kp-q preserved in ${lang}`);
            helpers.assert(kpState.kpDashaLoadedCount >= 1, `T3-06 KP dasha drill preserved in ${lang}`);

            validateScriptForLang(helpers, kpState.kpAskOut, lang, `T3-06 #kp-ask-out (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpState.kpChartText, lang, `T3-06 #panel-kp-chart (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpState.kpSigText, lang, `T3-06 #panel-kp-sig (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, kpState.kpDashaText, lang, `T3-06 #panel-kp-dasha (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-06');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-07',
      tier: 3,
      feature: 'EF9',
      title: 'Pairwise: KP Horary #108 preview & judgment SVG preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          await app.click('#mode-tabs [data-mode="kp"]');
          await waitForEval(app, () => Boolean(document.querySelector('#tabs button[data-tab="kp-horary"]')), [], {
            timeoutMs: 20000,
            message: 'T3-07 kp-horary tab ready',
          });
          await app.click('#tabs button[data-tab="kp-horary"]');
          await waitForEval(app, () => Boolean(document.querySelector('#hor-no')), [], {
            message: 'T3-07 #hor-no present',
          });

          await app.fill('#hor-no', '108');
          await waitForEval(app, () => (document.querySelector('#hor-preview')?.textContent || '').trim().length > 0, [], {
            timeoutMs: 10000,
            message: 'T3-07 #hor-preview populated',
          });
          await app.select('#hor-topic', 'marriage');
          await app.click('#btn-hor-go');
          await waitForEval(
            app,
            () => document.querySelectorAll('#hor-out svg').length === 1 &&
              document.querySelectorAll('#hor-out table').length >= 2,
            [],
            { timeoutMs: 15000, message: 'T3-07 #hor-out SVG and tables rendered' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#hor-out', `T3-07 ${lang}`);
            }
            const hState = await app.eval(() => ({
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              horNo: document.querySelector('#hor-no')?.value,
              horTopic: document.querySelector('#hor-topic')?.value,
              preview: document.querySelector('#hor-preview')?.textContent || '',
              outText: document.querySelector('#hor-out')?.textContent || '',
              svgCount: document.querySelectorAll('#hor-out svg').length,
              svgAria: document.querySelector('#hor-out svg')?.getAttribute('aria-label') || '',
              panelHeader: document.querySelector('#panel-kp-horary .card')?.textContent || '',
            }));
            helpers.assertEqual(hState.activeTab, 'kp-horary', `T3-07 activeTab in ${lang}`);
            helpers.assertEqual(hState.horNo, '108', `T3-07 #hor-no preserved in ${lang}`);
            helpers.assertEqual(hState.horTopic, 'marriage', `T3-07 #hor-topic preserved in ${lang}`);
            helpers.assertEqual(hState.svgCount, 1, `T3-07 #hor-out SVG preserved in ${lang}`);

            validateScriptForLang(helpers, hState.preview, lang, `T3-07 #hor-preview (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, hState.outText, lang, `T3-07 #hor-out (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, hState.svgAria, lang, `T3-07 SVG aria-label (${lang})`, KOLKATA_ALLOW);
            validateScriptForLang(helpers, hState.panelHeader, lang, `T3-07 horary form (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-07');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-08',
      tier: 3,
      feature: 'EF10',
      title: 'Pairwise: Matchmaking Boy/Girl inputs, dual SVGs & results preserved across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, { date: '1995-03-14', time: '06:30:00', place: 'Kolkata' });

          await app.click('#mode-tabs [data-mode="match"]');
          await waitForEval(app, () => Boolean(document.querySelector('#match-form')), [], {
            message: 'T3-08 #match-form visible',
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
            { timeoutMs: 10000, message: 'T3-08 boy place lookup' }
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
            { timeoutMs: 10000, message: 'T3-08 girl place lookup' }
          );
          if (await app.isVisible('#m-g-place-list [data-pick="g:0"]')) {
            await app.click('#m-g-place-list [data-pick="g:0"]');
          }

          await app.click('#match-form button[type="submit"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#match-result svg').length === 2 &&
              document.querySelectorAll('#match-result table tbody tr').length >= 8,
            [],
            { timeoutMs: 20000, message: 'T3-08 #match-result dual SVGs & 8 kootas rendered' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#match-result', `T3-08 ${lang}`);
            }
            const mState = await app.eval(() => ({
              activeMode: document.querySelector('#mode-tabs button.tab-active')?.dataset.mode,
              bName: document.querySelector('#m-b-name')?.value,
              bDate: document.querySelector('#m-b-date')?.value,
              bPlace: document.querySelector('#m-b-place')?.value,
              gName: document.querySelector('#m-g-name')?.value,
              gDate: document.querySelector('#m-g-date')?.value,
              gPlace: document.querySelector('#m-g-place')?.value,
              svgCount: document.querySelectorAll('#match-result svg').length,
              kootaRows: document.querySelectorAll('#match-result table tbody tr').length,
              formText: document.querySelector('#match-form')?.textContent || '',
              resText: document.querySelector('#match-result')?.textContent || '',
            }));
            helpers.assertEqual(mState.activeMode, 'match', `T3-08 activeMode in ${lang}`);
            helpers.assertEqual(mState.bName, 'Rahul', `T3-08 boy name preserved in ${lang}`);
            helpers.assertEqual(mState.bDate, '1994-05-10', `T3-08 boy date preserved in ${lang}`);
            helpers.assertEqual(mState.gName, 'Priya', `T3-08 girl name preserved in ${lang}`);
            helpers.assertEqual(mState.gDate, '1997-08-22', `T3-08 girl date preserved in ${lang}`);
            helpers.assert(mState.bPlace.length > 0 && mState.gPlace.length > 0, `T3-08 places preserved in ${lang}`);
            helpers.assertEqual(mState.svgCount, 2, `T3-08 dual SVG count in ${lang}`);
            helpers.assert(mState.kootaRows >= 8, `T3-08 koota rows >= 8 in ${lang}`);

            validateScriptForLang(helpers, mState.formText, lang, `T3-08 #match-form (${lang})`, MATCH_ALLOW);
            validateScriptForLang(helpers, mState.resText, lang, `T3-08 #match-result (${lang})`, MATCH_ALLOW);
          }

          app.assertNoErrors('T3-08');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-09',
      tier: 3,
      feature: 'EF11',
      title: 'Pairwise: Numerology Lo Shu/Vedic grids & Latin name report preserved across EN -> BN -> HI -> EN',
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

          await app.click('#mode-tabs [data-mode="numero"]');
          await waitForEval(
            app,
            () => document.querySelectorAll('#panel-numero-main .grid.grid-cols-3').length === 2,
            [],
            { timeoutMs: 15000, message: 'T3-09 numero-main 2 grids rendered' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-numero-main .numero-body', `T3-09 main ${lang}`);
            }
            const nMain = await app.eval(() => ({
              activeMode: document.querySelector('#mode-tabs button.tab-active')?.dataset.mode,
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              gridCount: document.querySelectorAll('#panel-numero-main .grid.grid-cols-3').length,
              cellCount: document.querySelectorAll('#panel-numero-main .grid.grid-cols-3 > div').length,
              text: document.querySelector('#panel-numero-main .numero-body')?.textContent || '',
            }));
            helpers.assertEqual(nMain.activeMode, 'numero', `T3-09 activeMode in ${lang}`);
            helpers.assertEqual(nMain.activeTab, 'numero-main', `T3-09 activeTab=numero-main in ${lang}`);
            helpers.assertEqual(nMain.gridCount, 2, `T3-09 two 3x3 grids in ${lang}`);
            helpers.assertEqual(nMain.cellCount, 18, `T3-09 18 grid cells in ${lang}`);
            validateScriptForLang(helpers, nMain.text, lang, `T3-09 #panel-numero-main (${lang})`, NUMERO_ALLOW);
          }

          await app.click('#tabs button[data-tab="numero-name"]');
          await waitForEval(
            app,
            () => (document.querySelector('#panel-numero-name .numero-body')?.textContent || '').includes('Shibaji'),
            [],
            { message: 'T3-09 numero-name rendered for Shibaji' }
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-numero-name .numero-body', `T3-09 name ${lang}`);
            }
            const nName = await app.eval(() => ({
              activeTab: document.querySelector('#tabs button.tab-active')?.dataset.tab,
              text: document.querySelector('#panel-numero-name .numero-body')?.textContent || '',
            }));
            helpers.assertEqual(nName.activeTab, 'numero-name', `T3-09 activeTab=numero-name in ${lang}`);
            helpers.assertIncludes(nName.text, 'Shibaji', `T3-09 Shibaji preserved in ${lang}`);
            validateScriptForLang(helpers, nName.text, lang, `T3-09 #panel-numero-name (${lang})`, NUMERO_ALLOW);
          }

          app.assertNoErrors('T3-09');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-10',
      tier: 3,
      feature: 'EF12',
      title: 'Pairwise: Saved profiles, expanded detail, empty state & validation/place errors across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          // Part A: Empty saved profiles state across languages
          app = await helpers.launchElectronApp();
          helpers.assert(await app.isVisible('#profiles-empty'), 'T3-10 #profiles-empty visible initially');
          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#profiles-empty', `T3-10 empty ${lang}`);
            }
            validateScriptForLang(
              helpers,
              await app.text('#profiles-empty'),
              lang,
              `T3-10 #profiles-empty (${lang})`,
              PROFILE_ALLOW
            );
          }
          await helpers.closeElectronApp(app);
          app = null;

          // Part B: Pre-seeded profile + save + expanded [data-detail] + place & form errors across EN -> BN -> HI -> EN
          const seededProfile = {
            id: 'seed-ananya',
            label: 'Ananya (1995-03-14)',
            name: 'Ananya',
            gender: 'female',
            date: '1995-03-14',
            time: '06:30:00',
            place: 'Kolkata, West Bengal, India',
            lat: '22.5626',
            lng: '88.3630',
            tz: 'Asia/Kolkata',
            status: 'unmarried',
            marriageDate: '',
          };
          app = await helpers.launchElectronApp({ initialProfiles: [seededProfile] });
          await waitForEval(app, () => document.querySelectorAll('#profiles [data-detail]').length === 1, [], {
            message: 'T3-10 seeded profile rendered',
          });
          await app.click('#profiles [data-detail="seed-ananya"]');
          await waitForEval(
            app,
            () => (document.querySelector('#profiles')?.textContent || '').includes('22.5626'),
            [],
            { message: 'T3-10 profile detail expanded' }
          );

          // Trigger unknown place error
          await app.fill('#place', 'NonExistentCityXYZ123');
          await app.click('#btn-find');
          await waitForEval(
            app,
            () => (document.querySelector('#place-msg')?.textContent || '').trim().length > 0,
            [],
            { timeoutMs: 10000, message: 'T3-10 #place-msg populated for unknown city' }
          );

          // Trigger form validation error (empty date)
          await app.fill('#date', '');
          await app.eval(() => document.querySelector('#btn-go').click());
          await waitForEval(
            app,
            () => !document.querySelector('#form-error')?.classList.contains('hidden') &&
              (document.querySelector('#form-error')?.textContent || '').trim().length > 0,
            [],
            { message: 'T3-10 #form-error visible on missing date' }
          );

          const errAllow = ['NonExistentCityXYZ123', ...PROFILE_ALLOW];
          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#profiles', `T3-10 seeded ${lang}`);
            }
            const state = await app.eval(() => ({
              profilesText: document.querySelector('#profiles')?.textContent || '',
              placeMsg: document.querySelector('#place-msg')?.textContent || '',
              formErr: document.querySelector('#form-error')?.textContent || '',
              formErrVisible: !document.querySelector('#form-error')?.classList.contains('hidden'),
            }));
            helpers.assert(state.formErrVisible, `T3-10 #form-error remains visible in ${lang}`);
            helpers.assertIncludes(state.profilesText, 'Ananya', `T3-10 Ananya preserved in ${lang}`);
            helpers.assertIncludes(state.profilesText, '22.5626', `T3-10 expanded detail preserved in ${lang}`);
            validateScriptForLang(helpers, state.profilesText, lang, `T3-10 #profiles (${lang})`, errAllow);
            validateScriptForLang(helpers, state.placeMsg, lang, `T3-10 #place-msg (${lang})`, errAllow);
            validateScriptForLang(helpers, state.formErr, lang, `T3-10 #form-error (${lang})`, errAllow);
          }

          app.assertNoErrors('T3-10');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-11',
      tier: 3,
      feature: 'EF3',
      title: 'Pairwise: Electron shell menus, window title, static i18n attributes & settings.json sync across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();

          const selInfo = await app.eval(() => {
            const opts = Array.from(document.querySelectorAll('#lang-select option')).map((o) => ({
              value: o.value,
              text: o.textContent.trim(),
            }));
            return { htmlLang: document.documentElement.lang, opts };
          });
          helpers.assertEqual(selInfo.htmlLang, 'en', 'T3-11 default <html lang="en">');
          helpers.assertDeepEqual(
            selInfo.opts,
            [
              { value: 'en', text: 'English' },
              { value: 'bn', text: BN_AUTONYM },
              { value: 'hi', text: HI_AUTONYM },
            ],
            'T3-11 #lang-select option order & autonyms'
          );

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, 'h1[data-i18n="appTitle"]', `T3-11 ${lang}`);
            }

            // Wait for settings.json persistence
            const deadline = Date.now() + 5000;
            let settings = null;
            while (Date.now() < deadline) {
              settings = app.readUserDataJson('settings.json');
              if (lang === 'en' && (!settings || settings.lang === 'en')) break;
              if (settings && settings.lang === lang) break;
              await sleep(100);
            }
            if (lang !== 'en') {
              helpers.assert(settings && settings.lang === lang, `T3-11 settings.json.lang should be ${lang}`);
            }

            const snap = await app.getMenuSnapshot();
            helpers.assert(snap && snap.windowCount >= 1, `T3-11 windowCount >= 1 in ${lang}`);
            const nonAppMenus = snap.items.filter((it, idx) => !(process.platform === 'darwin' && idx === 0));
            const menuLabels = nonAppMenus.map((m) => m.label).join(' ');
            const subLabels = nonAppMenus
              .flatMap((m) => (m.submenu || []).filter((s) => s.type !== 'separator').map((s) => s.label))
              .join(' ');

            validateScriptForLang(helpers, snap.title, lang, `T3-11 window title (${lang})`);
            validateScriptForLang(helpers, menuLabels, lang, `T3-11 native top menus (${lang})`);
            validateScriptForLang(helpers, subLabels, lang, `T3-11 native menu items (${lang})`);

            const staticDom = await app.eval(() => {
              const i18nTexts = Array.from(document.querySelectorAll('[data-i18n]')).map((e) => e.textContent.trim());
              const titles = Array.from(document.querySelectorAll('[data-i18n-title]')).map((e) => e.getAttribute('title') || '');
              const placeholders = Array.from(document.querySelectorAll('[data-i18n-placeholder]')).map((e) => e.getAttribute('placeholder') || '');
              const arias = Array.from(document.querySelectorAll('[data-i18n-aria]')).map((e) => e.getAttribute('aria-label') || '');
              return {
                docTitle: document.title,
                i18nCount: i18nTexts.length,
                titleCount: titles.length,
                placeholderCount: placeholders.length,
                ariaCount: arias.length,
                combined: [document.title, ...i18nTexts, ...titles, ...placeholders, ...arias].filter(Boolean).join('\n'),
              };
            });
            helpers.assert(staticDom.i18nCount >= 20, `T3-11 expected >=20 [data-i18n] nodes, got ${staticDom.i18nCount}`);
            helpers.assert(
              staticDom.titleCount >= 1 && staticDom.placeholderCount >= 1 && staticDom.ariaCount >= 1,
              `T3-11 expected [data-i18n-title], [data-i18n-placeholder], and [data-i18n-aria] coverage`
            );
            validateScriptForLang(
              helpers,
              staticDom.combined,
              lang,
              `T3-11 static HTML chrome (${lang})`,
              ['Shibaji', 'Bhatpara', 'West', 'Bengal', 'Asia/Kolkata', 'Asia', 'Kolkata', '108', 'KPNA']
            );
          }

          app.assertNoErrors('T3-11');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-12',
      tier: 3,
      feature: 'EF7',
      title: 'Pairwise: Married status + marriageDate with Predict & Ask across EN -> BN -> HI -> EN',
      mode: 'electron',
      run: async ({ helpers }) => {
        let app = null;
        try {
          app = await helpers.launchElectronApp();
          await fillAndComputeHoroscope(app, {
            date: '1990-06-15',
            time: '10:15:00',
            place: 'Kolkata',
            status: 'married',
            marriageDate: '2018-11-25',
          });

          await app.click('#tabs button[data-tab="predict"]');
          await waitForEval(app, () => document.querySelectorAll('#topics > details').length >= 1, [], {
            message: 'T3-12 #panel-predict topics rendered',
          });
          await app.click('#btn-open-all');
          const openCount = await app.eval(() => Array.from(document.querySelectorAll('#topics > details')).filter((d) => d.open).length);
          const totalCount = await app.count('#topics > details');
          helpers.assertEqual(openCount, totalCount, 'T3-12 #btn-open-all opens all topic cards');

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#panel-predict', `T3-12 predict ${lang}`);
            }
            const pText = await app.text('#panel-predict');
            validateScriptForLang(helpers, pText, lang, `T3-12 #panel-predict (${lang})`, KOLKATA_ALLOW);
          }

          await app.click('#tabs button[data-tab="ask"]');
          await app.fill('#ask-q', 'How is my married life and career?');
          await app.click('#btn-ask');
          await waitForEval(app, () => document.querySelectorAll('#ask-out details').length >= 1, [], {
            timeoutMs: 15000,
            message: 'T3-12 #ask-out rendered for married profile',
          });

          for (const lang of LANGS) {
            if (lang !== 'en' || (await app.lang()) !== 'en') {
              await switchLangAndWait(app, lang, '#ask-out', `T3-12 ask ${lang}`);
            }
            const statusVal = await app.eval(() => document.querySelector('#status').value);
            const mDateVal = await app.eval(() => document.querySelector('#marriageDate').value);
            helpers.assertEqual(statusVal, 'married', `T3-12 #status preserved in ${lang}`);
            helpers.assertEqual(mDateVal, '2018-11-25', `T3-12 #marriageDate preserved in ${lang}`);
            const askText = await waitForTextInLang(helpers, app, '#ask-out', lang, `T3-12 #ask-out ${lang}`);
            validateScriptForLang(helpers, askText, lang, `T3-12 #ask-out (${lang})`, KOLKATA_ALLOW);
          }

          app.assertNoErrors('T3-12');
        } finally {
          await helpers.closeElectronApp(app);
        }
      },
    },

    {
      id: 'T3-13',
      tier: 3,
      feature: 'EF4',
      title: 'Pairwise: HTTP x-lang header vs query.lang vs body.lang vs invalid "fr" fallback across API endpoints',
      mode: 'http',
      run: async ({ helpers, baseUrl }) => {
        const transports = [
          { transport: 'header', lang: 'en', expect: 'en' },
          { transport: 'header', lang: 'bn', expect: 'bn' },
          { transport: 'header', lang: 'hi', expect: 'hi' },
          { transport: 'query', lang: 'en', expect: 'en' },
          { transport: 'query', lang: 'bn', expect: 'bn' },
          { transport: 'query', lang: 'hi', expect: 'hi' },
          { transport: 'header', lang: 'fr', expect: 'en' },
          { transport: 'query', lang: 'fr', expect: 'en' },
        ];

        for (const tc of transports) {
          const hRes = await helpers.apiRequest(baseUrl, '/api/horoscope', {
            method: 'GET',
            lang: tc.lang,
            langTransport: tc.transport,
            query: { city: 'Kolkata', date: '1995-03-14', time: '06:30:00' },
          });
          helpers.assertEqual(hRes.status, 200, `T3-13 /api/horoscope ${tc.transport}=${tc.lang}`);
          const hTxt = helpers.collectDisplayText(hRes.data);
          validateScriptForLang(helpers, hTxt, tc.expect, `T3-13 /api/horoscope (${tc.transport}=${tc.lang})`, KOLKATA_ALLOW);

          const kpRes = await helpers.apiRequest(baseUrl, '/api/kp', {
            method: 'GET',
            lang: tc.lang,
            langTransport: tc.transport,
            query: { city: 'Kolkata', date: '1995-03-14', time: '06:30:00', ayanamsa: 'kpnew', node: 'true' },
          });
          helpers.assertEqual(kpRes.status, 200, `T3-13 /api/kp ${tc.transport}=${tc.lang}`);
          const kpTxt = helpers.collectDisplayText(kpRes.data);
          validateScriptForLang(helpers, kpTxt, tc.expect, `T3-13 /api/kp (${tc.transport}=${tc.lang})`, KOLKATA_ALLOW);
        }

        // body.lang + invalid 'fr' fallback on POST /api/numerology & POST /api/matchmaking
        const bodyCases = [
          { transport: 'body', lang: 'en', expect: 'en' },
          { transport: 'body', lang: 'bn', expect: 'bn' },
          { transport: 'body', lang: 'hi', expect: 'hi' },
          { transport: 'body', lang: 'fr', expect: 'en' },
        ];
        for (const bc of bodyCases) {
          const numRes = await helpers.apiRequest(baseUrl, '/api/numerology', {
            method: 'POST',
            lang: bc.lang,
            langTransport: bc.transport,
            body: { date: '1995-03-14', gender: 'male', name: 'Shibaji' },
          });
          helpers.assertEqual(numRes.status, 200, `T3-13 POST /api/numerology body.lang=${bc.lang}`);
          const numTxt = helpers.collectDisplayText(numRes.data);
          validateScriptForLang(helpers, numTxt, bc.expect, `T3-13 /api/numerology (body=${bc.lang})`, NUMERO_ALLOW);

          const matchRes = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
            method: 'POST',
            lang: bc.lang,
            langTransport: bc.transport,
            body: {
              boy: { name: 'Rahul', date: '1994-05-10', time: '08:30:00', city: 'Mumbai' },
              girl: { name: 'Priya', date: '1997-08-22', time: '14:15:00', city: 'New Delhi' },
            },
          });
          helpers.assertEqual(matchRes.status, 200, `T3-13 POST /api/matchmaking body.lang=${bc.lang}`);
          const matchTxt = helpers.collectDisplayText(matchRes.data);
          validateScriptForLang(helpers, matchTxt, bc.expect, `T3-13 /api/matchmaking (body=${bc.lang})`, MATCH_ALLOW);
        }

        // Verify x-lang header precedence over query.lang
        const precRes = await helpers.apiRequest(baseUrl, '/api/horoscope', {
          method: 'GET',
          headers: { 'x-lang': 'bn' },
          query: { lang: 'hi', city: 'Kolkata', date: '1995-03-14', time: '06:30:00' },
          langTransport: 'none',
        });
        helpers.assertEqual(precRes.status, 200, 'T3-13 precedence /api/horoscope');
        validateScriptForLang(helpers, helpers.collectDisplayText(precRes.data), 'bn', 'T3-13 x-lang precedence over query.lang', KOLKATA_ALLOW);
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
