export const ROUTE_MAP = [
  { path: '/', view: 'app', mode: 'classic', tab: 'chart', slug: 'home', label: 'হোম ও ড্যাশবোর্ড' },
  { path: '/vedic/chart', view: 'app', mode: 'classic', tab: 'chart', slug: 'vedic-chart', label: 'বৈদিক জন্ম ছক' },
  { path: '/vedic/vargas', view: 'app', mode: 'classic', tab: 'vargas', slug: 'vedic-vargas', label: 'ষোড়শবর্গ (১৬ বর্গ)' },
  { path: '/vedic/houses', view: 'app', mode: 'classic', tab: 'houses', slug: 'vedic-houses', label: '১২ ভাব বিচার' },
  { path: '/vedic/planets', view: 'app', mode: 'classic', tab: 'planets', slug: 'vedic-planets', label: 'গ্রহ ও যোগ' },
  { path: '/vedic/dasha', view: 'app', mode: 'classic', tab: 'dasha', slug: 'vedic-dasha', label: 'বিংশোত্তরী দশা' },
  { path: '/vedic/predict', view: 'app', mode: 'classic', tab: 'predict', slug: 'vedic-predict', label: 'জীবন ভবিষ্যৎফল' },
  { path: '/vedic/ask', view: 'app', mode: 'classic', tab: 'ask', slug: 'vedic-ask', label: 'বৈদিক প্রশ্নোত্তর' },
  { path: '/kp/chart', view: 'app', mode: 'kp', tab: 'kp-chart', slug: 'kp-chart', label: 'KP ভাব-চলিত চার্ট' },
  { path: '/kp/significators', view: 'app', mode: 'kp', tab: 'kp-sig', slug: 'kp-significators', label: 'KP সিগনিফিকেটর' },
  { path: '/kp/dasha', view: 'app', mode: 'kp', tab: 'kp-dasha', slug: 'kp-dasha', label: 'KP দশা' },
  { path: '/kp/predict', view: 'app', mode: 'kp', tab: 'kp-predict', slug: 'kp-predict', label: 'KP ভবিষ্যৎফল' },
  { path: '/kp/horary', view: 'app', mode: 'kp', tab: 'kp-horary', slug: 'kp-horary', label: 'KP হোরারি (১–২৪৯)' },
  { path: '/numerology', view: 'app', mode: 'numero', tab: 'numero-main', slug: 'numerology', label: 'সংখ্যাতত্ত্ব ও লু-শু গ্রিড' },
  { path: '/numerology/name', view: 'app', mode: 'numero', tab: 'numero-name', slug: 'numerology-name', label: 'নাম ও ব্যবসা বিচার' },
  { path: '/matchmaking', view: 'app', mode: 'match', tab: 'match-main', slug: 'matchmaking', label: 'বিবাহ ম্যাচমেকিং' },
  { path: '/transits', view: 'rashi', mode: 'classic', tab: 'chart', slug: 'transits', label: '১২ রাশির গোচর' },
  { path: '/consultation', view: 'contact', mode: 'classic', tab: 'chart', slug: 'consultation', label: 'জ্যোতিষী পরামর্শ' },
  { path: '/ai-astrologer', view: 'ai', mode: 'classic', tab: 'chart', slug: 'ai-astrologer', label: 'AI জ্যোতিষী চ্যাটবট' },
];

export function pathForTab(tabId) {
  const found = ROUTE_MAP.find((r) => r.view === 'app' && r.tab === tabId && r.path !== '/');
  return found ? found.path : '/';
}

export function matchRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  return ROUTE_MAP.find((r) => r.path === clean) || null;
}
