const API_BASE = (() => {
  try {
    const raw = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';
    return String(raw).trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
})();

export function apiUrl(path) {
  const cleanPath = String(path || '').replace(/^\/+/, '');
  return API_BASE ? `${API_BASE}/api/${cleanPath}` : `/api/${cleanPath}`;
}

export function cleanParams(obj) {
  return Object.fromEntries(
    Object.entries(obj || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
}

export async function getJSON(path, params = {}, signal) {
  const qs = new URLSearchParams(cleanParams(params)).toString();
  const base = apiUrl(path);
  const url = qs ? `${base}?${qs}` : base;
  const res = await fetch(url, {
    headers: { 'x-lang': 'en' },
    signal,
  });
  return res.json();
}

export async function postJSON(path, body = {}, signal) {
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-lang': 'en' },
    body: JSON.stringify(cleanParams(body)),
    signal,
  });
  return res.json();
}
