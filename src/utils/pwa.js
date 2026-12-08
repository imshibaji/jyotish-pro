let deferredPrompt = null;
const listeners = new Set();

function notify() {
  const canInstall = Boolean(deferredPrompt);
  listeners.forEach((fn) => fn(canInstall));
}

export function initPwa() {
  if (typeof window === 'undefined') return;
  // Do not register service worker inside Electron desktop shell
  if (window.desktop) return;

  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export function subscribePwaInstall(cb) {
  listeners.add(cb);
  cb(Boolean(deferredPrompt));
  return () => listeners.delete(cb);
}

export async function promptPwaInstall() {
  if (!deferredPrompt) return false;
  try {
    deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return res && res.outcome === 'accepted';
  } catch {
    return false;
  }
}
