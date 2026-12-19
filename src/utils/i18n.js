// Side-effect imports populate window.LOCALES
import '../locales/index.js';
import '../locales/en.js';
import '../locales/bn.js';
import '../locales/hi.js';

const L = window.LOCALES || {};
export const DICT = {
  en: (L.en && L.en.ui) || {},
  bn: (L.bn && L.bn.ui) || {},
  hi: (L.hi && L.hi.ui) || {},
};

const DOM_TABLES = {
  en: (L.en && L.en.fromBnSource) || [],
  hi: (L.hi && L.hi.fromBnSource) || [],
};

const BN_MAP = {
  Surya: 'সূর্য', Chandra: 'চন্দ্র', Mangal: 'মঙ্গল', Budha: 'বুধ', Guru: 'বৃহস্পতি', Shukra: 'শুক্র', Shani: 'শনি', Rahu: 'রাহু', Ketu: 'কেতু', Lagna: 'লগ্ন',
  Mesh: 'মেষ', Vrishchik: 'বৃশ্চিক', Vrish: 'বৃষ', Mithun: 'মিথুন', Kark: 'কর্কট', Simh: 'সিংহ', Kanya: 'কন্যা', Tula: 'তুলা', Dhanu: 'ধনু', Makar: 'মকর', Kumbh: 'কুম্ভ', Meen: 'মীন',
  Ashwini: 'অশ্বিনী', Bharani: 'ভরণী', Krittika: 'কৃত্তিকা', Rohini: 'রোহিণী', Mrigashira: 'মৃগশিরা', Ardra: 'আর্দ্রা', Punarvasu: 'পুনর্বসু', Pushya: 'পুষ্যা', Ashlesha: 'অশ্লেষা', Magha: 'মঘা',
  'Purva Phalguni': 'পূর্বফাল্গুনী', 'Uttara Phalguni': 'উত্তরফাল্গুনী', Hasta: 'হস্তা', Chitra: 'চিত্রা', Swati: 'স্বাতী', Vishakha: 'বিশাখা', Anuradha: 'অনুরাধা', Jyeshtha: 'জ্যেষ্ঠা', Mula: 'মূলা',
  'Purva Ashadha': 'পূর্বাষাঢ়া', 'Uttara Ashadha': 'উত্তরাষাঢ়া', Shravana: 'শ্রবণা', Dhanishta: 'ধনিষ্ঠা', Shatabhisha: 'শতভিষা', 'Purva Bhadrapada': 'পূর্বভাদ্রপদ', 'Uttara Bhadrapada': 'উত্তরভাদ্রপদ', Revati: 'রেবতী',
  Direct: 'সরল', Retrograde: 'বক্রী', Forward: 'সরল',
  Jan: 'জানু', Feb: 'ফেব্রু', Mar: 'মার্চ', Apr: 'এপ্রিল', May: 'মে', Jun: 'জুন', Jul: 'জুলাই', Aug: 'আগস্ট', Sep: 'সেপ্টেম্বর', Oct: 'অক্টোবর', Nov: 'নভেম্বর', Dec: 'ডিসেম্বর',
};

const HI_MAP = {
  Surya: 'सूर्य', Chandra: 'चंद्र', Mangal: 'मंगल', Budha: 'बुध', Guru: 'गुरु', Shukra: 'शुक्र', Shani: 'शनि', Rahu: 'राहु', Ketu: 'केतु', Lagna: 'लग्न',
  Mesh: 'मेष', Vrishchik: 'वृश्चिक', Vrish: 'वृषभ', Mithun: 'मिथुन', Kark: 'कर्क', Simh: 'सिंह', Kanya: 'कन्या', Tula: 'तुला', Dhanu: 'धनु', Makar: 'मकर', Kumbh: 'कुंभ', Meen: 'मीन',
  Ashwini: 'अश्विनी', Bharani: 'भरणी', Krittika: 'कृत्तिका', Rohini: 'रोहिणी', Mrigashira: 'मृगशिरा', Ardra: 'आर्द्रा', Punarvasu: 'पुनर्वसु', Pushya: 'पुष्य', Ashlesha: 'आश्लेषा', Magha: 'मघा',
  'Purva Phalguni': 'पूर्वा फाल्गुनी', 'Uttara Phalguni': 'उत्तरा फाल्गुनी', Hasta: 'हस्त', Chitra: 'चित्रा', Swati: 'स्वाति', Vishakha: 'विशाखा', Anuradha: 'अनुराधा', Jyeshtha: 'ज्येष्ठा', Mula: 'मूल',
  'Purva Ashadha': 'पूर्वाषाढ़ा', 'Uttara Ashadha': 'उत्तराषाढ़ा', Shravana: 'श्रवण', Dhanishta: 'धनिष्ठा', Shatabhisha: 'शतभिषा', 'Purva Bhadrapada': 'पूर्वा भाद्रपद', 'Uttara Bhadrapada': 'उत्तरा भाद्रपद', Revati: 'रेवती',
  Direct: 'मार्गी', Retrograde: 'वक्री', Forward: 'मार्गी',
  Jan: 'जन॰', Feb: 'फ़र॰', Mar: 'मार्च', Apr: 'अप्रैल', May: 'मई', Jun: 'जून', Jul: 'जुलाई', Aug: 'अग॰', Sep: 'सित॰', Oct: 'अक्तू॰', Nov: 'नव॰', Dec: 'दिस॰',
};

const NAME_RE = new RegExp('\\b(' + Object.keys(BN_MAP).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g');

export function localizeName(text, lang) {
  const s = String(text == null ? '' : text);
  if (lang === 'en') return s;
  const map = lang === 'hi' ? HI_MAP : BN_MAP;
  return s.replace(NAME_RE, (m) => map[m]);
}

const BN_LETTER = '\\u0980-\\u09E5\\u09F0-\\u09FF';
const BN_LETTER_RE = new RegExp('[' + BN_LETTER + ']');
const RE_BN = /[\u0980-\u09FF]/;
const ASCII_LETTER = /[A-Za-z]/;
const escRe = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildBnMatcher(pairs) {
  const sorted = pairs.slice().sort((a, b) => b[0].length - a[0].length);
  const map = new Map(sorted);
  const alts = sorted.map(([k]) => {
    const esc = escRe(k);
    return (
      (BN_LETTER_RE.test(k[0]) ? '(?<![' + BN_LETTER + '])' : '') +
      esc +
      (BN_LETTER_RE.test(k[k.length - 1]) ? '(?![' + BN_LETTER + '])' : '')
    );
  });
  return { map, re: new RegExp(alts.join('|'), 'g') };
}

const BN_MATCHERS = {};
function matcherFor(l) {
  if (!BN_MATCHERS[l]) {
    const pairs = new Map(DOM_TABLES.en);
    if (l === 'hi') DOM_TABLES.hi.forEach(([k, v]) => pairs.set(k, v));
    BN_MATCHERS[l] = buildBnMatcher(Array.from(pairs.entries()));
  }
  return BN_MATCHERS[l];
}

function ordEn(n) {
  const v = Number(n) % 100;
  const suf = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[Number(n) % 10] || 'th');
  return n + suf;
}

const EN_MATCHER_CACHE = new WeakMap();
const EMPTY_SERVER_PACK = {};
function englishMatchers(serverPack, l) {
  const keyObj = serverPack && typeof serverPack === 'object' ? serverPack : EMPTY_SERVER_PACK;
  let byLang = EN_MATCHER_CACHE.get(keyObj);
  if (!byLang) {
    byLang = {};
    EN_MATCHER_CACHE.set(keyObj, byLang);
  }
  const cacheKey = `${l}:${serverPack ? (serverPack.ver || 0) : 0}`;
  if (byLang[cacheKey]) return byLang[cacheKey];
  const pack = (serverPack && serverPack[l]) || { pairs: [], labels: [], templates: [] };
  const all = new Map();
  pack.pairs.forEach(([en, tr]) => all.set(en, tr));
  pack.labels.forEach(([en, tr]) => all.set(en, tr));

  const build = (entries) => {
    const sorted = entries.sort((a, b) => b[0].length - a[0].length);
    if (!sorted.length) return null;
    const alts = sorted.map(
      ([k]) =>
        (ASCII_LETTER.test(k[0]) ? '(?<![A-Za-z])' : '') +
        escRe(k) +
        (ASCII_LETTER.test(k[k.length - 1]) ? '(?![A-Za-z])' : '')
    );
    return { map: new Map(sorted), re: new RegExp(alts.join('|'), 'g') };
  };

  const entries = Array.from(all.entries());
  const ORD = l === 'hi' ? 'वां' : 'ম';
  const templates = pack.templates
    .slice()
    .sort((a, b) => b[0].length - a[0].length)
    .map(([src, out]) => ({
      re: new RegExp(src.replace(/\{N\}/g, '(\\d+' + ORD + ')'), 'g'),
      out,
    }));

  byLang[cacheKey] = {
    full: build(entries.slice()),
    phrases: build(entries.filter(([k]) => /[ ,&;:()\u2014./]/.test(k))),
    templates,
    ORD,
  };
  return byLang[cacheKey];
}

function translateEnglish(str, l, serverPack) {
  const M = englishMatchers(serverPack, l);
  if (M.full && M.full.map.has(str)) return M.full.map.get(str);
  if (M.full && M.full.map.has(str.trim())) return M.full.map.get(str.trim());
  const fullLabels = (t) => (M.full ? t.replace(M.full.re, (m) => M.full.map.get(m)) : t);
  const withTemplates = (t, depth) => {
    M.templates.forEach((tp) => {
      t = t.replace(tp.re, (...args) => {
        const groups = args.slice(1, args.findIndex((x) => typeof x === 'number'));
        return tp.out.replace(/\$(\d)/g, (_m, i) => {
          const g = groups[Number(i) - 1] || '';
          return fullLabels(depth < 2 ? withTemplates(g, depth + 1) : g);
        });
      });
    });
    return t;
  };
  let s = str.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, (_m, n) => n + M.ORD);
  s = withTemplates(s, 0);
  if (M.phrases) s = s.replace(M.phrases.re, (m) => M.phrases.map.get(m));
  if (M.full) {
    s = s.replace(M.full.re, (m) => M.full.map.get(m));
  }
  return s;
}

export function translateText(str, lang, serverPack) {
  if (!str || typeof str !== 'string') return str;
  const trimmed = str.trim();
  if (lang !== 'en' && serverPack && serverPack.customI18n && serverPack.customI18n[lang]) {
    const customHit = serverPack.customI18n[lang][str] || serverPack.customI18n[lang][trimmed];
    if (customHit) return customHit;
  }
  let s = str;
  if (lang !== 'bn' && RE_BN.test(s)) {
    const M = matcherFor(lang === 'hi' ? 'hi' : 'en');
    s = s.replace(new RegExp('(\\d+)ম(?![' + BN_LETTER + '])', 'g'), (_m, n) =>
      lang === 'hi' ? n + 'वां' : ordEn(n)
    );
    s = s.replace(M.re, (m) => M.map.get(m));
  }
  if (lang !== 'en' && ASCII_LETTER.test(s)) s = translateEnglish(s, lang, serverPack);
  return lang === 'en' ? s.replace(/\u0964/g, '.') : s;
}
