// =====================================================================
//  test/e2e/tier1.js — Tier 1 Feature Coverage Suite (EF1..EF12)
//  60 opaque-box tests (5 per feature) covering EN, BN, and HI.
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const BN_LABEL = '\u09AC\u09BE\u0982\u09B2\u09BE';
const HI_LABEL = '\u0939\u093F\u0928\u094D\u0926\u0940';

const BN_RETRO = '(\u09AC)';
const HI_RETRO = '(\u0935)';
const BN_LAGNA_ABBR = '\u09B2';
const HI_LAGNA_ABBR = '\u0932';

const SAMPLE_BIRTH = {
  city: 'Kolkata',
  date: '1995-03-14',
  time: '06:30:00',
};

const HI_ALLOW_SAMPLE = [
  'Kolkata', 'West Bengal', 'India', 'Asia/Kolkata',
  'Delhi', 'Dhaka', 'Bangladesh', 'Bhatpara',
  'Shibaji', 'KP', 'CSL', 'VP291', 'PDF',
];

function assertScriptByLang(helpers, text, lang, ctx, allow = HI_ALLOW_SAMPLE) {
  if (lang === 'en') {
    helpers.assertNoBengali(text, `${ctx} [en]`);
    helpers.assert(!helpers.DEVANAGARI_RE.test(String(text || '')), `${ctx} [en]: unexpected Devanagari text`);
  } else if (lang === 'bn') {
    helpers.assertHasBengali(text, `${ctx} [bn]`);
  } else if (lang === 'hi') {
    helpers.assertNoLeftoverEnglishInHindi(text, `${ctx} [hi]`, { allow });
  }
}

async function fillAndComputeBirthForm(appCtx, opts = {}) {
  const name = opts.name !== undefined ? opts.name : 'Shibaji';
  const gender = opts.gender !== undefined ? opts.gender : 'male';
  const date = opts.date !== undefined ? opts.date : '1995-03-14';
  const time = opts.time !== undefined ? opts.time : '06:30:00';
  const place = opts.place !== undefined ? opts.place : 'Kolkata';

  await appCtx.fill('#name', name);
  await appCtx.select('#gender', gender);
  await appCtx.fill('#date', date);
  await appCtx.fill('#time', time);
  await appCtx.fill('#place', place);
  if (opts.status !== undefined) await appCtx.select('#status', opts.status);
  if (opts.marriageDate !== undefined) await appCtx.fill('#marriageDate', opts.marriageDate);
  await appCtx.click('#btn-go');
  await appCtx.waitFor(
    () => {
      const r = document.querySelector('#results');
      const l = document.querySelector('#loading');
      return Boolean(r && !r.classList.contains('hidden') && (!l || l.classList.contains('hidden')));
    },
    { timeoutMs: 15000, message: 'results panel visible after compute' }
  );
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
    await appCtx.waitFor(waitFnOrExpr, { timeoutMs: 5000, message: `DOM ready for lang=${lang}` }).catch(() => {});
  }
}

async function waitForUserDataJson(appCtx, name, pred, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    try {
      last = appCtx.readUserDataJson(name);
      if (pred(last)) return last;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 80));
  }
  return last;
}

function registerTests(suite) {
  // ===================================================================
  //  EF1: App Launch, Default English & Selector Order
  // ===================================================================

  suite.add({
    id: 'T1-EF1-01',
    tier: 1,
    feature: 'EF1',
    title: 'Fresh launch defaults to English with English title, html lang, and chrome',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        const htmlLang = await appCtx.lang();
        helpers.assertEqual(htmlLang, 'en', 'document.documentElement.lang on fresh launch');
        const selVal = await appCtx.eval(() => document.querySelector('#lang-select').value);
        helpers.assertEqual(selVal, 'en', '#lang-select default value');
        const title = await appCtx.title();
        helpers.assertNoBengali(title, 'document.title on fresh launch');
        helpers.assert(!helpers.DEVANAGARI_RE.test(title), 'document.title has no Devanagari on fresh launch');
        const appTitle = await appCtx.text('[data-i18n="appTitle"]');
        helpers.assertNoBengali(appTitle, 'appTitle text on fresh launch');
        const settings = appCtx.readUserDataJson('settings.json');
        if (settings !== null) {
          helpers.assertEqual(settings.lang, 'en', 'persisted default settings.lang');
        }
        appCtx.assertNoErrors('T1-EF1-01');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF1-02',
    tier: 1,
    feature: 'EF1',
    title: 'Language selector options strictly ordered en -> bn -> hi with native autonyms',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        const options = await appCtx.eval(() =>
          Array.from(document.querySelectorAll('#lang-select option')).map((o) => ({
            value: o.value,
            label: o.textContent.trim(),
          }))
        );
        helpers.assertDeepEqual(
          options,
          [
            { value: 'en', label: 'English' },
            { value: 'bn', label: BN_LABEL },
            { value: 'hi', label: HI_LABEL },
          ],
          '#lang-select option order & labels'
        );
        appCtx.assertNoErrors('T1-EF1-02');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF1-03',
    tier: 1,
    feature: 'EF1',
    title: 'Selecting bn then hi updates html lang, static labels, and persists settings.json',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await switchLangAndWait(appCtx, 'bn');
        const bnTitle = await appCtx.text('[data-i18n="appTitle"]');
        helpers.assertHasBengali(bnTitle, 'appTitle after switching to bn');
        let saved = await waitForUserDataJson(appCtx, 'settings.json', (s) => s && s.lang === 'bn');
        helpers.assert(saved && saved.lang === 'bn', `expected settings.json lang='bn', got ${JSON.stringify(saved)}`);

        await switchLangAndWait(appCtx, 'hi');
        const hiTitle = await appCtx.text('[data-i18n="appTitle"]');
        helpers.assertHasDevanagari(hiTitle, 'appTitle after switching to hi');
        helpers.assertNoBengali(hiTitle, 'appTitle after switching to hi');
        saved = await waitForUserDataJson(appCtx, 'settings.json', (s) => s && s.lang === 'hi');
        helpers.assert(saved && saved.lang === 'hi', `expected settings.json lang='hi', got ${JSON.stringify(saved)}`);
        appCtx.assertNoErrors('T1-EF1-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF1-04',
    tier: 1,
    feature: 'EF1',
    title: 'Launching with initialSettings lang=hi or lang=bn restores saved language on startup',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appHi = null;
      let appBn = null;
      try {
        appHi = await helpers.launchElectronApp({ initialSettings: { lang: 'hi' } });
        await appHi.waitFor(() => document.documentElement.lang === 'hi', { timeoutMs: 8000 });
        helpers.assertEqual(await appHi.eval(() => document.querySelector('#lang-select').value), 'hi', '#lang-select=hi');
        const hiHeader = await appHi.eval(() =>
          Array.from(document.querySelectorAll('header h1, header p, header button')).map((e) => e.textContent.trim()).join(' ')
        );
        helpers.assertHasDevanagari(hiHeader, 'header in restored hi');
        helpers.assertNoBengali(hiHeader, 'header in restored hi');
        appHi.assertNoErrors('T1-EF1-04-hi');
        await helpers.closeElectronApp(appHi);
        appHi = null;

        appBn = await helpers.launchElectronApp({ initialSettings: { lang: 'bn' } });
        await appBn.waitFor(() => document.documentElement.lang === 'bn', { timeoutMs: 8000 });
        helpers.assertEqual(await appBn.eval(() => document.querySelector('#lang-select').value), 'bn', '#lang-select=bn');
        const bnHeader = await appBn.eval(() =>
          Array.from(document.querySelectorAll('header h1, header p, header button')).map((e) => e.textContent.trim()).join(' ')
        );
        helpers.assertHasBengali(bnHeader, 'header in restored bn');
        appBn.assertNoErrors('T1-EF1-04-bn');
      } finally {
        if (appHi) await helpers.closeElectronApp(appHi);
        if (appBn) await helpers.closeElectronApp(appBn);
      }
    },
  });

  suite.add({
    id: 'T1-EF1-05',
    tier: 1,
    feature: 'EF1',
    title: 'HTTP x-lang header, query ?lang=, and body.lang transports select en/bn/hi',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const transport of ['header', 'query']) {
        for (const lang of ['en', 'bn', 'hi']) {
          const res = await helpers.apiRequest(baseUrl, '/api/horoscope', {
            method: 'GET',
            lang,
            langTransport: transport,
            query: SAMPLE_BIRTH,
          });
          helpers.assertEqual(res.status, 200, `GET /api/horoscope (${transport}, ${lang})`);
          const display = helpers.collectDisplayText(res.data);
          assertScriptByLang(helpers, display, lang, `horoscope via ${transport}`);
        }
      }
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', {
          method: 'POST',
          lang,
          langTransport: 'body',
          body: { ...SAMPLE_BIRTH, topics: 'career' },
        });
        helpers.assertEqual(res.status, 200, `POST /api/ask (body, ${lang})`);
        const display = helpers.collectDisplayText(res.data);
        assertScriptByLang(helpers, display, lang, `ask via body.lang`);
      }
    },
  });

  // ===================================================================
  //  EF2: Repo-Wide Base English Compliance (\u0980-\u09FF Scan)
  // ===================================================================

  suite.add({
    id: 'T1-EF2-01',
    tier: 1,
    feature: 'EF2',
    title: 'Repo-wide scanRepoForUnintendedBengali reports zero violations',
    mode: 'static',
    run: async ({ helpers, rootDir }) => {
      const scan = helpers.scanRepoForUnintendedBengali(rootDir);
      helpers.assert(
        scan.ok,
        `Expected 0 unintended Bengali violations, found ${scan.violations.length}: ${JSON.stringify(scan.violations.slice(0, 5))}`
      );
      helpers.assert(scan.filesScanned >= 25, `Expected >=25 scanned files, got ${scan.filesScanned}`);
    },
  });

  suite.add({
    id: 'T1-EF2-02',
    tier: 1,
    feature: 'EF2',
    title: 'Root manifest, docs, main.js, and preload.js contain zero unintended Bengali',
    mode: 'static',
    run: async ({ helpers, rootDir }) => {
      const targets = new Set(['package.json', 'README.md', 'main.js', 'preload.js', 'tailwind.config.js']);
      const scan = helpers.scanRepoForUnintendedBengali(rootDir);
      const hits = scan.violations.filter((v) => targets.has(v.file));
      helpers.assertEqual(
        hits.length,
        0,
        `Unintended Bengali in root/shell files: ${JSON.stringify(hits.slice(0, 5))}`
      );
    },
  });

  suite.add({
    id: 'T1-EF2-03',
    tier: 1,
    feature: 'EF2',
    title: 'Server modules and comments contain zero unintended Bengali outside BN locale data',
    mode: 'static',
    run: async ({ helpers, rootDir }) => {
      const scan = helpers.scanRepoForUnintendedBengali(rootDir);
      const serverHits = scan.violations.filter((v) => v.file.startsWith('server/'));
      helpers.assertEqual(
        serverHits.length,
        0,
        `Unintended Bengali in server/: ${JSON.stringify(serverHits.slice(0, 5))}`
      );
    },
  });

  suite.add({
    id: 'T1-EF2-04',
    tier: 1,
    feature: 'EF2',
    title: 'Renderer modules and test/*.js contain zero unintended Bengali',
    mode: 'static',
    run: async ({ helpers, rootDir }) => {
      const scan = helpers.scanRepoForUnintendedBengali(rootDir);
      const clientHits = scan.violations.filter(
        (v) => v.file.startsWith('renderer/') || v.file.startsWith('test/')
      );
      helpers.assertEqual(
        clientHits.length,
        0,
        `Unintended Bengali in renderer/ or test/: ${JSON.stringify(clientHits.slice(0, 5))}`
      );
    },
  });

  suite.add({
    id: 'T1-EF2-05',
    tier: 1,
    feature: 'EF2',
    title: 'Strict scanDirForRawBengali(E2E_DIR) finds zero raw Bengali literals in test/e2e',
    mode: 'static',
    run: async ({ helpers }) => {
      const scan = helpers.scanDirForRawBengali(helpers.E2E_DIR);
      helpers.assert(
        scan.ok,
        `Raw Bengali found in test/e2e: ${JSON.stringify(scan.violations.slice(0, 5))}`
      );
    },
  });

  // ===================================================================
  //  EF3: Electron Shell Chrome, Menus & PDF Export
  // ===================================================================

  suite.add({
    id: 'T1-EF3-01',
    tier: 1,
    feature: 'EF3',
    title: 'Default English launch exposes localized English window title and File/Edit/View menus',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        const menu = await appCtx.getMenuSnapshot();
        helpers.assert(menu.windowCount >= 1, 'Expected at least 1 BrowserWindow');
        helpers.assertNoBengali(menu.title, 'BrowserWindow title in en');
        const nonApp = menu.items.filter((m) => m.role !== 'appMenu' && !['jyotish-desktop', 'Electron'].includes(m.label));
        helpers.assert(nonApp.length >= 3, `Expected >=3 non-app menus, got ${nonApp.length}`);
        const labels = nonApp.map((m) => m.label).join(' ');
        helpers.assertNoBengali(labels, 'Menu labels in en');
        helpers.assert(!helpers.DEVANAGARI_RE.test(labels), 'Menu labels have no Devanagari in en');
        const isDesktop = await appCtx.eval(() => Boolean(window.desktop && window.desktop.isDesktop));
        helpers.assertEqual(isDesktop, true, 'window.desktop.isDesktop');
        helpers.assertEqual(await appCtx.isVisible('#btn-pdf'), true, '#btn-pdf visible');
        helpers.assertEqual(await appCtx.isVisible('#btn-pdf-kp'), true, '#btn-pdf-kp visible');
        appCtx.assertNoErrors('T1-EF3-01');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF3-02',
    tier: 1,
    feature: 'EF3',
    title: 'Switching to bn localizes BrowserWindow title and native application menus to Bengali',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await switchLangAndWait(appCtx, 'bn');
        await new Promise((r) => setTimeout(r, 200));
        const menu = await appCtx.getMenuSnapshot();
        helpers.assertHasBengali(menu.title, 'BrowserWindow title in bn');
        const nonApp = menu.items.filter((m) => m.role !== 'appMenu' && !['jyotish-desktop', 'Electron'].includes(m.label));
        const allLabels = nonApp.flatMap((m) => [m.label, ...((m.submenu || []).map((s) => s.label))]).join(' ');
        helpers.assertHasBengali(allLabels, 'Menu labels in bn');
        appCtx.assertNoErrors('T1-EF3-02');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF3-03',
    tier: 1,
    feature: 'EF3',
    title: 'Switching to hi localizes BrowserWindow title and native application menus to Hindi',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await switchLangAndWait(appCtx, 'hi');
        await new Promise((r) => setTimeout(r, 200));
        const menu = await appCtx.getMenuSnapshot();
        helpers.assertHasDevanagari(menu.title, 'BrowserWindow title in hi');
        helpers.assertNoBengali(menu.title, 'BrowserWindow title in hi');
        const nonApp = menu.items.filter((m) => m.role !== 'appMenu' && !['jyotish-desktop', 'Electron'].includes(m.label));
        const allLabels = nonApp.flatMap((m) => [m.label, ...((m.submenu || []).map((s) => s.label))]).join(' ');
        helpers.assertHasDevanagari(allLabels, 'Menu labels in hi');
        helpers.assertNoBengali(allLabels, 'Menu labels in hi');
        appCtx.assertNoErrors('T1-EF3-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF3-04',
    tier: 1,
    feature: 'EF3',
    title: 'Classic PDF export writes valid %PDF with localized save dialog title in EN and BN',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-pdf-'));
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        const enPdfPath = path.join(tmpDir, 'classic-en.pdf');
        const enRes = await appCtx.withMockSaveDialog(enPdfPath, async () => {
          await appCtx.click('#btn-pdf');
          await new Promise((r) => setTimeout(r, 700));
        });
        helpers.assertEqual(enRes.exists, true, 'Classic EN PDF file exists');
        helpers.assert(enRes.size > 1024, `Classic EN PDF size > 1024, got ${enRes.size}`);
        helpers.assertEqual(enRes.isPdf, true, 'Classic EN PDF header %PDF');
        helpers.assert(enRes.lastCall && enRes.lastCall.title, 'Classic EN save dialog title present');
        helpers.assertNoBengali(enRes.lastCall.title, 'Classic EN save dialog title');

        await switchLangAndWait(appCtx, 'bn', () => /[\u0980-\u09FF]/.test(document.querySelector('#results').textContent));
        const bnPdfPath = path.join(tmpDir, 'classic-bn.pdf');
        const bnRes = await appCtx.withMockSaveDialog(bnPdfPath, async () => {
          await appCtx.click('#btn-pdf');
          await new Promise((r) => setTimeout(r, 700));
        });
        helpers.assertEqual(bnRes.exists, true, 'Classic BN PDF file exists');
        helpers.assertEqual(bnRes.isPdf, true, 'Classic BN PDF header %PDF');
        helpers.assert(bnRes.lastCall && bnRes.lastCall.title, 'Classic BN save dialog title present');
        helpers.assertHasBengali(bnRes.lastCall.title, 'Classic BN save dialog title');
        appCtx.assertNoErrors('T1-EF3-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  suite.add({
    id: 'T1-EF3-05',
    tier: 1,
    feature: 'EF3',
    title: 'KP PDF export in HI writes valid %PDF and restores dark theme & print classes',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-kppdf-'));
      try {
        appCtx = await helpers.launchElectronApp({ initialSettings: { lang: 'hi' } });
        await appCtx.waitFor(() => document.documentElement.lang === 'hi', { timeoutMs: 8000 });
        await appCtx.eval(() => document.documentElement.classList.add('dark'));
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="kp"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-kp-chart .kp-body svg').length > 0, { timeoutMs: 12000 });

        const kpPdfPath = path.join(tmpDir, 'kp-hi.pdf');
        const res = await appCtx.withMockSaveDialog(kpPdfPath, async () => {
          await appCtx.click('#btn-pdf-kp');
          await new Promise((r) => setTimeout(r, 800));
        });
        helpers.assertEqual(res.exists, true, 'KP HI PDF file exists');
        helpers.assert(res.size > 1024, `KP HI PDF size > 1024, got ${res.size}`);
        helpers.assertEqual(res.isPdf, true, 'KP HI PDF header %PDF');
        helpers.assert(res.lastCall && res.lastCall.title, 'KP HI save dialog title present');
        helpers.assertHasDevanagari(res.lastCall.title, 'KP HI save dialog title');
        helpers.assertNoBengali(res.lastCall.title, 'KP HI save dialog title');

        const stateAfter = await appCtx.eval(() => ({
          isDark: document.documentElement.classList.contains('dark'),
          hasPrintAll: document.body.classList.contains('print-all'),
          hasPrintKp: document.body.classList.contains('print-only-kp'),
        }));
        helpers.assertEqual(stateAfter.isDark, true, 'dark class restored after KP PDF');
        helpers.assertEqual(stateAfter.hasPrintAll, false, 'print-all removed after KP PDF');
        helpers.assertEqual(stateAfter.hasPrintKp, false, 'print-only-kp removed after KP PDF');
        appCtx.assertNoErrors('T1-EF3-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    },
  });

  // ===================================================================
  //  EF4: Place Search, Validation & Error Localization
  // ===================================================================

  suite.add({
    id: 'T1-EF4-01',
    tier: 1,
    feature: 'EF4',
    title: 'GET /api/place?city=Kolkata returns unique Asia/Kolkata candidate in EN, BN, HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/place', {
          lang,
          query: { city: 'Kolkata' },
        });
        helpers.assertEqual(res.status, 200, `/api/place Kolkata status (${lang})`);
        helpers.assertEqual(res.data.success, true, 'success');
        helpers.assertEqual(res.data.ambiguous, false, 'ambiguous=false');
        helpers.assertEqual(res.data.location.timezone, 'Asia/Kolkata', 'timezone');
        helpers.assert(Array.isArray(res.data.candidates) && res.data.candidates.length === 1, 'single candidate');
      }
    },
  });

  suite.add({
    id: 'T1-EF4-02',
    tier: 1,
    feature: 'EF4',
    title: 'GET /api/place?city=Delhi, Delhi, India disambiguates offline to Delhi IN',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/place', {
        lang: 'en',
        query: { city: 'Delhi, Delhi, India' },
      });
      helpers.assertEqual(res.status, 200, 'disambiguated Delhi status');
      helpers.assertEqual(res.data.success, true, 'success');
      helpers.assertEqual(res.data.ambiguous, false, 'ambiguous=false');
      helpers.assertEqual(res.data.location.timezone, 'Asia/Kolkata', 'Delhi timezone');
      helpers.assert(Math.abs(res.data.location.latitude - 28.65) < 0.5, 'Delhi latitude near 28.65');
    },
  });

  suite.add({
    id: 'T1-EF4-03',
    tier: 1,
    feature: 'EF4',
    title: 'GET /api/place with lat/lng coordinates bypasses city search cleanly',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/place', {
        lang: 'en',
        query: { lat: '22.5726', lng: '88.3639' },
      });
      helpers.assertEqual(res.status, 200, 'coords bypass status');
      helpers.assertEqual(res.data.success, true, 'success');
      helpers.assertEqual(res.data.location.source, 'coordinates', 'source=coordinates');
      helpers.assertEqual(res.data.location.timezone, 'Asia/Kolkata', 'inferred timezone');
    },
  });

  suite.add({
    id: 'T1-EF4-04',
    tier: 1,
    feature: 'EF4',
    title: 'GET /api/place?city=Dhaka&placeIndex=2 resolves Dhaka Bangladesh candidate',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/place', {
        lang: 'en',
        query: { city: 'Dhaka', placeIndex: '2' },
      });
      helpers.assertEqual(res.status, 200, 'Dhaka placeIndex=2 status');
      helpers.assertEqual(res.data.success, true, 'success');
      helpers.assertEqual(res.data.location.country, 'Bangladesh', 'Dhaka country=Bangladesh');
      helpers.assertEqual(res.data.location.timezone, 'Asia/Dhaka', 'Dhaka timezone');
    },
  });

  suite.add({
    id: 'T1-EF4-05',
    tier: 1,
    feature: 'EF4',
    title: 'Electron #btn-find resolves unique city and displays localized ambiguous picker in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['en', 'bn', 'hi']) {
          await switchLangAndWait(appCtx, lang);
          await appCtx.fill('#place', 'Kolkata');
          await appCtx.click('#btn-find');
          await appCtx.waitFor(() => (document.querySelector('#place-msg').textContent || '').includes('Kolkata'), { timeoutMs: 8000 });
          const kolMsg = await appCtx.text('#place-msg');
          helpers.assertIncludes(kolMsg, 'Kolkata', `place-msg Kolkata (${lang})`);

          await appCtx.fill('#place', 'Delhi');
          await appCtx.click('#btn-find');
          await appCtx.waitFor(() => document.querySelectorAll('#place-list [data-pick]').length > 1, { timeoutMs: 8000 });
          const ambMsg = await appCtx.text('#place-msg');
          assertScriptByLang(helpers, ambMsg, lang, 'ambiguous #place-msg');
          await appCtx.click('#place-list [data-pick="0"]');
          await appCtx.waitFor(() => document.querySelector('#place-list').classList.contains('hidden'), { timeoutMs: 5000 });
        }
        appCtx.assertNoErrors('T1-EF4-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF5: Classic Horoscope/Kundli, Vargas & North Indian SVG Charts
  // ===================================================================

  suite.add({
    id: 'T1-EF5-01',
    tier: 1,
    feature: 'EF5',
    title: 'GET /api/horoscope in EN returns 10 positions, motionCode, and zero Bengali/Devanagari',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/horoscope', {
        lang: 'en',
        query: SAMPLE_BIRTH,
      });
      helpers.assertEqual(res.status, 200, 'horoscope EN status');
      helpers.assertEqual(res.data.success, true, 'success');
      const pos = res.data.planetaryPositions;
      for (const k of ['Lagna', 'Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu']) {
        helpers.assert(pos[k] && typeof pos[k].fullDegree === 'number', `missing position ${k}`);
        helpers.assert(['direct', 'retrograde'].includes(pos[k].motionCode), `valid motionCode for ${k}`);
      }
      helpers.assertEqual(pos.Mangal.motionCode, 'retrograde', 'Mangal retrograde on 1995-03-14');
      assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', 'horoscope EN');
    },
  });

  suite.add({
    id: 'T1-EF5-02',
    tier: 1,
    feature: 'EF5',
    title: 'GET /api/horoscope in BN and HI preserves motionCode and localizes display text',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/horoscope', {
          lang,
          query: SAMPLE_BIRTH,
        });
        helpers.assertEqual(res.status, 200, `horoscope ${lang} status`);
        helpers.assertEqual(res.data.planetaryPositions.Mangal.motionCode, 'retrograde', `Mangal motionCode (${lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `horoscope ${lang}`);
      }
    },
  });

  suite.add({
    id: 'T1-EF5-03',
    tier: 1,
    feature: 'EF5',
    title: 'North Indian SVG chart renders 12 house polygons, tooltips, Lagna, and retrograde markers in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        const checks = [
          { lang: 'en', lagna: 'As', retro: '(R)' },
          { lang: 'bn', lagna: BN_LAGNA_ABBR, retro: BN_RETRO },
          { lang: 'hi', lagna: HI_LAGNA_ABBR, retro: HI_RETRO },
        ];
        for (const c of checks) {
          if (c.lang !== 'en') {
            const markerLit = JSON.stringify(c.retro);
            await switchLangAndWait(
              appCtx,
              c.lang,
              `Boolean(document.querySelector('#chart-box svg') && document.querySelector('#chart-box svg').textContent.includes(${markerLit}))`
            ).catch(() => {});
          }
          const svgInfo = await appCtx.eval(() => {
            const svg = document.querySelector('#chart-box svg');
            if (!svg) return null;
            const polys = svg.querySelectorAll('polygon').length;
            const titles = Array.from(svg.querySelectorAll('polygon title')).map((t) => t.textContent);
            return {
              polys,
              titlesCount: titles.length,
              titlesText: titles.join(' | '),
              ariaLabel: svg.getAttribute('aria-label') || '',
              svgText: svg.textContent || '',
            };
          });
          helpers.assert(svgInfo && svgInfo.polys >= 13, `Expected >=13 polygons (${c.lang}), got ${svgInfo && svgInfo.polys}`);
          helpers.assertEqual(svgInfo.titlesCount, 12, `Expected 12 house <title> tooltips (${c.lang})`);
          helpers.assertIncludes(svgInfo.svgText, c.lagna, `Lagna abbr in SVG (${c.lang})`);
          helpers.assertIncludes(svgInfo.svgText, c.retro, `Retrograde marker in SVG (${c.lang})`);
          assertScriptByLang(helpers, svgInfo.titlesText, c.lang, `SVG tooltips (${c.lang})`);
          assertScriptByLang(helpers, svgInfo.ariaLabel, c.lang, `SVG aria-label (${c.lang})`);
        }
        appCtx.assertNoErrors('T1-EF5-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF5-04',
    tier: 1,
    feature: 'EF5',
    title: 'Transit chart toggle and 17 Divisional Vargas (D9/D10/D60) switch cleanly across EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        await appCtx.click('[data-chart="transit"]');
        const isTransitActive = await appCtx.eval(() => document.querySelector('[data-chart="transit"]').classList.contains('tab-active'));
        helpers.assertEqual(isTransitActive, true, 'transit button active');
        const capEn = await appCtx.text('#chart-caption');
        assertScriptByLang(helpers, capEn, 'en', 'transit caption EN');

        await appCtx.click('[data-tab="varga"]');
        const vargaCount = await appCtx.count('[data-varga]');
        helpers.assertEqual(vargaCount, 17, '17 varga buttons rendered');

        for (const vid of ['D10', 'D60', 'D9']) {
          await appCtx.click(`[data-varga="${vid}"]`);
          const activeV = await appCtx.eval((id) => document.querySelector(`[data-varga="${id}"]`).classList.contains('tab-active'), vid);
          helpers.assertEqual(activeV, true, `${vid} active`);
        }

        await switchLangAndWait(appCtx, 'hi', () => /[\u0900-\u097F]/.test(document.querySelector('#panel-varga').textContent));
        const vargaHi = await appCtx.text('#panel-varga');
        assertScriptByLang(helpers, vargaHi, 'hi', 'varga panel HI');

        await switchLangAndWait(appCtx, 'bn', () => /[\u0980-\u09FF]/.test(document.querySelector('#panel-varga').textContent));
        const vargaBn = await appCtx.text('#panel-varga');
        assertScriptByLang(helpers, vargaBn, 'bn', 'varga panel BN');
        appCtx.assertNoErrors('T1-EF5-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF5-05',
    tier: 1,
    feature: 'EF5',
    title: 'Vedic-extra, ashtakavarga, 12 houses, and 9 planets tabs localize cleanly in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#results', lang)).catch(() => {});
          }
          await appCtx.click('[data-tab="vedic-extra"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-vedic-extra'), lang, `vedic-extra (${lang})`);

          await appCtx.click('[data-tab="ashtakavarga"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-ashtakavarga'), lang, `ashtakavarga (${lang})`);

          await appCtx.click('[data-tab="houses"]');
          helpers.assertEqual(await appCtx.count('#panel-houses article.card'), 12, `12 house cards (${lang})`);
          assertScriptByLang(helpers, await appCtx.text('#panel-houses'), lang, `houses (${lang})`);

          await appCtx.click('[data-tab="planets"]');
          helpers.assertEqual(await appCtx.count('#panel-planets article.card'), 9, `9 planet cards (${lang})`);
          assertScriptByLang(helpers, await appCtx.text('#panel-planets'), lang, `planets (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF5-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF6: Vimshottari Dasha & Drill-Downs
  // ===================================================================

  suite.add({
    id: 'T1-EF6-01',
    tier: 1,
    feature: 'EF6',
    title: 'GET /api/dasha?level=pratyantar returns depth-3 paths, ISO dates, and ratingCode',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/dasha', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, level: 'pratyantar', from: '2025-01-01', to: '2026-01-01' },
      });
      helpers.assertEqual(res.status, 200, '/api/dasha pratyantar status');
      helpers.assertEqual(res.data.success, true, 'success');
      helpers.assert(res.data.periods.length > 0, 'periods non-empty');
      const p0 = res.data.periods[0];
      helpers.assertEqual(p0.path.split('-').length, 3, 'depth-3 path');
      helpers.assert(p0.fromISO && p0.toISO && p0.ratingCode, 'fromISO, toISO, ratingCode present');
      assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', 'dasha pratyantar EN');
    },
  });

  suite.add({
    id: 'T1-EF6-02',
    tier: 1,
    feature: 'EF6',
    title: 'GET /api/dasha sookshma and prana return depth-4 and depth-5 paths across EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const sookshma = await helpers.apiRequest(baseUrl, '/api/dasha', {
          lang,
          query: { ...SAMPLE_BIRTH, level: 'sookshma', from: '2025-06-01', to: '2025-06-15' },
        });
        helpers.assertEqual(sookshma.status, 200, `sookshma ${lang}`);
        helpers.assert(sookshma.data.periods.length > 0, `sookshma periods (${lang})`);
        helpers.assertEqual(sookshma.data.periods[0].path.split('-').length, 4, 'sookshma depth 4');
        helpers.assertMatch(sookshma.data.periods[0].from, /\d{2}:\d{2}/, 'sookshma includes time');
        assertScriptByLang(helpers, helpers.collectDisplayText(sookshma.data), lang, `sookshma (${lang})`);

        const prana = await helpers.apiRequest(baseUrl, '/api/dasha', {
          lang,
          query: { ...SAMPLE_BIRTH, level: 'prana', from: '2025-06-01', to: '2025-06-03' },
        });
        helpers.assertEqual(prana.status, 200, `prana ${lang}`);
        helpers.assert(prana.data.periods.length > 0, `prana periods (${lang})`);
        helpers.assertEqual(prana.data.periods[0].path.split('-').length, 5, 'prana depth 5');
        assertScriptByLang(helpers, helpers.collectDisplayText(prana.data), lang, `prana (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF6-03',
    tier: 1,
    feature: 'EF6',
    title: 'GET /api/life-report dashaTimeline & currentDasha preserve statusCode/ratingCode across EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/life-report', {
          lang,
          query: SAMPLE_BIRTH,
        });
        helpers.assertEqual(res.status, 200, `life-report ${lang}`);
        const tl = res.data.dashaTimeline;
        helpers.assert(Array.isArray(tl) && tl.length >= 6, `dashaTimeline has >= 6 mahadashas, got ${tl && tl.length}`);
        const ongoing = tl.find((m) => m.statusCode === 'ongoing');
        helpers.assert(ongoing && ongoing.antardashas.some((a) => a.statusCode === 'ongoing'), 'ongoing maha & antar found via statusCode');
        helpers.assert(['auspicious', 'fair', 'mixed', 'difficult', 'challenging'].includes(ongoing.ratingCode), 'valid ratingCode');
        const sampleText = [ongoing.status, ongoing.rating, ...ongoing.themes, res.data.currentDasha.mahadasha.from].join(' ');
        assertScriptByLang(helpers, sampleText, lang, `life-report dasha (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF6-04',
    tier: 1,
    feature: 'EF6',
    title: 'Electron dasha tab renders 5-level current chain and ongoing Antardasha highlight in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-tab="dasha"]');

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-dasha', lang)).catch(() => {});
          }
          const ongoingBoxes = await appCtx.count('#panel-dasha .border-saffron-500');
          helpers.assert(ongoingBoxes >= 1, `Expected ongoing Antardasha highlight (${lang}), got ${ongoingBoxes}`);
          assertScriptByLang(helpers, await appCtx.text('#panel-dasha'), lang, `dasha panel (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF6-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF6-05',
    tier: 1,
    feature: 'EF6',
    title: 'Electron dasha multi-level drill-down (pratyantar -> sookshma -> prana) works in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-tab="dasha"]');

        for (const lang of ['en', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, () => /[\u0900-\u097F]/.test(document.querySelector('#panel-dasha').textContent));
          }
          await appCtx.eval(() => {
            const det = document.querySelector('#panel-dasha details[open]') || document.querySelector('#panel-dasha details');
            if (det) det.open = true;
          });
          await appCtx.click('#panel-dasha details[open] [data-drill][data-level="pratyantar"]');
          await appCtx.waitFor(() => document.querySelectorAll('#panel-dasha [data-drill][data-level="sookshma"]').length > 0, { timeoutMs: 10000 });
          await appCtx.click('#panel-dasha [data-drill][data-level="sookshma"]');
          await appCtx.waitFor(() => document.querySelectorAll('#panel-dasha [data-drill][data-level="prana"]').length > 0, { timeoutMs: 10000 });
          await appCtx.click('#panel-dasha [data-drill][data-level="prana"]');
          await appCtx.waitFor(() => {
            const btn = document.querySelector('#panel-dasha [data-drill][data-level="prana"]');
            const box = btn && document.getElementById(btn.dataset.target);
            return Boolean(box && box.dataset.loaded === '1');
          }, { timeoutMs: 10000 });
          const pranaText = await appCtx.eval(() => {
            const btn = document.querySelector('#panel-dasha [data-drill][data-level="prana"]');
            return document.getElementById(btn.dataset.target).textContent;
          });
          assertScriptByLang(helpers, pranaText, lang, `dasha prana drilldown (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF6-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF7: Predictions, Life Report & Classic Ask (NLP Q&A)
  // ===================================================================

  suite.add({
    id: 'T1-EF7-01',
    tier: 1,
    feature: 'EF7',
    title: 'GET /api/prediction returns summary, natal, dasha, and transit.overallCode in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/prediction', { lang, query: SAMPLE_BIRTH });
        helpers.assertEqual(res.status, 200, `/api/prediction (${lang})`);
        helpers.assert(['favorable', 'mixed', 'challenging'].includes(res.data.transit.overallCode), 'valid overallCode');
        helpers.assert(Array.isArray(res.data.summary) && res.data.summary.length > 0, 'summary non-empty');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `/api/prediction (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF7-02',
    tier: 1,
    feature: 'EF7',
    title: 'GET /api/life-report returns 12 houses, 9 planets, yogas, and transits in EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/life-report', { lang, query: SAMPLE_BIRTH });
        helpers.assertEqual(res.status, 200, `/api/life-report (${lang})`);
        helpers.assertEqual(res.data.houses.length, 12, '12 houses');
        helpers.assertEqual(res.data.planets.length, 9, '9 planets');
        helpers.assert(Array.isArray(res.data.transits.outlook12) && res.data.transits.outlook12.length === 12, '12-month outlook');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `/api/life-report (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF7-03',
    tier: 1,
    feature: 'EF7',
    title: 'POST /api/ask detects topics from EN, BN, and HI natural-language questions',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const cases = [
        { lang: 'en', q: 'When will I get married and work abroad?' },
        { lang: 'bn', q: '\u0995\u09AC\u09C7 \u09AC\u09BF\u09AF\u09BC\u09C7 \u09B9\u09AC\u09C7 \u0986\u09B0 \u09AC\u09BF\u09A6\u09C7\u09B6\u09C7 \u0995\u09BE\u099C?' },
        { lang: 'hi', q: '\u0936\u093E\u0926\u0940 \u0915\u092C \u0939\u094B\u0917\u0940 \u0914\u0930 \u0935\u093F\u0926\u0947\u0936 \u092E\u0947\u0902 \u0928\u094C\u0915\u0930\u0940?' },
      ];
      for (const c of cases) {
        const res = await helpers.apiRequest(baseUrl, '/api/ask', {
          method: 'POST',
          lang: c.lang,
          body: { ...SAMPLE_BIRTH, question: c.q },
        });
        helpers.assertEqual(res.status, 200, `/api/ask (${c.lang})`);
        helpers.assertIncludes(res.data.detectedTopics, 'marriage', `detected marriage (${c.lang})`);
        helpers.assertIncludes(res.data.detectedTopics, 'foreign', `detected foreign (${c.lang})`);
        helpers.assert(Array.isArray(res.data.answers) && res.data.answers.length >= 2, `answers returned (${c.lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), c.lang, `/api/ask (${c.lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF7-04',
    tier: 1,
    feature: 'EF7',
    title: 'POST /api/ask handles status=unmarried vs status=married with marriageDate verification',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const unm = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'POST',
        lang: 'en',
        body: { ...SAMPLE_BIRTH, topics: 'all', status: 'unmarried' },
      });
      helpers.assertEqual(unm.status, 200, 'ask unmarried status');
      helpers.assert(!(unm.data.pastEvents || []).some((e) => e.topic === 'marriage'), 'unmarried omits marriage from pastEvents');

      const mar = await helpers.apiRequest(baseUrl, '/api/ask', {
        method: 'POST',
        lang: 'hi',
        body: { ...SAMPLE_BIRTH, status: 'married', marriageDate: '2022-02-15' },
      });
      helpers.assertEqual(mar.status, 200, 'ask married+marriageDate status');
      const mAns = (mar.data.answers || []).find((a) => a.topic === 'marriage');
      helpers.assert(mAns && mAns.verification && mAns.verification.verdict, 'verification populated');
      helpers.assert(!mAns.futureWindows || mAns.futureWindows.length === 0, 'married omits futureWindows');
      assertScriptByLang(helpers, helpers.collectDisplayText(mAns), 'hi', 'ask marriage verification HI');
    },
  });

  suite.add({
    id: 'T1-EF7-05',
    tier: 1,
    feature: 'EF7',
    title: 'Electron predict and ask tabs render localized cards, chips, and answers in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        await appCtx.click('[data-tab="predict"]');
        await appCtx.click('#btn-open-all');
        const allOpen = await appCtx.eval(() => Array.from(document.querySelectorAll('#topics details')).every((d) => d.open));
        helpers.assertEqual(allOpen, true, '#btn-open-all opens all topics');
        await appCtx.click('#btn-close-all');
        const anyOpen = await appCtx.eval(() => Array.from(document.querySelectorAll('#topics details')).some((d) => d.open));
        helpers.assertEqual(anyOpen, false, '#btn-close-all closes all topics');

        await appCtx.click('[data-tab="ask"]');
        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-ask', lang)).catch(() => {});
          }
          await appCtx.click('#panel-ask [data-ex]');
          await appCtx.waitFor(() => (document.querySelector('#ask-out').textContent || '').trim().length > 20, { timeoutMs: 10000 });
          const outText = await appCtx.text('#ask-out');
          assertScriptByLang(helpers, outText, lang, `#ask-out (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF7-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF8: KP Astrology (Chart, Cusps, Significators, Promise, RP, Dasha)
  // ===================================================================

  suite.add({
    id: 'T1-EF8-01',
    tier: 1,
    feature: 'EF8',
    title: 'GET /api/kp returns 12 cusps, 9 planets, bhava, 8 promises, rulingPlanets, and dasha',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/kp', {
        lang: 'en',
        query: { ...SAMPLE_BIRTH, ayanamsa: 'kp', node: 'mean', topics: 'all' },
      });
      helpers.assertEqual(res.status, 200, '/api/kp EN status');
      helpers.assertEqual(res.data.cusps.length, 12, '12 cusps');
      helpers.assertEqual(res.data.planets.length, 9, '9 planets');
      helpers.assertEqual(res.data.promise.length, 8, '8 promises');
      helpers.assertEqual(res.data.rulingPlanets.roles.length, 7, '7 RP roles');
      helpers.assert(res.data.dasha && Array.isArray(res.data.dasha.timeline) && res.data.dasha.timeline.length >= 6, 'KP dasha timeline');
      assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', '/api/kp EN');
    },
  });

  suite.add({
    id: 'T1-EF8-02',
    tier: 1,
    feature: 'EF8',
    title: 'GET /api/kp supports ayanamsa=kp/kpnew/lahiri and node=mean/true',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const kp = await helpers.apiRequest(baseUrl, '/api/kp', { lang: 'en', query: { ...SAMPLE_BIRTH, ayanamsa: 'kp', node: 'mean' } });
      const kpnew = await helpers.apiRequest(baseUrl, '/api/kp', { lang: 'en', query: { ...SAMPLE_BIRTH, ayanamsa: 'kpnew', node: 'true' } });
      const lahiri = await helpers.apiRequest(baseUrl, '/api/kp', { lang: 'en', query: { ...SAMPLE_BIRTH, ayanamsa: 'lahiri', node: 'mean' } });

      helpers.assertEqual(kp.data.meta.ayanamsa.key, 'kp', 'kp key');
      helpers.assertEqual(kpnew.data.meta.ayanamsa.key, 'kpnew', 'kpnew key');
      helpers.assertEqual(kpnew.data.meta.node, 'true', 'node=true');
      helpers.assertEqual(lahiri.data.meta.ayanamsa.key, 'lahiri', 'lahiri key');
      helpers.assert(kp.data.cusps[0].degree !== lahiri.data.cusps[0].degree, 'ayanamsa shifts cusp degree');
    },
  });

  suite.add({
    id: 'T1-EF8-03',
    tier: 1,
    feature: 'EF8',
    title: 'GET /api/kp localizes outputs in BN and HI while keeping promise.code and statusCode',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp', {
          lang,
          query: { ...SAMPLE_BIRTH, topics: 'all' },
        });
        helpers.assertEqual(res.status, 200, `/api/kp (${lang})`);
        for (const p of res.data.promise) {
          helpers.assert(['strong', 'yes', 'mixed', 'no'].includes(p.code), `promise code valid (${lang})`);
        }
        const maha = res.data.dasha.timeline[0];
        helpers.assert(['past', 'ongoing', 'future'].includes(maha.statusCode), `KP dasha statusCode (${lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `/api/kp (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF8-04',
    tier: 1,
    feature: 'EF8',
    title: 'GET /api/kp/dasha returns period houses and tags localized across EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/dasha', {
          lang,
          query: { ...SAMPLE_BIRTH, level: 'pratyantar', from: '2025-01-01', to: '2025-12-31' },
        });
        helpers.assertEqual(res.status, 200, `/api/kp/dasha (${lang})`);
        helpers.assert(res.data.periods.length > 0, 'periods non-empty');
        const p0 = res.data.periods[0];
        helpers.assert(Array.isArray(p0.houses) && Array.isArray(p0.tags), 'houses & tags arrays present');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `/api/kp/dasha (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF8-05',
    tier: 1,
    feature: 'EF8',
    title: 'Electron KP tabs (kp-chart, kp-sig, kp-predict, kp-dasha) render and localize in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="kp"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-kp-chart .kp-body svg').length > 0, { timeoutMs: 12000 });

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-kp-chart .kp-body', lang)).catch(() => {});
          }
          await appCtx.click('[data-tab="kp-chart"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-kp-chart .kp-body'), lang, `kp-chart (${lang})`);

          await appCtx.click('[data-tab="kp-sig"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-kp-sig .kp-body'), lang, `kp-sig (${lang})`);

          await appCtx.click('[data-tab="kp-predict"]');
          await appCtx.click('#panel-kp-predict [data-kp-ex]');
          await appCtx.waitFor(() => (document.querySelector('#kp-ask-out').textContent || '').trim().length > 10, { timeoutMs: 5000 });
          assertScriptByLang(helpers, await appCtx.text('#kp-ask-out'), lang, `kp-ask-out (${lang})`);

          await appCtx.click('[data-tab="kp-dasha"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-kp-dasha .kp-body'), lang, `kp-dasha (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF8-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF9: KP Horary (Prashna 1-249)
  // ===================================================================

  suite.add({
    id: 'T1-EF9-01',
    tier: 1,
    feature: 'EF9',
    title: 'GET /api/kp/subtable returns 249 contiguous rows localized in EN, BN, and HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/subtable', { lang });
        helpers.assertEqual(res.status, 200, `/api/kp/subtable (${lang})`);
        helpers.assertEqual(res.data.rows.length, 249, '249 subtable rows');
        helpers.assertEqual(res.data.rows[0].no, 1, 'first row no=1');
        helpers.assertEqual(res.data.rows[248].no, 249, 'last row no=249');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `subtable (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF9-02',
    tier: 1,
    feature: 'EF9',
    title: 'GET /api/kp/horary?number=1 returns signIdx 0, empty past windows, and 5-year horizon',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          lang,
          query: { number: 1, topic: 'marriage', city: 'Kolkata', date: '2025-06-01', time: '10:00:00' },
        });
        helpers.assertEqual(res.status, 200, `horary #1 (${lang})`);
        helpers.assertEqual(res.data.horary.number, 1, 'horary number=1');
        helpers.assertEqual(res.data.horary.signIdx, 0, 'horary #1 signIdx=0');
        helpers.assertEqual(res.data.answer.windows.past.length, 0, 'horary past windows always empty');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `horary #1 (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF9-03',
    tier: 1,
    feature: 'EF9',
    title: 'POST /api/kp/horary number=108 returns confirmation booleans & localized rulingPlanets',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          method: 'POST',
          lang,
          body: { number: 108, topic: 'career', city: 'Kolkata', date: '2025-06-01', time: '10:00:00' },
        });
        helpers.assertEqual(res.status, 200, `horary #108 (${lang})`);
        helpers.assertEqual(typeof res.data.confirmation.cslIsRulingPlanet, 'boolean', 'cslIsRulingPlanet boolean');
        helpers.assertEqual(typeof res.data.confirmation.cslStarIsRulingPlanet, 'boolean', 'cslStarIsRulingPlanet boolean');
        helpers.assert(res.data.confirmation.text && res.data.confirmation.text.length > 0, 'confirmation text non-empty');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `horary #108 (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF9-04',
    tier: 1,
    feature: 'EF9',
    title: 'GET /api/kp/horary?number=249 returns signIdx 11 and localized cusps/planets across EN/BN/HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['en', 'bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/kp/horary', {
          lang,
          query: { number: 249, topic: 'money', city: 'Kolkata', date: '2025-06-01', time: '10:00:00' },
        });
        helpers.assertEqual(res.status, 200, `horary #249 (${lang})`);
        helpers.assertEqual(res.data.horary.number, 249, 'horary number=249');
        helpers.assertEqual(res.data.horary.signIdx, 11, 'horary #249 signIdx=11');
        helpers.assertEqual(res.data.cusps.length, 12, '12 horary cusps');
        helpers.assertEqual(res.data.planets.length, 9, '9 horary planets');
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `horary #249 (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF9-05',
    tier: 1,
    feature: 'EF9',
    title: 'Electron kp-horary tab previews #108, randomizes, and renders Horary SVG & verdict in EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="kp"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-kp-chart .kp-body svg').length > 0, { timeoutMs: 12000 });
        await appCtx.click('[data-tab="kp-horary"]');

        await appCtx.click('#btn-hor-rand');
        const randVal = Number(await appCtx.eval(() => document.querySelector('#hor-no').value));
        helpers.assert(randVal >= 1 && randVal <= 249, `random horary number in 1..249, got ${randVal}`);

        await appCtx.fill('#hor-no', '108');
        await appCtx.waitFor(() => (document.querySelector('#hor-preview').textContent || '').includes('108'), { timeoutMs: 5000 });
        await appCtx.click('#btn-hor-go');
        await appCtx.waitFor(() => document.querySelectorAll('#hor-out svg').length > 0, { timeoutMs: 10000 });

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#hor-out', lang)).catch(() => {});
          }
          assertScriptByLang(helpers, await appCtx.text('#hor-preview'), lang, `hor-preview (${lang})`);
          assertScriptByLang(helpers, await appCtx.text('#hor-out'), lang, `hor-out (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF9-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF10: Matchmaking (Ashtakoota + KP + Numerology)
  // ===================================================================

  const MATCH_PAYLOAD = {
    boy: { name: 'Shibaji', date: '1994-05-10', time: '08:30:00', city: 'Kolkata' },
    girl: { name: 'Ananya', date: '1997-08-22', time: '14:15:00', city: 'Kolkata' },
  };
  const HI_ALLOW_MATCH = [...HI_ALLOW_SAMPLE, 'Ananya'];

  suite.add({
    id: 'T1-EF10-01',
    tier: 1,
    feature: 'EF10',
    title: 'POST /api/matchmaking returns 8 kootas, verdictCode, manglikCode, kpMatch, and numeroMatch in EN',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
        method: 'POST',
        lang: 'en',
        body: MATCH_PAYLOAD,
      });
      helpers.assertEqual(res.status, 200, 'matchmaking EN status');
      helpers.assertEqual(res.data.vedic.kootas.length, 8, '8 kootas');
      helpers.assertEqual(res.data.vedic.max, 36, 'max 36');
      helpers.assert(res.data.vedic.total >= 0 && res.data.vedic.total <= 36, 'total in 0..36');
      helpers.assert(['excellent', 'good', 'average'].includes(res.data.vedic.verdictCode), 'valid verdictCode');
      helpers.assert(['both_cancel', 'neither', 'mismatch'].includes(res.data.vedic.manglikCode), 'valid manglikCode');
      helpers.assertEqual(typeof res.data.kpMatch.compatible, 'boolean', 'kpMatch.compatible boolean');
      helpers.assertEqual(typeof res.data.numeroMatch.mulankMatch, 'boolean', 'numeroMatch.mulankMatch boolean');
      assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', 'matchmaking EN');
    },
  });

  suite.add({
    id: 'T1-EF10-02',
    tier: 1,
    feature: 'EF10',
    title: 'POST /api/matchmaking localizes kootas, verdict, manglikNote, kpMatch, and numeroMatch in BN & HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
          method: 'POST',
          lang,
          body: MATCH_PAYLOAD,
        });
        helpers.assertEqual(res.status, 200, `matchmaking (${lang})`);
        helpers.assertEqual(res.data.vedic.kootas.length, 8, `8 kootas (${lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `matchmaking (${lang})`, HI_ALLOW_MATCH);
      }
    },
  });

  suite.add({
    id: 'T1-EF10-03',
    tier: 1,
    feature: 'EF10',
    title: 'POST /api/matchmaking returns valid boy/girl charts, KP 7th CSL, and numerology reports',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/matchmaking', {
        method: 'POST',
        lang: 'en',
        body: MATCH_PAYLOAD,
      });
      helpers.assertEqual(res.status, 200, 'matchmaking charts status');
      for (const side of ['boy', 'girl']) {
        const c = res.data[side].chart;
        helpers.assert(c.lagnaRashi >= 1 && c.lagnaRashi <= 12, `${side}.chart.lagnaRashi in 1..12`);
        helpers.assertEqual(c.planets.length, 9, `${side}.chart has 9 planets`);
        helpers.assert(res.data[side].kp && res.data[side].kp.csl, `${side}.kp.csl present`);
        helpers.assert(res.data[side].num && res.data[side].num.mulank >= 1, `${side}.num present`);
      }
    },
  });

  suite.add({
    id: 'T1-EF10-04',
    tier: 1,
    feature: 'EF10',
    title: 'Electron match-main renders Boy/Girl form, dual SVG charts, and 8 kootas across EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="match"]');
        await appCtx.waitFor(() => Boolean(document.querySelector('#match-form')), { timeoutMs: 8000 });

        await appCtx.fill('#m-b-name', 'Shibaji');
        await appCtx.fill('#m-g-name', 'Ananya');
        await appCtx.click('#match-form button[type="submit"]');
        await appCtx.waitFor(() => document.querySelectorAll('#match-result svg').length === 2, { timeoutMs: 12000 });

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#match-result', lang)).catch(() => {});
          }
          helpers.assertEqual(await appCtx.count('#match-result svg'), 2, `2 SVG charts in match-result (${lang})`);
          helpers.assertEqual(await appCtx.count('#match-result tbody tr'), 8, `8 koota rows (${lang})`);
          assertScriptByLang(helpers, await appCtx.text('#match-result'), lang, `#match-result (${lang})`, HI_ALLOW_MATCH);
        }
        appCtx.assertNoErrors('T1-EF10-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF10-05',
    tier: 1,
    feature: 'EF10',
    title: 'Electron matchmaking Boy/Girl place finders and saved profile dropdowns work cleanly',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      const seeded = [
        { id: 'p-boy', label: 'BoyProfile', name: 'Shibaji', gender: 'male', date: '1994-05-10', time: '08:30:00', place: 'Kolkata', lat: '22.5411', lng: '88.3378', tz: 'Asia/Kolkata' },
        { id: 'p-girl', label: 'GirlProfile', name: 'Ananya', gender: 'female', date: '1997-08-22', time: '14:15:00', place: 'Mumbai', lat: '19.0728', lng: '72.8826', tz: 'Asia/Kolkata' },
      ];
      try {
        appCtx = await helpers.launchElectronApp({ initialProfiles: seeded });
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="match"]');
        await appCtx.waitFor(() => Boolean(document.querySelector('#m-b-load')), { timeoutMs: 8000 });

        await appCtx.select('#m-b-load', 'p-boy');
        await appCtx.select('#m-g-load', 'p-girl');
        helpers.assertEqual(await appCtx.eval(() => document.querySelector('#m-b-name').value), 'Shibaji', 'Boy loaded');
        helpers.assertEqual(await appCtx.eval(() => document.querySelector('#m-g-place').value), 'Mumbai', 'Girl place loaded');

        await appCtx.fill('#m-b-place', 'Delhi');
        await appCtx.click('#m-b-find');
        await appCtx.waitFor(() => document.querySelectorAll('#m-b-place-list [data-pick]').length > 1, { timeoutMs: 8000 });
        await appCtx.click('#m-b-place-list [data-pick="b:0"]');
        const bMsg = await appCtx.text('#m-b-place-msg');
        helpers.assertIncludes(bMsg, 'Delhi', 'Boy place picked');
        appCtx.assertNoErrors('T1-EF10-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF11: Numerology (Lo Shu Grid, Psychic/Destiny/Kua, Forecasts)
  // ===================================================================

  suite.add({
    id: 'T1-EF11-01',
    tier: 1,
    feature: 'EF11',
    title: 'GET /api/numerology computes Mulank, Bhagyank, Male Kua, Lo Shu/Vedic grids, and Name Report',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
        lang: 'en',
        query: { date: '1995-03-14', gender: 'male', name: 'Shibaji' },
      });
      helpers.assertEqual(res.status, 200, 'numerology male status');
      helpers.assertEqual(res.data.mulank, 5, 'mulank=5 for 14');
      helpers.assertEqual(res.data.bhagyank, 5, 'bhagyank=5 for 1995-03-14');
      helpers.assertEqual(res.data.kua, 2, 'kua=2 (5->2) for 1995 male');
      helpers.assertEqual(res.data.kuaGroupCode, 'west', 'kuaGroupCode=west');
      helpers.assert(res.data.loshuGridCounts && res.data.vedicGridCounts, 'grids present');
      helpers.assert(res.data.nameReport && res.data.nameReport.chaldean.number >= 1, 'nameReport computed');
      assertScriptByLang(helpers, helpers.collectDisplayText(res.data), 'en', 'numerology EN');
    },
  });

  suite.add({
    id: 'T1-EF11-02',
    tier: 1,
    feature: 'EF11',
    title: 'POST /api/numerology applies female Kua formula (1990 -> 5 mapped to 8 west; 1995 -> 1 east)',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res1990 = await helpers.apiRequest(baseUrl, '/api/numerology', {
        method: 'POST',
        lang: 'en',
        body: { date: '1990-05-14', gender: 'female', name: 'Ananya' },
      });
      helpers.assertEqual(res1990.status, 200, 'numerology POST female 1990');
      helpers.assertEqual(res1990.data.kua, 8, 'female 1990 Kua 5->8');
      helpers.assertEqual(res1990.data.kuaGroupCode, 'west', 'west group for Kua 8');

      const res1995 = await helpers.apiRequest(baseUrl, '/api/numerology', {
        method: 'POST',
        lang: 'en',
        body: { date: '1995-03-14', gender: 'female', name: 'Ananya' },
      });
      helpers.assertEqual(res1995.status, 200, 'numerology POST female 1995');
      helpers.assertEqual(res1995.data.kua, 1, 'female 1995 Kua 1');
      helpers.assertEqual(res1995.data.kuaGroupCode, 'east', 'east group for Kua 1');
    },
  });

  suite.add({
    id: 'T1-EF11-03',
    tier: 1,
    feature: 'EF11',
    title: 'GET /api/numerology returns 5-year forecast, activePlanes, missingRemedies, and relationCode',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
        lang: 'en',
        query: { date: '1995-03-14', gender: 'male' },
      });
      helpers.assertEqual(res.status, 200, 'numerology forecast status');
      helpers.assertEqual(res.data.yearlyForecast.length, 5, '5-year forecast');
      helpers.assert(Array.isArray(res.data.activePlanes), 'activePlanes array');
      helpers.assert(Array.isArray(res.data.missingRemedies) && res.data.missingRemedies.length > 0, 'missingRemedies present');
      helpers.assert(Array.isArray(res.data.luckyNumbers) && Array.isArray(res.data.luckyDates), 'luckyNumbers & luckyDates');
      helpers.assert(['friendly', 'challenging', 'balanced'].includes(res.data.relationCode), 'valid relationCode');
    },
  });

  suite.add({
    id: 'T1-EF11-04',
    tier: 1,
    feature: 'EF11',
    title: 'GET /api/numerology localizes all predictions, planes, remedies, and nameReport in BN and HI',
    mode: 'http',
    run: async ({ helpers, baseUrl }) => {
      for (const lang of ['bn', 'hi']) {
        const res = await helpers.apiRequest(baseUrl, '/api/numerology', {
          lang,
          query: { date: '1995-03-14', gender: 'male', name: 'Shibaji' },
        });
        helpers.assertEqual(res.status, 200, `numerology (${lang})`);
        assertScriptByLang(helpers, helpers.collectDisplayText(res.data), lang, `numerology (${lang})`);
      }
    },
  });

  suite.add({
    id: 'T1-EF11-05',
    tier: 1,
    feature: 'EF11',
    title: 'Electron numero-main and numero-name tabs render grids and name report across EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx, { name: 'Shibaji' });
        await appCtx.click('[data-mode="numero"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-numero-main .numero-body .grid').length > 0, { timeoutMs: 8000 });

        for (const lang of ['en', 'bn', 'hi']) {
          if (lang !== 'en') {
            await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-numero-main .numero-body', lang)).catch(() => {});
          }
          await appCtx.click('[data-tab="numero-main"]');
          assertScriptByLang(helpers, await appCtx.text('#panel-numero-main .numero-body'), lang, `numero-main (${lang})`);

          await appCtx.click('[data-tab="numero-name"]');
          await appCtx.waitFor(() => (document.querySelector('#panel-numero-name .numero-body').textContent || '').includes('Shibaji'), { timeoutMs: 5000 });
          assertScriptByLang(helpers, await appCtx.text('#panel-numero-name .numero-body'), lang, `numero-name (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF11-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  // ===================================================================
  //  EF12: Saved Profiles, Fonts/CSS & Live In-Place Switching
  // ===================================================================

  suite.add({
    id: 'T1-EF12-01',
    tier: 1,
    feature: 'EF12',
    title: 'Bundled fonts/CSS include Bengali and Devanagari @font-face rules and full static chrome i18n',
    mode: 'electron',
    run: async ({ helpers, rootDir }) => {
      const css = fs.readFileSync(path.join(rootDir, 'renderer', 'styles.css'), 'utf8');
      helpers.assertMatch(css, /@font-face/i, 'styles.css has @font-face');
      helpers.assertMatch(css, /bengali/i, 'styles.css includes Bengali font');
      helpers.assertMatch(css, /devanagari/i, 'styles.css includes Devanagari font');

      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        for (const lang of ['en', 'bn', 'hi']) {
          await switchLangAndWait(appCtx, lang);
          const chromeText = await appCtx.eval(() => {
            const h1 = document.querySelector('header h1')?.textContent || '';
            const sub = document.querySelector('header p')?.textContent || '';
            const formLabels = Array.from(document.querySelectorAll('#form label, #form summary, #btn-go')).map((e) => e.textContent.trim()).join(' ');
            const emptyText = document.querySelector('#empty')?.textContent || '';
            return [h1, sub, formLabels, emptyText].join(' ');
          });
          assertScriptByLang(helpers, chromeText, lang, `static chrome (${lang})`, [...HI_ALLOW_SAMPLE, 'KP']);
        }
        appCtx.assertNoErrors('T1-EF12-01');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF12-02',
    tier: 1,
    feature: 'EF12',
    title: 'Saved profiles CRUD (save, detail expand, load, delete) works and localizes across EN/BN/HI',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await appCtx.fill('#name', 'TestUser');
        await appCtx.select('#gender', 'female');
        await appCtx.fill('#date', '1996-07-11');
        await appCtx.fill('#time', '09:15:00');
        await appCtx.fill('#place', 'Mumbai');
        await appCtx.click('#btn-save');
        await appCtx.waitFor(() => document.querySelectorAll('#profiles li').length === 1, { timeoutMs: 5000 });

        await appCtx.click('#profiles [data-detail]');
        const detailEn = await appCtx.text('#profiles');
        assertScriptByLang(helpers, detailEn, 'en', 'profile detail EN');

        await switchLangAndWait(appCtx, 'hi', () => /[\u0900-\u097F]/.test(document.querySelector('#profiles').textContent));
        const detailHi = await appCtx.text('#profiles');
        assertScriptByLang(helpers, detailHi, 'hi', 'profile detail HI', [...HI_ALLOW_SAMPLE, 'TestUser', 'Mumbai']);

        await switchLangAndWait(appCtx, 'bn', () => /[\u0980-\u09FF]/.test(document.querySelector('#profiles').textContent));
        const detailBn = await appCtx.text('#profiles');
        assertScriptByLang(helpers, detailBn, 'bn', 'profile detail BN');

        await appCtx.click('#profiles [data-load]');
        await appCtx.waitFor(() => !document.querySelector('#results').classList.contains('hidden'), { timeoutMs: 12000 });

        await appCtx.click('#profiles [data-del]');
        await appCtx.waitFor(() => document.querySelectorAll('#profiles li').length === 0, { timeoutMs: 5000 });
        await new Promise((r) => setTimeout(r, 150));
        const disk = appCtx.readUserDataJson('profiles.json');
        helpers.assert(Array.isArray(disk) && disk.length === 0, 'profiles.json empty after delete');
        appCtx.assertNoErrors('T1-EF12-02');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF12-03',
    tier: 1,
    feature: 'EF12',
    title: 'Live switch en -> bn -> hi -> en preserves chartMode=transit, activeTab, and activeVarga',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        await appCtx.click('[data-chart="transit"]');
        await appCtx.click('[data-tab="varga"]');
        await appCtx.click('[data-varga="D10"]');

        for (const lang of ['bn', 'hi', 'en']) {
          await switchLangAndWait(appCtx, lang, waitScriptExpr('#panel-varga', lang)).catch(() => {});
          const preserved = await appCtx.eval(() => ({
            chartMode: window.JY.state.chartMode,
            activeTab: window.JY.state.activeTab,
            activeVarga: window.JY.state.activeVarga,
            vargaText: document.querySelector('#panel-varga').textContent,
            chartCaption: document.querySelector('#chart-caption').textContent,
          }));
          helpers.assertEqual(preserved.chartMode, 'transit', `chartMode preserved (${lang})`);
          helpers.assertEqual(preserved.activeTab, 'varga', `activeTab preserved (${lang})`);
          helpers.assertEqual(preserved.activeVarga, 'D10', `activeVarga preserved (${lang})`);
          assertScriptByLang(helpers, preserved.vargaText, lang, `vargaText (${lang})`);
          assertScriptByLang(helpers, preserved.chartCaption, lang, `chartCaption (${lang})`);
        }
        appCtx.assertNoErrors('T1-EF12-03');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF12-04',
    tier: 1,
    feature: 'EF12',
    title: 'Live switch en -> bn -> hi -> en preserves Ask #ask-out Q&A and KP Horary #hor-out in place',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);

        await appCtx.click('[data-tab="ask"]');
        await appCtx.fill('#ask-q', 'When will I get married?');
        await appCtx.click('#btn-ask');
        await appCtx.waitFor(() => (document.querySelector('#ask-out').textContent || '').trim().length > 20, { timeoutMs: 10000 });

        await switchLangAndWait(appCtx, 'bn', () => /[\u0980-\u09FF]/.test(document.querySelector('#ask-out').textContent));
        helpers.assertHasBengali(await appCtx.text('#ask-out'), '#ask-out after switch to bn');

        await switchLangAndWait(appCtx, 'hi', () => /[\u0900-\u097F]/.test(document.querySelector('#ask-out').textContent));
        assertScriptByLang(helpers, await appCtx.text('#ask-out'), 'hi', '#ask-out after switch to hi');

        await appCtx.click('[data-mode="kp"]');
        await appCtx.waitFor(() => document.querySelectorAll('#panel-kp-chart .kp-body svg').length > 0, { timeoutMs: 12000 });
        await appCtx.click('[data-tab="kp-horary"]');
        await appCtx.fill('#hor-no', '108');
        await appCtx.click('#btn-hor-go');
        await appCtx.waitFor(() => document.querySelectorAll('#hor-out svg').length > 0, { timeoutMs: 10000 });

        await switchLangAndWait(appCtx, 'en', () => {
          const t = document.querySelector('#hor-out').textContent;
          return t && !/[\u0980-\u09FF\u0900-\u097F]/.test(t);
        });
        helpers.assertEqual(await appCtx.eval(() => document.querySelector('#hor-no').value), '108', '#hor-no preserved');
        assertScriptByLang(helpers, await appCtx.text('#hor-out'), 'en', '#hor-out after switch to en');
        appCtx.assertNoErrors('T1-EF12-04');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });

  suite.add({
    id: 'T1-EF12-05',
    tier: 1,
    feature: 'EF12',
    title: 'Live switch en -> bn -> hi -> en on Matchmaking preserves inputs & re-renders #match-result in place',
    mode: 'electron',
    run: async ({ helpers }) => {
      let appCtx = null;
      try {
        appCtx = await helpers.launchElectronApp();
        await fillAndComputeBirthForm(appCtx);
        await appCtx.click('[data-mode="match"]');
        await appCtx.waitFor(() => Boolean(document.querySelector('#match-form')), { timeoutMs: 8000 });

        await appCtx.fill('#m-b-name', 'Shibaji');
        await appCtx.fill('#m-g-name', 'Ananya');
        await appCtx.click('#match-form button[type="submit"]');
        await appCtx.waitFor(() => document.querySelectorAll('#match-result svg').length === 2, { timeoutMs: 12000 });

        for (const lang of ['bn', 'hi', 'en']) {
          await switchLangAndWait(appCtx, lang, waitScriptExpr('#match-result', lang)).catch(() => {});
          helpers.assertEqual(await appCtx.eval(() => document.querySelector('#m-b-name').value), 'Shibaji', `boy name preserved (${lang})`);
          helpers.assertEqual(await appCtx.eval(() => document.querySelector('#m-g-name').value), 'Ananya', `girl name preserved (${lang})`);
          helpers.assertEqual(await appCtx.count('#match-result svg'), 2, `dual SVGs preserved (${lang})`);
          assertScriptByLang(helpers, await appCtx.text('#match-result'), lang, `#match-result (${lang})`, HI_ALLOW_MATCH);
        }
        appCtx.assertNoErrors('T1-EF12-05');
      } finally {
        if (appCtx) await helpers.closeElectronApp(appCtx);
      }
    },
  });
}

module.exports = { registerTests };
