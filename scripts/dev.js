const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const VITE_PORT = 5173;
const API_PORT = 3456;
const VITE_URL = `http://127.0.0.1:${VITE_PORT}`;

const isWin = process.platform === 'win32';
const binPath = (name) => path.join(__dirname, '..', 'node_modules', '.bin', isWin ? `${name}.cmd` : name);

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else {
          retry();
        }
      });
      req.on('error', retry);
      req.setTimeout(1000, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        reject(new Error(`Timed out waiting for Vite dev server at ${url}`));
      } else {
        setTimeout(check, 250);
      }
    };
    check();
  });
}

let electronProc = null;
const viteProc = spawn(binPath('vite'), ['--host', '127.0.0.1', '--port', String(VITE_PORT)], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env, JYOTISH_PORT: String(API_PORT) },
});

function shutdown(code = 0) {
  if (electronProc && !electronProc.killed) electronProc.kill();
  if (viteProc && !viteProc.killed) viteProc.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

viteProc.on('exit', (code) => {
  if (!electronProc) {
    console.error(`[dev] Vite exited early with code ${code}`);
    process.exit(code || 1);
  }
});

waitForServer(VITE_URL)
  .then(() => {
    console.log(`[dev] Vite ready at ${VITE_URL} — launching Electron...`);
    electronProc = spawn(binPath('electron'), ['.'], {
      stdio: 'inherit',
      shell: isWin,
      env: {
        ...process.env,
        VITE_DEV_SERVER_URL: VITE_URL,
        JYOTISH_PORT: String(API_PORT),
      },
    });
    electronProc.on('exit', (code) => shutdown(code || 0));
  })
  .catch((err) => {
    console.error('[dev]', err.message);
    shutdown(1);
  });
