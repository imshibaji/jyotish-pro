// =====================================================================
//  main.js — Electron Desktop App (Vite + React)
//  Runs the Express server internally (127.0.0.1 only) and loads either
//  the Vite dev server (VITE_DEV_SERVER_URL) or the built dist/ bundle.
// =====================================================================
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');

// Allow startup mantra audio autoplay in Electron without requiring a user gesture
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Prevent Chromium SUID sandbox crash on Ubuntu 24.04+ / Linux AppImage
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('no-sandbox');
}
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync, spawn } = require('child_process');

// Identifying User-Agent per OpenStreetMap policy (must be set before loading server/constants.js)
process.env.GEOCODER_UA = process.env.GEOCODER_UA || `JyotishDesktop/${app.getVersion()} (desktop app)`;

process.env.JYOTISH_DATA_DIR = process.env.JYOTISH_DATA_DIR || app.getPath('userData');
const { createApp } = require('./server/server');

let win = null;
let httpServer = null;
let devServer = null;
let devServerPort = 3457;

function resolveDistDir() {
  const unpacked = path.join(__dirname.replace(/app\.asar$/, 'app.asar.unpacked'), 'dist');
  if (fs.existsSync(path.join(unpacked, 'index.html'))) return unpacked;
  return path.join(__dirname, 'dist');
}

function startServer() {
  return new Promise((resolve, reject) => {
    const distDir = resolveDistDir();
    const expressApp = createApp({
      staticDir: fs.existsSync(distDir) ? distDir : undefined,
    });
    const desiredPort = Number(process.env.JYOTISH_PORT) || 0;
    httpServer = expressApp.listen(desiredPort, '127.0.0.1', () => resolve(httpServer.address().port));
    httpServer.on('error', reject);
  });
}

async function createWindow() {
  const port = await startServer();
  const apiOrigin = `http://127.0.0.1:${port}`;
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  const targetUrl = devUrl || `${apiOrigin}/`;

  if (!devUrl && !fs.existsSync(path.join(resolveDistDir(), 'index.html'))) {
    dialog.showErrorBox(
      'Build Missing',
      'dist/index.html not found. Run "npm run build" before "npm start", or use "npm run dev".'
    );
    app.quit();
    return;
  }

  win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    title: 'Jyotish',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#0f172a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Allow internal print/PDF popups (about:blank / empty / blob); open external links in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    const u = String(url || '').trim();
    if (!u || u === 'about:blank' || u.startsWith('blob:') || u.startsWith('data:text/html')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 960,
          height: 1050,
          autoHideMenuBar: true,
          backgroundColor: '#ffffff',
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    if (/^https?:/i.test(u) || /^mailto:/i.test(u)) {
      shell.openExternal(u);
    }
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    const allowedOrigin = devUrl ? new URL(devUrl).origin : apiOrigin;
    if (!url.startsWith(allowedOrigin)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[electron] Failed to load ${validatedURL}: (${errorCode}) ${errorDescription}`);
    if (errorCode !== -3) {
      dialog.showErrorBox('Load Error', `Failed to load app UI: (${errorCode}) ${errorDescription}`);
    }
    if (win && !win.isVisible()) win.show();
  });

  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      console.error(`[renderer] ${message} (${sourceId}:${line})`);
      if (win && !win.isDestroyed()) {
        win.webContents.send('bug-captured', {
          source: 'renderer.console',
          message: `${message} (${path.basename(sourceId || '')}:${line})`,
        });
      }
    }
  });

  win.once('ready-to-show', () => win.show());
  win.on('closed', () => {
    win = null;
  });

  await win.loadURL(targetUrl);
  if (!win.isVisible()) win.show();
}

// ---------------------------------------------------------------- Developer API & MCP Server Toggle
function getDevServerInfo() {
  const running = Boolean(devServer && devServer.listening);
  const port = running ? devServer.address().port : devServerPort;
  const url = `http://127.0.0.1:${port}`;
  return {
    running,
    port,
    url,
    mcpUrl: `${url}/mcp`,
    mcpCommand: app.isPackaged ? process.execPath : 'node',
    mcpScriptPath: path.join(__dirname, 'server', 'mcp.js'),
    mcpEnv: app.isPackaged ? { ELECTRON_RUN_AS_NODE: '1' } : undefined,
  };
}

ipcMain.handle('dev-server-status', () => getDevServerInfo());

ipcMain.handle('dev-server-start', async (_event, requestedPort) => {
  if (devServer && devServer.listening) return getDevServerInfo();
  const targetPort = Number(requestedPort) || 3457;
  devServerPort = targetPort;
  const devApp = createApp({ allowCors: true });
  await new Promise((resolve, reject) => {
    devServer = devApp.listen(targetPort, '127.0.0.1', resolve);
    devServer.on('error', (err) => {
      devServer = null;
      reject(err);
    });
  });
  return getDevServerInfo();
});

ipcMain.handle('dev-server-stop', async () => {
  if (devServer) {
    await new Promise((resolve) => devServer.close(resolve));
    devServer = null;
  }
  return getDevServerInfo();
});


ipcMain.handle('web-search-sandbox', async (_event, payload = {}) => {
  const { buildSafeSearchQuery, runWebSearch } = require(path.join(__dirname, 'server', 'webSearch'));
  const cleanQuery = buildSafeSearchQuery({
    question: payload.question || '',
    explicitQuery: payload.query || '',
    region: payload.region || 'India',
  });
  const maxResults = Number(payload.maxResults) || 5;
  let win = null;
  try {
    win = new BrowserWindow({
      show: false,
      width: 1024,
      height: 768,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        partition: 'temp:websearch-sandbox',
      },
    });
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(cleanQuery)}`;
    await Promise.race([
      win.loadURL(searchUrl),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Sandbox timeout')), 6500)),
    ]);
    const rawResults = await win.webContents.executeJavaScript(`
      Array.from(document.querySelectorAll('.result')).slice(0, ${maxResults}).map((el) => {
        const a = el.querySelector('.result__a');
        const sn = el.querySelector('.result__snippet');
        let href = a ? a.getAttribute('href') || '' : '';
        try {
          const u = new URL(href, 'https://duckduckgo.com');
          if (u.searchParams.get('uddg')) href = u.searchParams.get('uddg');
        } catch {}
        let domain = '';
        try { domain = new URL(href).hostname.replace(/^www\./, ''); } catch {}
        return {
          title: a ? a.textContent.trim() : '',
          url: href,
          snippet: sn ? sn.textContent.trim() : '',
          domain,
        };
      }).filter((r) => r.title && r.url && r.url.startsWith('http'));
    `);

    if (Array.isArray(rawResults) && rawResults.length > 0) {
      // Visit top URL inside the same Chromium sandbox to extract clean short + broad text
      try {
        await Promise.race([
          win.loadURL(rawResults[0].url),
          new Promise((_, rej) => setTimeout(() => rej(new Error('Page timeout')), 4500)),
        ]);
        const ext = await win.webContents.executeJavaScript(`
          (() => {
            const ps = Array.from(document.querySelectorAll('p, article p, main p'))
              .map((p) => p.textContent.replace(/\s+/g, ' ').trim())
              .filter((t) => t.length >= 45 && t.length <= 600 && !/cookie|privacy|subscribe|sign in/i.test(t))
              .slice(0, 6);
            if (!ps.length) return null;
            return {
              shortSummary: ps.slice(0, 2).join(' ').slice(0, 280),
              broadExtract: ps.join(' ').slice(0, 1100),
            };
          })();
        `);
        if (ext) {
          rawResults[0].shortSummary = ext.shortSummary;
          rawResults[0].broadExtract = ext.broadExtract;
        }
      } catch {
        // top page extraction optional
      }

      const shortSummary = rawResults
        .slice(0, 2)
        .map((r) => r.shortSummary || r.snippet)
        .filter(Boolean)
        .join(' ')
        .slice(0, 360);
      const broadDetails = rawResults
        .slice(0, 3)
        .map((r, i) => `${i + 1}. **${r.title}** (${r.domain}): ${r.broadExtract || r.snippet} [Read More](${r.url})`)
        .join('\n\n');

      return {
        success: true,
        ok: true,
        provider: 'electron-sandbox',
        engine: 'electron-chromium-sandbox',
        query: cleanQuery,
        shortSummary,
        broadDetails,
        results: rawResults,
      };
    }
  } catch {
    // Fallback to Node Local Research Sandbox below
  } finally {
    if (win && !win.isDestroyed()) win.destroy();
  }

  const fallback = await runWebSearch({
    question: payload.question || '',
    query: cleanQuery,
    provider: 'sandbox',
    region: payload.region || 'India',
    maxResults,
    deepExtract: true,
  });
  return { success: true, ...fallback };
});

ipcMain.handle('open-external', (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    return shell.openExternal(url);
  }
  return false;
});

// ---------------------------------------------------------------- AI Chatbot & Models Proxy (CORS-free OpenAI & Anthropic)
ipcMain.handle('ai-models', async (_event, payload) => {
  try {
    const { baseUrl, apiKey: rawKey, preset } = payload || {};
    const apiKey = String(rawKey || '').trim();
    const cleanBase = String(baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '').replace(/\/(chat\/completions|models|messages)$/i, '');
    const isAnthropic = preset === 'anthropic' || /anthropic\.com/i.test(cleanBase);

    const headers = { 'Content-Type': 'application/json' };
    if (isAnthropic) {
      if (apiKey) headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
    } else if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const endpoint = cleanBase.endsWith('/models') ? cleanBase : `${cleanBase}/models`;
    const res = await fetch(endpoint, { method: 'GET', headers });
    const data = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(data?.data)) {
      const models = data.data.map((m) => m.id || m.name).filter(Boolean);
      return { ok: true, models: Array.from(new Set(models)) };
    }
    if (preset === 'ollama' || /11434/.test(cleanBase)) {
      const ollamaRoot = cleanBase.replace(/\/v1$/, '');
      const oRes = await fetch(`${ollamaRoot}/api/tags`);
      const oData = await oRes.json().catch(() => ({}));
      if (oRes.ok && Array.isArray(oData?.models)) {
        return { ok: true, models: oData.models.map((m) => m.name).filter(Boolean) };
      }
    }
    return { ok: false, error: (data && data.error && data.error.message) || `HTTP ${res.status}`, models: [] };
  } catch (e) {
    return { ok: false, error: e.message || 'Failed to load models', models: [] };
  }
});

ipcMain.handle('ai-chat', async (_event, payload) => {
  try {
    const { baseUrl, apiKey: rawKey, model, preset, messages, temperature = 0.7 } = payload || {};
    const apiKey = String(rawKey || '').trim();
    const cleanBase = String(baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '').replace(/\/(chat\/completions|models|messages)$/i, '');
    const isAnthropic = preset === 'anthropic' || /anthropic\.com/i.test(cleanBase);

    if (isAnthropic) {
      const endpoint = cleanBase.endsWith('/messages') ? cleanBase : `${cleanBase}/messages`;
      const msgList = Array.isArray(messages) ? messages : [];
      const systemText = msgList.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
      const chatMsgs = msgList.filter((m) => m.role !== 'system').map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'x-api-key': apiKey } : {}),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-3-7-sonnet-latest',
          max_tokens: 4096,
          ...(systemText ? { system: systemText } : {}),
          messages: chatMsgs,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: (data && data.error && data.error.message) || `HTTP ${res.status}` };
      }
      const blocks = Array.isArray(data?.content) ? data.content : [];
      const reasoning = blocks.filter((b) => b.type === 'thinking').map((b) => b.thinking || b.text || '').join('\n').trim();
      const content = blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n').trim();
      return { ok: true, content, reasoning, model: data?.model || model };
    }

    const endpoint = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: String(model || 'gpt-4o-mini').trim(),
        messages: Array.isArray(messages) ? messages : [],
        ...(/^(o1|o3|o4|gpt-5)/i.test(String(model || '').trim()) ? {} : { temperature }),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = (data && data.error && data.error.message) || `HTTP ${res.status}`;
      return { ok: false, error: errMsg };
    }
    const msg = data?.choices?.[0]?.message || {};
    let content = msg.content || '';
    let reasoning = msg.reasoning_content || msg.reasoning || '';
    const thinkMatch = content.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkMatch) {
      reasoning = (reasoning ? reasoning + '\n' : '') + thinkMatch[1].trim();
      content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    }
    return { ok: true, content, reasoning, model: data?.model || model };
  } catch (e) {
    return { ok: false, error: e.message || 'AI request failed' };
  }
});

// ---------------------------------------------------------------- Saved Charts (userData/profiles.json)
function profilesFilePath() {
  return path.join(app.getPath('userData'), 'profiles.json');
}

ipcMain.handle('load-profiles', () => {
  try {
    const raw = fs.readFileSync(profilesFilePath(), 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
});

ipcMain.handle('save-profiles', (_event, profiles) => {
  const list = Array.isArray(profiles) ? profiles.slice(0, 50) : [];
  fs.mkdirSync(app.getPath('userData'), { recursive: true });
  fs.writeFileSync(profilesFilePath(), JSON.stringify(list, null, 2), 'utf8');
  return { saved: true };
});

function settingsFilePath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function normalizeLang(v) {
  return ['en', 'bn', 'hi'].includes(v) ? v : 'en';
}

function readSettings() {
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsFilePath(), 'utf8')) || {};
    return { ...parsed, lang: normalizeLang(parsed.lang) };
  } catch {
    return { lang: 'en' };
  }
}

ipcMain.handle('load-settings', () => readSettings());

function aiChatsFilePath() {
  return path.join(app.getPath('userData'), 'ai-chats.json');
}

ipcMain.handle('load-ai-chats', () => {
  try {
    const raw = fs.readFileSync(aiChatsFilePath(), 'utf8');
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
});

ipcMain.handle('save-ai-chats', (_event, chatsMap) => {
  const safe = chatsMap && typeof chatsMap === 'object' ? chatsMap : {};
  fs.mkdirSync(app.getPath('userData'), { recursive: true });
  fs.writeFileSync(aiChatsFilePath(), JSON.stringify(safe, null, 2), 'utf8');
  return { saved: true };
});

ipcMain.handle('save-settings', (_event, settings) => {
  const cur = readSettings();
  const merged = { ...cur, ...(settings || {}) };
  merged.lang = normalizeLang(merged.lang);
  fs.mkdirSync(app.getPath('userData'), { recursive: true });
  fs.writeFileSync(settingsFilePath(), JSON.stringify(merged, null, 2), 'utf8');
  return { saved: true };
});

// ---------------------------------------------------------------- Save PDF
ipcMain.handle('save-pdf', async (event, suggestedName) => {
  const w = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(w, {
    title: 'Save Predictions PDF',
    defaultPath: path.join(app.getPath('documents'), String(suggestedName || 'jyotish.pdf')),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { saved: false };
  const data = await event.sender.printToPDF({
    printBackground: true,
    pageSize: 'A4',
    margins: { marginType: 'default' },
  });
  fs.writeFileSync(filePath, data);
  return { saved: true, filePath };
});

// Direct HTML-to-PDF saver (bypasses popup blockers for large multi-page PDF books)
ipcMain.handle('save-html-as-pdf', async (event, html, suggestedName) => {
  const parentWin = BrowserWindow.fromWebContents(event.sender);
  const safeName = String(suggestedName || 'jyotish-book.pdf')
    .replace(/[<>:"/\\|?*]+/g, '_')
    .trim();
  const finalName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;
  const { canceled, filePath } = await dialog.showSaveDialog(parentWin, {
    title: 'Save PDF Book',
    defaultPath: path.join(app.getPath('documents'), finalName),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { saved: false, canceled: true };

  const tmpFile = path.join(os.tmpdir(), `jyotish-book-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
  let pdfWin = null;
  try {
    fs.writeFileSync(tmpFile, String(html || ''), 'utf8');
    pdfWin = new BrowserWindow({
      show: false,
      width: 960,
      height: 1200,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    await pdfWin.loadFile(tmpFile);
    await pdfWin.webContents.executeJavaScript(
      `Promise.race([document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 4000))])`
    ).catch(() => {});
    const pdfBuffer = await pdfWin.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: { marginType: 'default' },
    });
    fs.writeFileSync(filePath, pdfBuffer);
    return { saved: true, filePath };
  } catch (err) {
    return { saved: false, error: String((err && err.message) || err) };
  } finally {
    if (pdfWin && !pdfWin.isDestroyed()) {
      pdfWin.destroy();
    }
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {}
  }
});


// ---------------------------------------------------------------- Auto-Updater (GitHub Releases)
let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  autoUpdater = null;
}

const UPDATE_OWNER = 'imshibaji';
const UPDATE_REPO = 'jyotish-pro';

function isNewerSemver(remoteVer, localVer) {
  const a = String(remoteVer || '').replace(/^v/i, '').split('-')[0].split('.').map(Number);
  const b = String(localVer || '').replace(/^v/i, '').split('-')[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

async function checkGithubFallback() {
  try {
    const apiRes = await fetch(`https://api.github.com/repos/${UPDATE_OWNER}/${UPDATE_REPO}/releases/latest`, {
      headers: { 'User-Agent': 'JyotishPro-Updater', Accept: 'application/vnd.github+json' },
    });
    if (!apiRes.ok) return null;
    const rel = await apiRes.json();
    const tagVer = String(rel.tag_name || '').replace(/^v/i, '').split('-')[0];
    if (!tagVer) return null;
    const isNewer = isNewerSemver(tagVer, app.getVersion());
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const extMatch =
      process.platform === 'darwin'
        ? /\.dmg$/i
        : process.platform === 'win32'
          ? /Setup.*\.exe$|\.exe$/i
          : /\.AppImage$/i;
    const asset = assets.find((a) => extMatch.test(a.name || ''));
    const macZipAsset =
      process.platform === 'darwin'
        ? assets.find((a) => /mac.*\.zip$|\.zip$/i.test(a.name || ''))
        : null;
    const htmlUrl = rel.html_url || `https://github.com/${UPDATE_OWNER}/${UPDATE_REPO}/releases/latest`;
    return {
      version: tagVer,
      isNewer,
      releaseUrl: (asset && asset.browser_download_url) || htmlUrl,
      htmlUrl,
      macZipUrl: macZipAsset ? macZipAsset.browser_download_url : null,
    };
  } catch {}
  return null;
}

function applyUpdateFeed() {
  if (!autoUpdater) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  try {
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: UPDATE_OWNER,
      repo: UPDATE_REPO,
      releaseType: 'release',
    });
  } catch (e) {
    console.warn('[updater] setFeedURL warning:', e.message);
  }
}

let lastUpdateStatus = null;

function sendUpdateStatus(payload) {
  lastUpdateStatus = payload;
  if (win && !win.isDestroyed()) {
    win.webContents.send('update-status', payload);
  }
}

function initAutoUpdater() {
  if (!autoUpdater) return;
  applyUpdateFeed();
  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ status: 'checking' }));
  autoUpdater.on('update-available', async (info) => {
    const ver = info?.version || '';
    const fb = await checkGithubFallback();
    sendUpdateStatus({
      status: 'available',
      version: ver,
      releaseUrl: (fb && fb.releaseUrl) || `https://github.com/${UPDATE_OWNER}/${UPDATE_REPO}/releases/latest`,
    });
  });
  autoUpdater.on('update-not-available', async (info) => {
    const fb = await checkGithubFallback();
    if (fb && fb.isNewer) {
      sendUpdateStatus({ status: 'available', version: fb.version, releaseUrl: fb.releaseUrl });
    } else {
      sendUpdateStatus({ status: 'not-available', version: info?.version || app.getVersion() });
    }
  });
  autoUpdater.on('download-progress', (prog) =>
    sendUpdateStatus({
      status: 'progress',
      percent: Math.round(prog?.percent || 0),
      transferred: prog?.transferred || 0,
      total: prog?.total || 0,
    })
  );
  autoUpdater.on('update-downloaded', (info) =>
    sendUpdateStatus({ status: 'downloaded', version: info?.version || '' })
  );
  autoUpdater.on('error', async (err) => {
    const fb = await checkGithubFallback();
    if (fb && fb.isNewer) {
      const useFallbackOnly = process.platform === 'darwin' && !process.env.CSC_LINK && !fb.macZipUrl;
      sendUpdateStatus({
        status: useFallbackOnly ? 'fallback-available' : 'available',
        version: fb.version,
        releaseUrl: fb.releaseUrl,
      });
    } else if (fb && !fb.isNewer) {
      sendUpdateStatus({ status: 'not-available', version: fb.version });
    } else {
      sendUpdateStatus({ status: 'error', message: (err?.message || String(err)).split('\n')[0] });
    }
  });

  if (app.isPackaged) {
    const runBgCheck = async () => {
      try {
        await autoUpdater.checkForUpdates();
      } catch {
        // handled by error listener
      }
      if (!lastUpdateStatus || !['available', 'fallback-available', 'progress', 'downloaded'].includes(lastUpdateStatus.status)) {
        const fb = await checkGithubFallback();
        if (fb && fb.isNewer) {
          sendUpdateStatus({ status: 'available', version: fb.version, releaseUrl: fb.releaseUrl });
        }
      }
    };
    setTimeout(runBgCheck, 1500);
    setInterval(runBgCheck, 60 * 60 * 1000);
  }
}

ipcMain.handle('get-system-info', () => ({
  version: app.getVersion(),
  platform: process.platform,
  arch: process.arch,
  osRelease: os.release(),
  electron: process.versions.electron,
  node: process.versions.node,
}));

ipcMain.handle('submit-github-issue', async (_event, payload) => {
  try {
    const bugCfg = require('./server/bugConfig');
    const token = (bugCfg && bugCfg.githubIssueToken) || process.env.JYOTISH_GITHUB_TOKEN || '';
    const owner = (bugCfg && bugCfg.githubOwner) || UPDATE_OWNER;
    const repo = (bugCfg && bugCfg.githubRepo) || UPDATE_REPO;
    if (!token) return { ok: false, noToken: true };
    const { title, body, labels } = payload || {};
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.github+json',
        'User-Agent': 'JyotishPro-BugReporter',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: String(title || 'Bug Report').slice(0, 200),
        body: String(body || ''),
        labels: Array.isArray(labels) ? labels : ['bug'],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.message || `HTTP ${res.status}` };
    }
    return { ok: true, number: data.number, url: data.html_url };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
});

ipcMain.handle('get-update-status', () => lastUpdateStatus);

ipcMain.handle('get-app-version', () => ({
  version: app.getVersion(),
  isPackaged: app.isPackaged,
}));

ipcMain.handle('check-for-updates', async () => {
  if (!autoUpdater || !app.isPackaged) {
    const fb = await checkGithubFallback();
    if (fb && fb.isNewer) {
      sendUpdateStatus({ status: 'available', version: fb.version, releaseUrl: fb.releaseUrl });
      return { ok: true, dev: !app.isPackaged, available: true, version: fb.version, releaseUrl: fb.releaseUrl };
    }
    return {
      ok: true,
      dev: !app.isPackaged,
      upToDate: true,
      version: app.getVersion(),
      latestVersion: (fb && fb.version) || app.getVersion(),
      releaseUrl: (fb && fb.releaseUrl) || `https://github.com/${UPDATE_OWNER}/${UPDATE_REPO}/releases/latest`,
    };
  }
  try {
    applyUpdateFeed();
    const res = await autoUpdater.checkForUpdates();
    const remoteVer = res?.updateInfo?.version || app.getVersion();
    const available = isNewerSemver(remoteVer, app.getVersion());
    const fb = await checkGithubFallback();
    const releaseUrl = (fb && fb.releaseUrl) || `https://github.com/${UPDATE_OWNER}/${UPDATE_REPO}/releases/latest`;
    if (available) {
      sendUpdateStatus({ status: 'available', version: remoteVer, releaseUrl });
      return { ok: true, available: true, version: remoteVer, releaseUrl };
    }
    if (fb && fb.isNewer) {
      sendUpdateStatus({ status: 'available', version: fb.version, releaseUrl: fb.releaseUrl });
      return { ok: true, available: true, fallback: true, version: fb.version, releaseUrl: fb.releaseUrl };
    }
    return {
      ok: true,
      upToDate: true,
      version: app.getVersion(),
      latestVersion: (fb && fb.version) || remoteVer,
      releaseUrl,
    };
  } catch (e) {
    const fb = await checkGithubFallback();
    if (fb) {
      if (fb.isNewer) {
        sendUpdateStatus({ status: 'available', version: fb.version, releaseUrl: fb.releaseUrl });
        return { ok: true, available: true, fallback: true, version: fb.version, releaseUrl: fb.releaseUrl };
      }
      return {
        ok: true,
        upToDate: true,
        version: app.getVersion(),
        latestVersion: fb.version,
        releaseUrl: fb.releaseUrl,
      };
    }
    return { ok: false, error: (e?.message || String(e)).split('\n')[0] };
  }
});

async function performMacSelfUpdate(macZipUrl, version) {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-upd-'));
  const zipPath = path.join(tmpRoot, 'update.zip');
  const extractDir = path.join(tmpRoot, 'extracted');
  fs.mkdirSync(extractDir, { recursive: true });

  const res = await fetch(macZipUrl, { headers: { 'User-Agent': 'JyotishPro-Updater' } });
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);

  const total = Number(res.headers.get('content-length') || 0);
  const reader = res.body.getReader();
  const chunks = [];
  let transferred = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    transferred += value.length;
    if (total > 0) {
      sendUpdateStatus({
        status: 'progress',
        version,
        percent: Math.min(99, Math.round((transferred / total) * 100)),
        transferred,
        total,
      });
    }
  }
  fs.writeFileSync(zipPath, Buffer.concat(chunks));
  execFileSync('ditto', ['-xk', zipPath, extractDir]);

  const foundApp = fs.readdirSync(extractDir).find((f) => f.endsWith('.app'));
  if (!foundApp) throw new Error('Extracted update does not contain .app bundle');
  const newAppPath = path.join(extractDir, foundApp);

  try { execFileSync('xattr', ['-cr', newAppPath]); } catch {}
  try { execFileSync('codesign', ['--force', '--deep', '--sign', '-', newAppPath]); } catch {}

  const currentAppMatch = process.execPath.match(/^(.*?\.app)\/Contents\/MacOS\//);
  const targetAppPath = currentAppMatch ? currentAppMatch[1] : '/Applications/Jyotish.app';

  const helperScript = path.join(tmpRoot, 'apply.sh');
  fs.writeFileSync(
    helperScript,
    `#!/bin/bash
sleep 1
rm -rf "${targetAppPath}"
ditto "${newAppPath}" "${targetAppPath}"
xattr -cr "${targetAppPath}" 2>/dev/null || true
open -a "${targetAppPath}"
rm -rf "${tmpRoot}"
`,
    { mode: 0o755 }
  );

  sendUpdateStatus({ status: 'downloaded', version, macSelfUpdateScript: helperScript });
  return { ok: true, macSelfUpdateScript: helperScript };
}

let pendingMacUpdateScript = null;

ipcMain.handle('download-update', async () => {
  if (!autoUpdater) return { ok: false, error: 'Updater module not available' };
  if (process.platform === 'darwin' && !process.env.CSC_LINK) {
    const fb = await checkGithubFallback();
    if (fb && fb.isNewer && fb.macZipUrl) {
      try {
        const res = await performMacSelfUpdate(fb.macZipUrl, fb.version);
        pendingMacUpdateScript = res.macSelfUpdateScript;
        return { ok: true, macSelfUpdate: true };
      } catch (err) {
        return { ok: false, fallback: true, releaseUrl: fb.releaseUrl, error: err.message };
      }
    }
  }
  try {
    await autoUpdater.downloadUpdate();
    return { ok: true };
  } catch (e) {
    const fb = await checkGithubFallback();
    if (fb) {
      if (process.platform === 'darwin' && fb.macZipUrl) {
        try {
          const res = await performMacSelfUpdate(fb.macZipUrl, fb.version);
          pendingMacUpdateScript = res.macSelfUpdateScript;
          return { ok: true, macSelfUpdate: true };
        } catch {}
      }
      sendUpdateStatus({ status: 'fallback-available', version: fb.version, releaseUrl: fb.releaseUrl });
      return { ok: false, fallback: true, releaseUrl: fb.releaseUrl };
    }
    return { ok: false, error: e?.message || String(e) };
  }
});

ipcMain.handle('install-update', () => {
  if (pendingMacUpdateScript && fs.existsSync(pendingMacUpdateScript)) {
    try { if (httpServer) httpServer.close(); } catch {}
    try { if (devServer) devServer.close(); } catch {}
    const child = spawn('/bin/bash', [pendingMacUpdateScript], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
    setImmediate(() => app.exit(0));
    return { ok: true };
  }
  if (autoUpdater) {
    try { if (httpServer) httpServer.close(); } catch {}
    try { if (devServer) devServer.close(); } catch {}
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
    return { ok: true };
  }
  return { ok: false };
});

// ---------------------------------------------------------------- Application Menu
function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [isMac ? { role: 'close' } : { role: 'quit', label: 'Quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Enforce single application instance
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(async () => {
    buildMenu();
    if (process.platform === 'darwin' && app.dock) {
      try { app.dock.setIcon(path.join(__dirname, 'build', 'icon.png')); } catch {}
    }
    try {
      await createWindow();
      initAutoUpdater();
    } catch (e) {
      dialog.showErrorBox('Failed to start application', String((e && e.stack) || e));
      app.quit();
    }
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('before-quit', () => {
    if (httpServer) httpServer.close();
    if (devServer) devServer.close();
  });
}
