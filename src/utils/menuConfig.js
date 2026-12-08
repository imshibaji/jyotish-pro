export const DEFAULT_HEADER_MENU = [
  { id: 'contact', labelBn: 'জ্যোতিষী পরামর্শ', labelEn: 'Consultation', labelHi: 'ज्योतिषी परामर्श', visible: true },
  { id: 'tutorial', labelBn: 'টিউটোরিয়াল', labelEn: 'Tutorials', labelHi: 'ट्यूटोरियल', visible: true },
  { id: 'ai', labelBn: 'AI চ্যাটবট', labelEn: 'AI Chatbot', labelHi: 'AI चैटबॉट', visible: true },
  { id: 'bug', labelBn: 'বাগ রিপোর্ট', labelEn: 'Bug Report', labelHi: 'बग रिपोर्ट', visible: true },
  { id: 'mask', labelBn: 'নাম লুকান / দেখান', labelEn: 'Mask / Show Names', labelHi: 'नाम छिपाएँ / दिखाएँ', visible: true },
  { id: 'account', labelBn: 'অ্যাকাউন্ট', labelEn: 'Account', labelHi: 'खाता', visible: false },
  { id: 'dev', labelBn: 'ডেভেলপার', labelEn: 'Developer', labelHi: 'डेवलपर', visible: true },
  { id: 'lang', labelBn: 'ভাষা নির্বাচন', labelEn: 'Language Selector', labelHi: 'भाषा चयन', visible: true },
  { id: 'rashi', labelBn: '১২ রাশির গোচর', labelEn: '12 Rashi Transit', labelHi: '12 राशि गोचर', visible: true },
  { id: 'theme', labelBn: 'থিম (দিন/রাত)', labelEn: 'Theme Toggle', labelHi: 'थीम (दिन/रात)', visible: true },
];

export const DEFAULT_MODE_MENU = [
  { id: 'classic', labelBn: 'বৈদিক জ্যোতিষ (পরাশরী)', labelEn: 'Vedic Astrology (Parashari)', labelHi: 'वैदिक ज्योतिष (पाराशरी)', visible: true },
  { id: 'kp', labelBn: 'KP জ্যোতিষ (কৃষ্ণমূর্তি)', labelEn: 'KP System (Krishnamurti)', labelHi: 'KP पद्धति (कृष्णमूर्ति)', visible: true },
  { id: 'numero', labelBn: 'সংখ্যাতত্ত্ব (নিউমেরোলজি)', labelEn: 'Numerology', labelHi: 'अंकज्योतिष', visible: true },
  { id: 'match', labelBn: 'বিবাহ মিলন (ম্যাচমেকিং)', labelEn: 'Matchmaking', labelHi: 'कुंडली मिलान', visible: true },
];

export function mergeMenuConfig(savedList, defaultList) {
  if (!Array.isArray(savedList) || savedList.length === 0) return defaultList.map((x) => ({ ...x }));
  const defMap = new Map(defaultList.map((x) => [x.id, x]));
  const result = [];
  const seen = new Set();
  for (const item of savedList) {
    if (!item || !item.id || !defMap.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    const base = defMap.get(item.id);
    result.push({
      ...base,
      ...item,
      visible: item.visible !== false,
    });
  }
  for (const base of defaultList) {
    if (!seen.has(base.id)) result.push({ ...base });
  }
  return result;
}

export function pickSiteI18n(siteSettings, i18nKey, legacyKey, lang, fallback = '') {
  if (siteSettings && siteSettings[i18nKey] && typeof siteSettings[i18nKey] === 'object') {
    const obj = siteSettings[i18nKey];
    const v = obj[lang] || obj.en || obj.bn || obj.hi;
    if (v && String(v).trim()) return String(v).trim();
  }
  if (siteSettings && legacyKey && siteSettings[legacyKey]) {
    const v = siteSettings[legacyKey];
    if (typeof v === 'object') return v[lang] || v.en || v.bn || fallback;
    if (String(v).trim()) return String(v).trim();
  }
  return fallback;
}
