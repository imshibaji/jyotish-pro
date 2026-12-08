const CACHE_KEY = 'jyotish.chartCache.v1';
const MAX_ENTRIES = 15;

function normTime(t) {
  if (!t) return '';
  return t.length === 5 ? `${t}:00` : t;
}

export function makeChartCacheKey(d = {}, lang = 'bn') {
  const date = (d.date || '').trim();
  const time = normTime((d.time || '').trim());
  const lat = d.lat != null ? String(d.lat).trim() : '';
  const lng = d.lng != null ? String(d.lng).trim() : '';
  const place = (d.place || d.city || '').trim().toLowerCase();
  const locPart = lat && lng ? `${lat},${lng}` : place;
  const status = (d.status || '').trim().toLowerCase();
  const marriageDate = (d.marriageDate || '').trim();
  return [date, time, locPart, status, marriageDate, lang || 'bn'].join('|');
}

function loadStore() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(store) {
  const entries = Object.entries(store).sort(
    (a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0)
  );
  let limit = Math.min(entries.length, MAX_ENTRIES);
  while (limit >= 1) {
    try {
      const trimmed = Object.fromEntries(entries.slice(0, limit));
      localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
      return true;
    } catch {
      limit = Math.floor(limit / 2);
    }
  }
  return false;
}

export function readChartCache(key) {
  if (!key) return null;
  const store = loadStore();
  return store[key] || null;
}

export function writeChartCache(key, patch) {
  if (!key || !patch) return;
  const store = loadStore();
  const prev = store[key] || {};
  store[key] = {
    ...prev,
    ...patch,
    updatedAt: Date.now(),
  };
  saveStore(store);
}
