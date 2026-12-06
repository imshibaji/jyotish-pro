// =====================================================================
//  server/i18n.js — Server-side language conversion (en / bn / hi); tables live in ./locales
//  English (en) is the primary default language; Bengali (bn) and Hindi (hi) supported.
// =====================================================================
const { bn, hi, normalizeLang } = require('./locales');
const BN_FROM_EN = bn.BN_FROM_EN;
const HI_FROM_EN = hi.HI_FROM_EN;



const SKIP_KEYS = new Set([
  'code', 'statusCode', 'ratingCode', 'strengthCode', 'typeCode', 'dignityCode',
  'motionCode', 'verdictCode', 'manglikCode', 'kuaGroupCode', 'relationCode',
  'overallCode', 'ambiguous', 'topic', 'detectedTopics', 'fromISO', 'toISO',
  'timezone', 'path', 'node', 'key',
]);

// Whole-word, longest-first replacement (a word is never replaced inside another word)
const MATCHERS = {};
function matcher(l) {
  if (MATCHERS[l]) return MATCHERS[l];
  const table = (l === 'bn' ? BN_FROM_EN : HI_FROM_EN).slice().sort((a, b) => b[0].length - a[0].length);
  const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const alts = table.map(([k]) => (/^[A-Za-z]/.test(k) ? '(?<![A-Za-z])' : '') + esc(k) + (/[A-Za-z]$/.test(k) ? '(?![A-Za-z])' : ''));
  MATCHERS[l] = { re: new RegExp(alts.join('|'), 'g'), map: new Map(table) };
  return MATCHERS[l];
}

function translateText(str, lang) {
  if (typeof str !== 'string') return str;
  const l = normalizeLang(lang);
  if (l === 'en') return str;
  const M = matcher(l);
  return str.replace(M.re, (m) => M.map.get(m));
}

function translatePayload(val, lang, key) {
  const l = normalizeLang(lang);
  if (l === 'en' || val === null || val === undefined) return val;
  if (key && SKIP_KEYS.has(key)) return val;
  if (typeof val === 'string') return translateText(val, l);
  if (Array.isArray(val)) return val.map((x) => translatePayload(x, l));
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = translatePayload(v, l, k);
    return out;
  }
  return val;
}

module.exports = { translatePayload, normalizeLang, HI_FROM_EN };
