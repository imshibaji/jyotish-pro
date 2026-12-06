// =====================================================================
//  test/e2e/helpers.js — Shared Opaque-Box E2E Test Harness & Validators
//  Zero external dependencies: Node.js built-ins + require('electron') only.
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const E2E_DIR = __dirname;

const BENGALI_RE = /[\u0980-\u09FF]/;
const BENGALI_GLOBAL_RE = /[\u0980-\u09FF]+/g;
const DEVANAGARI_RE = /[\u0900-\u097F]/;

const VALID_MODES = ['http', 'electron', 'static'];
const REQUIRED_FEATURES = [
  'EF1', 'EF2', 'EF3', 'EF4', 'EF5', 'EF6',
  'EF7', 'EF8', 'EF9', 'EF10', 'EF11', 'EF12',
];

const BN_AUTONYM = '\u09AC\u09BE\u0982\u09B2\u09BE';
const BN_RETRO_BADGE = '\u09AC';

// ---------------------------------------------------------------------
//  Assertion & Descriptor Helpers
// ---------------------------------------------------------------------

function formatSnippet(val, maxLen = 160) {
  const s = String(val === undefined ? 'undefined' : val);
  return s.length > maxLen ? s.slice(0, maxLen) + '...' : s;
}

function assert(cond, message = 'Assertion failed') {
  if (!cond) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected, ctx = '') {
  if (!Object.is(actual, expected)) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual, expected, ctx = '') {
  const aJson = JSON.stringify(actual);
  const eJson = JSON.stringify(expected);
  if (aJson !== eJson) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}deepEqual mismatch.\n  expected: ${formatSnippet(eJson, 300)}\n  actual:   ${formatSnippet(aJson, 300)}`);
  }
}

function assertIncludes(haystack, needle, ctx = '') {
  const str = String(haystack ?? '');
  if (!str.includes(needle)) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}expected text to include ${JSON.stringify(needle)}; got ${formatSnippet(str)}`);
  }
}

function assertMatch(text, regex, ctx = '') {
  const str = String(text ?? '');
  if (!regex.test(str)) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}expected text to match ${regex}; got ${formatSnippet(str)}`);
  }
}

async function assertThrowsAsync(fn, expectedMatch, ctx = '') {
  let threw = false;
  let caught = null;
  try {
    await fn();
  } catch (err) {
    threw = true;
    caught = err;
  }
  const prefix = ctx ? `${ctx}: ` : '';
  if (!threw) {
    throw new Error(`${prefix}expected async function to throw, but it resolved`);
  }
  if (expectedMatch) {
    const msg = String(caught && caught.message ? caught.message : caught);
    if (expectedMatch instanceof RegExp) {
      if (!expectedMatch.test(msg)) {
        throw new Error(`${prefix}thrown error ${JSON.stringify(msg)} did not match ${expectedMatch}`);
      }
    } else if (typeof expectedMatch === 'string') {
      if (!msg.includes(expectedMatch)) {
        throw new Error(`${prefix}thrown error ${JSON.stringify(msg)} did not include ${JSON.stringify(expectedMatch)}`);
      }
    }
  }
  return caught;
}

function validateTestDescriptor(desc) {
  if (!desc || typeof desc !== 'object') {
    throw new Error('Test descriptor must be a non-null object');
  }
  for (const field of ['id', 'feature', 'title']) {
    if (typeof desc[field] !== 'string' || desc[field].trim().length === 0) {
      throw new Error(`Test descriptor missing non-empty string field "${field}" (id=${String(desc.id)})`);
    }
  }
  if (!REQUIRED_FEATURES.includes(desc.feature)) {
    throw new Error(`Test descriptor "${desc.id}" has unknown feature=${JSON.stringify(desc.feature)} (expected ${REQUIRED_FEATURES.join('|')})`);
  }
  if (!Number.isInteger(desc.tier) || desc.tier < 1 || desc.tier > 4) {
    throw new Error(`Test descriptor "${desc.id}" has invalid tier=${String(desc.tier)} (expected 1..4)`);
  }
  if (!VALID_MODES.includes(desc.mode)) {
    throw new Error(`Test descriptor "${desc.id}" has invalid mode=${String(desc.mode)} (expected ${VALID_MODES.join('|')})`);
  }
  if (typeof desc.run !== 'function') {
    throw new Error(`Test descriptor "${desc.id}" must provide a run() function`);
  }
  return desc;
}

// ---------------------------------------------------------------------
//  HTTP / API Server Harness
// ---------------------------------------------------------------------

async function startApiServer(opts = {}) {
  if (opts.offline === false) {
    process.env.GEOCODER_OFFLINE = '0';
  } else {
    process.env.GEOCODER_OFFLINE = '1';
  }

  const serverPath = path.join(ROOT_DIR, 'server', 'server.js');
  const mod = require(serverPath);
  const staticDir = opts.staticDir !== undefined ? opts.staticDir : path.join(ROOT_DIR, 'dist');

  let server;
  if (typeof mod.startServer === 'function') {
    const started = await mod.startServer({ port: 0, host: '127.0.0.1', staticDir });
    server = started && started.server ? started.server : started;
  } else {
    const app = typeof mod.createApp === 'function'
      ? mod.createApp({ staticDir })
      : mod;
    server = await new Promise((resolve, reject) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
      s.on('error', reject);
    });
  }

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : Number(addr);
  return {
    server,
    port,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

async function stopApiServer(handle) {
  const server = handle && handle.server ? handle.server : handle;
  if (!server) return;
  if (typeof server.closeAllConnections === 'function') {
    try { server.closeAllConnections(); } catch { /* ignore */ }
  }
  if (server.listening === false) return;
  await new Promise((resolve) => {
    try {
      server.close(() => resolve());
    } catch {
      resolve();
    }
  });
}

function normalizeApiPath(reqPath) {
  const p = String(reqPath || '/');
  if (p.startsWith('/')) return p;
  if (p.startsWith('api/')) return '/' + p;
  return '/api/' + p;
}

function apiRequest(baseUrl, reqPath, opts = {}) {
  const {
    method = 'GET',
    lang,
    body,
    query,
    headers = {},
    langTransport = 'header',
    timeoutMs = 15000,
  } = opts;

  const url = new URL(normalizeApiPath(reqPath), baseUrl);

  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      if (Array.isArray(v)) {
        for (const item of v) {
          if (item !== undefined && item !== null) url.searchParams.append(k, String(item));
        }
      } else {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const reqHeaders = { ...headers };
  let finalBody = body;

  if (lang !== undefined) {
    if (langTransport === 'header') {
      reqHeaders['x-lang'] = String(lang);
    } else if (langTransport === 'query') {
      url.searchParams.set('lang', String(lang));
    } else if (langTransport === 'body') {
      let baseBody;
      if (body === undefined || body === null) {
        baseBody = {};
      } else if (typeof body === 'string') {
        let parsed;
        try {
          parsed = JSON.parse(body);
        } catch (err) {
          throw new Error(`apiRequest langTransport="body" cannot parse string body as JSON: ${err.message}`);
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('apiRequest langTransport="body" requires a JSON object string body');
        }
        baseBody = { ...parsed };
      } else if (Buffer.isBuffer(body) || Array.isArray(body) || typeof body !== 'object') {
        throw new Error('apiRequest langTransport="body" requires a plain object or JSON object string body');
      } else {
        baseBody = { ...body };
      }
      baseBody.lang = String(lang);
      finalBody = baseBody;
    } else if (langTransport !== 'none') {
      throw new Error(`Unsupported langTransport: ${langTransport}`);
    }
  }

  let payloadStr = null;
  if (finalBody !== undefined) {
    if (typeof finalBody === 'string' || Buffer.isBuffer(finalBody)) {
      payloadStr = finalBody;
    } else {
      payloadStr = JSON.stringify(finalBody);
      if (!reqHeaders['content-type'] && !reqHeaders['Content-Type']) {
        reqHeaders['Content-Type'] = 'application/json';
      }
    }
    if (!reqHeaders['content-length'] && !reqHeaders['Content-Length']) {
      reqHeaders['Content-Length'] = String(Buffer.byteLength(payloadStr));
    }
  }

  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method: String(method).toUpperCase(),
        headers: reqHeaders,
        agent: false,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let data = null;
          if (raw.trim().length > 0) {
            try {
              data = JSON.parse(raw);
            } catch {
              data = null;
            }
          }
          const status = res.statusCode || 0;
          resolve({
            status,
            ok: status >= 200 && status < 300,
            headers: res.headers,
            data,
            raw,
          });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`apiRequest timed out after ${timeoutMs}ms: ${method} ${url.pathname}`));
    });

    req.on('error', (err) => reject(err));
    if (payloadStr !== null) req.write(payloadStr);
    req.end();
  });
}

// ---------------------------------------------------------------------
//  Electron CDP + Node Main-Process Inspector Harness
// ---------------------------------------------------------------------

const activeElectronApps = new Set();
let signalHandlersInstalled = false;

function installCleanupHandlers() {
  if (signalHandlersInstalled) return;
  signalHandlersInstalled = true;

  const cleanupAndExit = async (signal) => {
    try {
      await closeAllElectronApps();
    } catch {
      /* ignore */
    }
    process.exit(signal === 'SIGINT' ? 130 : 143);
  };

  process.on('SIGINT', () => { cleanupAndExit('SIGINT'); });
  process.on('SIGTERM', () => { cleanupAndExit('SIGTERM'); });
}

class CdpClient {
  constructor(wsUrl, label) {
    this.wsUrl = wsUrl;
    this.label = label;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.eventHandlers = new Map();
    this.closed = false;
  }

  connect(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { ws.close(); } catch { /* ignore */ }
          reject(new Error(`${this.label} WebSocket connect timeout (${timeoutMs}ms): ${this.wsUrl}`));
        }
      }, timeoutMs);

      ws.addEventListener('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(this);
        }
      });

      ws.addEventListener('error', (ev) => {
        const err = new Error(`${this.label} WebSocket error: ${ev && ev.message ? ev.message : 'connection failed'}`);
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      });

      ws.addEventListener('message', (ev) => {
        let msg;
        try {
          msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
        } catch {
          return;
        }
        if (msg.id !== undefined) {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            clearTimeout(entry.timer);
            if (msg.error) {
              entry.reject(new Error(`${this.label} ${entry.method} error: ${msg.error.message || JSON.stringify(msg.error)}`));
            } else {
              entry.resolve(msg.result || {});
            }
          }
        } else if (msg.method) {
          const list = this.eventHandlers.get(msg.method);
          if (list) {
            for (const fn of list) {
              try { fn(msg.params || {}); } catch { /* ignore */ }
            }
          }
        }
      });

      ws.addEventListener('close', () => {
        this.closed = true;
        for (const [id, entry] of this.pending.entries()) {
          clearTimeout(entry.timer);
          entry.reject(new Error(`${this.label} WebSocket closed while awaiting ${entry.method}`));
          this.pending.delete(id);
        }
      });
    });
  }

  on(method, fn) {
    if (!this.eventHandlers.has(method)) this.eventHandlers.set(method, []);
    this.eventHandlers.get(method).push(fn);
  }

  send(method, params = {}, timeoutMs = 15000) {
    if (!this.ws || this.closed || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`${this.label} WebSocket is not open (cannot send ${method})`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${this.label} ${method} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.closed = true;
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(`${this.label} WebSocket closed`));
      this.pending.delete(id);
    }
    if (this.ws) {
      try { this.ws.close(); } catch { /* ignore */ }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function serializeFnCall(fnOrExpr, args) {
  if (typeof fnOrExpr === 'function') {
    const serializedArgs = args.map((a) => (a === undefined ? 'undefined' : JSON.stringify(a))).join(', ');
    return `(${fnOrExpr.toString()})(${serializedArgs})`;
  }
  return String(fnOrExpr);
}

function formatRemoteArg(arg) {
  if (!arg || typeof arg !== 'object') return String(arg);
  if (arg.value !== undefined) return String(arg.value);
  if (arg.description) return String(arg.description);
  return String(arg.type || 'unknown');
}

function extractEvalException(exceptionDetails) {
  if (!exceptionDetails) return 'Unknown evaluation error';
  if (exceptionDetails.exception && exceptionDetails.exception.description) {
    return exceptionDetails.exception.description;
  }
  if (exceptionDetails.exception && exceptionDetails.exception.value !== undefined) {
    return String(exceptionDetails.exception.value);
  }
  return exceptionDetails.text || 'Evaluation threw an exception';
}

async function launchElectronApp(opts = {}) {
  installCleanupHandlers();

  const electronBin = require('electron');
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotish-e2e-'));
  const timeoutMs = opts.timeoutMs || 25000;

  if (opts.initialSettings !== undefined) {
    fs.writeFileSync(
      path.join(userDataDir, 'settings.json'),
      JSON.stringify(opts.initialSettings, null, 2),
      'utf8'
    );
  }
  if (opts.initialProfiles !== undefined) {
    fs.writeFileSync(
      path.join(userDataDir, 'profiles.json'),
      JSON.stringify(opts.initialProfiles, null, 2),
      'utf8'
    );
  }

  const args = [
    '.',
    '--inspect=0',
    '--remote-debugging-port=0',
    '--user-data-dir=' + userDataDir,
    '--disable-gpu',
  ];
  if (process.platform === 'linux' || opts.noSandbox) {
    args.push('--no-sandbox');
  }

  const child = spawn(electronBin, args, {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      GEOCODER_OFFLINE: opts.offline === false ? '0' : '1',
      ...(opts.env || {}),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const stdoutLogs = [];
  const stderrLogs = [];

  let nodeWsUrl = null;
  let browserWsUrl = null;
  let cdpPort = null;
  let exited = false;
  let exitCode = null;
  let exitSignal = null;

  child.stdout.on('data', (chunk) => {
    const text = chunk.toString('utf8');
    for (const line of text.split(/\r?\n/)) {
      if (line) stdoutLogs.push(line);
    }
  });

  child.stderr.on('data', (chunk) => {
    const text = chunk.toString('utf8');
    for (const line of text.split(/\r?\n/)) {
      if (line) stderrLogs.push(line);
    }
    if (!nodeWsUrl) {
      const mNode = text.match(/Debugger listening on (ws:\/\/[^\s]+)/);
      if (mNode) nodeWsUrl = mNode[1];
    }
    if (!browserWsUrl) {
      const mCdp = text.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (mCdp) {
        browserWsUrl = mCdp[1];
        cdpPort = Number(new URL(browserWsUrl).port);
      }
    }
  });

  child.on('exit', (code, signal) => {
    exited = true;
    exitCode = code;
    exitSignal = signal;
  });

  const appCtx = {
    child,
    userDataDir,
    get cdpPort() { return cdpPort; },
    get browserWsUrl() { return browserWsUrl; },
    get nodeWsUrl() { return nodeWsUrl; },
    consoleErrors,
    pageErrors,
    stdoutLogs,
    stderrLogs,
    _pageClient: null,
    _nodeClient: null,
    _closed: false,
    _exited: () => exited,
    _exitInfo: () => ({ exited, exitCode, exitSignal }),
  };

  activeElectronApps.add(appCtx);

  try {
    // 1. Wait for both Node Inspector and Chromium CDP endpoints
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (exited) {
        throw new Error(
          `Electron exited prematurely during startup (code=${exitCode}, signal=${exitSignal}).\n` +
          `stderr:\n${stderrLogs.slice(-20).join('\n')}`
        );
      }
      if (nodeWsUrl && browserWsUrl && cdpPort) break;
      await sleep(50);
    }
    if (!nodeWsUrl || !browserWsUrl || !cdpPort) {
      throw new Error(
        `Timed out waiting for Electron CDP/Inspector URLs after ${timeoutMs}ms ` +
        `(nodeWsUrl=${nodeWsUrl}, browserWsUrl=${browserWsUrl}).\n` +
        `stderr:\n${stderrLogs.slice(-20).join('\n')}`
      );
    }

    // 2. Discover page target
    let pageTarget = null;
    while (Date.now() < deadline) {
      if (exited) {
        throw new Error(
          `Electron exited while discovering page target (code=${exitCode}, signal=${exitSignal}).\n` +
          `stderr:\n${stderrLogs.slice(-20).join('\n')}`
        );
      }
      try {
        const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`);
        if (res.ok) {
          const targets = await res.json();
          pageTarget = targets.find(
            (t) => t.type === 'page' && typeof t.url === 'string' && t.url.startsWith('http://127.0.0.1:')
          );
          if (pageTarget && pageTarget.webSocketDebuggerUrl) break;
        }
      } catch {
        /* retry */
      }
      await sleep(50);
    }
    if (!pageTarget) {
      throw new Error(
        `Timed out discovering Electron page target on CDP port ${cdpPort}.\n` +
        `stderr:\n${stderrLogs.slice(-20).join('\n')}`
      );
    }

    // 3. Connect CDP Page Client + subscribe to errors
    const pageClient = new CdpClient(pageTarget.webSocketDebuggerUrl, 'ElectronPageCDP');
    await pageClient.connect(10000);
    appCtx._pageClient = pageClient;

    pageClient.on('Runtime.consoleAPICalled', (params) => {
      if (params && params.type === 'error') {
        const msg = (params.args || []).map(formatRemoteArg).join(' ');
        consoleErrors.push(msg || 'console.error');
      }
    });
    pageClient.on('Log.entryAdded', (params) => {
      if (params && params.entry && params.entry.level === 'error') {
        consoleErrors.push(`${params.entry.source || 'log'}: ${params.entry.text || ''}`);
      }
    });
    pageClient.on('Runtime.exceptionThrown', (params) => {
      pageErrors.push(extractEvalException(params && params.exceptionDetails));
    });

    await pageClient.send('Runtime.enable');
    await pageClient.send('Log.enable');
    await pageClient.send('Page.enable');

    // 4. Connect Node Main-Process Inspector
    const nodeClient = new CdpClient(nodeWsUrl, 'ElectronMainNode');
    await nodeClient.connect(10000);
    appCtx._nodeClient = nodeClient;
    await nodeClient.send('Runtime.enable');

    // 5. Attach methods onto appCtx
    appCtx.readUserDataJson = (name) => {
      const p = path.join(userDataDir, name);
      if (!fs.existsSync(p)) return null;
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    };

    appCtx.writeUserDataJson = (name, obj) => {
      const p = path.join(userDataDir, name);
      fs.mkdirSync(userDataDir, { recursive: true });
      fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
    };

    appCtx.assertNoErrors = (ctx = '') => {
      const prefix = ctx ? `${ctx}: ` : '';
      if (consoleErrors.length > 0 || pageErrors.length > 0) {
        throw new Error(
          `${prefix}Electron runtime errors detected: ` +
          `consoleErrors=${JSON.stringify(consoleErrors)}, pageErrors=${JSON.stringify(pageErrors)}`
        );
      }
    };

    appCtx.eval = async (fnOrExpr, ...args) => {
      const expression = serializeFnCall(fnOrExpr, args);
      const res = await pageClient.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(`Renderer eval failed: ${extractEvalException(res.exceptionDetails)}`);
      }
      return res.result ? res.result.value : undefined;
    };

    appCtx.evalMain = async (fnOrExpr, ...args) => {
      const mainEntry = JSON.stringify(path.join(ROOT_DIR, 'main.js'));
      let bodyExpr;
      if (typeof fnOrExpr === 'function') {
        const serializedArgs = args.map((a) => (a === undefined ? 'undefined' : JSON.stringify(a))).join(', ');
        const argTail = serializedArgs ? `, ${serializedArgs}` : '';
        bodyExpr = `return await (${fnOrExpr.toString()})(__electron${argTail});`;
      } else {
        bodyExpr = `return (${String(fnOrExpr)});`;
      }
      const expression = `(async () => {
        const __electron = process.getBuiltinModule('module').createRequire(${mainEntry})('electron');
        const electron = __electron;
        ${bodyExpr}
      })()`;
      const res = await nodeClient.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        throw new Error(`Main eval failed: ${extractEvalException(res.exceptionDetails)}`);
      }
      return res.result ? res.result.value : undefined;
    };

    appCtx.waitFor = async (fnOrExpr, waitOpts = {}) => {
      const wTimeout = waitOpts.timeoutMs !== undefined ? waitOpts.timeoutMs : 10000;
      const intervalMs = waitOpts.intervalMs !== undefined ? waitOpts.intervalMs : 100;
      const wDeadline = Date.now() + wTimeout;
      let lastErr = null;
      while (Date.now() < wDeadline) {
        try {
          const val = await appCtx.eval(fnOrExpr);
          if (val) return val;
        } catch (err) {
          lastErr = err;
        }
        await sleep(intervalMs);
      }
      const extra = lastErr ? ` (last eval error: ${lastErr.message})` : '';
      const label = waitOpts.message || formatSnippet(typeof fnOrExpr === 'function' ? fnOrExpr.toString() : fnOrExpr, 100);
      throw new Error(
        `waitFor timed out after ${wTimeout}ms waiting for: ${label}${extra}. ` +
        `consoleErrors=${JSON.stringify(consoleErrors)}, pageErrors=${JSON.stringify(pageErrors)}`
      );
    };

    // DOM Helpers
    appCtx.click = async (sel) => {
      const deadlineClick = Date.now() + 10000;
      while (Date.now() < deadlineClick) {
        const found = await appCtx.eval((s) => {
          const el = document.querySelector(s);
          if (!el) return false;
          el.scrollIntoView({ block: 'center', inline: 'center' });
          el.click();
          return true;
        }, sel);
        if (found) return;
        await sleep(50);
      }
      throw new Error(`click(${sel}): timed out waiting for element`);
    };

    appCtx.fill = async (sel, val) => {
      const deadlineFill = Date.now() + 10000;
      while (Date.now() < deadlineFill) {
        const ok = await appCtx.eval((s, v) => {
          const el = document.querySelector(s);
          if (!el) return false;
          el.focus();
          el.value = String(v);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }, sel, val);
        if (ok) return;
        await sleep(50);
      }
      throw new Error(`fill(${sel}): timed out waiting for element`);
    };

    appCtx.select = async (sel, val) => {
      const deadlineSel = Date.now() + 10000;
      while (Date.now() < deadlineSel) {
        const res = await appCtx.eval((s, v) => {
          const el = document.querySelector(s);
          if (!el) return { found: false };
          const hasOpt = Array.from(el.options || []).some((o) => o.value === String(v));
          if (!hasOpt) return { found: true, missingOption: true };
          el.value = String(v);
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return { found: true, missingOption: false, value: el.value };
        }, sel, val);
        if (res && res.found) {
          if (res.missingOption) {
            throw new Error(`select(${sel}, ${JSON.stringify(val)}): option value not found`);
          }
          return;
        }
        await sleep(50);
      }
      throw new Error(`select(${sel}): timed out waiting for element`);
    };

    appCtx.text = (sel) => appCtx.eval((s) => {
      const el = document.querySelector(s);
      return el ? el.textContent : null;
    }, sel);

    appCtx.html = (sel) => appCtx.eval((s) => {
      const el = document.querySelector(s);
      return el ? el.innerHTML : null;
    }, sel);

    appCtx.attr = (sel, name) => appCtx.eval((s, attrName) => {
      const el = document.querySelector(s);
      return el ? el.getAttribute(attrName) : null;
    }, sel, name);

    appCtx.computedStyle = (sel, prop) => appCtx.eval((s, p) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const cs = window.getComputedStyle(el);
      return cs.getPropertyValue(p) || cs[p] || '';
    }, sel, prop);

    appCtx.count = (sel) => appCtx.eval((s) => document.querySelectorAll(s).length, sel);

    appCtx.isVisible = (sel) => appCtx.eval((s) => {
      const el = document.querySelector(s);
      if (!el) return false;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
      if (el.closest('.hidden')) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }, sel);

    appCtx.title = () => appCtx.eval(() => document.title);
    appCtx.lang = () => appCtx.eval(() => document.documentElement.lang);

    appCtx.getMenuSnapshot = () => appCtx.evalMain((electron) => {
      const wins = electron.BrowserWindow.getAllWindows();
      const win = wins[0] || null;
      const menu = electron.Menu.getApplicationMenu();
      const serializeItem = (item) => ({
        label: item.label || '',
        role: item.role || '',
        type: item.type || 'normal',
        enabled: Boolean(item.enabled),
        visible: item.visible !== false,
        submenu: item.submenu ? item.submenu.items.map(serializeItem) : null,
      });
      return {
        windowCount: wins.length,
        title: win ? win.getTitle() : '',
        items: menu ? menu.items.map(serializeItem) : [],
      };
    });

    appCtx.withMockSaveDialog = async (targetFilePath, asyncAction) => {
      await appCtx.evalMain((electron, fp) => {
        if (!Object.prototype.hasOwnProperty.call(globalThis, '__e2eOrigShowSaveDialog')) {
          globalThis.__e2eOrigShowSaveDialog = electron.dialog.showSaveDialog;
        }
        globalThis.__e2eDialogCalls = [];
        electron.dialog.showSaveDialog = async (winOrOpts, maybeOpts) => {
          const dialogOpts = maybeOpts !== undefined
            ? maybeOpts
            : (winOrOpts && typeof winOrOpts === 'object' && !winOrOpts.webContents ? winOrOpts : {});
          globalThis.__e2eDialogCalls.push(dialogOpts);
          return { canceled: false, filePath: fp };
        };
      }, targetFilePath);

      let calls = [];
      try {
        await asyncAction();
      } finally {
        calls = await appCtx.evalMain((electron) => {
          const recorded = Array.isArray(globalThis.__e2eDialogCalls) ? globalThis.__e2eDialogCalls.slice() : [];
          if (Object.prototype.hasOwnProperty.call(globalThis, '__e2eOrigShowSaveDialog')) {
            electron.dialog.showSaveDialog = globalThis.__e2eOrigShowSaveDialog;
            delete globalThis.__e2eOrigShowSaveDialog;
          }
          delete globalThis.__e2eDialogCalls;
          return recorded;
        }).catch(() => []);
      }

      const exists = fs.existsSync(targetFilePath);
      const size = exists ? fs.statSync(targetFilePath).size : 0;
      let isPdf = false;
      if (exists && size >= 4) {
        const fd = fs.openSync(targetFilePath, 'r');
        try {
          const buf = Buffer.alloc(5);
          fs.readSync(fd, buf, 0, 5, 0);
          isPdf = buf.toString('ascii').startsWith('%PDF');
        } finally {
          fs.closeSync(fd);
        }
      }

      return {
        calls: calls || [],
        lastCall: calls && calls.length ? calls[calls.length - 1] : null,
        filePath: targetFilePath,
        exists,
        size,
        isPdf,
      };
    };

    // 6. Wait for renderer readiness & initial settings IPC settle
    await appCtx.waitFor(
      () => document.readyState === 'complete' && Boolean(window.desktop) && Boolean(window.I18N) && Boolean(window.JY),
      { timeoutMs: 15000, message: 'window.desktop && window.I18N && window.JY' }
    );
    await appCtx.eval(async () => {
      if (window.desktop && typeof window.desktop.loadSettings === 'function') {
        await window.desktop.loadSettings();
      }
    });
    await sleep(150);

    return appCtx;
  } catch (err) {
    await closeElectronApp(appCtx).catch(() => {});
    throw err;
  }
}

async function closeElectronApp(appCtx) {
  if (!appCtx) return;
  if (appCtx._closePromise) return appCtx._closePromise;
  appCtx._closed = true;
  activeElectronApps.delete(appCtx);

  appCtx._closePromise = (async () => {
    if (appCtx._pageClient) {
      appCtx._pageClient.close();
      appCtx._pageClient = null;
    }
    if (appCtx._nodeClient) {
      appCtx._nodeClient.close();
      appCtx._nodeClient = null;
    }

    const child = appCtx.child;
    const waitForExit = (ms) => new Promise((resolve) => {
      if (!child || appCtx._exited()) return resolve(true);
      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(true);
        }
      };
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          child.removeListener('exit', finish);
          resolve(false);
        }
      }, ms);
      child.once('exit', finish);
    });

    if (child && !appCtx._exited()) {
      if (appCtx.browserWsUrl) {
        let browserClient = null;
        try {
          browserClient = new CdpClient(appCtx.browserWsUrl, 'ElectronBrowserCDP');
          await browserClient.connect(2000);
          await browserClient.send('Browser.close', {}, 2000).catch(() => {});
        } catch {
          /* fallback to signal */
        } finally {
          if (browserClient) browserClient.close();
        }
      }

      let exited = await waitForExit(3000);
      if (!exited && !appCtx._exited()) {
        try { child.kill('SIGTERM'); } catch { /* ignore */ }
        exited = await waitForExit(1500);
      }
      if (!exited && !appCtx._exited()) {
        try { child.kill('SIGKILL'); } catch { /* ignore */ }
        await waitForExit(1000);
      }
    }

    if (appCtx.userDataDir) {
      for (let i = 0; i < 5; i++) {
        try {
          fs.rmSync(appCtx.userDataDir, { recursive: true, force: true });
          break;
        } catch {
          await sleep(100);
        }
      }
    }
  })();

  return appCtx._closePromise;
}

async function closeAllElectronApps() {
  const apps = Array.from(activeElectronApps);
  for (const appCtx of apps) {
    await closeElectronApp(appCtx).catch(() => {});
  }
}

// ---------------------------------------------------------------------
//  Unicode, Script & Hindi Validators
// ---------------------------------------------------------------------

function assertNoBengali(text, ctx = '') {
  const str = String(text ?? '');
  const m = str.match(BENGALI_RE);
  if (m) {
    const idx = m.index || 0;
    const snippet = str.slice(Math.max(0, idx - 25), idx + 40);
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}unexpected Bengali character found near ${JSON.stringify(snippet)}`);
  }
}

function assertHasBengali(text, ctx = '') {
  const str = String(text ?? '');
  if (!BENGALI_RE.test(str)) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}expected Bengali script characters, got ${formatSnippet(str)}`);
  }
}

function assertHasDevanagari(text, ctx = '') {
  const str = String(text ?? '');
  if (!DEVANAGARI_RE.test(str)) {
    const prefix = ctx ? `${ctx}: ` : '';
    throw new Error(`${prefix}expected Devanagari script characters, got ${formatSnippet(str)}`);
  }
}

const HIGH_SIGNAL_ENGLISH_LEAKS = [
  // Planets & Lagna
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
  'Ascendant', 'Lagna', 'Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani',
  // Rashis
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio',
  'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
  'Mesh', 'Vrish', 'Mithun', 'Kark', 'Simh', 'Kanya', 'Tula', 'Vrishchik',
  'Dhanu', 'Makar', 'Kumbh', 'Meen',
  // Months & Weekdays
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  'January', 'February', 'March', 'April', 'June', 'July', 'August', 'September',
  'October', 'November', 'December',
  'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat',
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  // Status / dignity / rating / match / UI words
  'Direct', 'Retrograde', 'Forward', 'Exalted', 'Debilitated', 'Own', 'Normal',
  'Strong', 'Good', 'Mixed', 'Weak', 'Auspicious', 'Inauspicious', 'Challenging',
  'Past', 'Ongoing', 'Future', 'House', 'Sign', 'Nakshatra',
  'Mahadasha', 'Antardasha', 'Pratyantar', 'Sookshma', 'Prana',
  'Boy', 'Girl', 'Varna', 'Vashya', 'Tara', 'Yoni', 'Maitri', 'Gana',
  'Bhakoot', 'Nadi', 'Manglik', 'Missing', 'Plane', 'Rajyog',
  'Yes', 'No', 'Error', 'Invalid', 'Required', 'Details', 'Hide',
  'Save', 'Search', 'Calculate', 'Loading', 'Mean', 'True',
];

const HIGH_SIGNAL_ENGLISH_RE = new RegExp(`\\b(${HIGH_SIGNAL_ENGLISH_LEAKS.join('|')})\\b`, 'i');
const TWO_LETTER_ENGLISH_RE = /\b(?:in|at|on|is|to|of|by|or|an|as|if|be|we|he|it|no|am|pm|ok|mr|ms)\b/i;
const ORDINAL_RE = /\b\d+(?:st|nd|rd|th)\b/i;
const HINDI_ACRONYM_ALLOWLIST = new Set(['PDF', 'UTC', 'GMT', 'API', 'ISO', 'KPNA']);

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertNoLeftoverEnglishInHindi(text, ctx = '', opts = {}) {
  const str = String(text ?? '');
  const prefix = ctx ? `${ctx}: ` : '';

  // Step 1: Never allow Bengali
  assertNoBengali(str, ctx);

  // Step 2: Require Devanagari when enabled
  if (opts.requireDevanagari !== false) {
    assertHasDevanagari(str, ctx);
  }

  // Step 3: Strip caller-allowed tokens first (word-boundary aware for alphanumeric edges)
  let cleaned = str;
  if (Array.isArray(opts.allow)) {
    for (const entry of opts.allow) {
      if (!entry) continue;
      if (entry instanceof RegExp) {
        const flags = entry.flags.includes('g') ? entry.flags : entry.flags + 'g';
        cleaned = cleaned.replace(new RegExp(entry.source, flags), ' ');
      } else {
        const token = String(entry);
        const startsWord = /^\w/.test(token);
        const endsWord = /\w$/.test(token);
        if (startsWord && endsWord) {
          cleaned = cleaned.replace(
            new RegExp(`(^|[^A-Za-z0-9_])${escapeRegex(token)}(?=$|[^A-Za-z0-9_])`, 'gi'),
            '$1 '
          );
        } else if (startsWord) {
          cleaned = cleaned.replace(
            new RegExp(`(^|[^A-Za-z0-9_])${escapeRegex(token)}`, 'gi'),
            '$1 '
          );
        } else if (endsWord) {
          cleaned = cleaned.replace(
            new RegExp(`${escapeRegex(token)}(?=$|[^A-Za-z0-9_])`, 'gi'),
            ' '
          );
        } else {
          cleaned = cleaned.replace(new RegExp(escapeRegex(token), 'gi'), ' ');
        }
      }
    }
  }

  // Check English ordinals BEFORE stripping numeric tokens
  const ordMatch = cleaned.match(ORDINAL_RE);
  if (ordMatch) {
    throw new Error(`${prefix}leftover English ordinal "${ordMatch[0]}" in Hindi text near ${formatSnippet(cleaned)}`);
  }

  // Strip neutral date/time/D-chart/coordinate/number tokens
  cleaned = cleaned
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
    .replace(/\bD-?\d+\b/g, ' ')
    .replace(/[+-]?\d+(?:\.\d+)?/g, ' ');

  // Step 4a: High-signal astrology/calendar/UI English words
  const hsMatch = cleaned.match(HIGH_SIGNAL_ENGLISH_RE);
  if (hsMatch) {
    throw new Error(`${prefix}leftover English term "${hsMatch[0]}" in Hindi text near ${formatSnippet(cleaned)}`);
  }

  // Step 4b: Common 2-letter English words (preserving single-letter codes like D-9, A, B, C)
  const twoMatch = cleaned.match(TWO_LETTER_ENGLISH_RE);
  if (twoMatch) {
    throw new Error(`${prefix}leftover English word "${twoMatch[0]}" in Hindi text near ${formatSnippet(cleaned)}`);
  }

  // Step 4c: General English prose words (3+ Latin letters) outside acronym allowlist
  const latinWords = cleaned.match(/\b[A-Za-z]{3,}\b/g) || [];
  for (const w of latinWords) {
    if (HINDI_ACRONYM_ALLOWLIST.has(w.toUpperCase())) continue;
    throw new Error(`${prefix}leftover English word "${w}" in Hindi text near ${formatSnippet(cleaned)}`);
  }
}

const DEFAULT_SKIP_KEYS = new Set([
  'code', 'topic', 'detectedTopics', 'key', 'id', 'path',
  'fromISO', 'toISO', 'birthLocal', 'today', 'asOf', 'transitDate',
  'question', 'success', 'city', 'resolvedCity', 'timezone',
]);

const DEFAULT_SKIP_PATHS = new Set([
  'meta.timezone',
  'meta.city',
  'meta.resolvedCity',
  'meta.ayanamsha.key',
  'meta.node',
  'meta.location.name',
  'nameReport.name',
  'boy.name',
  'girl.name',
  'person.name',
  'input.name',
]);

function collectDisplayText(payload, opts = {}) {
  const skipKeys = opts.overrideSkipKeys
    ? new Set(opts.skipKeys || [])
    : new Set([...DEFAULT_SKIP_KEYS, ...(opts.skipKeys || [])]);
  for (const k of (opts.includeKeys || [])) skipKeys.delete(k);

  const skipPaths = opts.overrideSkipPaths
    ? new Set(opts.skipPaths || [])
    : new Set([...DEFAULT_SKIP_PATHS, ...(opts.skipPaths || [])]);
  const includePaths = new Set(opts.includePaths || []);
  for (const p of includePaths) skipPaths.delete(p);

  const out = [];

  function walk(node, keyPath) {
    if (node === null || node === undefined) return;
    if (typeof node === 'string') {
      if (node.trim().length > 0) out.push(node);
      return;
    }
    if (typeof node !== 'object') return;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        walk(node[i], keyPath);
      }
      return;
    }

    for (const [k, v] of Object.entries(node)) {
      const nextPath = keyPath ? `${keyPath}.${k}` : k;
      if (skipPaths.has(nextPath)) continue;
      if (skipKeys.has(k)) continue;
      if (k.endsWith('Code') || k.endsWith('ISO')) continue;
      if (nextPath.startsWith('meta.location.') && k !== 'message' && k !== 'error' && !includePaths.has(nextPath)) continue;
      walk(v, nextPath);
    }
  }

  walk(payload, '');
  return opts.asArray ? out : out.join('\n');
}

// ---------------------------------------------------------------------
//  Repository & Directory Bengali Scanners
// ---------------------------------------------------------------------

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist']);
const SKIP_REL_DIRS = new Set(['test/shots']);
const BINARY_EXTS = new Set([
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico',
  '.pdf', '.dmg', '.exe', '.appimage', '.node', '.zip',
]);
const BINARY_NAMES = new Set(['.DS_Store']);

function walkTextFiles(rootDir, currentDir = rootDir, out = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(currentDir, entry.name);
    const rel = path.relative(rootDir, full).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || SKIP_REL_DIRS.has(rel)) continue;
      walkTextFiles(rootDir, full, out);
    } else if (entry.isFile()) {
      if (BINARY_NAMES.has(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (BINARY_EXTS.has(ext)) continue;
      out.push({ full, rel });
    }
  }
  return out;
}

function buildLineStarts(content) {
  const starts = [0];
  for (let i = 0; i < content.length; i++) {
    if (content.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function offsetToLineCol(starts, offset) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  const lineIdx = Math.max(0, hi);
  return { line: lineIdx + 1, column: offset - starts[lineIdx] + 1 };
}

// Classifies character ranges in JS/HTML/CSS/JSON/MD to detect comments & string literals.
function analyzeSourceContext(content, ext) {
  const len = content.length;
  // State tags per index: 0=code/text, 1=comment, 2=string
  const tags = new Uint8Array(len);
  const isHtml = ext === '.html' || ext === '.htm' || ext === '.md';
  const isCss = ext === '.css';
  const isJsLike = ext === '.js' || ext === '.cjs' || ext === '.mjs' || ext === '.json';
  const canRegex = isJsLike && ext !== '.json';
  const canTemplate = isJsLike && ext !== '.json';

  let i = 0;
  let prevSignificantChar = '';
  let prevIdent = '';
  let prevTokenIsIncDec = false;

  // Stack frames: { type: 'template' } or { type: 'expr', braceDepth: number }
  const modeStack = [];

  const regexPrevKeywords = new Set([
    'return', 'case', 'throw', 'typeof', 'void', 'delete', 'await', 'yield', 'in', 'of', 'else',
  ]);
  const regexPrevChars = new Set([
    '', '(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', '^', '~', '+', '-', '*', '%', '<', '>', '\n',
  ]);

  while (i < len) {
    const top = modeStack.length > 0 ? modeStack[modeStack.length - 1] : null;

    if (top && top.type === 'template') {
      const ch = content[i];
      if (ch === '\\') {
        tags[i] = 2;
        if (i + 1 < len) tags[i + 1] = 2;
        i += 2;
        continue;
      }
      if (ch === '$' && i + 1 < len && content[i + 1] === '{') {
        tags[i] = 2;
        tags[i + 1] = 2;
        modeStack.push({ type: 'expr', braceDepth: 1 });
        prevSignificantChar = '{';
        prevIdent = '';
        prevTokenIsIncDec = false;
        i += 2;
        continue;
      }
      if (ch === '`') {
        tags[i] = 2;
        modeStack.pop();
        prevSignificantChar = '`';
        prevIdent = '';
        prevTokenIsIncDec = false;
        i++;
        continue;
      }
      tags[i] = 2;
      i++;
      continue;
    }

    const ch = content[i];
    const next = i + 1 < len ? content[i + 1] : '';

    if (isHtml && modeStack.length === 0 && content.startsWith('<!--', i)) {
      const end = content.indexOf('-->', i + 4);
      const stop = end === -1 ? len : end + 3;
      tags.fill(1, i, stop);
      i = stop;
      continue;
    }

    if ((isJsLike || isCss) && ch === '/' && next === '*') {
      const end = content.indexOf('*/', i + 2);
      const stop = end === -1 ? len : end + 2;
      tags.fill(1, i, stop);
      i = stop;
      continue;
    }

    if (canRegex && ch === '/' && next === '/') {
      const end = content.indexOf('\n', i + 2);
      const stop = end === -1 ? len : end;
      tags.fill(1, i, stop);
      prevSignificantChar = '\n';
      prevIdent = '';
      prevTokenIsIncDec = false;
      i = stop;
      continue;
    }

    if ((isJsLike || isCss) && (ch === '\'' || ch === '"')) {
      const quote = ch;
      const start = i;
      i++;
      while (i < len) {
        const c = content[i];
        if (c === '\\') {
          i += 2;
          continue;
        }
        if (c === quote) {
          i++;
          break;
        }
        i++;
      }
      tags.fill(2, start, i);
      prevSignificantChar = quote;
      prevIdent = '';
      prevTokenIsIncDec = false;
      continue;
    }

    if (canTemplate && ch === '`') {
      tags[i] = 2;
      modeStack.push({ type: 'template' });
      i++;
      continue;
    }

    if (top && top.type === 'expr') {
      if (ch === '{') {
        top.braceDepth++;
        prevSignificantChar = '{';
        prevIdent = '';
        prevTokenIsIncDec = false;
        i++;
        continue;
      }
      if (ch === '}') {
        top.braceDepth--;
        if (top.braceDepth === 0) {
          tags[i] = 2;
          modeStack.pop();
          i++;
          continue;
        }
        prevSignificantChar = '}';
        prevIdent = '';
        prevTokenIsIncDec = false;
        i++;
        continue;
      }
    }

    if (canRegex && ch === '/' && next !== '/' && next !== '*') {
      if (!prevTokenIsIncDec && (regexPrevChars.has(prevSignificantChar) || regexPrevKeywords.has(prevIdent))) {
        const start = i;
        i++;
        let inClass = false;
        while (i < len) {
          const c = content[i];
          if (c === '\\') {
            i += 2;
            continue;
          }
          if (c === '[') inClass = true;
          else if (c === ']') inClass = false;
          else if (c === '/' && !inClass) {
            i++;
            while (i < len && /[a-z]/i.test(content[i])) i++;
            break;
          } else if (c === '\n') {
            break;
          }
          i++;
        }
        tags.fill(2, start, i);
        prevSignificantChar = '/';
        prevIdent = '';
        prevTokenIsIncDec = false;
        continue;
      }
    }

    if (canRegex && ((ch === '+' && next === '+') || (ch === '-' && next === '-'))) {
      prevSignificantChar = ch;
      prevIdent = '';
      prevTokenIsIncDec = true;
      i += 2;
      continue;
    }

    if (/[A-Za-z_$]/.test(ch)) {
      let end = i + 1;
      while (end < len && /[A-Za-z0-9_$]/.test(content[end])) end++;
      prevIdent = content.slice(i, end);
      prevSignificantChar = content[end - 1];
      prevTokenIsIncDec = false;
      i = end;
      continue;
    }

    if (!/\s/.test(ch)) {
      prevSignificantChar = ch;
      prevIdent = '';
      prevTokenIsIncDec = false;
    } else if (ch === '\n') {
      prevSignificantChar = '\n';
      prevIdent = '';
      prevTokenIsIncDec = false;
    }
    i++;
  }

  return tags;
}

function findScopedBnRangesForI18n(content, tags) {
  const ranges = [];
  const headerRe = /(?:^|[^A-Za-z0-9_$])(bn\s*:|(?:const|let|var)\s+BN_[A-Za-z0-9_]*\s*=)/gm;
  let m;
  while ((m = headerRe.exec(content)) !== null) {
    const startIdx = m.index;
    if (tags[startIdx] !== 0) continue;
    // Find opening { or [
    let pos = startIdx + m[0].length;
    while (pos < content.length && /\s/.test(content[pos])) pos++;
    const open = content[pos];
    if (open !== '{' && open !== '[') continue;
    const close = open === '{' ? '}' : ']';
    let depth = 0;
    let endPos = pos;
    while (endPos < content.length) {
      if (tags[endPos] === 0) {
        if (content[endPos] === open) depth++;
        else if (content[endPos] === close) {
          depth--;
          if (depth === 0) {
            ranges.push([pos, endPos + 1]);
            break;
          }
        }
      }
      endPos++;
    }
  }
  return ranges;
}

function findScopedBnRangesForChart(content, tags) {
  const ranges = [];
  // Explicit *_BN constants and PLANET_ABBR (if Bengali)
  const constRe = /\b(?:const|let|var)\s+(?:[A-Z0-9_]*_BN|PLANET_ABBR)\s*=/g;
  let m;
  while ((m = constRe.exec(content)) !== null) {
    if (tags[m.index] !== 0) continue;
    let pos = m.index + m[0].length;
    while (pos < content.length && /\s/.test(content[pos])) pos++;
    const open = content[pos];
    if (open !== '{' && open !== '[') continue;
    const close = open === '{' ? '}' : ']';
    let depth = 0;
    let endPos = pos;
    while (endPos < content.length) {
      if (tags[endPos] === 0) {
        if (content[endPos] === open) depth++;
        else if (content[endPos] === close) {
          depth--;
          if (depth === 0) {
            ranges.push([pos, endPos + 1]);
            break;
          }
        }
      }
      endPos++;
    }
  }
  return ranges;
}

function isInRanges(offset, ranges) {
  for (const [start, end] of ranges) {
    if (offset >= start && offset < end) return true;
  }
  return false;
}

function isSpanInRanges(matchStart, matchEnd, ranges) {
  for (const [start, end] of ranges) {
    if (matchStart >= start && matchEnd <= end) return true;
  }
  return false;
}

function findAllowedAutonymRanges(rel, content, tags) {
  const ranges = [];

  if (rel === 'renderer/index.html') {
    const optRe = new RegExp(`(<option\\b[^>]*\\bvalue=(["'])bn\\2[^>]*>\\s*)(${BN_AUTONYM})\\s*</option>`, 'g');
    let m;
    while ((m = optRe.exec(content)) !== null) {
      const start = m.index + m[1].length;
      const end = start + m[3].length;
      if (tags[start] !== 1) {
        ranges.push([start, end]);
      }
    }
    return ranges;
  }

  if (
    rel === 'main.js' ||
    rel === 'renderer/i18n.js' ||
    rel === 'server/i18n.js' ||
    /^(server|renderer)\/locales\/[^/]+\.js$/.test(rel)
  ) {
    const labelRe = new RegExp(`((?:\\bbn\\b|['"]bn['"]|\\blabel\\b|['"]label['"])\\s*:\\s*(['"\`]))(${BN_AUTONYM})\\2`, 'g');
    let m;
    while ((m = labelRe.exec(content)) !== null) {
      const colonIdx = content.indexOf(':', m.index);
      const start = m.index + m[1].length;
      const end = start + m[3].length;
      if (colonIdx !== -1 && tags[colonIdx] === 0 && tags[start] === 2) {
        ranges.push([start, end]);
      }
    }
  }

  return ranges;
}

function isAllowedAutonymContext(rel, content, tags, matchStart, matchText) {
  if (matchText !== BN_AUTONYM) return false;
  const ranges = findAllowedAutonymRanges(rel, content, tags);
  return isSpanInRanges(matchStart, matchStart + matchText.length, ranges);
}

function scanRepoForUnintendedBengali(rootDir = ROOT_DIR) {
  const files = walkTextFiles(rootDir);
  const violations = [];

  for (const { full, rel } of files) {
    const content = fs.readFileSync(full, 'utf8');
    if (!BENGALI_RE.test(content)) continue;

    const ext = path.extname(rel).toLowerCase();
    const starts = buildLineStarts(content);
    const lines = content.split(/\r?\n/);
    const tags = analyzeSourceContext(content, ext);

    const isLocaleBnFile = /^(server|renderer)\/locales\/bn\.(js|json)$/.test(rel);
    const isI18nFile = rel === 'server/i18n.js' || rel === 'renderer/i18n.js';
    const isChartFile = rel === 'renderer/chart.js';

    const i18nRanges = isI18nFile ? findScopedBnRangesForI18n(content, tags) : [];
    const chartRanges = isChartFile ? findScopedBnRangesForChart(content, tags) : [];
    const autonymRanges = findAllowedAutonymRanges(rel, content, tags);

    BENGALI_GLOBAL_RE.lastIndex = 0;
    let m;
    while ((m = BENGALI_GLOBAL_RE.exec(content)) !== null) {
      const offset = m.index;
      const matchText = m[0];
      const matchEnd = offset + matchText.length;
      const { line, column } = offsetToLineCol(starts, offset);
      const lineText = lines[line - 1] || '';
      const tag = tags[offset];

      let allowed = false;

      // Comments are ALWAYS violations in EVERY file
      if (tag === 1) {
        allowed = false;
      } else if (isLocaleBnFile) {
        allowed = true;
      } else if (matchText === BN_AUTONYM && isSpanInRanges(offset, matchEnd, autonymRanges)) {
        allowed = true;
      } else if (isI18nFile && tag === 2 && isInRanges(offset, i18nRanges)) {
        allowed = true;
      } else if (isChartFile && tag === 2) {
        if (isInRanges(offset, chartRanges)) {
          allowed = true;
        } else if (
          matchText === BN_RETRO_BADGE &&
          /(?:lang\s*===\s*['"]bn['"]|bn\s*:)/.test(lineText)
        ) {
          allowed = true;
        }
      }

      if (!allowed) {
        violations.push({
          file: rel,
          line,
          column,
          match: matchText,
          snippet: lineText.trim().slice(0, 140),
        });
      }
    }
  }

  return {
    ok: violations.length === 0,
    filesScanned: files.length,
    violations,
  };
}

function scanDirForRawBengali(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return { ok: true, filesScanned: 0, violations: [] };
  }
  const files = walkTextFiles(dirPath);
  const violations = [];

  for (const { full, rel } of files) {
    const content = fs.readFileSync(full, 'utf8');
    if (!BENGALI_RE.test(content)) continue;

    const starts = buildLineStarts(content);
    const lines = content.split(/\r?\n/);
    BENGALI_GLOBAL_RE.lastIndex = 0;
    let m;
    while ((m = BENGALI_GLOBAL_RE.exec(content)) !== null) {
      const { line, column } = offsetToLineCol(starts, m.index);
      violations.push({
        file: rel,
        line,
        column,
        match: m[0],
        snippet: (lines[line - 1] || '').trim().slice(0, 140),
      });
    }
  }

  return {
    ok: violations.length === 0,
    filesScanned: files.length,
    violations,
  };
}

module.exports = {
  ROOT_DIR,
  E2E_DIR,
  BENGALI_RE,
  DEVANAGARI_RE,
  VALID_MODES,
  REQUIRED_FEATURES,
  // Server harness
  startApiServer,
  stopApiServer,
  apiRequest,
  // Electron harness
  launchElectronApp,
  closeElectronApp,
  closeAllElectronApps,
  // Unicode, script & repo scan helpers
  assertNoBengali,
  assertHasBengali,
  assertHasDevanagari,
  assertNoLeftoverEnglishInHindi,
  collectDisplayText,
  scanRepoForUnintendedBengali,
  scanDirForRawBengali,
  // Assertion & descriptor helpers
  assert,
  assertEqual,
  assertDeepEqual,
  assertIncludes,
  assertMatch,
  assertThrowsAsync,
  validateTestDescriptor,
};
