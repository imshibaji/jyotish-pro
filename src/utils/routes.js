export const ROUTE_MAP = [
  { path: '/', view: 'app', mode: 'classic', tab: 'chart', slug: 'home', label: 'হোম ও ড্যাশবোর্ড' },
  { path: '/primary', view: 'app', mode: 'primary', tab: 'primary-timeline', slug: 'primary', label: 'প্রাথমিক গোচর টাইমলাইন' },
  { path: '/vedic/chart', view: 'app', mode: 'classic', tab: 'chart', slug: 'vedic-chart', label: 'বৈদিক জন্ম ছক' },
  { path: '/vedic/varga', view: 'app', mode: 'classic', tab: 'varga', slug: 'vedic-varga', label: 'ষোড়শবর্গ (১৬ বর্গ)' },
  { path: '/vedic/vargas', view: 'app', mode: 'classic', tab: 'varga', slug: 'vedic-vargas', label: 'ষোড়শবর্গ (১৬ বর্গ)' },
  { path: '/vedic/extra', view: 'app', mode: 'classic', tab: 'vedic-extra', slug: 'vedic-extra', label: 'ষড়বল ও অতিরিক্ত বৈদিক' },
  { path: '/vedic/ashtakavarga', view: 'app', mode: 'classic', tab: 'ashtakavarga', slug: 'vedic-ashtakavarga', label: 'অষ্টকবর্গ' },
  { path: '/vedic/houses', view: 'app', mode: 'classic', tab: 'houses', slug: 'vedic-houses', label: '১২ ভাব বিচার' },
  { path: '/vedic/planets', view: 'app', mode: 'classic', tab: 'planets', slug: 'vedic-planets', label: 'গ্রহ ও যোগ' },
  { path: '/vedic/dasha', view: 'app', mode: 'classic', tab: 'dasha', slug: 'vedic-dasha', label: 'বিংশোত্তরী দশা' },
  { path: '/vedic/transit', view: 'app', mode: 'classic', tab: 'transit', slug: 'vedic-transit', label: 'বর্তমান গোচর' },
  { path: '/vedic/predict', view: 'app', mode: 'classic', tab: 'predict', slug: 'vedic-predict', label: 'জীবন ভবিষ্যৎফল' },
  { path: '/vedic/ask', view: 'app', mode: 'classic', tab: 'ask', slug: 'vedic-ask', label: 'বৈদিক প্রশ্নোত্তর' },
  { path: '/kp/chart', view: 'app', mode: 'kp', tab: 'kp-chart', slug: 'kp-chart', label: 'KP ভাব-চলিত চার্ট' },
  { path: '/kp/significators', view: 'app', mode: 'kp', tab: 'kp-sig', slug: 'kp-significators', label: 'KP সিগনিফিকেটর' },
  { path: '/kp/dasha', view: 'app', mode: 'kp', tab: 'kp-dasha', slug: 'kp-dasha', label: 'KP দশা' },
  { path: '/kp/predict', view: 'app', mode: 'kp', tab: 'kp-predict', slug: 'kp-predict', label: 'KP ভবিষ্যৎফল' },
  { path: '/kp/horary', view: 'app', mode: 'kp', tab: 'kp-horary', slug: 'kp-horary', label: 'KP হোরারি (১–২৪৯)' },
  { path: '/numerology', view: 'app', mode: 'numero', tab: 'numero-main', slug: 'numerology', label: 'সংখ্যাতত্ত্ব ও লু-শু গ্রিড' },
  { path: '/numerology/name', view: 'app', mode: 'numero', tab: 'numero-name', slug: 'numerology-name', label: 'নাম ও ব্যবসা বিচার' },
  { path: '/numerology/match', view: 'app', mode: 'numero', tab: 'numero-match', slug: 'numerology-match', label: 'সংখ্যাতত্ত্ব মিলন' },
  { path: '/matchmaking', view: 'app', mode: 'match', tab: 'match-main', slug: 'matchmaking', label: 'বিবাহ ম্যাচমেকিং' },
  { path: '/transits', view: 'rashi', mode: 'classic', tab: 'chart', slug: 'transits', label: '১২ রাশির গোচর' },
  { path: '/consultation', view: 'contact', mode: 'classic', tab: 'chart', slug: 'consultation', label: 'জ্যোতিষী পরামর্শ' },
  { path: '/ai-astrologer', view: 'ai', mode: 'classic', tab: 'chart', slug: 'ai-astrologer', label: 'AI জ্যোতিষী চ্যাটবট' },
];

export const ADMIN_ROUTE_MAP = [
  { path: '/admin', tab: 'overview', label: 'ড্যাশবোর্ড' },
  { path: '/admin/overview', tab: 'overview', label: 'ড্যাশবোর্ড' },
  { path: '/admin/pages', tab: 'pages', label: 'ফ্রন্টএন্ড পেজ CMS' },
  { path: '/admin/predictions', tab: 'predictions', label: 'প্রেডিকশন ডেটা' },
  { path: '/admin/pdf', tab: 'pdf', label: 'PDF বুক মেকার' },
  { path: '/admin/backup', tab: 'backup', label: 'এক্সপোর্ট / ইমপোর্ট' },
  { path: '/admin/settings', tab: 'settings', label: 'অ্যাপ সেটিংস' },
  { path: '/admin/developer', tab: 'developer', label: 'ডেভেলপার ও API/MCP' },
  { path: '/admin/bugs', tab: 'bugs', label: 'বাগ ট্র্যাকার' },
  { path: '/admin/scanner', tab: 'scanner', label: 'AI বাগ স্ক্যানার' },
  { path: '/admin/analytics', tab: 'analytics', label: 'ইউজার ও ডিভাইস ট্র্যাকিং' },
  { path: '/admin/users', tab: 'users', label: 'ইউজার ও পারমিশন' },
];

export function pathForTab(tabId) {
  const found = ROUTE_MAP.find((r) => r.view === 'app' && r.tab === tabId && r.path !== '/');
  return found ? found.path : '/';
}

export function buildKundaliSlug(profileOrMeta) {
  const p = profileOrMeta || {};
  const rawName = String(p.name || p.label || '').trim();
  const asciiName = rawName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const baseName = asciiName || 'kundali';
  const idPart = String(p.id || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (idPart) return `${baseName}-${idPart}`;
  const datePart = String(p.date || '').replace(/[^0-9]/g, '');
  const timePart = String(p.time || '').replace(/[^0-9]/g, '').slice(0, 4);
  if (datePart) return `${baseName}-${datePart}${timePart ? `-${timePart}` : ''}`;
  return baseName;
}

export function kundaliPath() {
  return '/kundali';
}

export function matchKundaliRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/kundali') return { path: '/kundali', view: 'kundali', slug: '', mode: 'classic', tab: 'chart', label: 'কুণ্ডলী দেখুন' };
  const m = clean.match(/^\/kundali\/([^/]+)$/);
  if (m) {
    let decoded = m[1];
    try { decoded = decodeURIComponent(m[1]); } catch {}
    return { path: clean, view: 'kundali', slug: decoded, mode: 'classic', tab: 'chart', label: 'কুণ্ডলী দেখুন' };
  }
  return null;
}

export function matchRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  const k = matchKundaliRoute(clean);
  if (k) return k;
  return ROUTE_MAP.find((r) => r.path === clean) || null;
}

export function adminPathForTab(tabId) {
  const found = ADMIN_ROUTE_MAP.find((r) => r.tab === tabId && r.path !== '/admin');
  return found ? found.path : '/admin';
}

export function matchAdminTab(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (!/^\/admin(\/|$)/.test(clean)) return null;
  const exact = ADMIN_ROUTE_MAP.find((r) => r.path === clean);
  return exact ? exact.tab : 'overview';
}
