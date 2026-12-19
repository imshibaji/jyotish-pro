import { apiUrl } from '../api/client';
const DEVICE_ID_KEY = 'jyotish.deviceId.v1';
export const USER_TOKEN_KEY = 'jyotish.userToken.v1';

export function getDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      const rand =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      id = `DEV-${rand}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'DEV-web-session';
  }
}

export function getUserToken() {
  try {
    return localStorage.getItem(USER_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setUserToken(token) {
  try {
    if (token) localStorage.setItem(USER_TOKEN_KEY, token);
    else localStorage.removeItem(USER_TOKEN_KEY);
  } catch {}
}

export function trackUsage(payload = {}) {
  try {
    if (typeof window === 'undefined' || !navigator.onLine) return;
    const deviceId = getDeviceId();
    const token = getUserToken();
    const platform =
      (window.desktop ? 'Desktop' : 'Web') +
      (navigator.platform ? ` (${navigator.platform})` : '');

    fetch(apiUrl('track'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'x-user-token': token } : {}),
      },
      body: JSON.stringify({
        deviceId,
        platform,
        ...payload,
      }),
    }).catch(() => {});
  } catch {}
}
