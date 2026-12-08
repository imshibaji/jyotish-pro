// =====================================================================
//  server/db/seeders/001_initial_seed.js — Knex.js Master Seeder
//  Seeds Admin Config, Tutorial Modules/Lessons, Prediction Rules,
//  and SSR/SEO CMS Pages idempotently via Knex Query Builder.
// =====================================================================
const crypto = require('crypto');
const adminConfig = require('../../adminConfig');
const constants = require('../../constants');
const rashiTransit = require('../../rashiTransit');
const nakshatraData = require('../../nakshatraData');
const numerology = require('../../numerology');
const { translatePayload } = require('../../locales');
const { bn: BN_LOCALE_DATA, hi: HI_LOCALE_DATA } = require('../../locales');
const SEED_TR = require('../../seedTranslations.json');
const CMS_PAGE_SEEDS = require('../../cmsPagesSeed');

const SYSTEM_MODULE_SLUGS = ['vedic-basics', 'kp-system', 'varga-charts', 'dasha-transit', 'numerology-match'];
const NON_TEXT_KEYS = new Set(['houses', 'karakas', 'cusp', 'nums', 'index', 'padas', 'i18n', 'friends', 'enemies']);
const BN_LABEL_MAP = new Map((BN_LOCALE_DATA.TEXT_FROM_EN && BN_LOCALE_DATA.TEXT_FROM_EN.labels) || []);
const HI_LABEL_MAP = new Map((HI_LOCALE_DATA.TEXT_FROM_EN && HI_LOCALE_DATA.TEXT_FROM_EN.labels) || []);

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function trSeed(val, lang) {
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return val;
    if (SEED_TR[s] && SEED_TR[s][lang]) return SEED_TR[s][lang];
    const map = lang === 'bn' ? BN_LABEL_MAP : HI_LABEL_MAP;
    if (map.has(s)) return map.get(s);
    return translatePayload(s, lang);
  }
  if (Array.isArray(val)) return val.map((x) => trSeed(x, lang));
  return val;
}

function needsUpgrade(cur, target, lang) {
  if (!cur) return true;
  if (Array.isArray(cur)) {
    if (cur.length === 0) return true;
    return cur.some((x, idx) => needsUpgrade(x, Array.isArray(target) ? target[idx] : '', lang));
  }
  if (typeof cur !== 'string' || !cur.trim()) return true;
  const re = lang === 'bn' ? /[\u0980-\u09FF]/ : /[\u0900-\u097F]/;
  if (!re.test(cur) && typeof target === 'string' && re.test(target)) return true;
  return false;
}

function populateRuleI18n(category, dataObj) {
  if (!dataObj || typeof dataObj !== 'object') return false;
  let changed = false;
  if (!dataObj.i18n || typeof dataObj.i18n !== 'object') {
    dataObj.i18n = { bn: {}, hi: {} };
    changed = true;
  }
  if (!dataObj.i18n.bn) { dataObj.i18n.bn = {}; changed = true; }
  if (!dataObj.i18n.hi) { dataObj.i18n.hi = {}; changed = true; }

  for (const [k, v] of Object.entries(dataObj)) {
    if (NON_TEXT_KEYS.has(k)) continue;
    if (typeof v === 'string' && v.trim()) {
      const bnVal = trSeed(v, 'bn');
      const hiVal = trSeed(v, 'hi');
      if (needsUpgrade(dataObj.i18n.bn[k], bnVal, 'bn')) { dataObj.i18n.bn[k] = bnVal; changed = true; }
      if (needsUpgrade(dataObj.i18n.hi[k], hiVal, 'hi')) { dataObj.i18n.hi[k] = hiVal; changed = true; }
    } else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') {
      const bnArr = trSeed(v, 'bn');
      const hiArr = trSeed(v, 'hi');
      if (needsUpgrade(dataObj.i18n.bn[k], bnArr, 'bn')) { dataObj.i18n.bn[k] = bnArr; changed = true; }
      if (needsUpgrade(dataObj.i18n.hi[k], hiArr, 'hi')) { dataObj.i18n.hi[k] = hiArr; changed = true; }
    }
  }

  if (category === 'nakshatra' && dataObj.padas && typeof dataObj.padas === 'object') {
    for (const pNum of ['1', '2', '3', '4']) {
      const pd = dataObj.padas[pNum];
      if (!pd || typeof pd !== 'object') continue;
      if (!pd.i18n || typeof pd.i18n !== 'object') {
        pd.i18n = { bn: {}, hi: {} };
        changed = true;
      }
      if (!pd.i18n.bn) { pd.i18n.bn = {}; changed = true; }
      if (!pd.i18n.hi) { pd.i18n.hi = {}; changed = true; }
      for (const pk of ['good', 'moderate', 'bad']) {
        if (typeof pd[pk] === 'string' && pd[pk].trim()) {
          const bnVal = trSeed(pd[pk], 'bn');
          const hiVal = trSeed(pd[pk], 'hi');
          if (needsUpgrade(pd.i18n.bn[pk], bnVal, 'bn')) { pd.i18n.bn[pk] = bnVal; changed = true; }
          if (needsUpgrade(pd.i18n.hi[pk], hiVal, 'hi')) { pd.i18n.hi[pk] = hiVal; changed = true; }
        }
      }
    }
  }
  return changed;
}

exports.populateRuleI18n = populateRuleI18n;

exports.seed = async function seed(knex) {
  const now = new Date().toISOString();

  // 1. Default Super Admin
  const adminUser = adminConfig.defaultUsername || adminConfig.username || 'admin';
  const adminPass = adminConfig.defaultPassword || adminConfig.password || 'jyotish@admin';
  const existingAdmin = await knex('admin_config')
    .where({ username: adminUser })
    .first();
  if (!existingAdmin) {
    const { salt, hash } = hashPassword(adminPass);
    await knex('admin_config')
      .insert({ username: adminUser, password_hash: hash, salt })
      .onConflict('username')
      .ignore();
  }

  // 2. Tutorials (Modules & Lessons)
  const modCountRow = await knex('tutorial_modules').count('* as cnt').first();
  const lesCountRow = await knex('tutorial_lessons').count('* as cnt').first();
  const alreadySeeded = Number(modCountRow?.cnt || 0) > 0 && Number(lesCountRow?.cnt || 0) > 0;

  if (alreadySeeded) {
    await knex('tutorial_modules')
      .whereIn('slug', SYSTEM_MODULE_SLUGS)
      .update({ is_system: 1 });
  } else {
    let modules = [];
    try {
      const { getSeedModules } = require('../../tutorialSeed');
      modules = getSeedModules();
    } catch (e) {
      console.error('Tutorial seed load warning:', e.message);
    }

    for (let mIdx = 0; mIdx < modules.length; mIdx++) {
      const mod = modules[mIdx];
      const isSys = SYSTEM_MODULE_SLUGS.includes(mod.id) ? 1 : 0;
      await knex('tutorial_modules')
        .insert({
          slug: mod.id,
          sort_order: mIdx + 1,
          is_system: isSys,
          title_bn: String(mod.title?.bn || mod.title?.en || ''),
          title_en: String(mod.title?.en || mod.title?.bn || ''),
          title_hi: String(mod.title?.hi || mod.title?.en || ''),
          created_at: now,
          updated_at: now,
        })
        .onConflict('slug')
        .ignore();

      const modRow = await knex('tutorial_modules').where({ slug: mod.id }).first('id');
      if (!modRow) continue;

      for (let lIdx = 0; lIdx < (mod.lessons || []).length; lIdx++) {
        const les = mod.lessons[lIdx];
        await knex('tutorial_lessons')
          .insert({
            module_id: modRow.id,
            slug: les.id,
            step_order: les.step || lIdx + 1,
            title_bn: String(les.title?.bn || les.title?.en || ''),
            title_en: String(les.title?.en || les.title?.bn || ''),
            title_hi: String(les.title?.hi || les.title?.en || ''),
            summary_bn: String(les.summary?.bn || ''),
            summary_en: String(les.summary?.en || ''),
            summary_hi: String(les.summary?.hi || ''),
            content_json: JSON.stringify(les.sections || []),
            chart_json: JSON.stringify(les.chart || null),
            video_url: String(les.videoUrl || ''),
            practice_bn: String(les.practice?.bn || ''),
            practice_en: String(les.practice?.en || ''),
            practice_hi: String(les.practice?.hi || ''),
            created_at: now,
            updated_at: now,
          })
          .onConflict('slug')
          .ignore();
      }
    }
  }

  // 3. Prediction Rules
  const ruleEntries = [];
  for (let h = 1; h <= 12; h++) {
    const hr = constants.HOUSE_RESULTS[h] || {};
    const data = {
      theme: constants.HOUSE_THEME[h] || '',
      good: hr.good || [],
      moderate: hr.moderate || [],
      bad: hr.bad || [],
      note: hr.note || '',
    };
    ruleEntries.push(['house', String(h), `House ${h}: ${data.theme}`, data]);
  }
  for (const pName of Object.keys(constants.PLANET_NATURE)) {
    const rem = constants.PLANET_REMEDY[pName] || {};
    const pp = (constants.PLANET_PREDICTIONS && constants.PLANET_PREDICTIONS[pName]) || {};
    ruleEntries.push([
      'planet',
      pName,
      `Planet: ${pName}`,
      {
        nature: constants.PLANET_NATURE[pName] || '',
        good: pp.good || '',
        moderate: pp.moderate || '',
        bad: pp.bad || '',
        mantra: rem.mantra || '',
        daan: rem.daan || '',
        habit: rem.habit || '',
      },
    ]);
  }
  for (const [key, cfg] of Object.entries(constants.TOPICS)) {
    const title = cfg.label || key;
    ruleEntries.push([
      'topic',
      key,
      `Topic: ${title}`,
      {
        title,
        houses: cfg.houses || [],
        karakas: typeof cfg.karakas === 'function' ? cfg.karakas() : (cfg.karakas || []),
        good: cfg.good || '',
        moderate: cfg.moderate || '',
        bad: cfg.bad || '',
        practical: constants.TOPIC_PRACTICAL[key] || [],
      },
    ]);
  }
  for (const [key, cfg] of Object.entries(constants.KP_TOPICS)) {
    const label = cfg.label || key;
    ruleEntries.push([
      'kp_topic',
      key,
      `KP: ${label}`,
      {
        label,
        cusp: cfg.cusp,
        good: cfg.goodText || '',
        moderate: cfg.moderateText || '',
        bad: cfg.badText || '',
        rule: cfg.rule || '',
      },
    ]);
  }
  for (const pName of Object.keys(rashiTransit.PARASHARI_GOOD_NOTES)) {
    ruleEntries.push([
      'transit',
      pName,
      `Transit: ${pName}`,
      {
        goodNote: rashiTransit.PARASHARI_GOOD_NOTES[pName] || '',
        moderateNote: (rashiTransit.PARASHARI_MODERATE_NOTES && rashiTransit.PARASHARI_MODERATE_NOTES[pName]) || '',
        badNote: rashiTransit.PARASHARI_BAD_NOTES[pName] || '',
      },
    ]);
  }
  for (const [nakName, nd] of Object.entries(nakshatraData.NAKSHATRA_DETAILS)) {
    ruleEntries.push(['nakshatra', nakName, `Nakshatra ${nd.index}: ${nakName} (${nd.lord})`, nd]);
  }
  for (const [numKey, nd] of Object.entries(numerology.NUM_DATA)) {
    ruleEntries.push([
      'numerology',
      String(numKey),
      `Numerology ${numKey}: ${nd.planet}`,
      {
        planet: nd.planet,
        trait: nd.trait,
        career: nd.career,
        health: nd.health,
        love: nd.love,
        color: nd.color,
        day: nd.day,
        gem: nd.gem,
        good: nd.good || '',
        moderate: nd.moderate || '',
        bad: nd.bad || '',
        missingRemedy: numerology.MISSING_REMEDY[Number(numKey)] || '',
        yearForecast: numerology.YEAR_FORECAST[Number(numKey)] || '',
      },
    ]);
  }
  for (const pl of numerology.LOSHU_PLANES || []) {
    ruleEntries.push([
      'numerology_plane',
      pl.key,
      `Plane: ${pl.name}`,
      {
        name: pl.name,
        nums: pl.nums,
        desc: pl.desc,
        good: pl.good || '',
        moderate: pl.moderate || '',
        bad: pl.bad || '',
      },
    ]);
  }

  for (const [cat, key, title, dataObj] of ruleEntries) {
    const cloned = JSON.parse(JSON.stringify(dataObj));
    populateRuleI18n(cat, cloned);
    await knex('prediction_rules')
      .insert({
        category: cat,
        rule_key: key,
        title,
        is_system: 1,
        data_json: JSON.stringify(cloned),
        updated_at: now,
      })
      .onConflict(['category', 'rule_key'])
      .ignore();
  }

  // Backfill BN/HI i18n for any existing rows
  const allRules = await knex('prediction_rules').select('id', 'category', 'data_json');
  for (const row of allRules) {
    try {
      const parsed = JSON.parse(row.data_json || '{}');
      if (populateRuleI18n(row.category, parsed)) {
        await knex('prediction_rules')
          .where({ id: row.id })
          .update({ data_json: JSON.stringify(parsed) });
      }
    } catch {}
  }

  // 4. CMS SSR/SEO Pages
  for (const p of (Array.isArray(CMS_PAGE_SEEDS) ? CMS_PAGE_SEEDS : [])) {
    await knex('cms_pages')
      .insert({
        slug: p.slug,
        route_path: p.routePath,
        tab_id: p.tabId || '',
        i18n_json: JSON.stringify(p.i18n || {}),
        updated_at: now,
      })
      .onConflict('slug')
      .ignore();
  }
};
