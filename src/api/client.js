const API_BASE = (() => {
  try {
    const raw = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';
    return String(raw).trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
})();

export function hasApiBase() {
  return Boolean(isNativeCapacitor() && API_BASE);
}

export function isNativeCapacitor() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function') {
      return Boolean(window.Capacitor.isNativePlatform());
    }
    const proto = String(window.location?.protocol || '');
    return proto === 'capacitor:' || proto === 'ionic:';
  } catch {
    return false;
  }
}

export function apiUrl(path) {
  const cleanPath = String(path || '').replace(/^\/+/, '');
  // Web and Desktop (Electron) always connect directly to their own local/same-origin /api server.
  // VITE_API_BASE_URL is used ONLY inside native mobile (Capacitor Android/iOS) builds.
  return (isNativeCapacitor() && API_BASE) ? `${API_BASE}/api/${cleanPath}` : `/api/${cleanPath}`;
}

export function cleanParams(obj) {
  return Object.fromEntries(
    Object.entries(obj || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
}

export async function safeParseJSON(res, url = '') {
  const contentType = String(res.headers?.get?.('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    return res.json();
  }
  const text = await res.text().catch(() => '');
  const trimmed = text.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // fall through to structured error
    }
  }
  const isHtml = /^<!doctype html|^<html/i.test(trimmed) || contentType.includes('text/html');
  return {
    success: false,
    code: isHtml ? 'HTML_RESPONSE' : 'INVALID_JSON',
    status: res.status,
    error: isHtml && !API_BASE && isNativeCapacitor()
      ? 'Mobile API server URL (VITE_API_BASE_URL) is not configured for this build. Set your hosted HTTPS backend URL in GitHub Secrets and rebuild.'
      : isHtml
        ? `Server returned HTML instead of JSON (${res.status || 'unknown'})${url ? ` for ${url}` : ''}.`
        : `Unexpected non-JSON response (${res.status || 'unknown'}).`,
  };
}

export async function getJSON(path, params = {}, signal) {
  const qs = new URLSearchParams(cleanParams(params)).toString();
  const base = apiUrl(path);
  const url = qs ? `${base}?${qs}` : base;
  const res = await fetch(url, {
    headers: { 'x-lang': 'en' },
    signal,
  });
  return safeParseJSON(res, url);
}

export async function postJSON(path, body = {}, signal) {
  const url = apiUrl(path);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-lang': 'en' },
    body: JSON.stringify(cleanParams(body)),
    signal,
  });
  return safeParseJSON(res, url);
}
