// =====================================================================
//  server/locales/index.js — language registry
//  Order of priority: en (base) -> bn (secondary) -> hi (third).
// =====================================================================
const en = require('./en');
const bn = require('./bn');
const hi = require('./hi');

const LANGUAGES = [en, bn, hi];
const DEFAULT_LANG = 'en';

function normalizeLang(lang) {
  const l = String(lang || '').toLowerCase();
  return l === 'bn' || l === 'hi' ? l : DEFAULT_LANG;
}

module.exports = { en, bn, hi, LANGUAGES, DEFAULT_LANG, normalizeLang };
