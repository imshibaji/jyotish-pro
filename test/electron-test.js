// পরীক্ষার জন্য: আসল অ্যাপের মতোই সার্ভার ও উইন্ডো চালিয়ে ফর্ম ভরে, স্ক্রিনশট নেয়
process.env.GEOCODER_OFFLINE = '1';
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { createApp } = require('../server/server');

const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async () => {
  let memSettings = { lang: 'bn' };
  let memProfiles = [];
  ipcMain.handle('load-settings', () => memSettings);
  ipcMain.handle('save-settings', (_e, s) => { memSettings = { ...memSettings, ...(s || {}) }; return { saved: true }; });
  ipcMain.handle('load-profiles', () => memProfiles);
  ipcMain.handle('save-profiles', (_e, list) => { memProfiles = Array.isArray(list) ? list : []; return { saved: true }; });
  ipcMain.handle('dev-server-status', () => ({ running: false, port: 3457, url: 'http://127.0.0.1:3457', mcpUrl: 'http://127.0.0.1:3457/mcp', mcpScriptPath: 'server/mcp.js' }));
  ipcMain.handle('open-external', () => true);
  const srv = createApp({ staticDir: path.join(__dirname, '..', 'dist') });
  const server = await new Promise((res) => { const s = srv.listen(0, '127.0.0.1', () => res(s)); });
  const port = server.address().port;

  const win = new BrowserWindow({
    width: 1400, height: 1000, show: true,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.on('console-message', (e, level, msg, line, src) => { if (level >= 2) errors.push(`[console ${level}] ${msg} (${path.basename(src)}:${line})`); });
  win.webContents.on('render-process-gone', (e, d) => errors.push('render gone ' + d.reason));
  await win.loadURL(`http://127.0.0.1:${port}/`);
  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => { await sleep(250); const img = await win.webContents.capturePage(); fs.writeFileSync(`${OUT}/${name}.png`, img.toPNG()); };

  // ---- ফর্ম ভরে গণনা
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
  `);
  await shot('00-form-empty-light');
  await js(`document.documentElement.classList.remove('dark')`);
  const t0 = Date.now();
  await js(`window.__jyotish.compute()`);
  const ok = await js(`!document.getElementById('results').classList.contains('hidden')`);
  console.log('results visible:', ok, 'in', Date.now() - t0, 'ms');
  console.log('form error:', await js(`document.getElementById('form-error').textContent`));

  // ---- প্রতিটি ট্যাব: দিন ও রাত
  const tabs = ['chart', 'houses', 'planets', 'dasha', 'transit', 'predict', 'ask'];
  for (const mode of ['light', 'dark']) {
    await js(`document.documentElement.classList.toggle('dark', ${mode === 'dark'})`);
    for (const t of tabs) {
      await js(`window.__jyotish.setTab('${t}')`);
      const h = await js(`document.documentElement.scrollHeight`);
      win.setContentSize(1400, Math.min(Math.max(h, 900), 3200));
      await shot(`${mode}-${t}`);
    }
    win.setContentSize(1400, 1000);
  }

  // ---- গোচর চার্ট ও দশার drill-down
  await js(`document.documentElement.classList.remove('dark'); window.__jyotish.setTab('chart'); document.querySelector('[data-chart=transit]').click();`);
  win.setContentSize(1400, 1000);
  await shot('light-chart-transit');

  win.setContentSize(1400, 1000);
  await js(`window.__jyotish.setTab('dasha')`);
  // বর্তমান (চলমান) অন্তর্দশার "প্রত্যন্তর দেখুন" → তারপর প্রথম প্রত্যন্তরের "সূক্ষ্ম দেখুন"
  await js(`(function(){ const card=[...document.querySelectorAll('#panel-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500')); card.querySelector('[data-drill]').click(); })()`);
  await sleep(1200);
  await js(`(function(){ const card=[...document.querySelectorAll('#panel-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500')); const b=card.querySelector('[data-level=sookshma]'); if(b) b.click(); })()`);
  await sleep(1200);
  await js(`(function(){ const card=[...document.querySelectorAll('#panel-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500')); const b=card.querySelector('[data-level=prana]'); if(b) b.click(); })()`);
  await sleep(1200);
  console.log('drill levels loaded:', await js(`JSON.stringify({pratyantar: document.querySelectorAll('#panel-dasha [data-level=sookshma]').length, sookshma: document.querySelectorAll('#panel-dasha [data-level=prana]').length})`));
  console.log('drill text:', await js(`(function(){const card=[...document.querySelectorAll('#panel-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500')); return card.textContent.replace(/\\s+/g,' ').trim().slice(0,700)})()`));
  await js(`(function(){const card=[...document.querySelectorAll('#panel-dasha .rounded-xl.border')].find(c=>c.className.includes('border-saffron-500')); card.scrollIntoView({block:'start'}); window.scrollBy(0,-90);})()`);
  await shot('light-dasha-drill');

  // ---- প্রশ্ন ট্যাব
  await js(`window.__jyotish.setTab('ask'); document.getElementById('ask-q').value='কবে বিয়ে হবে আর বিদেশে কাজের সুযোগ হবে কি? সমাধান কী?'; document.getElementById('btn-ask').click();`);
  await sleep(1500);
  const askCards = await js(`document.querySelectorAll('#ask-out details').length`);
  console.log('ask answer cards:', askCards);
  win.setContentSize(1400, 1600);
  await shot('light-ask-result');

  // ---- PDF (প্রিন্ট মোড)
  await js(`document.body.classList.add('print-all'); document.querySelectorAll('details').forEach(d=>d.open=true);`);
  await sleep(300);
  const pdf = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
  fs.writeFileSync(`${OUT}/report.pdf`, pdf);
  console.log('pdf bytes:', pdf.length, 'isPDF:', pdf.slice(0, 4).toString());

  console.log('desktop bridge:', await js(`JSON.stringify({isDesktop: !!(window.desktop && window.desktop.isDesktop), savePdf: typeof (window.desktop && window.desktop.savePdf), pdfBtnVisible: !document.getElementById('btn-pdf').classList.contains('hidden')})`));
  console.log('ERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  server.close();
  app.quit();
});
