export function cleanParams(obj) {
  return Object.fromEntries(
    Object.entries(obj || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
}

export async function getJSON(path, params = {}, signal) {
  const qs = new URLSearchParams(cleanParams(params)).toString();
  const url = qs ? `/api/${path}?${qs}` : `/api/${path}`;
  const res = await fetch(url, {
    headers: { 'x-lang': 'en' },
    signal,
  });
  return res.json();
}

export async function postJSON(path, body = {}, signal) {
  const res = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-lang': 'en' },
    body: JSON.stringify(cleanParams(body)),
    signal,
  });
  return res.json();
}
