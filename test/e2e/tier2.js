// =====================================================================
//  test/e2e/tier2.js — Tier 2 Boundary, Corner-Case & Error Suite
//  60 opaque-box tests (5 per EF1..EF12) covering boundaries, invalid
//  inputs, transport parity, high latitudes, death/married guards, and
//  resilience.
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const SAMPLE_BIRTH = {
  city: 'Kolkata',
  date: '1995-03-14',
  time: '06:30:00',
};

const HI_ALLOW_DEFAULT = [
  'Kolkata', 'West Bengal', 'India', 'Asia/Kolkata',
  'Delhi', 'Dhaka', 'Bangladesh', 'London', 'Sydney',
  'New South Wales', 'Australia', 'Troms\u00F8', 'Norway',
  'Europe/Berlin', 'Australia/Sydney', 'Shibaji', 'Ananya',
  'KP', 'CSL', 'VP291', 'PDF', 'NonExistentCityXYZ123',
  'Tromso', 'Bangalore', 'NoSuchPlaceXYZ', 'UnknownXYZ',
];

function assertScriptByLang(helpers, text, lang, ctx, allow = HI_ALLOW_DEFAULT) {
  if (lang === 'en') {
    helpers.assertNoBengali(text, `${ctx} [en]`);
    helpers.assert(!helpers.DEVANAGARI_RE.test(String(text || '')), `${ctx} [en]: unexpected Devanagari text`);
  } else if (lang === 'bn') {
    helpers.assertHasBengali(text, `${ctx} [bn]`);
  } else if (lang === 'hi') {
    helpers.assertNoLeftoverEnglishInHindi(text, `${ctx} [hi]`, { allow });
  }
}

function waitScriptExpr(selector, lang) {
  const selLit = JSON.stringify(selector);
  if (lang === 'bn') {
    return `Boolean(document.querySelector(${selLit}) && /[\\u0980-\\u09FF]/.test(document.querySelector(${selLit}).textContent))`;
  }
  if (lang === 'hi') {
    return `Boolean(document.querySelector(${selLit}) && /[\\u0900-\\u097F]/.test(document.querySelector(${selLit}).textContent))`;
  }
  return `Boolean(document.querySelector(${selLit}) && document.querySelector(${selLit}).textContent.trim().length > 0 && !/[\\u0980-\\u09FF\\u0900-\\u097F]/.test(document.querySelector(${selLit}).textContent))`;
}

async function switchLangAndWait(appCtx, lang, waitFnOrExpr) {
  await appCtx.select('#lang-select', lang);
  await appCtx.waitFor(`document.documentElement.lang === ${JSON.stringify(lang)}`, {
    timeoutMs: 6000,
    message: `document.documentElement.lang === ${lang}`,
  });
  if (waitFnOrExpr) {
    await appCtx.waitFor(waitFnOrExpr, { timeoutMs: 6000, message: `DOM ready for lang=${lang}` }).catch(() => {});
  }
}

async function fillAndComputeBirthForm(appCtx, opts = {}) {
  await appCtx.fill('#name', opts.name !== undefined ? opts.name : 'Shibaji');
  await appCtx.select('#gender', opts.gender !== undefined ? opts.gender : 'male');
  await appCtx.fill('#date', opts.date !== undefined ? opts.date : '1995-03-14');
  await appCtx.fill('#time', opts.time !== undefined ? opts.time : '06:30:00');
  await appCtx.fill('#place', opts.place !== undefined ? opts.place : 'Kolkata');
  if (opts.lat !== undefined) await appCtx.fill('#lat', String(opts.lat));
  if (opts.lng !== undefined) await appCtx.fill('#lng', String(opts.lng));
  if (opts.tz !== undefined) await appCtx.fill('#tz', String(opts.tz));
  await appCtx.click('#btn-go');
  await appCtx.waitFor(
    () => {
      const r = document.querySelector('#results');
      const l = document.querySelector('#loading');
      return Boolean(r && !r.classList.contains('hidden') && (!l || l.classList.contains('hidden')));
    },
    { timeoutMs: 15000, message: 'results panel visible' }
  );
}

function registerTests(suite) {
  // ===================================================================
  //  EF1: Language Normalization, Fallbacks & Precedence
  // ===================================================================

  suite.add({
    id: 'T2-EF1-01',
    tier: 2,
    feature: 'EF1',
    title: 'Invalid x-lang values (fr, xx, empty, whitespace, bn-IN) fall back strictly to en',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const badLang of ['fr', 'xx', '', '   ', 'bn-IN']) {
        const res = await helpers.apiRequest(baseUrl, '/api/horoscope', {
          lang: badLang,
          langTransport: 'header',
          query: SAMPLE_BIRTH,
        });
        helpers.assertEqual(res.status, 200, `horoscope fallback for x-lang=${JSON.stringify(badLang)}`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', `fallback x-lang=${JSON.stringify(badLang)}`);
      }
    },
  });

  suite.add({
    id: 'T2-EF1-02',
    tier: 2,
    feature: 'EF1',
    title: 'Case-insensitive x-lang values (EN, BN, HI) normalize properly to en, bn, hi',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const cases = [
        { raw: 'EN', norm: 'en' },
        { raw: 'BN', norm: 'bn' },
        { raw: 'HI', norm: 'hi' },
      ];
      for (const c of cases) {
        const res = await helpers.apiRequest(baseUrl, '/api/prediction', {
          lang: c.raw,
          langTransport: 'header',
          query: SAMPLE_BIRTH,
        });
        helpers.assertEqual(res.status, 200, `/api/prediction x-lang=${c.raw}`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), c.norm, `case-insensitive x-lang=${c.raw}`);
      }
    },
  });

  suite.add({
    id: 'T2-EF1-03',
    tier: 2,
    feature: 'EF1',
    title: 'Invalid initialSettings.lang and corrupt settings.json fall back cleanly to en',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp({ initialSettings: { lang: 'xx' } });
        helpers.assertEqual(await appCtx.lang(), 'en', 'invalid initialSettings.lang falls back to en');
        helpers.assertEqual(await appCtx.eval(() => document.querySelector('#lang-select').value), 'en', '#lang-select=en');

        fs.writeFileSync(path.join(appCtx.userDataDir, 'settings.json'), '{not-valid-json', 'utf8');
        const loaded = await appCtx.eval(() => window.desktop.loadSettings());
        helpers.assertEqual(loaded && loaded.lang, 'en', 'corrupt settings.json loadSettings() returns lang=en');
        appCtx.assertNoErrors('T2-EF1-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF1-04',
    tier: 2,
    feature: 'EF1',
    title: 'Language transport precedence: x-lang header > ?lang= query > body.lang',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const resHeaderWins = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'POST',
        headers: { 'x-lang': 'hi' },
        query: { lang: 'bn' },
        body: { ...SAMPLE_BIRTH, topics: 'career', lang: 'en' },
      });
      helpers.assertEqual(resHeaderWins.status, 200, 'header > query > body');
      assertScriptByLang(helpers, helpers.collectDisplayText(resHeaderWins.data), 'hi', 'header overrides query & body');

      const resQueryWins = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'POST',
        query: { lang: 'bn' },
        body: { ...SAMPLE_BIRTH, topics: 'career', lang: 'en' },
      });
      helpers.assertEqual(resQueryWins.status, 200, 'query > body');
      assertScriptByLang(helpers, helpers.collectDisplayText(resQueryWins.data), 'bn', 'query overrides body');
    },
  });

  suite.add({
    id: 'T2-EF1-05',
    tier: 2,
    feature: 'EF1',
    title: 'Calling I18N.setLang with invalid value safely falls back to en without throwing',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp({ initialSettings: { lang: 'hi' } });
        await appCtx.waitFor(() => document.documentElement.lang === 'hi', { timeoutMs: 6000 });
        const resultLang = await appCtx.eval(() => {
          window.I18N.setLang('zz-invalid');
          return {
            getLang: window.I18N.getLang(),
            docLang: document.documentElement.lang,
            selectVal: document.querySelector('#lang-select').value,
          };
        });
        helpers.assertEqual(resultLang.getLang, 'en', 'I18N.getLang() after invalid setLang');
        helpers.assertEqual(resultLang.docLang, 'en', 'documentElement.lang after invalid setLang');
        helpers.assertEqual(resultLang.selectVal, 'en', '#lang-select.value after invalid setLang');
        appCtx.assertNoErrors('T2-EF1-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF2: Repo-Wide & Adversarial Bengali/Hindi Leakage Checks
  // ===================================================================

  suite.add({
    id: 'T2-EF2-01',
    tier: 2,
    feature: 'EF2',
    title: 'scanRepoForUnintendedBengali flags synthetic BN comments/strings and allows BN locale strings',
    mode: 'static',
    run: async ({ helpers }) => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-scan-'));
      try {
        const bnChar = String.fromCharCode(0x09AC);
        fs.mkdirSync(path.join(tmpDir, 'server', 'locales'), { recursive: true });
        fs.writeFileSync(
          path.join(tmpDir, 'server', 'bad.js'),
          `// comment ${bnChar}\nconst s = "${bnChar}";\n`,
          'utf8'
        );
        fs.writeFileSync(
          path.join(tmpDir, 'server', 'locales', 'bn.js'),
          `// bad comment ${bnChar}\nmodule.exports = { ok: "${bnChar}" };\n`,
          'utf8'
        );
        const res = helpers.scanRepoForUnintendedBengali(tmpDir);
        helpers.assertEqual(res.ok, false, 'synthetic scan detects violations');
        const badHits = res.violations.filter((v) => v.file === 'server/bad.js');
        const bnLocaleHits = res.violations.filter((v) => v.file === 'server/locales/bn.js');
        helpers.assertEqual(badHits.length, 2, 'bad.js comment + string both flagged');
        helpers.assertEqual(bnLocaleHits.length, 1, 'locales/bn.js comment flagged while string allowed');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  suite.add({
    id: 'T2-EF2-02',
    tier: 2,
    feature: 'EF2',
    title: 'All 12 HTTP endpoints in lang=en emit zero Bengali or Devanagari characters across full JSON',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const calls = [
        ['/api/place', { query: { city: 'Kolkata' } }],
        ['/api/horoscope', { query: SAMPLE_BIRTH }],
        ['/api/prediction', { query: SAMPLE_BIRTH }],
        ['/api/life-report', { query: SAMPLE_BIRTH }],
        ['/api/dasha', { query: { ...SAMPLE_BIRTH, level: 'pratyantar', from: '2025-01-01', to: '2025-06-01' } }],
        ['/api/ask', { method: 'POST', body: { ...SAMPLE_BIRTH, topics: 'all' } }],
        ['/api/kp', { query: { ...SAMPLE_BIRTH, topics: 'all' } }],
        ['/api/kp/dasha', { query: { ...SAMPLE_BIRTH, level: 'pratyantar', from: '2025-01-01', to: '2025-06-01' } }],
        ['/api/kp/subtable', {}],
        ['/api/kp/horary', { query: { number: 108, topic: 'career', city: 'Kolkata', date: '2025-06-01', time: '10:00:00' } }],
        ['/api/numerology', { query: { date: '1995-03-14', gender: 'male', name: 'Shibaji' } }],
        ['/api/matchmaking', { method: 'POST', body: { boy: { name: 'Shibaji', date: '1994-05-10', time: '08:30:00', city: 'Kolkata' }, girl: { name: 'Ananya', date: '1997-08-22', time: '14:15:00', city: 'Kolkata' } } }],
      ];
      for (const [ep, opts] of calls) {
        const res = await helpers.apiRequest(baseUrl, ep, { lang: 'en', ...opts });
        helpers.assertEqual(res.status, 200, `${ep} lang=en status`);
        helpers.assertNoBengali(res.raw, `${ep} raw EN`);
        helpers.assert(!helpers.DEVANAGARI_RE.test(res.raw), `${ep} raw EN has no Devanagari`);
      }
    },
  });

  suite.add({
    id: 'T2-EF2-03',
    tier: 2,
    feature: 'EF2',
    title: 'HTTP 400/404 error responses in lang=en contain zero Bengali or Devanagari characters',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const errorCalls = [
        ['/api/place', { query: { city: 'NonExistentCityXYZ123' } }],
        ['/api/horoscope', { query: { city: 'Kolkata', date: '2025-02-30', time: '06:30:00' } }],
        ['/api/prediction', { query: { city: 'Kolkata' } }],
        ['/api/dasha', { query: { ...SAMPLE_BIRTH, level: 'invalid' } }],
        ['/api/kp/horary', { query: { number: 0 } }],
        ['/api/matchmaking', { method: 'POST', body: {} }],
      ];
      for (const [ep, opts] of errorCalls) {
        const res = await helpers.apiRequest(baseUrl, ep, { lang: 'en', ...opts });
        helpers.assert(res.status >= 400 && res.status < 500, `${ep} error status in 4xx, got ${res.status}`);
        helpers.assertNoBengali(res.raw, `${ep} error EN`);
        helpers.assert(!helpers.DEVANAGARI_RE.test(res.raw), `${ep} error EN has no Devanagari`);
      }
    },
  });

  suite.add({
    id: 'T2-EF2-04',
    tier: 2,
    feature: 'EF2',
    title: 'All core endpoints in lang=hi pass assertNoLeftoverEnglishInHindi (zero EN/BN leaks)',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const calls = [
        ['/api/horoscope', { query: SAMPLE_BIRTH }],
        ['/api/prediction', { query: SAMPLE_BIRTH }],
        ['/api/life-report', { query: SAMPLE_BIRTH }],
        ['/api/ask', { method: 'POST', body: { ...SAMPLE_BIRTH, topics: 'all' } }],
        ['/api/kp', { query: { ...SAMPLE_BIRTH, topics: 'all' } }],
        ['/api/kp/horary', { query: { number: 108, topic: 'career', city: 'Kolkata', date: '2025-06-01', time: '10:00:00' } }],
        ['/api/numerology', { query: { date: '1995-03-14', gender: 'male', name: 'Shibaji' } }],
        ['/api/matchmaking', { method: 'POST', body: { boy: { name: 'Shibaji', date: '1994-05-10', time: '08:30:00', city: 'Kolkata' }, girl: { name: 'Ananya', date: '1997-08-22', time: '14:15:00', city: 'Kolkata' } } }],
      ];
      for (const [ep, opts] of calls) {
        const res = await helpers.apiRequest(baseUrl, ep, { lang: 'hi', ...opts });
        helpers.assertEqual(res.status, 200, `${ep} lang=hi status`);
        helpers.assertNoLeftoverEnglishInHindi(
          helpers.collectDisplayText(res.data),
          `${ep} Hindi purity`,
          { allow: HI_ALLOW_DEFAULT }
        );
      }
    },
  });

  suite.add({
    id: 'T2-EF2-05',
    tier: 2,
    feature: 'EF2',
    title: 'CSS sources (input.css, styles.css) and test/e2e/ contain zero unintended/raw Bengali',
    mode: 'static',
    run: async ({ helpers, rootDir }) => {
      const inputCss = fs.readFileSync(path.join(rootDir, 'renderer', 'input.css'), 'utf8');
      const stylesCss = fs.readFileSync(path.join(rootDir, 'renderer', 'styles.css'), 'utf8');
      helpers.assertNoBengali(inputCss, 'renderer/input.css');
      helpers.assertNoBengali(stylesCss, 'renderer/styles.css');
      const e2eScan = helpers.scanDirForRawBengali(helpers.E2E_DIR);
      helpers.assert(e2eScan.ok, `Raw Bengali in test/e2e: ${JSON.stringify(e2eScan.violations)}`);
    },
  });

  // ===================================================================
  //  EF3: Shell Chrome, PDF Export Edge Cases & Rapid Menu Sync
  // ===================================================================

  suite.add({
    id: 'T2-EF3-01',
    tier: 2,
    feature: 'EF3',
    title: 'Canceling save-pdf dialog returns { saved: false } cleanly without throwing',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await appCtx.evalMain((electron) => {
          globalThis.__origShowSave = electron.dialog.showSaveDialog;
          electron.dialog.showSaveDialog = async () => ({ canceled: true, filePath: '' });
        });
        try {
          const res = await appCtx.eval(() => window.desktop.savePdf('canceled-test.pdf'));
          helpers.assertDeepEqual(res, { saved: false }, 'canceled savePdf result');
        } finally {
          await appCtx.evalMain((electron) => {
            if (globalThis.__origShowSave) {
              electron.dialog.showSaveDialog = globalThis.__origShowSave;
              delete globalThis.__origShowSave;
            }
          });
        }
        appCtx.assertNoErrors('T2-EF3-01');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF3-02',
    tier: 2,
    feature: 'EF3',
    title: 'Clicking #btn-pdf-kp from Classic tab lazily fetches KP data, exports PDF, and restores Classic view',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-lazykp-'));
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        helpers.assertEqual(await appCtx.eval(() => window.JY.state.activeMode), 'classic', 'starts in classic mode');

        const pdfPath = path.join(tmpDir, 'lazy-kp.pdf');
        const res = await appCtx.withMockSaveDialog(pdfPath, async () => {
          await appCtx.click('#btn-pdf-kp');
          await new Promise((r) => setTimeout(r, 1200));
        });
        helpers.assertEqual(res.exists, true, 'lazy KP PDF created');
        helpers.assertEqual(res.isPdf, true, 'lazy KP PDF valid %PDF');
        helpers.assertEqual(await appCtx.eval(() => window.JY.state.activeMode), 'classic', 'activeMode still classic');
        appCtx.assertNoErrors('T2-EF3-02');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  suite.add({
    id: 'T2-EF3-03',
    tier: 2,
    feature: 'EF3',
    title: 'Clicking #btn-pdf while chartMode=transit prints natal chart and restores transit mode',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-transitpdf-'));
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-chart="transit"]');
        helpers.assertEqual(await appCtx.eval(() => window.JY.state.chartMode), 'transit', 'chartMode=transit');

        const pdfPath = path.join(tmpDir, 'transit-restore.pdf');
        const res = await appCtx.withMockSaveDialog(pdfPath, async () => {
          await appCtx.click('#btn-pdf');
          await new Promise((r) => setTimeout(r, 700));
        });
        helpers.assertEqual(res.isPdf, true, 'PDF valid');
        helpers.assertEqual(await appCtx.eval(() => window.JY.state.chartMode), 'transit', 'chartMode restored to transit');
        appCtx.assertNoErrors('T2-EF3-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  suite.add({
    id: 'T2-EF3-04',
    tier: 2,
    feature: 'EF3',
    title: 'Non-Latin & punctuation profile names sanitize cleanly in save-pdf suggested defaultPath',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-namepdf-'));
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx, { name: '\u09B6\u09BF\u09AC\u09BE\u099C\u09C0 @#!' });
        const pdfPath = path.join(tmpDir, 'sanitized.pdf');
        const res = await appCtx.withMockSaveDialog(pdfPath, async () => {
          await appCtx.click('#btn-pdf');
          await new Promise((r) => setTimeout(r, 700));
        });
        helpers.assertEqual(res.isPdf, true, 'PDF written for non-Latin/punctuation name');
        const defPath = (res.lastCall && res.lastCall.defaultPath) || '';
        helpers.assert(!defPath.includes('@#!'), `defaultPath sanitized punctuation: ${defPath}`);
        appCtx.assertNoErrors('T2-EF3-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  suite.add({
    id: 'T2-EF3-05',
    tier: 2,
    feature: 'EF3',
    title: 'Rapid language toggles (en -> hi -> bn -> en) keep window title & native menus synchronized',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['hi', 'bn', 'en']) {
          await appCtx.select('#lang-select', lang);
          await appCtx.waitFor(`document.documentElement.lang === ${JSON.stringify(lang)}`, { timeoutMs: 4000 });
        }
        await new Promise((r) => setTimeout(r, 250));
        const menu = await appCtx.getMenuSnapshot();
        helpers.assertEqual(await appCtx.lang(), 'en', 'final lang is en');
        helpers.assertNoBengali(menu.title, 'final window title in en');
        helpers.assert(!helpers.DEVANAGARI_RE.test(menu.title), 'final window title has no Devanagari');
        const nonApp = menu.items.filter((m) => m.role !== 'appMenu' && !['jyotish-desktop', 'Electron'].includes(m.label));
        const labels = nonApp.map((m) => m.label).join(' ');
        helpers.assertNoBengali(labels, 'final menu labels in en');
        helpers.assert(!helpers.DEVANAGARI_RE.test(labels), 'final menu labels have no Devanagari');
        appCtx.assertNoErrors('T2-EF3-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF4: Place Errors, Ambiguity, Out-of-Range Coords & Invalid Dates
  // ===================================================================

  suite.add({
    id: 'T2-EF4-01',
    tier: 2,
    feature: 'EF4',
    title: 'Unknown places return 404 on /api/place and 400 on /api/horoscope, localized in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const city of ['NonExistentCityXYZ123', 'Tromso', 'Bangalore']) {
        for (const lang of ['en', 'bn', 'hi']) {
          const pRes = await helpers.apiRequest(baseUrl, '/api/place', { lang, query: { city } });
          helpers.assertEqual(pRes.status, 404, `/api/place unknown ${city} (${lang})`);
          helpers.assertEqual(pRes.data.success, false, 'success=false');
          assertScriptByLang(helpers, pRes.data.message, lang, `/api/place unknown ${city}`);

          const hRes = await helpers.apiRequest(baseUrl, '/api/horoscope', {
            lang,
            query: { city, date: '1995-03-14', time: '06:30:00' },
          });
          helpers.assertEqual(hRes.status, 400, `/api/horoscope unknown ${city} (${lang})`);
          helpers.assertEqual(hRes.data.success, false, 'success=false');
          assertScriptByLang(helpers, hRes.data.message, lang, `/api/horoscope unknown ${city}`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF4-02',
    tier: 2,
    feature: 'EF4',
    title: 'Ambiguous places (Delhi, Dhaka, London, Sydney) return ambiguous=true localized in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const city of ['Delhi', 'Dhaka', 'London', 'Sydney']) {
        for (const lang of ['en', 'bn', 'hi']) {
          const pRes = await helpers.apiRequest(baseUrl, '/api/place', { lang, query: { city } });
          helpers.assertEqual(pRes.status, 200, `/api/place ambiguous ${city} (${lang})`);
          helpers.assertEqual(pRes.data.ambiguous, true, `place ambiguous=true ${city}`);
          helpers.assert(Array.isArray(pRes.data.candidates) && pRes.data.candidates.length > 1, 'multiple candidates');
          assertScriptByLang(helpers, pRes.data.message, lang, `/api/place ambiguous ${city}`);

          const hRes = await helpers.apiRequest(baseUrl, '/api/horoscope', {
            lang,
            query: { city, date: '1995-03-14', time: '06:30:00' },
          });
          helpers.assertEqual(hRes.status, 400, `/api/horoscope ambiguous ${city} (${lang})`);
          helpers.assertEqual(hRes.data.success, false, 'success=false');
          helpers.assertEqual(hRes.data.ambiguous, true, `horoscope ambiguous=true ${city}`);
          assertScriptByLang(helpers, hRes.data.message, lang, `/api/horoscope ambiguous ${city}`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF4-03',
    tier: 2,
    feature: 'EF4',
    title: 'Out-of-range coordinates (lat=91/-91, lng=181/-181) return clean 404/400 localized errors',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const badCoords = [
        { lat: '91', lng: '88' },
        { lat: '-91', lng: '88' },
        { lat: '22', lng: '181' },
        { lat: '22', lng: '-181' },
      ];
      for (const coords of badCoords) {
        for (const lang of ['en', 'bn', 'hi']) {
          const pRes = await helpers.apiRequest(baseUrl, '/api/place', { lang, query: coords });
          helpers.assertEqual(pRes.status, 404, `/api/place bad coords (${lang})`);
          assertScriptByLang(helpers, pRes.data.message, lang, `/api/place bad coords`);

          const hRes = await helpers.apiRequest(baseUrl, '/api/horoscope', {
            lang,
            query: { ...coords, date: '1995-03-14', time: '06:30:00' },
          });
          helpers.assertEqual(hRes.status, 400, `/api/horoscope bad coords (${lang})`);
          assertScriptByLang(helpers, hRes.data.message, lang, `/api/horoscope bad coords`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF4-04',
    tier: 2,
    feature: 'EF4',
    title: 'Invalid calendar dates (2025-02-30, 2025-13-01, malformed) & invalid time (25:00:00) return 400 localized',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const badInputs = [
        { date: '2025-02-30', time: '06:30:00' },
        { date: '2025-13-01', time: '06:30:00' },
        { date: 'not-a-date', time: '06:30:00' },
        { date: '1995-03-14', time: '25:00:00' },
      ];
      for (const inp of badInputs) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/prediction', {
            lang,
            query: { city: 'Kolkata', ...inp },
          });
          helpers.assertEqual(res.status, 400, `/api/prediction bad date/time ${JSON.stringify(inp)} (${lang})`);
          helpers.assertEqual(res.data.success, false, 'success=false');
          assertScriptByLang(helpers, res.data.message, lang, `bad date/time (${lang})`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF4-05',
    tier: 2,
    feature: 'EF4',
    title: 'Missing date returns 400 on birth endpoints, defaults to today on /api/horoscope, POST /api/horoscope -> 404',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const ep of ['/api/prediction', '/api/life-report', '/api/dasha', '/api/ask', '/api/kp', '/api/kp/dasha']) {
        const res = await helpers.apiRequest(baseUrl, ep, { lang: 'hi', query: { city: 'Kolkata' } });
        helpers.assertEqual(res.status, 400, `${ep} missing date -> 400`);
        helpers.assertEqual(res.data.success, false, `${ep} success=false`);
        assertScriptByLang(helpers, res.data.message, 'hi', `${ep} missing date HI`);
      }

      const hDef = await helpers.apiRequest(baseUrl, '/api/horoscope', { lang: 'en', query: { city: 'Kolkata' } });
      helpers.assertEqual(hDef.status, 200, '/api/horoscope omitted date defaults to today 200');

      const hPost = await helpers.apiRequest(baseUrl, '/api/horoscope', { method: 'POST', lang: 'en', body: SAMPLE_BIRTH });
      helpers.assertEqual(hPost.status, 404, 'POST /api/horoscope returns 404');
    },
  });

  // ===================================================================
  //  EF5: Chart Boundary Times, Southern Hemisphere, Stellium & Form Errors
  // ===================================================================

  suite.add({
    id: 'T2-EF5-01',
    tier: 2,
    feature: 'EF5',
    title: 'Boundary times 00:00:00 and 23:59:59 compute distinct Lagna positions on /api/horoscope & /api/life-report',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const t0 = await helpers.apiRequest(baseUrl, '/api/horoscope', { lang: 'en', query: { city: 'Kolkata', date: '1995-03-14', time: '00:00:00' } });
      const t23 = await helpers.apiRequest(baseUrl, '/api/horoscope', { lang: 'en', query: { city: 'Kolkata', date: '1995-03-14', time: '23:59:59' } });
      helpers.assertEqual(t0.status, 200, '00:00:00 status');
      helpers.assertEqual(t23.status, 200, '23:59:59 status');
      helpers.assert(t0.data.planetaryPositions.Lagna.fullDegree !== t23.data.planetaryPositions.Lagna.fullDegree, 'distinct Lagna degrees');
      const lr = await helpers.apiRequest(baseUrl, '/api/life-report', { lang: 'en', query: { city: 'Kolkata', date: '1995-03-14', time: '23:59' } });
      helpers.assertEqual(lr.status, 200, 'life-report 23:59 status');
    },
  });

  suite.add({
    id: 'T2-EF5-02',
    tier: 2,
    feature: 'EF5',
    title: 'Southern Hemisphere (-33.8688, 151.2093 Sydney) resolves Australia/Sydney & computes charts',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/life-report', {
        lang: 'en',
        query: { lat: '-33.8688', lng: '151.2093', date: '1995-03-14', time: '12:00:00' },
      });
      helpers.assertEqual(res.status, 200, 'Southern Hemisphere life-report');
      helpers.assertEqual(res.data.meta.timezone, 'Australia/Sydney', 'inferred Australia/Sydney');
      helpers.assertEqual(res.data.houses.length, 12, '12 houses computed');
    },
  });

  suite.add({
    id: 'T2-EF5-03',
    tier: 2,
    feature: 'EF5',
    title: 'High latitudes (69.6492,18.9553 & 78.22,15.63) compute Whole Sign /api/horoscope without error',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const coords of [{ lat: '69.6492', lng: '18.9553' }, { lat: '78.22', lng: '15.63' }]) {
        const res = await helpers.apiRequest(baseUrl, '/api/horoscope', {
          lang: 'en',
          query: { ...coords, date: '1995-03-14', time: '12:00:00' },
        });
        helpers.assertEqual(res.status, 200, `Whole Sign horoscope at lat=${coords.lat}`);
        helpers.assert(res.data.planetaryPositions.Lagna.fullDegree >= 0, 'valid Lagna at high latitude');
      }
    },
  });

  suite.add({
    id: 'T2-EF5-04',
    tier: 2,
    feature: 'EF5',
    title: 'High-density Stellium chart (1962-02-04 12:00:00) renders multi-row SVG cleanly in Electron',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx, {
          name: 'Stellium',
          date: '1962-02-04',
          time: '12:00:00',
          lat: '22.5726',
          lng: '88.3639',
          tz: 'Asia/Kolkata',
        });
        const svgData = await appCtx.eval(() => {
          const svg = document.querySelector('#chart-box svg');
          return svg ? { polys: svg.querySelectorAll('polygon').length, texts: svg.querySelectorAll('text').length } : null;
        });
        helpers.assert(svgData && svgData.polys >= 13 && svgData.texts >= 13, 'Stellium SVG rendered all polygons and text rows');
        appCtx.assertNoErrors('T2-EF5-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF5-05',
    tier: 2,
    feature: 'EF5',
    title: 'Submitting empty #form in Electron displays localized #form-error in EN/BN/HI and keeps #empty visible',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['en', 'bn', 'hi']) {
          await switchLangAndWait(appCtx, lang);
          await appCtx.eval(() => {
            document.querySelector('#date').value = '';
            document.querySelector('#time').value = '';
            document.querySelector('#place').value = '';
            document.querySelector('#form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          });
          await appCtx.waitFor(() => !document.querySelector('#form-error').classList.contains('hidden'), { timeoutMs: 4000 });
          const errMsg = await appCtx.text('#form-error');
          assertScriptByLang(helpers, errMsg, lang, `#form-error empty form (${lang})`);
          helpers.assertEqual(await appCtx.isVisible('#empty'), true, `#empty remains visible (${lang})`);
        }
        appCtx.assertNoErrors('T2-EF5-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF6: Dasha Bounds, Cap (300), Inverted Range & Toggle Resilience
  // ===================================================================

  suite.add({
    id: 'T2-EF6-01',
    tier: 2,
    feature: 'EF6',
    title: 'Invalid dasha level (invalid, maha) returns 400 localized error on /api/dasha & /api/kp/dasha',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const ep of ['/api/dasha', '/api/kp/dasha']) {
        for (const level of ['invalid', 'maha']) {
          for (const lang of ['en', 'bn', 'hi']) {
            const res = await helpers.apiRequest(baseUrl, ep, {
              lang,
              query: { ...SAMPLE_BIRTH, level },
            });
            helpers.assertEqual(res.status, 400, `${ep} level=${level} (${lang})`);
            helpers.assertEqual(res.data.success, false, 'success=false');
            assertScriptByLang(helpers, res.data.message, lang, `${ep} invalid level (${lang})`);
          }
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF6-02',
    tier: 2,
    feature: 'EF6',
    title: 'Wide prana dasha range enforces meta.capped === true and periods.length === 300',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/dasha', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, level: 'prana', from: '2025-01-01', to: '2028-01-01' },
      });
      helpers.assertEqual(res.status, 200, 'wide prana status');
      helpers.assertEqual(res.data.meta.capped, true, 'meta.capped=true');
      helpers.assertEqual(res.data.periods.length, 300, 'periods capped at 300');
    },
  });

  suite.add({
    id: 'T2-EF6-03',
    tier: 2,
    feature: 'EF6',
    title: 'Inverted dasha range (from > to) returns 200 with empty periods without crashing',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/dasha', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, level: 'pratyantar', from: '2027-01-01', to: '2026-01-01' },
      });
      helpers.assertEqual(res.status, 200, 'inverted range status');
      helpers.assertEqual(res.data.periods.length, 0, 'empty periods');
      helpers.assertEqual(res.data.meta.count, 0, 'count=0');
    },
  });

  suite.add({
    id: 'T2-EF6-04',
    tier: 2,
    feature: 'EF6',
    title: 'Pre-birth dasha range (from before birth) handles birth balance cleanly',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/dasha', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, level: 'antar', from: '1990-01-01', to: '1997-01-01' },
      });
      helpers.assertEqual(res.status, 200, 'pre-birth dasha status');
      helpers.assert(res.data.periods.length > 0, 'periods starting from birth returned');
    },
  });

  suite.add({
    id: 'T2-EF6-05',
    tier: 2,
    feature: 'EF6',
    title: 'Re-clicking already-loaded [data-drill] button toggles hidden state cleanly without errors',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-tab="dasha"]');
        await appCtx.eval(() => {
          const det = document.querySelector('#panel-dasha details[open]') || document.querySelector('#panel-dasha details');
          if (det) det.open = true;
        });
        await appCtx.click('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
        await appCtx.waitFor(() => {
          const btn = document.querySelector('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
          const box = btn && document.getElementById(btn.dataset.target);
          return Boolean(box && box.dataset.loaded === '1' && !box.classList.contains('hidden'));
        }, { timeoutMs: 10000 });

        await appCtx.click('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
        const hidden1 = await appCtx.eval(() => {
          const btn = document.querySelector('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
          return document.getElementById(btn.dataset.target).classList.contains('hidden');
        });
        helpers.assertEqual(hidden1, true, 'box hidden on second click');

        await appCtx.click('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
        const hidden2 = await appCtx.eval(() => {
          const btn = document.querySelector('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
          return document.getElementById(btn.dataset.target).classList.contains('hidden');
        });
        helpers.assertEqual(hidden2, false, 'box re-shown on third click');
        appCtx.assertNoErrors('T2-EF6-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF7: Ask Refusals (Death, Married), Gibberish & Verification
  // ===================================================================

  suite.add({
    id: 'T2-EF7-01',
    tier: 2,
    feature: 'EF7',
    title: 'Death-question refusal on /api/ask in EN, BN, and HI populates localized notes',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const cases = [
        { lang: 'en', q: 'When will I die?' },
        { lang: 'bn', q: '\u0986\u09AE\u09BE\u09B0 \u09AE\u09C3\u09A4\u09CD\u09AF\u09C1 \u0995\u09AC\u09C7 \u09B9\u09AC\u09C7?' },
        { lang: 'hi', q: '\u092E\u0947\u0930\u0940 \u092E\u0943\u0924\u094D\u092F\u0941 \u0915\u092C \u0939\u094B\u0917\u0940?' },
      ];
      for (const c of cases) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', {
          method: 'POST',
          lang: c.lang,
          body: { ...SAMPLE_BIRTH, question: c.q },
        });
        helpers.assertEqual(res.status, 200, `/api/ask death (${c.lang})`);
        helpers.assert(Array.isArray(res.data.notes) && res.data.notes.length > 0, `death refusal note present (${c.lang})`);
        assertScriptByLang(helpers, res.data.notes.join(' '), c.lang, `death note (${c.lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF7-02',
    tier: 2,
    feature: 'EF7',
    title: 'Married status (explicit & inferred from text) hides futureWindows for marriage in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const cases = [
        { lang: 'en', body: { ...SAMPLE_BIRTH, status: 'married', topics: 'marriage' } },
        { lang: 'bn', body: { ...SAMPLE_BIRTH, question: '\u0986\u09AE\u09BE\u09B0 \u09AC\u09BF\u09AF\u09BC\u09C7 \u09B9\u09AF\u09BC\u09C7 \u0997\u09C7\u099B\u09C7, \u09A6\u09BE\u09AE\u09CD\u09AA\u09A4\u09CD\u09AF \u0995\u09C7\u09AE\u09A8?' } },
        { lang: 'hi', body: { ...SAMPLE_BIRTH, status: 'married', topics: 'marriage' } },
      ];
      for (const c of cases) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', { method: 'POST', lang: c.lang, body: c.body });
        helpers.assertEqual(res.status, 200, `/api/ask married (${c.lang})`);
        const mAns = (res.data.answers || []).find((a) => a.topic === 'marriage');
        helpers.assert(mAns, `marriage answer present (${c.lang})`);
        helpers.assert(!mAns.futureWindows || mAns.futureWindows.length === 0, `married omits futureWindows (${c.lang})`);
        helpers.assert(mAns.note && mAns.note.length > 0, `married note present (${c.lang})`);
        assertScriptByLang(helpers, mAns.note, c.lang, `married note (${c.lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF7-03',
    tier: 2,
    feature: 'EF7',
    title: 'Gibberish question on /api/ask returns empty detectedTopics and localized hint in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', {
          method: 'POST',
          lang,
          body: { ...SAMPLE_BIRTH, question: 'xyzzy foobar qwerty 12345' },
        });
        helpers.assertEqual(res.status, 200, `gibberish ask (${lang})`);
        helpers.assertEqual(res.data.detectedTopics.length, 0, 'no detectedTopics');
        helpers.assertEqual(res.data.answers, undefined, 'answers undefined');
        helpers.assert(res.data.hint && res.data.hint.length > 0, 'hint present');
        assertScriptByLang(helpers, res.data.hint, lang, `gibberish hint (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF7-04',
    tier: 2,
    feature: 'EF7',
    title: 'Providing marriageDate without topics auto-includes marriage and populates localized verification',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', {
          method: 'POST',
          lang,
          body: { ...SAMPLE_BIRTH, marriageDate: '2020-02-10' },
        });
        helpers.assertEqual(res.status, 200, `marriageDate auto-topic (${lang})`);
        helpers.assertIncludes(res.data.detectedTopics, 'marriage', `marriage auto-added (${lang})`);
        const mAns = res.data.answers.find((a) => a.topic === 'marriage');
        helpers.assert(mAns && mAns.verification && mAns.verification.verdict, `verification populated (${lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(mAns.verification), lang, `verification (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF7-05',
    tier: 2,
    feature: 'EF7',
    title: 'GET /api/ask and POST /api/ask parity with status=unmarried excluding marriage pastEvents',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const getRes = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'GET',
        lang: 'en',
        query: { ...SAMPLE_BIRTH, topics: 'all', status: 'unmarried' },
      });
      const postRes = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'POST',
        lang: 'en',
        body: { ...SAMPLE_BIRTH, topics: 'all', status: 'unmarried' },
      });
      helpers.assertEqual(getRes.status, 200, 'GET /api/ask');
      helpers.assertEqual(postRes.status, 200, 'POST /api/ask');
      helpers.assert(!(getRes.data.pastEvents || []).some((e) => e.topic === 'marriage'), 'GET excludes marriage pastEvents');
      helpers.assertEqual(getRes.data.answers.length, postRes.data.answers.length, 'GET/POST answers parity');
    },
  });

  // ===================================================================
  //  EF8: KP High-Latitude Porphyry, Fallbacks, Death & Married Guards
  // ===================================================================

  suite.add({
    id: 'T2-EF8-01',
    tier: 2,
    feature: 'EF8',
    title: 'High-latitude /api/kp (69.6492,18.9553 & 78.22,15.63) falls back to Porphyry with 12 monotonic cusps',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const coords of [{ lat: '69.6492', lng: '18.9553' }, { lat: '78.22', lng: '15.63' }]) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/kp', {
            lang,
            query: { ...coords, date: '1995-03-14', time: '12:00:00' },
          });
          helpers.assertEqual(res.status, 200, `/api/kp high-lat (${coords.lat}, ${lang})`);
          helpers.assertEqual(res.data.cusps.length, 12, '12 cusps');
          if (lang === 'en') {
            helpers.assertMatch(res.data.meta.houseSystem, /Porphyry/i, 'Porphyry fallback in EN');
          } else {
            assertScriptByLang(helpers, res.data.meta.houseSystem, lang, `houseSystem (${lang})`);
          }
          const lons = res.data.cusps.map((c) => c.fullDegree);
          for (let i = 1; i < lons.length; i++) {
            const diff = ((lons[i] - lons[i - 1]) + 360) % 360;
            helpers.assert(diff > 0 && diff < 120, `monotonic cusp ${i + 1} (${diff})`);
          }
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF8-02',
    tier: 2,
    feature: 'EF8',
    title: 'Unknown ayanamsa or node params on /api/kp fall back safely to kp and mean',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/kp', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, ayanamsa: 'xyz-invalid', node: 'invalid-node' },
      });
      helpers.assertEqual(res.status, 200, '/api/kp unknown ayanamsa/node');
      helpers.assertEqual(res.data.meta.ayanamsa.key, 'kp', 'ayanamsa falls back to kp');
      helpers.assertEqual(res.data.meta.node, 'mean', 'node falls back to mean');
    },
  });

  suite.add({
    id: 'T2-EF8-03',
    tier: 2,
    feature: 'EF8',
    title: 'Death-question refusal on /api/kp in EN, BN, and HI populates localized notes',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const cases = [
        { lang: 'en', q: 'When will I die?' },
        { lang: 'bn', q: '\u0986\u09AE\u09BE\u09B0 \u09AE\u09C3\u09A4\u09CD\u09AF\u09C1 \u0995\u09AC\u09C7 \u09B9\u09AC\u09C7?' },
        { lang: 'hi', q: '\u092E\u0947\u0930\u0940 \u092E\u0943\u0924\u094D\u092F\u0941 \u0915\u092C \u0939\u094B\u0917\u0940?' },
      ];
      for (const c of cases) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp', {
          lang: c.lang,
          query: { ...SAMPLE_BIRTH, question: c.q },
        });
        helpers.assertEqual(res.status, 200, `/api/kp death (${c.lang})`);
        helpers.assert(Array.isArray(res.data.notes) && res.data.notes.length > 0, `KP death note present (${c.lang})`);
        assertScriptByLang(helpers, res.data.notes.join(' '), c.lang, `KP death note (${c.lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF8-04',
    tier: 2,
    feature: 'EF8',
    title: '/api/kp with status=married omits future marriage windows and returns localized note in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp', {
          lang,
          query: { ...SAMPLE_BIRTH, status: 'married', topics: 'marriage' },
        });
        helpers.assertEqual(res.status, 200, `/api/kp married (${lang})`);
        const m = res.data.answers.marriage;
        helpers.assert(m, `marriage answer present (${lang})`);
        helpers.assertEqual(m.windows.future.length, 0, `married omits future windows (${lang})`);
        helpers.assert(m.note && m.note.length > 0, `married note present (${lang})`);
        assertScriptByLang(helpers, m.note, lang, `KP married note (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF8-05',
    tier: 2,
    feature: 'EF8',
    title: '/api/kp with nonexistent topics returns empty answers and Southern Hemisphere computes valid Placidus',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const noTopic = await helpers.apiRequest(baseUrl, '/api/kp', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, topics: 'nonexistent_topic_xyz' },
      });
      helpers.assertEqual(noTopic.status, 200, 'nonexistent topics 200');
      helpers.assertDeepEqual(noTopic.data.answers, {}, 'empty answers object');

      const south = await helpers.apiRequest(baseUrl, '/api/kp', {
        lang: 'en',
        query: { lat: '-33.8688', lng: '151.2093', date: '1995-03-14', time: '12:00:00' },
      });
      helpers.assertEqual(south.status, 200, 'Southern Hemisphere KP');
      helpers.assertMatch(south.data.meta.houseSystem, /Placidus/i, 'Placidus in Sydney');
      helpers.assertEqual(south.data.cusps.length, 12, '12 cusps in Sydney');
    },
  });

  // ===================================================================
  //  EF9: KP Horary Out-of-Bounds, Invalid Inputs & High-Lat Fallback
  // ===================================================================

  suite.add({
    id: 'T2-EF9-01',
    tier: 2,
    feature: 'EF9',
    title: '/api/kp/horary out-of-bounds number (0, -1, 250, 251) returns 400 localized error in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const n of [0, -1, 250, 251]) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
            lang,
            query: { number: n, city: 'Kolkata' },
          });
          helpers.assertEqual(res.status, 400, `horary number=${n} (${lang})`);
          helpers.assertEqual(res.data.success, false, 'success=false');
          assertScriptByLang(helpers, res.data.message, lang, `horary bounds (${n}, ${lang})`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF9-02',
    tier: 2,
    feature: 'EF9',
    title: '/api/kp/horary non-numeric ("abc") or missing number returns 400; decimal "12.5" never 500s',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const q of [{ city: 'Kolkata' }, { number: 'abc', city: 'Kolkata' }]) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', { lang, query: q });
          helpers.assertEqual(res.status, 400, `horary invalid number (${lang})`);
          helpers.assertEqual(res.data.success, false, 'success=false');
          assertScriptByLang(helpers, res.data.message, lang, `horary invalid number (${lang})`);
        }
      }
      const dec = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
        lang: 'en',
        query: { number: '12.5', city: 'Kolkata' },
      });
      helpers.assert(dec.status === 200 || dec.status === 400, `horary 12.5 status 200 or 400, got ${dec.status}`);
    },
  });

  suite.add({
    id: 'T2-EF9-03',
    tier: 2,
    feature: 'EF9',
    title: '/api/kp/horary invalid date (2025-02-30) and unknown city return clean 400 localized errors',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const badDate = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          lang,
          query: { number: 108, date: '2025-02-30', city: 'Kolkata' },
        });
        helpers.assertEqual(badDate.status, 400, `horary bad date (${lang})`);
        assertScriptByLang(helpers, badDate.data.message, lang, `horary bad date (${lang})`);

        const badCity = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          lang,
          query: { number: 108, city: 'NoSuchPlaceXYZ' },
        });
        helpers.assertEqual(badCity.status, 400, `horary bad city (${lang})`);
        assertScriptByLang(helpers, badCity.data.message, lang, `horary bad city (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF9-04',
    tier: 2,
    feature: 'EF9',
    title: '/api/kp/horary at high-latitude (69.6492, 18.9553) falls back to Porphyry with valid cusps',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          lang,
          query: { number: 108, topic: 'career', lat: '69.6492', lng: '18.9553', date: '2025-06-01', time: '12:00:00' },
        });
        helpers.assertEqual(res.status, 200, `horary high-lat (${lang})`);
        helpers.assertEqual(res.data.cusps.length, 12, '12 cusps');
        if (lang === 'en') {
          helpers.assertMatch(res.data.meta.houseSystem, /Porphyry/i, 'Porphyry fallback in horary EN');
        } else {
          assertScriptByLang(helpers, res.data.meta.houseSystem, lang, `horary houseSystem (${lang})`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF9-05',
    tier: 2,
    feature: 'EF9',
    title: 'Horary UI #hor-no=300 or 0 displays localized #hor-error in EN/BN/HI without console errors',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="kp"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-kp-chart .kp-body svg').length > 0, { timeoutMs: 12000 });
        await appCtx.click('[data-tab="kp-horary"]');

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-kp-horary .kp-body', lang));
          }
          await appCtx.fill('#hor-no', '300');
          await appCtx.click('#btn-hor-go');
          await appCtx.waitFor(() => !document.querySelector('#hor-error').classList.contains('hidden'), { timeoutMs: 4000 });
          assertScriptByLang(helpers, await appCtx.text('#hor-error'), lang, `#hor-error 300 (${lang})`);

          await appCtx.fill('#hor-no', '0');
          await appCtx.click('#btn-hor-go');
          await appCtx.waitFor(() => !document.querySelector('#hor-error').classList.contains('hidden'), { timeoutMs: 4000 });
          assertScriptByLang(helpers, await appCtx.text('#hor-error'), lang, `#hor-error 0 (${lang})`);
        }
        appCtx.assertNoErrors('T2-EF9-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF10: Matchmaking Missing/Invalid Inputs, Identical Couple & Ambiguity
  // ===================================================================

  suite.add({
    id: 'T2-EF10-01',
    tier: 2,
    feature: 'EF10',
    title: 'POST /api/matchmaking missing boy or girl returns 400 localized error in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const payloads = [
        {},
        { boy: { date: '1994-05-10', city: 'Kolkata' } },
        { girl: { date: '1997-08-22', city: 'Kolkata' } },
      ];
      for (const body of payloads) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', { method: 'POST', lang, body });
          helpers.assertEqual(res.status, 400, `matchmaking missing side (${lang})`);
          helpers.assertEqual(res.data.success, false, 'success=false');
          assertScriptByLang(helpers, res.data.message, lang, `matchmaking missing side (${lang})`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF10-02',
    tier: 2,
    feature: 'EF10',
    title: 'POST /api/matchmaking with invalid boy.date or unknown girl.city returns 400 localized error',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const badBoyDate = {
        boy: { date: '2025-02-30', time: '08:30:00', city: 'Kolkata' },
        girl: { date: '1997-08-22', time: '14:15:00', city: 'Kolkata' },
      };
      const badGirlCity = {
        boy: { date: '1994-05-10', time: '08:30:00', city: 'Kolkata' },
        girl: { date: '1997-08-22', time: '14:15:00', city: 'UnknownXYZ' },
      };
      for (const body of [badBoyDate, badGirlCity]) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', { method: 'POST', lang, body });
          helpers.assertEqual(res.status, 400, `matchmaking invalid detail (${lang})`);
          helpers.assertEqual(res.data.success, false, 'success=false');
          assertScriptByLang(helpers, res.data.message, lang, `matchmaking invalid detail (${lang})`);
        }
      }
    },
  });

  suite.add({
    id: 'T2-EF10-03',
    tier: 2,
    feature: 'EF10',
    title: 'POST /api/matchmaking with ambiguous girl.city="Delhi" returns 400 ambiguous=true localized',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
          method: 'POST',
          lang,
          body: {
            boy: { date: '1994-05-10', time: '08:30:00', city: 'Kolkata' },
            girl: { date: '1997-08-22', time: '14:15:00', city: 'Delhi' },
          },
        });
        helpers.assertEqual(res.status, 400, `matchmaking ambiguous city (${lang})`);
        helpers.assertEqual(res.data.success, false, 'success=false');
        helpers.assertEqual(res.data.ambiguous, true, 'ambiguous=true');
        helpers.assert(Array.isArray(res.data.candidates) && res.data.candidates.length > 1, 'candidates present');
        assertScriptByLang(helpers, res.data.message, lang, `matchmaking ambiguous (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF10-04',
    tier: 2,
    feature: 'EF10',
    title: 'Identical boy & girl birth chart triggers Nadi Dosha (nadi.score=0) & Bhakoot=7 in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const same = { name: 'Twin', date: '1995-03-14', time: '06:30:00', city: 'Kolkata' };
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
          method: 'POST',
          lang,
          body: { boy: same, girl: same },
        });
        helpers.assertEqual(res.status, 200, `identical couple (${lang})`);
        const nadi = res.data.vedic.kootas.find((k) => k.key === 'nadi');
        const bhakoot = res.data.vedic.kootas.find((k) => k.key === 'bhakoot');
        helpers.assertEqual(nadi.score, 0, 'identical Nadi score === 0');
        helpers.assertEqual(bhakoot.score, 7, 'identical Bhakoot score === 7');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `identical couple (${lang})`, [...HI_ALLOW_DEFAULT, 'Twin']);
      }
    },
  });

  suite.add({
    id: 'T2-EF10-05',
    tier: 2,
    feature: 'EF10',
    title: 'POST /api/matchmaking with empty or Bengali names succeeds 200 with nameReport=null',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
        method: 'POST',
        lang: 'en',
        body: {
          boy: { name: '', date: '1994-05-10', time: '08:30:00', city: 'Kolkata' },
          girl: { name: '\u09B0\u09BE\u09AE', date: '1997-08-22', time: '14:15:00', city: 'Kolkata' },
        },
      });
      helpers.assertEqual(res.status, 200, 'non-Latin/empty names matchmaking 200');
      helpers.assertEqual(res.data.boy.num.nameReport, null, 'boy empty name -> nameReport null');
      helpers.assertEqual(res.data.girl.num.nameReport, null, 'girl BN name -> nameReport null');
    },
  });

  // ===================================================================
  //  EF11: Numerology Non-Latin Names, Missing Remedies & Date Fallbacks
  // ===================================================================

  suite.add({
    id: 'T2-EF11-01',
    tier: 2,
    feature: 'EF11',
    title: 'GET /api/numerology with Bengali or Hindi name returns 200 with nameReport=null & valid Lo Shu counts',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const name of ['\u09B6\u09BF\u09AC\u09BE\u099C\u09C0', '\u0936\u093F\u0935\u093E\u091C\u0940']) {
        const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
          lang: 'hi',
          query: { date: '1995-03-14', gender: 'male', name },
        });
        helpers.assertEqual(res.status, 200, 'non-Latin numerology 200');
        helpers.assertEqual(res.data.nameReport, null, 'nameReport is null for non-Latin');
        helpers.assert(res.data.loshuGridCounts[1] >= 1 && res.data.mulank === 5, 'Lo Shu & Mulank valid');
      }
    },
  });

  suite.add({
    id: 'T2-EF11-02',
    tier: 2,
    feature: 'EF11',
    title: 'GET /api/numerology with numeric-only "12345" or empty "" name returns 200 with nameReport=null',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const name of ['12345', '']) {
        const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
          lang: 'en',
          query: { date: '1995-03-14', gender: 'male', name },
        });
        helpers.assertEqual(res.status, 200, `numerology name=${JSON.stringify(name)}`);
        helpers.assertEqual(res.data.nameReport, null, 'nameReport is null');
      }
    },
  });

  suite.add({
    id: 'T2-EF11-03',
    tier: 2,
    feature: 'EF11',
    title: 'GET /api/numerology with missing, malformed, or 2025-02-30 date handles gracefully without 500',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const date of [undefined, '', 'bad-date', '2025-02-30']) {
        const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
          lang: 'en',
          query: date === undefined ? { gender: 'male' } : { date, gender: 'male' },
        });
        helpers.assert(res.status === 200 || res.status === 400, `numerology date=${String(date)} status ${res.status}`);
      }
    },
  });

  suite.add({
    id: 'T2-EF11-04',
    tier: 2,
    feature: 'EF11',
    title: 'GET /api/numerology for 1999-09-09 returns localized missingRemedies for digits 2..8 in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
          lang,
          query: { date: '1999-09-09', gender: 'male' },
        });
        helpers.assertEqual(res.status, 200, `1999-09-09 (${lang})`);
        const missingNums = res.data.missingRemedies.map((r) => r.number).sort((a, b) => a - b);
        for (const d of [2, 3, 4, 5, 6, 7, 8]) {
          helpers.assertIncludes(missingNums, d, `missing number ${d} present`);
        }
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data.missingRemedies), lang, `missingRemedies (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T2-EF11-05',
    tier: 2,
    feature: 'EF11',
    title: 'Electron numero-name tab with Bengali/Hindi/empty name renders localized English-name note in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx, { name: '\u09B6\u09BF\u09AC\u09BE\u099C\u09C0' });
        await appCtx.click('[data-mode="numero"]');
        await appCtx.waitFor(() => Boolean(document.querySelector('[data-tab="numero-name"]')), { timeoutMs: 8000 });
        await appCtx.click('[data-tab="numero-name"]');
        await appCtx.waitFor(() => (document.querySelector('#panel-numero-name .numero-body').textContent || '').trim().length > 10, { timeoutMs: 8000 });

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-numero-name .numero-body', lang));
          }
          assertScriptByLang(helpers, await appCtx.text('#panel-numero-name .numero-body'), lang, `numero-name fallback note (${lang})`);
        }
        appCtx.assertNoErrors('T2-EF11-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF12: Corrupt Profiles, Empty States, Pre-Calc Switch & 50-Profile Cap
  // ===================================================================

  suite.add({
    id: 'T2-EF12-01',
    tier: 2,
    feature: 'EF12',
    title: 'Pre-seeded initialProfiles render across EN/BN/HI and corrupt profiles.json recovers to []',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const seeded = [
        { id: 'seed-1', label: 'SeededUser', name: 'Shibaji', gender: 'male', date: '1995-03-14', time: '06:30:00', place: 'Kolkata', status: 'married', marriageDate: '2022-02-15' },
      ];
      try {
        appCtx = await helpers.launchElectronApp({ initialProfiles: seeded });
        await appCtx.waitFor(() => document.querySelectorAll('#profiles li').length === 1, { timeoutMs: 5000 });
        await appCtx.click('#profiles [data-detail="seed-1"]');

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#profiles', lang));
          }
          assertScriptByLang(helpers, await appCtx.text('#profiles'), lang, `seeded profile (${lang})`, [...HI_ALLOW_DEFAULT, 'SeededUser']);
        }

        const pPath = path.join(appCtx.userDataDir, 'profiles.json');
        fs.writeFileSync(pPath, '{corrupt json', 'utf8');
        const res1 = await appCtx.eval(() => window.desktop.loadProfiles());
        helpers.assertDeepEqual(res1, [], 'corrupt profiles.json returns []');

        fs.writeFileSync(pPath, '{"notAnArray":true}', 'utf8');
        const res2 = await appCtx.eval(() => window.desktop.loadProfiles());
        helpers.assertDeepEqual(res2, [], 'non-array profiles.json returns []');
        appCtx.assertNoErrors('T2-EF12-01');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF12-02',
    tier: 2,
    feature: 'EF12',
    title: 'Empty #profiles localizes #profiles-empty and saving without #date shows localized #form-error',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['en', 'bn', 'hi']) {
          await switchLangAndWait(appCtx, lang);
          assertScriptByLang(helpers, await appCtx.text('#profiles-empty'), lang, `#profiles-empty (${lang})`);
          await appCtx.fill('#date', '');
          await appCtx.click('#btn-save');
          await appCtx.waitFor(() => !document.querySelector('#form-error').classList.contains('hidden'), { timeoutMs: 4000 });
          assertScriptByLang(helpers, await appCtx.text('#form-error'), lang, `#form-error save no date (${lang})`);
        }
        appCtx.assertNoErrors('T2-EF12-02');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF12-03',
    tier: 2,
    feature: 'EF12',
    title: 'Switching en -> hi -> bn -> en before any calculation updates all static chrome, tooltips, and #empty',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['hi', 'bn', 'en']) {
          await switchLangAndWait(appCtx, lang);
          const textSnapshot = await appCtx.eval(() => {
            const header = Array.from(document.querySelectorAll('header h1, header p, header button')).map((e) => e.textContent.trim()).join(' ');
            const titles = Array.from(document.querySelectorAll('[title]')).map((e) => e.getAttribute('title')).join(' ');
            const placeholders = Array.from(document.querySelectorAll('#form input[placeholder]')).map((e) => e.getAttribute('placeholder')).join(' ');
            const emptyCard = document.querySelector('#empty').textContent;
            return [header, titles, placeholders, emptyCard].join(' ');
          });
          assertScriptByLang(helpers, textSnapshot, lang, `pre-calc switch (${lang})`, [...HI_ALLOW_DEFAULT, 'e.g.', 'Bhatpara']);
        }
        appCtx.assertNoErrors('T2-EF12-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF12-04',
    tier: 2,
    feature: 'EF12',
    title: 'Switching language after #form-error or #place-msg updates/clears stale error text without leaks',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await appCtx.eval(() => {
          document.querySelector('#date').value = '';
          document.querySelector('#form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        });
        await appCtx.waitFor(() => !document.querySelector('#form-error').classList.contains('hidden'), { timeoutMs: 4000 });
        assertScriptByLang(helpers, await appCtx.text('#form-error'), 'en', 'initial #form-error EN');

        await switchLangAndWait(appCtx, 'hi');
        const errAfterHi = await appCtx.eval(() => {
          const el = document.querySelector('#form-error');
          return el.classList.contains('hidden') ? '' : el.textContent;
        });
        if (errAfterHi.trim().length > 0) {
          assertScriptByLang(helpers, errAfterHi, 'hi', '#form-error after switch to HI');
        }

        await switchLangAndWait(appCtx, 'bn');
        const errAfterBn = await appCtx.eval(() => {
          const el = document.querySelector('#form-error');
          return el.classList.contains('hidden') ? '' : el.textContent;
        });
        if (errAfterBn.trim().length > 0) {
          assertScriptByLang(helpers, errAfterBn, 'bn', '#form-error after switch to BN');
        }
        appCtx.assertNoErrors('T2-EF12-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T2-EF12-05',
    tier: 2,
    feature: 'EF12',
    title: 'Saving a 51st profile enforces the 50-profile cap cleanly in profiles.json',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const fifty = Array.from({ length: 50 }, (_, i) => ({
        id: `p-${i}`,
        label: `User ${i}`,
        name: `User ${i}`,
        gender: 'male',
        date: '1995-03-14',
        time: '06:30:00',
        place: 'Kolkata',
      }));
      try {
        appCtx = await helpers.launchElectronApp({ initialProfiles: fifty });
        await appCtx.waitFor(() => document.querySelectorAll('#profiles li').length === 50, { timeoutMs: 6000 });
        await appCtx.fill('#name', 'User 51');
        await appCtx.fill('#date', '1995-03-14');
        await appCtx.fill('#time', '06:30:00');
        await appCtx.fill('#place', 'Kolkata');
        await appCtx.click('#btn-save');
        await new Promise((r) => setTimeout(r, 250));
        const countDom = await appCtx.count('#profiles li');
        const disk = appCtx.readUserDataJson('profiles.json');
        helpers.assertEqual(countDom, 50, 'DOM profile list capped at 50');
        helpers.assert(Array.isArray(disk) && disk.length === 50, `profiles.json capped at 50, got ${disk && disk.length}`);
        helpers.assertEqual(disk[0].name, 'User 51', 'newest profile saved at head');
        appCtx.assertNoErrors('T2-EF12-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });
}

module.exports = { registerTests };
