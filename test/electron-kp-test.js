// KP ট্যাবগুলোর UI পরীক্ষা: আসল Electron উইন্ডো, ফর্ম ভরে, সব KP ট্যাব, প্রশ্ন-উত্তর, হোরারি, KP PDF
process.env.GEOCODER_OFFLINE = '1';
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { createApp } = require('../server/server');

const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let fails = 0;
const ok = (c, m) => {
  if (!c) fails++;
  console.log((c ? 'PASS' : 'FAIL') + '  ' + m);
};

// Helper to set React controlled input/select values reliably
const setReactVal = (selector, value) => `
  (function() {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return;
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  })()
`;

app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async () => {
  // Register all IPC handlers used by the React renderer
  let memSettings = { lang: 'bn' };
  let memProfiles = [];
  ipcMain.handle('load-settings', () => memSettings);
  ipcMain.handle('save-settings', (_e, s) => {
    memSettings = { ...memSettings, ...(s || {}) };
    return { saved: true };
  });
  ipcMain.handle('load-profiles', () => memProfiles);
  ipcMain.handle('save-profiles', (_e, list) => {
    memProfiles = Array.isArray(list) ? list : [];
    return { saved: true };
  });
  let memAiChats = {};
  ipcMain.handle('load-ai-chats', () => memAiChats);
  ipcMain.handle('save-ai-chats', (_e, chats) => {
    memAiChats = chats && typeof chats === 'object' ? chats : {};
    return { saved: true };
  });
  ipcMain.handle('get-update-status', () => ({ state: 'idle' }));
  ipcMain.handle('get-app-version', () => ({ version: require('../package.json').version }));
  ipcMain.handle('check-for-updates', () => ({ ok: true, updateAvailable: false }));
  ipcMain.handle('download-update', () => ({ ok: false }));
  ipcMain.handle('install-update', () => ({ ok: false }));
  ipcMain.handle('get-system-info', () => ({ platform: process.platform, arch: process.arch, version: require('../package.json').version }));
  ipcMain.handle('submit-github-issue', () => ({ ok: false, error: 'Test mock' }));
  ipcMain.handle('web-search-sandbox', () => ({ ok: true, results: [] }));
  ipcMain.handle('dev-server-status', () => ({ running: false, port: 3457, url: 'http://127.0.0.1:3457', mcpUrl: 'http://127.0.0.1:3457/mcp', mcpScriptPath: 'server/mcp.js' }));
  ipcMain.handle('dev-server-start', () => ({ running: false, port: 3457 }));
  ipcMain.handle('dev-server-stop', () => ({ running: false }));
  ipcMain.handle('open-external', () => true);
  ipcMain.handle('ai-models', () => ({ ok: true, models: [] }));
  ipcMain.handle('ai-chat', () => ({ ok: false, error: 'Test mock' }));
  ipcMain.handle('save-pdf', async (event, name) => {
    const data = await event.sender.printToPDF({ printBackground: true, pageSize: 'A4' });
    fs.writeFileSync(path.join(OUT, name), data);
    return { saved: true, filePath: path.join(OUT, name) };
  });

  const srv = createApp({ staticDir: path.join(__dirname, '..', 'dist') });
  const server = await new Promise((res) => {
    const s = srv.listen(0, '127.0.0.1', () => res(s));
  });

  try {
    const win = new BrowserWindow({
      width: 1400,
      height: 1000,
      show: true,
      webPreferences: {
        preload: path.join(__dirname, '..', 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    win.webContents.on('console-message', (ev, legacyLevel, legacyMsg, legacyLine, legacySrc) => {
      const level = typeof ev?.level === 'number' ? ev.level : legacyLevel;
      const msg = ev?.message ?? legacyMsg;
      const line = ev?.lineNumber ?? legacyLine;
      const src = ev?.sourceId ?? legacySrc;
      if (level >= 2) errors.push(`[console ${level}] ${msg} (${path.basename(src || '')}:${line})`);
    });
    win.webContents.on('render-process-gone', (_e, d) => errors.push('render gone ' + d.reason));

    await win.loadURL(`http://127.0.0.1:${server.address().port}/`);
    const js = (code) => win.webContents.executeJavaScript(code);
    const shot = async (name, h) => {
      if (h) win.setContentSize(1400, Math.min(Math.max(h, 900), 3400));
      await sleep(300);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(`${OUT}/${name}.png`, img.toPNG());
    };
    const waitFor = async (cond, ms = 15000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        if (await js(cond)) return true;
        await sleep(150);
      }
      return false;
    };

    await js(`
      document.getElementById('name').value='শিবাজী';
      document.getElementById('gender').value='male';
      document.getElementById('date').value='1995-03-14';
      document.getElementById('time').value='06:30:00';
      document.getElementById('place').value='Kolkata, West Bengal, India';
      document.getElementById('lat').value='22.5726';
      document.getElementById('lng').value='88.3639';
      document.getElementById('tz').value='Asia/Kolkata';
      document.getElementById('status').value='unmarried';
      document.documentElement.classList.remove('dark');
    `);
    await js(`window.__jyotish.compute()`);
    const classicOk = await waitFor(`!!document.getElementById('results')`);
    ok(classicOk, 'classic results rendered');
    if (!classicOk) {
      const diag = await js(`(async () => {
        const txt = (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 350);
        let apiStatus = 'unknown';
        try {
          const r = await fetch('/api/life-report?date=1995-03-14&time=06:30:00&gender=male&lat=22.5726&lng=88.3639&tz=Asia/Kolkata&city=Kolkata');
          const j = await r.json();
          apiStatus = r.status + ' success=' + j.success + ' ' + (j.message || j.error || '');
        } catch (e) { apiStatus = 'ERR ' + e.message; }
        return JSON.stringify({
          url: location.href,
          hasHook: !!window.__jyotish,
          hasLife: !!(window.__jyotish && window.__jyotish.state && window.__jyotish.state.life),
          apiStatus,
          formError: (document.querySelector('[role="alert"], .text-red-600, .text-red-500')?.innerText || '').slice(0, 200),
          body: txt
        });
      })()`);
      console.log('  CLASSIC DIAGNOSTIC:', diag);
    }
    ok((await js(`document.querySelectorAll('#mode-tabs button').length`)) === 4, '4 mode tabs (classic, kp, numero, match)');
    ok((await js(`document.querySelectorAll('#tabs button').length`)) === 10, '10 classic sub-tabs rendered');
    ok(await js(`!!document.querySelector('#btn-pdf-kp') && !document.getElementById('btn-pdf-kp').classList.contains('hidden')`), 'KP PDF button visible in desktop app');

    // ---- KP ট্যাব ১ (প্রথমবার ডেটা আনে)
    await js(`window.__jyotish.setTab('kp-chart')`);
    ok(await waitFor(`!!document.querySelector('#panel-kp-chart table')`), 'KP chart tab loads data lazily');
    ok((await js(`document.querySelectorAll('#tabs button').length`)) === 5, '5 KP sub-tabs rendered');
    ok((await js(`document.querySelectorAll('#panel-kp-chart tbody')[0]?.querySelectorAll('tr').length || 0`)) === 12, 'cusp table has 12 rows');
    ok((await js(`document.querySelectorAll('#panel-kp-chart tbody')[1]?.querySelectorAll('tr').length || 0`)) === 9, 'planet table has 9 rows');
    ok(await js(`!!document.querySelector('#panel-kp-chart svg polygon')`), 'KP North Indian chart SVG drawn');
    await shot('kp-light-chart', await js(`document.documentElement.scrollHeight`));

    for (const [tab, mode] of [['kp-sig', 'light'], ['kp-predict', 'light'], ['kp-dasha', 'light'], ['kp-horary', 'light']]) {
      await js(`window.__jyotish.setTab('${tab}')`);
      await sleep(300);
      await shot(`kp-${mode}-${tab.replace('kp-', '')}`, await js(`document.documentElement.scrollHeight`));
    }

    // ---- সিগনিফিকেটর
    await js(`window.__jyotish.setTab('kp-sig')`);
    ok((await js(`document.querySelectorAll('#panel-kp-sig tbody')[0]?.querySelectorAll('tr').length || 0`)) === 12, 'house significator table has 12 rows');

    // ---- প্রশ্ন-উত্তর
    await js(`window.__jyotish.setTab('kp-predict')`);
    await sleep(200);
    await js(setReactVal('#kp-q', 'কবে বিয়ে হবে আর বিদেশে কাজের সুযোগ আছে কি?'));
    await js(`document.getElementById('btn-kp-ask').click()`);
    await sleep(600);
    ok((await js(`document.querySelectorAll('#kp-ask-out > div.rounded-2xl').length`)) >= 2, 'KP Q&A shows an answer card for each detected topic (marriage, foreign, career…)');
    console.log('  answer text:', await js(`(document.querySelector('#kp-ask-out')?.innerText || '').replace(/\\s+/g,' ').slice(0,420)`));
    ok((await js(`document.querySelectorAll('#kp-topics > details').length`)) === 8, '8 topic cards in KP prediction');

    // ---- দশা ড্রিল-ডাউন (চলমান অন্তর্দশা → প্রত্যন্তর → সূক্ষ্ম)
    await js(`window.__jyotish.setTab('kp-dasha')`);
    await sleep(300);
    const cur = `[...document.querySelectorAll('#panel-kp-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500'))`;
    await js(`(function(){ const c=${cur}; if(c) c.querySelector('[data-kpdrill]')?.click(); })()`);
    await sleep(1200);
    await js(`(function(){ const c=${cur}; const b=c && c.querySelector('[data-level=sookshma]'); if(b) b.click(); })()`);
    await sleep(1200);
    const drill = await js(`(function(){ const c=${cur}; return JSON.stringify({prat: c ? c.querySelectorAll('[data-level=sookshma]').length : 0, sook: c ? c.querySelectorAll('[data-level=prana]').length : 0}); })()`);
    console.log('  drill:', drill);
    ok(JSON.parse(drill).prat >= 3 && JSON.parse(drill).sook >= 3, 'KP dasha drill-down: pratyantar and sookshma lists load');
    await js(`(function(){ const c=${cur}; if(c){ c.scrollIntoView({block:'start'}); window.scrollBy(0,-90); } })()`);
    win.setContentSize(1400, 1000);
    await shot('kp-light-dasha-drill');

    // ---- হোরারি
    await js(`window.__jyotish.setTab('kp-horary')`);
    await sleep(200);
    await js(setReactVal('#hor-no', '108'));
    await sleep(800);
    console.log('  preview:', await js(`document.getElementById('hor-preview')?.innerText || ''`));
    await js(setReactVal('#hor-topic', 'marriage'));
    await js(`document.getElementById('btn-hor-go').click()`);
    ok(await waitFor(`!!document.querySelector('#hor-out svg')`), 'horary result with chart rendered');
    ok(await js(`!document.getElementById('panel-kp-horary').classList.contains('print-skip')`), 'horary panel included in KP PDF once a result exists');
    console.log('  verdict:', await js(`(document.querySelector('#hor-out')?.innerText || '').replace(/\\s+/g,' ').slice(0,300)`));
    await shot('kp-light-horary-result', await js(`document.documentElement.scrollHeight`));

    // ভুল নম্বর
    await js(setReactVal('#hor-no', '300'));
    await js(`document.getElementById('btn-hor-go').click()`);
    await sleep(300);
    ok(await js(`!!document.getElementById('hor-error') && !document.getElementById('hor-error').classList.contains('hidden')`), 'out-of-range number shows an error');

    // ---- রাত মোড
    await js(`document.documentElement.classList.add('dark')`);
    for (const t of ['kp-chart', 'kp-predict']) {
      await js(`window.__jyotish.setTab('${t}')`);
      await shot(`kp-dark-${t.replace('kp-', '')}`, await js(`document.documentElement.scrollHeight`));
    }
    await js(`document.documentElement.classList.remove('dark')`);

    // ---- KP PDF (ও classic PDF আলাদা): মোড অনুযায়ী প্যানেল দেখায় কি
    const pdfCheck = async (mode) => {
      await js(`window.__jyotish.ensureKp().then(()=>{ window.__jyotish.setPrintMode('${mode}'); document.body.classList.add('print-all','print-only-${mode}'); })`);
      await sleep(500);
      await js(`document.querySelectorAll('details').forEach(d=>d.open=true)`);
      await sleep(200);
      const vis = await js(`JSON.stringify([...document.querySelectorAll('.tab-panel')].filter(p=>getComputedStyle(p).display!=='none').map(p=>p.id))`);
      const pdf = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
      fs.writeFileSync(`${OUT}/report-${mode}.pdf`, pdf);
      await js(`document.body.classList.remove('print-all','print-only-${mode}'); window.__jyotish.setPrintMode(null);`);
      return { vis: JSON.parse(vis), bytes: pdf.length };
    };
    const kpPdf = await pdfCheck('kp');
    console.log('  KP PDF panels:', kpPdf.vis.join(','), kpPdf.bytes, 'bytes');
    ok(kpPdf.vis.length >= 4 && kpPdf.vis.every((id) => id.startsWith('panel-kp-')), 'KP PDF prints only KP panels');
    const clPdf = await pdfCheck('classic');
    console.log('  classic PDF panels:', clPdf.vis.join(','), clPdf.bytes, 'bytes');
    ok(clPdf.vis.length === 10 && clPdf.vis.every((id) => !id.startsWith('panel-kp-')), 'classic PDF prints only classic panels');

    // ---- আসল makePdf ফ্লো (হেডার, ব্যানার, মোড, পরে সব আগের অবস্থায় ফেরা)
    await js(`window.__jyotish.setTab('kp-chart'); document.documentElement.classList.add('dark')`);
    const bannerBefore = await js(`document.getElementById('banner').textContent`);
    await js(`window.__jyotish.makePdf('kp')`);
    ok(fs.existsSync(path.join(OUT, 'শিবাজী-kp.pdf')), 'real makePdf("kp") saved শিবাজী-kp.pdf via the IPC handler');
    ok(await js(`document.documentElement.classList.contains('dark')`), 'dark mode restored after PDF');
    ok((await js(`!document.body.classList.contains('print-all') && document.getElementById('banner').textContent`)) === bannerBefore, 'print classes removed and banner restored');
    await js(`window.__jyotish.makePdf('classic')`);
    ok(fs.existsSync(path.join(OUT, 'শিবাজী-jyotish.pdf')), 'real makePdf("classic") saved শিবাজী-jyotish.pdf');
    await js(`document.documentElement.classList.remove('dark')`);

    // ---- KP সেটিং বদলালে ডেটা নতুন করে আসে
    await js(`window.__jyotish.setTab('kp-chart')`);
    const before = await js(`document.querySelectorAll('#panel-kp-chart tbody')[0]?.querySelectorAll('tr')[0]?.innerText.replace(/\\s+/g,' ') || ''`);
    await js(setReactVal('#kp-ayanamsa', 'lahiri'));
    await waitFor(`/লাহিড়ী/.test(document.querySelector('#panel-kp-chart')?.innerText || '')`);
    const after = await js(`document.querySelectorAll('#panel-kp-chart tbody')[0]?.querySelectorAll('tr')[0]?.innerText.replace(/\\s+/g,' ') || ''`);
    console.log('  cusp 1 before/after switching to Lahiri:', before, '=>', after);
    ok(before !== after, 'changing KP ayanamsa recomputes the KP tables');

    console.log('JS ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
    console.log(fails === 0 && !errors.length ? 'ALL KP UI CHECKS PASSED' : `${fails} CHECK(S) FAILED`);
    if (fails > 0 || errors.length > 0) process.exitCode = 1;
  } catch (err) {
    if (errors.length) console.error('RENDERER ERRORS:\n' + errors.join('\n'));
    console.error('TEST ERROR:', err);
    process.exitCode = 1;
  } finally {
    server.close();
    app.quit();
  }
});
