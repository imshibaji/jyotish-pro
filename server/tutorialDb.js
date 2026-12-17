// =====================================================================
//  server/tutorialDb.js — Knex.js Data Access Layer (SQLite Default)
//  All queries, migrations, and seeding are managed via Knex.js.
// =====================================================================
const crypto = require('crypto');
const constants = require('./constants');
const rashiTransit = require('./rashiTransit');
const nakshatraData = require('./nakshatraData');
const numerology = require('./numerology');
const { ensureDb: ensureKnexDb, dbConfig } = require('./db');
const { populateRuleI18n } = require('./db/seeders/001_initial_seed');

const DB_PATH = dbConfig.sqlite.dbPath;
const SYSTEM_MODULE_SLUGS = ['vedic-basics', 'kp-system', 'varga-charts', 'dasha-transit', 'numerology-match'];

const CUSTOM_I18N = { bn: {}, hi: {} };
let rulesAppliedOnce = false;

function registerCustomI18n(enText, bnText, hiText) {
  if (!enText || typeof enText !== 'string') return;
  const k = enText.trim();
  if (!k) return;
  if (bnText && typeof bnText === 'string' && bnText.trim()) CUSTOM_I18N.bn[k] = bnText.trim();
  if (hiText && typeof hiText === 'string' && hiText.trim()) CUSTOM_I18N.hi[k] = hiText.trim();
}

function toArr(val) {
  if (Array.isArray(val)) return val.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof val === 'string') return val.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  return [];
}

function applyPredictionRuleLive(category, ruleKey, data) {
  if (!data || typeof data !== 'object') return;
  if (category === 'house') {
    const h = Number(ruleKey);
    if (constants.HOUSE_THEME[h] !== undefined && data.theme !== undefined) {
      constants.HOUSE_THEME[h] = data.theme;
    }
    if (constants.HOUSE_RESULTS[h]) {
      if (data.good !== undefined) constants.HOUSE_RESULTS[h].good = toArr(data.good);
      if (data.moderate !== undefined) constants.HOUSE_RESULTS[h].moderate = toArr(data.moderate);
      if (data.bad !== undefined) constants.HOUSE_RESULTS[h].bad = toArr(data.bad);
      if (data.note !== undefined) constants.HOUSE_RESULTS[h].note = data.note;
    }
  } else if (category === 'planet') {
    if (constants.PLANET_NATURE[ruleKey] !== undefined && data.nature !== undefined) {
      constants.PLANET_NATURE[ruleKey] = data.nature;
    }
    if (constants.PLANET_PREDICTIONS && constants.PLANET_PREDICTIONS[ruleKey]) {
      if (data.good !== undefined) constants.PLANET_PREDICTIONS[ruleKey].good = data.good;
      if (data.moderate !== undefined) constants.PLANET_PREDICTIONS[ruleKey].moderate = data.moderate;
      if (data.bad !== undefined) constants.PLANET_PREDICTIONS[ruleKey].bad = data.bad;
    }
    if (constants.PLANET_REMEDY[ruleKey]) {
      if (data.mantra !== undefined) constants.PLANET_REMEDY[ruleKey].mantra = data.mantra;
      if (data.daan !== undefined) constants.PLANET_REMEDY[ruleKey].daan = data.daan;
      if (data.habit !== undefined) constants.PLANET_REMEDY[ruleKey].habit = data.habit;
    }
  } else if (category === 'topic') {
    if (constants.TOPICS[ruleKey]) {
      if (data.title !== undefined) constants.TOPICS[ruleKey].label = data.title;
      if (data.good !== undefined) constants.TOPICS[ruleKey].good = data.good;
      if (data.moderate !== undefined) constants.TOPICS[ruleKey].moderate = data.moderate;
      if (data.bad !== undefined) constants.TOPICS[ruleKey].bad = data.bad;
    }
    if (constants.TOPIC_PRACTICAL[ruleKey] !== undefined && data.practical !== undefined) {
      constants.TOPIC_PRACTICAL[ruleKey] = toArr(data.practical);
    }
  } else if (category === 'kp_topic') {
    if (constants.KP_TOPICS[ruleKey]) {
      if (data.label !== undefined) constants.KP_TOPICS[ruleKey].label = data.label;
      if (data.good !== undefined) constants.KP_TOPICS[ruleKey].goodText = data.good;
      if (data.moderate !== undefined) constants.KP_TOPICS[ruleKey].moderateText = data.moderate;
      if (data.bad !== undefined) constants.KP_TOPICS[ruleKey].badText = data.bad;
      if (data.rule !== undefined) constants.KP_TOPICS[ruleKey].rule = data.rule;
    }
  } else if (category === 'transit') {
    if (rashiTransit.PARASHARI_GOOD_NOTES[ruleKey] !== undefined && data.goodNote !== undefined) {
      rashiTransit.PARASHARI_GOOD_NOTES[ruleKey] = data.goodNote;
    }
    if (rashiTransit.PARASHARI_MODERATE_NOTES && rashiTransit.PARASHARI_MODERATE_NOTES[ruleKey] !== undefined && data.moderateNote !== undefined) {
      rashiTransit.PARASHARI_MODERATE_NOTES[ruleKey] = data.moderateNote;
    }
    if (rashiTransit.PARASHARI_BAD_NOTES[ruleKey] !== undefined && data.badNote !== undefined) {
      rashiTransit.PARASHARI_BAD_NOTES[ruleKey] = data.badNote;
    }
  } else if (category === 'nakshatra') {
    const nd = nakshatraData.NAKSHATRA_DETAILS[ruleKey];
    if (nd) {
      if (data.deity !== undefined) nd.deity = data.deity;
      if (data.symbol !== undefined) nd.symbol = data.symbol;
      if (data.gana !== undefined) nd.gana = data.gana;
      if (data.purushartha !== undefined) nd.purushartha = data.purushartha;
      if (data.nature !== undefined) nd.nature = data.nature;
      if (data.good !== undefined) nd.good = data.good;
      if (data.moderate !== undefined) nd.moderate = data.moderate;
      if (data.bad !== undefined) nd.bad = data.bad;
      if (data.padas && nd.padas) {
        for (const pNum of ['1', '2', '3', '4']) {
          if (data.padas[pNum] && nd.padas[pNum]) {
            if (data.padas[pNum].good !== undefined) nd.padas[pNum].good = data.padas[pNum].good;
            if (data.padas[pNum].moderate !== undefined) nd.padas[pNum].moderate = data.padas[pNum].moderate;
            if (data.padas[pNum].bad !== undefined) nd.padas[pNum].bad = data.padas[pNum].bad;
          }
        }
      }
    }
  } else if (category === 'numerology') {
    const n = Number(ruleKey);
    if (numerology.NUM_DATA[n]) {
      ['trait', 'career', 'health', 'love', 'color', 'day', 'gem', 'good', 'moderate', 'bad'].forEach((k) => {
        if (data[k] !== undefined) numerology.NUM_DATA[n][k] = data[k];
      });
    }
    if (numerology.MISSING_REMEDY[n] !== undefined && data.missingRemedy !== undefined) {
      numerology.MISSING_REMEDY[n] = data.missingRemedy;
    }
    if (numerology.YEAR_FORECAST[n] !== undefined && data.yearForecast !== undefined) {
      numerology.YEAR_FORECAST[n] = data.yearForecast;
    }
  } else if (category === 'numerology_plane') {
    const pl = (numerology.LOSHU_PLANES || []).find((x) => x.key === ruleKey);
    if (pl) {
      if (data.name !== undefined) pl.name = data.name;
      if (data.desc !== undefined) pl.desc = data.desc;
      if (data.good !== undefined) pl.good = data.good;
      if (data.moderate !== undefined) pl.moderate = data.moderate;
      if (data.bad !== undefined) pl.bad = data.bad;
    }
  }

  if (data.i18n && typeof data.i18n === 'object') {
    const bnMap = data.i18n.bn || {};
    const hiMap = data.i18n.hi || {};
    for (const k of new Set([...Object.keys(bnMap), ...Object.keys(hiMap)])) {
      const enVal = data[k];
      if (Array.isArray(enVal)) {
        const bnArr = Array.isArray(bnMap[k]) ? bnMap[k] : [];
        const hiArr = Array.isArray(hiMap[k]) ? hiMap[k] : [];
        enVal.forEach((item, idx) => registerCustomI18n(item, bnArr[idx], hiArr[idx]));
      } else if (typeof enVal === 'string') {
        registerCustomI18n(enVal, bnMap[k], hiMap[k]);
      }
    }
  }
  if (category === 'nakshatra' && data.padas) {
    for (const pNum of ['1', '2', '3', '4']) {
      const pd = data.padas[pNum];
      if (pd && pd.i18n) {
        const bnMap = pd.i18n.bn || {};
        const hiMap = pd.i18n.hi || {};
        for (const k of new Set([...Object.keys(bnMap), ...Object.keys(hiMap)])) {
          registerCustomI18n(pd[k], bnMap[k], hiMap[k]);
        }
      }
    }
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  if (password == null || !salt || typeof expectedHash !== 'string' || !expectedHash) {
    return false;
  }
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

async function ensureDb() {
  const knex = await ensureKnexDb();
  if (!rulesAppliedOnce) {
    rulesAppliedOnce = true;
    try {
      const rows = await knex('prediction_rules').select('*');
      for (const r of rows) {
        try {
          applyPredictionRuleLive(r.category, r.rule_key, JSON.parse(r.data_json || '{}'));
        } catch {}
      }
    } catch {}
  }
  return knex;
}

// =====================================================================
//  Admin Auth & Sub-Users
// =====================================================================
async function loginAdmin(username, password) {
  const knex = await ensureDb();
  const uname = String(username || '').trim();
  const pass = String(password || '');

  const row = await knex('admin_config').where({ username: uname }).first();
  if (row && verifyPassword(pass, row.salt, row.password_hash)) {
    const token = crypto.randomBytes(32).toString('hex');
    const allPerms = {
      overview: true, pages: true, predictions: true, pdf: true,
      tutorials: true, backup: true, settings: true, bugs: true, analytics: true, users: true,
    };
    await knex('admin_sessions').insert({
      token,
      username: row.username,
      role: 'super_admin',
      permissions_json: JSON.stringify(allPerms),
      created_at: new Date().toISOString(),
    });
    return { token, username: row.username, role: 'super_admin', permissions: allPerms };
  }

  const sub = await knex('sub_users').where({ username: uname }).first();
  if (sub && sub.is_active && verifyPassword(pass, sub.salt, sub.password_hash)) {
    const token = crypto.randomBytes(32).toString('hex');
    let perms = {};
    try { perms = JSON.parse(sub.permissions_json || '{}'); } catch {}
    await knex('admin_sessions').insert({
      token,
      username: sub.username,
      role: sub.role || 'sub_admin',
      permissions_json: JSON.stringify(perms),
      created_at: new Date().toISOString(),
    });
    return { token, username: sub.username, displayName: sub.display_name || sub.username, role: sub.role || 'sub_admin', permissions: perms };
  }
  return null;
}

async function verifyAdminToken(token) {
  const knex = await ensureDb();
  if (!token) return null;
  const sess = await knex('admin_sessions').where({ token: String(token) }).first();
  if (!sess) return null;
  let permissions = {};
  try { permissions = JSON.parse(sess.permissions_json || '{}'); } catch {}
  if (sess.role === 'super_admin' || Object.keys(permissions).length === 0) {
    const isSub = await knex('sub_users').where({ username: sess.username }).first('id', 'is_active');
    if (isSub && !isSub.is_active) return null;
    if (!isSub) {
      permissions = {
        overview: true, pages: true, predictions: true, pdf: true,
        tutorials: true, backup: true, settings: true, bugs: true, analytics: true, users: true,
      };
    }
  }
  return { username: sess.username, role: sess.role || 'super_admin', permissions };
}

async function logoutAdmin(token) {
  const knex = await ensureDb();
  if (!token) return;
  await knex('admin_sessions').where({ token: String(token) }).del();
}

async function changeAdminPassword(username, currentPassword, newPassword) {
  const knex = await ensureDb();
  const uname = String(username || '').trim();
  if (!uname || !currentPassword || !newPassword) {
    throw new Error('Current password and new password are required.');
  }
  if (String(newPassword).length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  const row = await knex('admin_config').where({ username: uname }).first();
  if (row) {
    if (!verifyPassword(String(currentPassword), row.salt, row.password_hash)) {
      throw new Error('Current password is incorrect.');
    }
    const { salt, hash } = hashPassword(String(newPassword));
    await knex('admin_config').where({ username: uname }).update({ password_hash: hash, salt });
    return { changed: true, role: 'super_admin' };
  }
  const sub = await knex('sub_users').where({ username: uname }).first();
  if (sub) {
    if (!verifyPassword(String(currentPassword), sub.salt, sub.password_hash)) {
      throw new Error('Current password is incorrect.');
    }
    const { salt, hash } = hashPassword(String(newPassword));
    await knex('sub_users').where({ id: sub.id }).update({
      password_hash: hash,
      salt,
      updated_at: new Date().toISOString(),
    });
    return { changed: true, role: sub.role || 'sub_admin' };
  }
  throw new Error('Account not found.');
}

// =====================================================================
//  Tutorials CRUD
// =====================================================================
function formatLesson(row) {
  let sections = [];
  let chart = null;
  try { sections = JSON.parse(row.content_json || '[]'); } catch {}
  try { chart = JSON.parse(row.chart_json || 'null'); } catch {}
  return {
    dbId: row.id,
    moduleId: row.module_id,
    id: row.slug,
    step: row.step_order,
    title: { bn: row.title_bn, en: row.title_en, hi: row.title_hi },
    summary: { bn: row.summary_bn, en: row.summary_en, hi: row.summary_hi },
    sections: Array.isArray(sections) ? sections : [],
    chart,
    videoUrl: row.video_url || '',
    practice: { bn: row.practice_bn, en: row.practice_en, hi: row.practice_hi },
    updatedAt: row.updated_at,
  };
}

async function getAllTutorials() {
  const knex = await ensureDb();
  let mods = await knex('tutorial_modules').orderBy('sort_order', 'asc').orderBy('id', 'asc');
  let lessons = await knex('tutorial_lessons').orderBy('step_order', 'asc').orderBy('id', 'asc');
  if (mods.length === 0 || lessons.length === 0) {
    const seeder = require('./db/seeders/001_initial_seed');
    await seeder.seed(knex);
    mods = await knex('tutorial_modules').orderBy('sort_order', 'asc').orderBy('id', 'asc');
    lessons = await knex('tutorial_lessons').orderBy('step_order', 'asc').orderBy('id', 'asc');
  }

  return mods.map((m) => ({
    dbId: m.id,
    id: m.slug,
    sortOrder: m.sort_order,
    isSystem: Boolean(m.is_system),
    title: { bn: m.title_bn, en: m.title_en, hi: m.title_hi },
    lessons: lessons.filter((l) => l.module_id === m.id).map(formatLesson),
  }));
}

async function createModule(data) {
  const knex = await ensureDb();
  const maxRow = await knex('tutorial_modules').max('sort_order as mx').first();
  const sortOrder = Number(maxRow?.mx || 0) + 1;
  const now = new Date().toISOString();
  const slug = data.slug || `mod-${Date.now()}`;
  const t = data.title || {};
  await knex('tutorial_modules').insert({
    slug,
    sort_order: sortOrder,
    is_system: 0,
    title_bn: t.bn || t.en || 'New Module',
    title_en: t.en || t.bn || 'New Module',
    title_hi: t.hi || t.en || 'New Module',
    created_at: now,
    updated_at: now,
  });
  const m = await knex('tutorial_modules').where({ slug }).first();
  return { dbId: m.id, id: m.slug, sortOrder: m.sort_order, isSystem: Boolean(m.is_system), title: { bn: m.title_bn, en: m.title_en, hi: m.title_hi }, lessons: [] };
}

async function updateModule(id, data) {
  const knex = await ensureDb();
  const t = data.title || {};
  const now = new Date().toISOString();
  await knex('tutorial_modules').where({ id: Number(id) }).update({
    title_bn: t.bn || '',
    title_en: t.en || '',
    title_hi: t.hi || '',
    updated_at: now,
  });
  const m = await knex('tutorial_modules').where({ id: Number(id) }).first();
  return m ? { dbId: m.id, id: m.slug, sortOrder: m.sort_order, isSystem: Boolean(m.is_system), title: { bn: m.title_bn, en: m.title_en, hi: m.title_hi } } : null;
}

async function deleteModule(id) {
  const knex = await ensureDb();
  const mod = await knex('tutorial_modules').where({ id: Number(id) }).first();
  if (mod && mod.is_system) {
    const err = new Error('Core system modules cannot be deleted; only updates are allowed.');
    err.status = 403;
    throw err;
  }
  await knex('tutorial_lessons').where({ module_id: Number(id) }).del();
  await knex('tutorial_modules').where({ id: Number(id) }).del();
  return { deleted: true };
}

async function reorderModules(orderedDbIds) {
  const knex = await ensureDb();
  const ids = orderedDbIds || [];
  for (let idx = 0; idx < ids.length; idx++) {
    await knex('tutorial_modules').where({ id: Number(ids[idx]) }).update({ sort_order: idx + 1 });
  }
  return { reordered: true };
}

async function createLesson(data) {
  const knex = await ensureDb();
  const modId = Number(data.moduleId);
  const maxRow = await knex('tutorial_lessons').where({ module_id: modId }).max('step_order as mx').first();
  const stepOrder = data.step ? Number(data.step) : Number(maxRow?.mx || 0) + 1;
  const now = new Date().toISOString();
  const slug = data.slug || `lesson-${Date.now()}`;
  const t = data.title || {};
  const s = data.summary || {};
  const p = data.practice || {};

  await knex('tutorial_lessons').insert({
    module_id: modId,
    slug,
    step_order: stepOrder,
    title_bn: t.bn || t.en || 'New Lesson',
    title_en: t.en || t.bn || 'New Lesson',
    title_hi: t.hi || t.en || 'New Lesson',
    summary_bn: s.bn || '',
    summary_en: s.en || '',
    summary_hi: s.hi || '',
    content_json: JSON.stringify(Array.isArray(data.sections) ? data.sections : []),
    chart_json: JSON.stringify(data.chart || null),
    video_url: String(data.videoUrl || ''),
    practice_bn: p.bn || '',
    practice_en: p.en || '',
    practice_hi: p.hi || '',
    created_at: now,
    updated_at: now,
  });
  const row = await knex('tutorial_lessons').where({ slug }).first();
  return formatLesson(row);
}

async function updateLesson(id, data) {
  const knex = await ensureDb();
  const existing = await knex('tutorial_lessons').where({ id: Number(id) }).first();
  if (!existing) return null;
  const now = new Date().toISOString();
  const t = data.title || {};
  const s = data.summary || {};
  const p = data.practice || {};
  const modId = data.moduleId ? Number(data.moduleId) : existing.module_id;
  const stepOrder = data.step ? Number(data.step) : existing.step_order;

  await knex('tutorial_lessons').where({ id: Number(id) }).update({
    module_id: modId,
    step_order: stepOrder,
    title_bn: t.bn !== undefined ? t.bn : existing.title_bn,
    title_en: t.en !== undefined ? t.en : existing.title_en,
    title_hi: t.hi !== undefined ? t.hi : existing.title_hi,
    summary_bn: s.bn !== undefined ? s.bn : existing.summary_bn,
    summary_en: s.en !== undefined ? s.en : existing.summary_en,
    summary_hi: s.hi !== undefined ? s.hi : existing.summary_hi,
    content_json: data.sections !== undefined ? JSON.stringify(data.sections) : existing.content_json,
    chart_json: data.chart !== undefined ? JSON.stringify(data.chart) : existing.chart_json,
    video_url: data.videoUrl !== undefined ? String(data.videoUrl || '') : (existing.video_url || ''),
    practice_bn: p.bn !== undefined ? p.bn : existing.practice_bn,
    practice_en: p.en !== undefined ? p.en : existing.practice_en,
    practice_hi: p.hi !== undefined ? p.hi : existing.practice_hi,
    updated_at: now,
  });
  const updated = await knex('tutorial_lessons').where({ id: Number(id) }).first();
  return formatLesson(updated);
}

async function deleteLesson(id) {
  const knex = await ensureDb();
  await knex('tutorial_lessons').where({ id: Number(id) }).del();
  return { deleted: true };
}

async function reorderLessons(moduleId, orderedDbIds) {
  const knex = await ensureDb();
  const ids = orderedDbIds || [];
  for (let idx = 0; idx < ids.length; idx++) {
    await knex('tutorial_lessons')
      .where({ id: Number(ids[idx]), module_id: Number(moduleId) })
      .update({ step_order: idx + 1 });
  }
  return { reordered: true };
}

// =====================================================================
//  Prediction Rules
// =====================================================================
async function getAllPredictionRules() {
  const knex = await ensureDb();
  const rows = await knex('prediction_rules').orderBy('category', 'asc').orderBy('id', 'asc');
  return rows.map((r) => {
    let data = {};
    try { data = JSON.parse(r.data_json || '{}'); } catch {}
    return {
      id: r.id,
      category: r.category,
      ruleKey: r.rule_key,
      title: r.title,
      isSystem: Boolean(r.is_system),
      data,
      updatedAt: r.updated_at,
    };
  });
}

async function updatePredictionRule(id, payload) {
  const knex = await ensureDb();
  const existing = await knex('prediction_rules').where({ id: Number(id) }).first();
  if (!existing) return null;

  let curData = {};
  try { curData = JSON.parse(existing.data_json || '{}'); } catch {}
  const nextData = { ...curData, ...(payload.data || {}) };
  if (populateRuleI18n(existing.category, nextData)) {
    // auto-populated missing BN/HI translations
  }
  const nextTitle = payload.title !== undefined ? String(payload.title) : existing.title;
  const now = new Date().toISOString();

  await knex('prediction_rules').where({ id: Number(id) }).update({
    title: nextTitle,
    data_json: JSON.stringify(nextData),
    updated_at: now,
  });
  applyPredictionRuleLive(existing.category, existing.rule_key, nextData);
  const updated = await knex('prediction_rules').where({ id: Number(id) }).first();
  return {
    id: updated.id,
    category: updated.category,
    ruleKey: updated.rule_key,
    title: updated.title,
    isSystem: Boolean(updated.is_system),
    data: JSON.parse(updated.data_json || '{}'),
    updatedAt: updated.updated_at,
  };
}

// =====================================================================
//  Export / Import CMS Bundle
// =====================================================================
async function exportAllCmsData() {
  await ensureDb();
  const predictionRules = await getAllPredictionRules();
  return {
    meta: {
      app: 'Jyotish Pro',
      exportedAt: new Date().toISOString(),
      counts: {
        predictionRules: predictionRules.length,
      },
    },
    predictionRules,
  };
}

async function importAllCmsData(payload = {}) {
  const knex = await ensureDb();
  const now = new Date().toISOString();
  const modCount = 0;
  const lessonCount = 0;
  let ruleCount = 0;

  const rules = Array.isArray(payload.predictionRules) ? payload.predictionRules : [];
  for (const r of rules) {
    if (!r.category || !r.ruleKey) continue;
    const dataObj = r.data || {};
    populateRuleI18n(r.category, dataObj);
    const existingRule = await knex('prediction_rules')
      .where({ category: r.category, rule_key: String(r.ruleKey) })
      .first('id');
    if (existingRule) {
      await knex('prediction_rules').where({ id: existingRule.id }).update({
        title: r.title || `${r.category}: ${r.ruleKey}`,
        data_json: JSON.stringify(dataObj),
        updated_at: now,
      });
    } else {
      await knex('prediction_rules').insert({
        category: r.category,
        rule_key: String(r.ruleKey),
        title: r.title || `${r.category}: ${r.ruleKey}`,
        is_system: 1,
        data_json: JSON.stringify(dataObj),
        updated_at: now,
      });
    }
    applyPredictionRuleLive(r.category, String(r.ruleKey), dataObj);
    ruleCount++;
  }

  return { imported: { modules: modCount, lessons: lessonCount, predictionRules: ruleCount } };
}

function getCustomI18n() {
  return CUSTOM_I18N;
}

// =====================================================================
//  CMS Pages (SSR / SEO)
// =====================================================================
async function getAllCmsPages() {
  const knex = await ensureDb();
  const rows = await knex('cms_pages').orderBy('slug', 'asc');
  return rows.map((r) => {
    let i18n = {};
    try { i18n = JSON.parse(r.i18n_json || '{}'); } catch {}
    return {
      slug: r.slug,
      routePath: r.route_path,
      tabId: r.tab_id || '',
      i18n,
      updatedAt: r.updated_at,
    };
  });
}

async function getCmsPageByRoute(routePath) {
  const knex = await ensureDb();
  const clean = String(routePath || '/').replace(/\/+$/, '') || '/';
  const r = await knex('cms_pages').where({ route_path: clean }).first();
  if (!r) return null;
  let i18n = {};
  try { i18n = JSON.parse(r.i18n_json || '{}'); } catch {}
  return {
    slug: r.slug,
    routePath: r.route_path,
    tabId: r.tab_id || '',
    i18n,
    updatedAt: r.updated_at,
  };
}

async function updateCmsPage(slug, payload) {
  const knex = await ensureDb();
  const existing = await knex('cms_pages').where({ slug: String(slug) }).first();
  if (!existing) return null;
  let curI18n = {};
  try { curI18n = JSON.parse(existing.i18n_json || '{}'); } catch {}
  const nextI18n = { ...curI18n, ...(payload.i18n || {}) };
  const now = new Date().toISOString();
  await knex('cms_pages').where({ slug: String(slug) }).update({
    i18n_json: JSON.stringify(nextI18n),
    updated_at: now,
  });
  return {
    slug: existing.slug,
    routePath: existing.route_path,
    tabId: existing.tab_id || '',
    i18n: nextI18n,
    updatedAt: now,
  };
}

// =====================================================================
//  App Settings (Site Settings & PDF Settings)
// =====================================================================
async function getSiteSettings() {
  const knex = await ensureDb();
  const row = await knex('app_settings').where({ key: 'site_settings' }).first('value');
  if (row && row.value) {
    try { return JSON.parse(row.value); } catch {}
  }
  return null;
}

async function saveSiteSettings(settings) {
  const knex = await ensureDb();
  const cur = (await getSiteSettings()) || {};
  const incoming = { ...(settings || {}) };
  if (incoming.smtpPass === '••••••••') {
    incoming.smtpPass = cur.smtpPass || '';
  }
  const merged = { ...cur, ...incoming };
  await knex('app_settings')
    .insert({ key: 'site_settings', value: JSON.stringify(merged) })
    .onConflict('key')
    .merge();
  return merged;
}

async function getPdfSettings() {
  const knex = await ensureDb();
  const row = await knex('app_settings').where({ key: 'pdf_book_settings' }).first('value');
  if (row && row.value) {
    try { return JSON.parse(row.value); } catch {}
  }
  return null;
}

async function savePdfSettings(settings) {
  const knex = await ensureDb();
  await knex('app_settings')
    .insert({ key: 'pdf_book_settings', value: JSON.stringify(settings || {}) })
    .onConflict('key')
    .merge();
  return settings;
}

// =====================================================================
//  Sub-Users
// =====================================================================
async function listSubUsers() {
  const knex = await ensureDb();
  const rows = await knex('sub_users')
    .select('id', 'username', 'display_name', 'role', 'permissions_json', 'is_active', 'created_at', 'updated_at')
    .orderBy('id', 'asc');
  return rows.map((r) => {
    let permissions = {};
    try { permissions = JSON.parse(r.permissions_json || '{}'); } catch {}
    return {
      id: r.id,
      username: r.username,
      displayName: r.display_name || r.username,
      role: r.role || 'sub_admin',
      permissions,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  });
}

async function createSubUser({ username, displayName, password, role, permissions, isActive = true }) {
  const knex = await ensureDb();
  const uname = String(username || '').trim();
  if (!uname || !password) throw new Error('Username and password are required.');
  const existsMain = await knex('admin_config').where({ username: uname }).first('username');
  const existsSub = await knex('sub_users').where({ username: uname }).first('id');
  if (existsMain || existsSub) throw new Error('Username already exists.');

  const { salt, hash } = hashPassword(String(password));
  const now = new Date().toISOString();
  await knex('sub_users').insert({
    username: uname,
    display_name: String(displayName || uname).trim(),
    password_hash: hash,
    salt,
    role: String(role || 'sub_admin'),
    permissions_json: JSON.stringify(permissions || {}),
    is_active: isActive ? 1 : 0,
    created_at: now,
    updated_at: now,
  });
  const created = await knex('sub_users')
    .where({ username: uname })
    .first('id', 'username', 'display_name', 'role', 'permissions_json', 'is_active', 'created_at', 'updated_at');
  return {
    id: created.id,
    username: created.username,
    displayName: created.display_name,
    role: created.role,
    permissions: JSON.parse(created.permissions_json || '{}'),
    isActive: Boolean(created.is_active),
    createdAt: created.created_at,
    updatedAt: created.updated_at,
  };
}

async function updateSubUser(id, payload = {}) {
  const knex = await ensureDb();
  const existing = await knex('sub_users').where({ id: Number(id) }).first();
  if (!existing) return null;
  const now = new Date().toISOString();
  let hash = existing.password_hash;
  let salt = existing.salt;
  if (payload.password && String(payload.password).trim()) {
    const res = hashPassword(String(payload.password));
    hash = res.hash;
    salt = res.salt;
  }
  const permsJson = payload.permissions !== undefined ? JSON.stringify(payload.permissions || {}) : existing.permissions_json;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.is_active;
  const displayName = payload.displayName !== undefined ? String(payload.displayName).trim() : existing.display_name;
  const role = payload.role !== undefined ? String(payload.role) : existing.role;

  await knex('sub_users').where({ id: Number(id) }).update({
    display_name: displayName,
    password_hash: hash,
    salt,
    role,
    permissions_json: permsJson,
    is_active: isActive,
    updated_at: now,
  });
  await knex('admin_sessions').where({ username: existing.username }).update({ role, permissions_json: permsJson });
  if (!isActive) {
    await knex('admin_sessions').where({ username: existing.username }).del();
  }
  return {
    id: existing.id,
    username: existing.username,
    displayName,
    role,
    permissions: JSON.parse(permsJson || '{}'),
    isActive: Boolean(isActive),
    createdAt: existing.created_at,
    updatedAt: now,
  };
}

async function deleteSubUser(id) {
  const knex = await ensureDb();
  const existing = await knex('sub_users').where({ id: Number(id) }).first('username');
  if (existing) {
    await knex('admin_sessions').where({ username: existing.username }).del();
    await knex('sub_users').where({ id: Number(id) }).del();
  }
  return { deleted: true };
}

// =====================================================================
//  Bug Reports
// =====================================================================
function mapBugRow(r) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    comment: r.comment,
    body: r.body,
    appVersion: r.app_version,
    platform: r.platform,
    status: r.status || 'open',
    githubIssueNumber: r.github_issue_number || null,
    githubIssueUrl: r.github_issue_url || '',
    githubStatus: r.github_status || 'pending',
    githubError: r.github_error || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

async function createBugReport({ title, category = 'bug', comment = '', body = '', appVersion = '', platform = '' }) {
  const knex = await ensureDb();
  const now = new Date().toISOString();
  await knex('bug_reports').insert({
    title: String(title || 'Bug Report').slice(0, 200),
    category: String(category || 'bug').slice(0, 60),
    comment: String(comment || ''),
    body: String(body || ''),
    app_version: String(appVersion || ''),
    platform: String(platform || ''),
    status: 'open',
    github_status: 'pending',
    created_at: now,
    updated_at: now,
  });
  const row = await knex('bug_reports').orderBy('id', 'desc').first();
  return row ? mapBugRow(row) : null;
}

async function listBugReports() {
  const knex = await ensureDb();
  const rows = await knex('bug_reports').orderBy('id', 'desc');
  return rows.map(mapBugRow);
}

async function updateBugReport(id, payload = {}) {
  const knex = await ensureDb();
  const existing = await knex('bug_reports').where({ id: Number(id) }).first();
  if (!existing) return null;
  const now = new Date().toISOString();
  await knex('bug_reports').where({ id: Number(id) }).update({
    status: payload.status !== undefined ? String(payload.status) : existing.status,
    github_issue_number: payload.githubIssueNumber !== undefined ? payload.githubIssueNumber : existing.github_issue_number,
    github_issue_url: payload.githubIssueUrl !== undefined ? String(payload.githubIssueUrl || '') : existing.github_issue_url,
    github_status: payload.githubStatus !== undefined ? String(payload.githubStatus || 'pending') : existing.github_status,
    github_error: payload.githubError !== undefined ? String(payload.githubError || '') : existing.github_error,
    updated_at: now,
  });
  const updated = await knex('bug_reports').where({ id: Number(id) }).first();
  return updated ? mapBugRow(updated) : null;
}

async function deleteBugReport(id) {
  const knex = await ensureDb();
  await knex('bug_reports').where({ id: Number(id) }).del();
  return { deleted: true };
}

// =====================================================================
//  Public User Accounts & Device / Profile / Usage Analytics
// =====================================================================
async function registerAppUser({ username, displayName, email, phone, password, deviceId = '' }) {
  const knex = await ensureDb();
  const uname = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  const cleanPass = String(password || '');
  if (!uname || !cleanEmail || !cleanPhone || !cleanPass) {
    throw new Error('Username, email, mobile number, and password are required.');
  }
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  const dupUser = await knex('app_users').whereRaw('LOWER(username) = LOWER(?)', [uname]).first('id');
  if (dupUser) throw new Error('Username already registered.');
  const dupEmail = await knex('app_users').whereRaw('LOWER(email) = LOWER(?)', [cleanEmail]).first('id');
  if (dupEmail) throw new Error('Email already registered.');

  const { salt, hash } = hashPassword(cleanPass);
  const now = new Date().toISOString();
  await knex('app_users').insert({
    username: uname,
    display_name: String(displayName || uname).trim(),
    email: cleanEmail,
    phone: cleanPhone,
    password_hash: hash,
    salt,
    device_id: String(deviceId || ''),
    is_active: 1,
    created_at: now,
    last_login_at: now,
  });
  const created = await knex('app_users').whereRaw('LOWER(username) = LOWER(?)', [uname]).first();
  const token = crypto.randomBytes(32).toString('hex');
  await knex('app_user_sessions').insert({
    token,
    user_id: created.id,
    device_id: String(deviceId || ''),
    created_at: now,
  });
  return {
    token,
    user: {
      id: created.id,
      username: created.username,
      displayName: created.display_name || created.username,
      email: created.email,
      phone: created.phone,
      deviceId: created.device_id,
      createdAt: created.created_at,
    },
  };
}

async function loginAppUser({ identifier, password, deviceId = '' }) {
  const knex = await ensureDb();
  const ident = String(identifier || '').trim();
  const cleanPass = String(password || '');
  if (!ident || !cleanPass) throw new Error('Username/Email/Phone and password are required.');
  const user = await knex('app_users')
    .whereRaw('LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR phone = ?', [ident, ident, ident])
    .first();
  if (!user || !user.is_active) throw new Error('Invalid credentials or account disabled.');
  if (!verifyPassword(cleanPass, user.salt, user.password_hash)) {
    throw new Error('Invalid credentials.');
  }
  const now = new Date().toISOString();
  const nextDevice = String(deviceId || user.device_id || '');
  await knex('app_users').where({ id: user.id }).update({ last_login_at: now, device_id: nextDevice });
  const token = crypto.randomBytes(32).toString('hex');
  await knex('app_user_sessions').insert({
    token,
    user_id: user.id,
    device_id: nextDevice,
    created_at: now,
  });
  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.display_name || user.username,
      email: user.email,
      phone: user.phone,
      deviceId: nextDevice,
      createdAt: user.created_at,
    },
  };
}

async function verifyAppUserToken(token) {
  const knex = await ensureDb();
  if (!token) return null;
  const sess = await knex('app_user_sessions').where({ token: String(token) }).first();
  if (!sess) return null;
  const user = await knex('app_users').where({ id: sess.user_id }).first();
  if (!user || !user.is_active) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name || user.username,
    email: user.email,
    phone: user.phone,
    deviceId: user.device_id,
    createdAt: user.created_at,
  };
}

async function logoutAppUser(token) {
  const knex = await ensureDb();
  if (!token) return;
  await knex('app_user_sessions').where({ token: String(token) }).del();
}

async function toggleAppUserActive(id, isActive) {
  const knex = await ensureDb();
  await knex('app_users').where({ id: Number(id) }).update({ is_active: isActive ? 1 : 0 });
  if (!isActive) {
    await knex('app_user_sessions').where({ user_id: Number(id) }).del();
  }
  return { updated: true };
}

async function recordTrackingEvent({
  deviceId = '',
  platform = '',
  userAgent = '',
  ipAddress = '',
  userId = null,
  username = '',
  eventType = 'usage',
  feature = '',
  profileName = '',
  birthDate = '',
  birthTime = '',
  birthPlace = '',
  viewType = '',
  tabId = '',
  details = {},
}) {
  const knex = await ensureDb();
  const devId = String(deviceId || '').trim() || 'unknown-device';
  const now = new Date().toISOString();
  const existingDev = await knex('device_registry').where({ device_id: devId }).first();
  if (existingDev) {
    await knex('device_registry').where({ device_id: devId }).update({
      platform: platform ? String(platform) : existingDev.platform,
      user_agent: userAgent ? String(userAgent).slice(0, 250) : existingDev.user_agent,
      ip_address: ipAddress ? String(ipAddress) : existingDev.ip_address,
      last_seen_at: now,
      total_events: Number(existingDev.total_events || 0) + 1,
    });
  } else {
    await knex('device_registry').insert({
      device_id: devId,
      platform: String(platform || ''),
      user_agent: String(userAgent || '').slice(0, 250),
      ip_address: String(ipAddress || ''),
      first_seen_at: now,
      last_seen_at: now,
      total_events: 1,
    });
  }

  await knex('usage_events').insert({
    device_id: devId,
    user_id: userId ? Number(userId) : null,
    username: String(username || ''),
    event_type: String(eventType || 'usage'),
    feature: String(feature || tabId || ''),
    details_json: JSON.stringify(details || {}),
    created_at: now,
  });

  if (profileName || viewType === 'user_profile') {
    await knex('profile_views').insert({
      device_id: devId,
      user_id: userId ? Number(userId) : null,
      username: String(username || ''),
      profile_name: String(profileName || username || 'Profile'),
      birth_date: String(birthDate || ''),
      birth_time: String(birthTime || ''),
      birth_place: String(birthPlace || ''),
      view_type: String(viewType || 'kundali'),
      tab_id: String(tabId || ''),
      created_at: now,
    });
  }

  // Cap usage_events table at maximum 500 latest activities
  try {
    const keepRows = await knex('usage_events').select('id').orderBy('id', 'desc').limit(500);
    if (keepRows.length >= 500) {
      const minKeepId = keepRows[keepRows.length - 1].id;
      await knex('usage_events').where('id', '<', minKeepId).del();
    }
  } catch {}

  return { recorded: true };
}


function buildAiUsageSummary(events = []) {
  let totalCalls = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTokens = 0;
  let estimatedCostUsd = 0;
  let estimatedCostInr = 0;
  const byModelMap = {};
  const byFeatureMap = {};
  const recentCalls = [];

  for (const ev of events) {
    if (ev.event_type !== 'ai_token_usage') continue;
    let d = {};
    try { d = JSON.parse(ev.details_json || '{}'); } catch {}
    const pTok = Number(d.promptTokens || 0);
    const cTok = Number(d.completionTokens || 0);
    const tTok = Number(d.totalTokens || (pTok + cTok));
    const usd = Number(d.estimatedCostUsd || 0);
    const inr = Number(d.estimatedCostInr || 0);
    const provider = String(d.provider || 'AI');
    const model = String(d.model || 'unknown');
    const feature = String(d.feature || ev.feature || 'ai-chat');
    const mKey = `${provider} · ${model}`;

    totalCalls += 1;
    totalPromptTokens += pTok;
    totalCompletionTokens += cTok;
    totalTokens += tTok;
    estimatedCostUsd += usd;
    estimatedCostInr += inr;

    if (!byModelMap[mKey]) {
      byModelMap[mKey] = { provider, model, calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, costUsd: 0, costInr: 0, isFreeLocal: Boolean(d.isFreeLocal) };
    }
    byModelMap[mKey].calls += 1;
    byModelMap[mKey].promptTokens += pTok;
    byModelMap[mKey].completionTokens += cTok;
    byModelMap[mKey].totalTokens += tTok;
    byModelMap[mKey].costUsd += usd;
    byModelMap[mKey].costInr += inr;

    if (!byFeatureMap[feature]) {
      byFeatureMap[feature] = { feature, calls: 0, totalTokens: 0, costUsd: 0, costInr: 0 };
    }
    byFeatureMap[feature].calls += 1;
    byFeatureMap[feature].totalTokens += tTok;
    byFeatureMap[feature].costUsd += usd;
    byFeatureMap[feature].costInr += inr;

    recentCalls.push({
      id: ev.id,
      username: ev.username || '',
      deviceId: ev.device_id || '',
      provider,
      model,
      feature,
      label: d.label || '',
      promptTokens: pTok,
      completionTokens: cTok,
      totalTokens: tTok,
      estimatedCostUsd: Number(usd.toFixed(6)),
      estimatedCostInr: Number(inr.toFixed(4)),
      isEstimated: Boolean(d.isEstimated),
      isFreeLocal: Boolean(d.isFreeLocal),
      durationMs: Number(d.durationMs || 0),
      status: d.status || 'ok',
      error: d.error || '',
      createdAt: ev.created_at,
    });
  }

  return {
    totalCalls,
    totalPromptTokens,
    totalCompletionTokens,
    totalTokens,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
    estimatedCostInr: Number(estimatedCostInr.toFixed(4)),
    byProviderModel: Object.values(byModelMap)
      .map((x) => ({ ...x, costUsd: Number(x.costUsd.toFixed(6)), costInr: Number(x.costInr.toFixed(4)) }))
      .sort((a, b) => b.totalTokens - a.totalTokens),
    byFeature: Object.values(byFeatureMap)
      .map((x) => ({ ...x, costUsd: Number(x.costUsd.toFixed(6)), costInr: Number(x.costInr.toFixed(4)) }))
      .sort((a, b) => b.totalTokens - a.totalTokens),
    recentCalls,
  };
}

async function getAnalyticsDashboard() {
  const knex = await ensureDb();
  const users = (
    await knex('app_users')
      .select('id', 'username', 'display_name', 'email', 'phone', 'device_id', 'is_active', 'created_at', 'last_login_at')
      .orderBy('id', 'desc')
  ).map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.display_name || u.username,
    email: u.email,
    phone: u.phone,
    deviceId: u.device_id,
    isActive: Boolean(u.is_active),
    createdAt: u.created_at,
    lastLoginAt: u.last_login_at,
  }));

  const devicesRaw = await knex('device_registry').orderBy('last_seen_at', 'desc');
  const allProfileViews = await knex('profile_views').orderBy('id', 'desc').limit(500);
  const allEvents = await knex('usage_events').orderBy('id', 'desc').limit(500);

  const devices = devicesRaw.map((d) => {
    const devUsers = users.filter((u) => u.deviceId === d.device_id);
    const devProfiles = allProfileViews.filter((p) => p.device_id === d.device_id);
    const devEvents = allEvents.filter((e) => e.device_id === d.device_id);
    const uniqueProfiles = Array.from(new Set(devProfiles.map((p) => p.profile_name).filter(Boolean)));
    const featureCounts = {};
    devEvents.forEach((e) => {
      const k = e.feature || e.event_type || 'other';
      featureCounts[k] = (featureCounts[k] || 0) + 1;
    });
    return {
      deviceId: d.device_id,
      platform: d.platform,
      userAgent: d.user_agent,
      ipAddress: d.ip_address,
      firstSeenAt: d.first_seen_at,
      lastSeenAt: d.last_seen_at,
      totalEvents: d.total_events,
      linkedUsersCount: devUsers.length,
      linkedUsers: devUsers.map((u) => ({ id: u.id, username: u.username, email: u.email, phone: u.phone })),
      profileViewsCount: devProfiles.length,
      uniqueProfilesCount: uniqueProfiles.length,
      uniqueProfiles,
      topFeatures: Object.entries(featureCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([feature, count]) => ({ feature, count })),
    };
  });

  const featureMap = {};
  allEvents.forEach((e) => {
    const k = e.feature || e.event_type || 'other';
    featureMap[k] = (featureMap[k] || 0) + 1;
  });
  const featureBreakdown = Object.entries(featureMap)
    .sort((a, b) => b[1] - a[1])
    .map(([feature, count]) => ({ feature, count }));

  const pageMap = {};
  const topicMap = {};
  const chatLogs = [];
  const chatTopicMap = {};
  const chatUserSet = new Set();
  let webGroundedCount = 0;
  let externalAiCount = 0;

  allEvents.forEach((e) => {
    let details = {};
    try { details = JSON.parse(e.details_json || '{}'); } catch {}
    if (e.event_type === 'page_visit' || e.event_type === 'app_open') {
      const pg = String(details.page || e.feature || 'dashboard').trim();
      if (!pageMap[pg]) pageMap[pg] = { page: pg, hits: 0, devices: new Set() };
      pageMap[pg].hits += 1;
      if (e.device_id) pageMap[pg].devices.add(e.device_id);
    }
    if (e.event_type === 'astro_gpt_chat') {
      const intents = Array.isArray(details.intents) ? details.intents.filter(Boolean) : [];
      const topicLabel = details.topic || (intents.length ? intents.join(', ') : 'General Astrology');
      (intents.length ? intents : [topicLabel]).forEach((tp) => {
        topicMap[tp] = (topicMap[tp] || 0) + 1;
        chatTopicMap[tp] = (chatTopicMap[tp] || 0) + 1;
      });
      if (details.usedWeb) webGroundedCount += 1;
      if (details.provider && !/Astro-GPT|জ্যোতিষ নলেজ ইঞ্জিন/i.test(String(details.provider))) {
        externalAiCount += 1;
      }
      chatUserSet.add(e.username || e.device_id || 'guest');
      chatLogs.push({
        id: e.id,
        deviceId: e.device_id,
        userId: e.user_id,
        username: e.username,
        profileName: details.profileName || '',
        question: details.question || '',
        intents,
        topic: topicLabel,
        lang: details.lang || 'bn',
        provider: details.provider || 'Astro-GPT KB',
        model: details.model || 'Astro-GPT KB',
        usedWeb: Boolean(details.usedWeb),
        sourcesCount: Number(details.sourcesCount || 0),
        answerPreview: details.answerPreview || '',
        fullAnswer: details.fullAnswer || details.answerPreview || '',
        createdAt: e.created_at,
      });
    } else if (e.event_type === 'chart_generated' || e.event_type === 'pdf_generated' || e.event_type === 'topic_view') {
      const tp = String(e.feature || e.event_type).trim();
      if (tp) topicMap[tp] = (topicMap[tp] || 0) + 1;
    }
  });

  const topPages = Object.values(pageMap)
    .map((x) => ({ page: x.page, hits: x.hits, uniqueDevices: x.devices.size }))
    .sort((a, b) => b.hits - a.hits);

  const topTopics = Object.entries(topicMap)
    .sort((a, b) => b[1] - a[1])
    .map(([topic, count]) => ({ topic, count }));

  const topChatTopics = Object.entries(chatTopicMap)
    .sort((a, b) => b[1] - a[1])
    .map(([topic, count]) => ({ topic, count }));

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const activeTodayDevices = devicesRaw.filter((d) => String(d.last_seen_at || '').startsWith(todayPrefix)).length;

  return {
    summary: {
      totalUsers: users.length,
      totalDevices: devicesRaw.length,
      activeTodayDevices,
      totalProfileViews: allProfileViews.length,
      totalEvents: devicesRaw.reduce((s, d) => s + (d.total_events || 0), 0),
      totalChats: chatLogs.length,
    },
    users,
    devices,
    profileViews: allProfileViews.map((p) => ({
      id: p.id,
      deviceId: p.device_id,
      userId: p.user_id,
      username: p.username,
      profileName: p.profile_name,
      birthDate: p.birth_date,
      birthTime: p.birth_time,
      birthPlace: p.birth_place,
      viewType: p.view_type,
      tabId: p.tab_id,
      createdAt: p.created_at,
    })),
    adminSubUsers: await listSubUsers(),
    recentEvents: allEvents.slice(0, 100).map((e) => {
      let details = {};
      try { details = JSON.parse(e.details_json || '{}'); } catch {}
      return {
        id: e.id,
        deviceId: e.device_id,
        userId: e.user_id,
        username: e.username,
        eventType: e.event_type,
        feature: e.feature,
        details,
        createdAt: e.created_at,
      };
    }),
    featureBreakdown,
    topPages,
    topTopics,
    chatSummary: {
      totalChats: chatLogs.length,
      uniqueUsers: chatUserSet.size,
      webGroundedCount,
      externalAiCount,
      topChatTopics,
    },
    chatLogs,
    aiUsageSummary: buildAiUsageSummary(allEvents),
  };
}

async function getDeviceHistory(deviceId) {
  const knex = await ensureDb();
  const devId = String(deviceId || '');
  const device = await knex('device_registry').where({ device_id: devId }).first();
  if (!device) return null;
  const users = await knex('app_users')
    .select('id', 'username', 'display_name', 'email', 'phone', 'is_active', 'created_at', 'last_login_at')
    .where({ device_id: devId })
    .orderBy('id', 'desc');
  const profiles = await knex('profile_views').where({ device_id: devId }).orderBy('id', 'desc').limit(200);
  const events = await knex('usage_events').where({ device_id: devId }).orderBy('id', 'desc').limit(300);

  return {
    device: {
      deviceId: device.device_id,
      platform: device.platform,
      userAgent: device.user_agent,
      ipAddress: device.ip_address,
      firstSeenAt: device.first_seen_at,
      lastSeenAt: device.last_seen_at,
      totalEvents: device.total_events,
    },
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.display_name || u.username,
      email: u.email,
      phone: u.phone,
      isActive: Boolean(u.is_active),
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
    })),
    profiles: profiles.map((p) => ({
      id: p.id,
      username: p.username,
      profileName: p.profile_name,
      birthDate: p.birth_date,
      birthTime: p.birth_time,
      birthPlace: p.birth_place,
      viewType: p.view_type,
      tabId: p.tab_id,
      createdAt: p.created_at,
    })),
    events: events.map((e) => {
      let details = {};
      try { details = JSON.parse(e.details_json || '{}'); } catch {}
      return {
        id: e.id,
        username: e.username,
        eventType: e.event_type,
        feature: e.feature,
        details,
        createdAt: e.created_at,
      };
    }),
  };
}


async function getAdminOverviewStats() {
  const knex = await ensureDb();
  const [
    pagesRow,
    rulesRow,
    appUsersRow,
    subUsersRow,
    devicesRow,
    profilesRow,
    bugsRow,
    openBugsRow,
    pdfsRow,
  ] = await Promise.all([
    knex('cms_pages').count('* as cnt').first(),
    knex('prediction_rules').count('* as cnt').first(),
    knex('app_users').count('* as cnt').first(),
    knex('sub_users').count('* as cnt').first(),
    knex('device_registry').count('* as cnt').first(),
    knex('profile_views').count('* as cnt').first(),
    knex('bug_reports').count('* as cnt').first(),
    knex('bug_reports').whereNot({ status: 'resolved' }).count('* as cnt').first(),
    knex('usage_events').where({ event_type: 'pdf_generated' }).count('* as cnt').first(),
  ]);

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const allDevices = await knex('device_registry').select('last_seen_at', 'total_events');
  const activeTodayDevices = allDevices.filter((d) => String(d.last_seen_at || '').startsWith(todayPrefix)).length;
  const totalEvents = allDevices.reduce((s, d) => s + Number(d.total_events || 0), 0);

  const recentPdfsRaw = await knex('usage_events')
    .where({ event_type: 'pdf_generated' })
    .orderBy('id', 'desc')
    .limit(8);
  const recentPdfs = recentPdfsRaw.map((r) => {
    let details = {};
    try { details = JSON.parse(r.details_json || '{}'); } catch {}
    return {
      id: r.id,
      nativeName: details.nativeName || r.username || 'Kundali',
      bookLang: details.bookLang || 'bn',
      bookTitle: details.bookTitle || '',
      deviceId: r.device_id,
      createdAt: r.created_at,
    };
  });

  const recentBugs = (await knex('bug_reports').orderBy('id', 'desc').limit(5)).map((b) => ({
    id: b.id,
    title: b.title,
    category: b.category,
    status: b.status || 'open',
    createdAt: b.created_at,
  }));

  const recentEvents = await knex('usage_events').orderBy('id', 'desc').limit(500);
  const featureMap = {};
  const pageMap = {};
  const topicMap = {};
  const recentChats = [];
  let totalChats = 0;

  for (const ev of recentEvents) {
    const k = ev.feature || ev.event_type || 'other';
    featureMap[k] = (featureMap[k] || 0) + 1;

    let details = {};
    try { details = JSON.parse(ev.details_json || '{}'); } catch {}

    if (ev.event_type === 'page_visit' || ev.event_type === 'app_open') {
      const pg = String(details.page || ev.feature || 'dashboard').trim();
      pageMap[pg] = (pageMap[pg] || 0) + 1;
    }

    if (ev.event_type === 'astro_gpt_chat') {
      totalChats += 1;
      const intents = Array.isArray(details.intents) ? details.intents.filter(Boolean) : [];
      const topicLabel = details.topic || (intents.length ? intents.join(', ') : 'General Astrology');
      (intents.length ? intents : [topicLabel]).forEach((tp) => {
        topicMap[tp] = (topicMap[tp] || 0) + 1;
      });
      if (recentChats.length < 5) {
        recentChats.push({
          id: ev.id,
          username: ev.username || '',
          profileName: details.profileName || '',
          question: details.question || '',
          topic: topicLabel,
          provider: details.provider || 'Astro-GPT KB',
          usedWeb: Boolean(details.usedWeb),
          createdAt: ev.created_at,
        });
      }
    } else if (ev.event_type === 'chart_generated' || ev.event_type === 'pdf_generated' || ev.event_type === 'topic_view') {
      const tp = String(ev.feature || ev.event_type).trim();
      if (tp) topicMap[tp] = (topicMap[tp] || 0) + 1;
    }
  }

  const topFeatures = Object.entries(featureMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([feature, count]) => ({ feature, count }));

  const topPages = Object.entries(pageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([page, hits]) => ({ page, hits }));

  const topTopics = Object.entries(topicMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic, count]) => ({ topic, count }));

  const site = (await getSiteSettings()) || {};

  const recentActivities = recentEvents.slice(0, 8).map((e) => ({
    id: e.id,
    username: e.username,
    eventType: e.event_type,
    feature: e.feature,
    deviceId: e.device_id,
    createdAt: e.created_at,
  }));

  return {
    counts: {
      pages: Number(pagesRow?.cnt || 0),
      rules: Number(rulesRow?.cnt || 0),
      registeredUsers: Number(appUsersRow?.cnt || 0),
      subUsers: Number(subUsersRow?.cnt || 0),
      devices: Number(devicesRow?.cnt || 0),
      activeTodayDevices,
      profileViews: Number(profilesRow?.cnt || 0),
      pdfsGenerated: Number(pdfsRow?.cnt || 0),
      totalEvents,
      totalChats,
      totalBugs: Number(bugsRow?.cnt || 0),
      openBugs: Number(openBugsRow?.cnt || 0),
    },
    recentPdfs,
    recentBugs,
    recentChats,
    topFeatures,
    topPages,
    topTopics,
    recentActivities,
    aiUsageSummary: buildAiUsageSummary(recentEvents),
    system: {
      smtpConfigured: Boolean(site.smtpHost && site.smtpPort),
      dbDialect: dbConfig.dialect || 'sqlite',
    },
  };
}


async function resetAppUserPassword(id, newPassword) {
  const knex = await ensureDb();
  const cleanPass = String(newPassword || '');
  if (cleanPass.length < 6) throw new Error('Password must be at least 6 characters.');
  const user = await knex('app_users').where({ id: Number(id) }).first('id', 'username');
  if (!user) throw new Error('User not found.');
  const { salt, hash } = hashPassword(cleanPass);
  await knex('app_users').where({ id: user.id }).update({ password_hash: hash, salt });
  await knex('app_user_sessions').where({ user_id: user.id }).del();
  return { reset: true, username: user.username };
}

async function createAppUserResetCode(identifier) {
  const knex = await ensureDb();
  const ident = String(identifier || '').trim();
  if (!ident) throw new Error('Username, email, or mobile number is required.');
  const user = await knex('app_users')
    .whereRaw('LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR phone = ?', [ident, ident, ident])
    .first('id', 'username', 'email', 'phone', 'is_active');
  if (!user || !user.is_active) throw new Error('No active account found with that username, email, or phone.');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + 15 * 60 * 1000;
  await knex('app_settings')
    .insert({
      key: `user_reset_${user.id}`,
      value: JSON.stringify({ code, expiresAt }),
    })
    .onConflict('key')
    .merge();
  return { user, code };
}

async function verifyAppUserResetCode(identifier, code, newPassword) {
  const knex = await ensureDb();
  const ident = String(identifier || '').trim();
  const cleanCode = String(code || '').trim();
  const cleanPass = String(newPassword || '');
  if (!ident || !cleanCode || cleanPass.length < 6) {
    throw new Error('Identifier, 6-digit code, and new password (min 6 chars) are required.');
  }
  const user = await knex('app_users')
    .whereRaw('LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR phone = ?', [ident, ident, ident])
    .first('id', 'username');
  if (!user) throw new Error('Account not found.');
  const row = await knex('app_settings').where({ key: `user_reset_${user.id}` }).first('value');
  if (!row || !row.value) throw new Error('No reset code requested or code expired.');
  let parsed = null;
  try { parsed = JSON.parse(row.value); } catch {}
  if (!parsed || parsed.code !== cleanCode || Date.now() > Number(parsed.expiresAt || 0)) {
    throw new Error('Invalid or expired reset code.');
  }
  const { salt, hash } = hashPassword(cleanPass);
  await knex('app_users').where({ id: user.id }).update({ password_hash: hash, salt });
  await knex('app_user_sessions').where({ user_id: user.id }).del();
  await knex('app_settings').where({ key: `user_reset_${user.id}` }).del();
  return { reset: true, username: user.username };
}


let pdfBooksTableReady = false;
async function ensurePdfBooksTable(knex) {
  if (pdfBooksTableReady) return;
  const exists = await knex.schema.hasTable('pdf_books');
  if (!exists) {
    await knex.schema.createTable('pdf_books', (t) => {
      t.string('id', 120).primary();
      t.string('native_name', 255).notNullable().defaultTo('');
      t.string('book_title', 500).notNullable().defaultTo('');
      t.string('book_type', 64).notNullable().defaultTo('full_life');
      t.string('book_lang', 16).notNullable().defaultTo('bn');
      t.string('ai_mode', 64).notNullable().defaultTo('standard');
      t.integer('chapters_count').notNullable().defaultTo(0);
      t.integer('estimated_pages').notNullable().defaultTo(0);
      t.string('birth_date', 32).defaultTo('');
      t.string('birth_time', 32).defaultTo('');
      t.string('birth_place', 255).defaultTo('');
      t.integer('size_bytes').notNullable().defaultTo(0);
      t.text('html_content', 'longtext').notNullable().defaultTo('');
      t.string('created_at', 64).notNullable();
    });
  }
  pdfBooksTableReady = true;
}

async function savePdfBook(entry = {}) {
  const knex = await ensureDb();
  await ensurePdfBooksTable(knex);
  const id = String(entry.id || `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const html = String(entry.html || '');
  const row = {
    id,
    native_name: String(entry.nativeName || '').slice(0, 255),
    book_title: String(entry.bookTitle || '').slice(0, 500),
    book_type: String(entry.bookType || 'full_life').slice(0, 64),
    book_lang: String(entry.bookLang || 'bn').slice(0, 16),
    ai_mode: String(entry.aiMode || 'standard').slice(0, 64),
    chapters_count: Math.max(0, Number(entry.chaptersCount || 0)),
    estimated_pages: Math.max(0, Number(entry.estimatedPages || 0)),
    birth_date: String(entry.birthDate || '').slice(0, 32),
    birth_time: String(entry.birthTime || '').slice(0, 32),
    birth_place: String(entry.birthPlace || '').slice(0, 255),
    size_bytes: Buffer.byteLength(html, 'utf8'),
    html_content: html,
    created_at: String(entry.createdAt || new Date().toISOString()),
  };
  const existing = await knex('pdf_books').where({ id }).first('id');
  if (existing) {
    await knex('pdf_books').where({ id }).update(row);
  } else {
    await knex('pdf_books').insert(row);
  }
  return {
    id: row.id,
    nativeName: row.native_name,
    bookTitle: row.book_title,
    bookType: row.book_type,
    bookLang: row.book_lang,
    aiMode: row.ai_mode,
    chaptersCount: row.chapters_count,
    estimatedPages: row.estimated_pages,
    birthDate: row.birth_date,
    birthTime: row.birth_time,
    birthPlace: row.birth_place,
    sizeBytes: row.size_bytes,
    hasHtml: row.size_bytes > 0,
    createdAt: row.created_at,
  };
}

async function listPdfBooks() {
  const knex = await ensureDb();
  await ensurePdfBooksTable(knex);
  const rows = await knex('pdf_books')
    .select(
      'id',
      'native_name',
      'book_title',
      'book_type',
      'book_lang',
      'ai_mode',
      'chapters_count',
      'estimated_pages',
      'birth_date',
      'birth_time',
      'birth_place',
      'size_bytes',
      'created_at'
    )
    .orderBy('created_at', 'desc')
    .limit(500);
  return rows.map((r) => ({
    id: r.id,
    nativeName: r.native_name,
    bookTitle: r.book_title,
    bookType: r.book_type,
    bookLang: r.book_lang,
    aiMode: r.ai_mode,
    chaptersCount: r.chapters_count,
    estimatedPages: r.estimated_pages,
    birthDate: r.birth_date,
    birthTime: r.birth_time,
    birthPlace: r.birth_place,
    sizeBytes: r.size_bytes,
    hasHtml: Number(r.size_bytes || 0) > 0,
    createdAt: r.created_at,
  }));
}

async function getPdfBookById(id) {
  const knex = await ensureDb();
  await ensurePdfBooksTable(knex);
  const r = await knex('pdf_books').where({ id: String(id) }).first();
  if (!r) return null;
  return {
    id: r.id,
    nativeName: r.native_name,
    bookTitle: r.book_title,
    bookType: r.book_type,
    bookLang: r.book_lang,
    aiMode: r.ai_mode,
    chaptersCount: r.chapters_count,
    estimatedPages: r.estimated_pages,
    birthDate: r.birth_date,
    birthTime: r.birth_time,
    birthPlace: r.birth_place,
    sizeBytes: r.size_bytes,
    hasHtml: Number(r.size_bytes || 0) > 0,
    html: r.html_content || '',
    createdAt: r.created_at,
  };
}

async function deletePdfBook(id) {
  const knex = await ensureDb();
  await ensurePdfBooksTable(knex);
  await knex('pdf_books').where({ id: String(id) }).del();
  return { ok: true };
}

module.exports = {
  DB_PATH,
  ensureDb,
  loginAdmin,
  verifyAdminToken,
  logoutAdmin,
  changeAdminPassword,
  createModule,
  updateModule,
  deleteModule,
  reorderModules,
  createLesson,
  updateLesson,
  deleteLesson,
  reorderLessons,
  getAllPredictionRules,
  updatePredictionRule,
  getCustomI18n,
  exportAllCmsData,
  importAllCmsData,
  getPdfSettings,
  savePdfSettings,
  getAllCmsPages,
  getCmsPageByRoute,
  updateCmsPage,
  getSiteSettings,
  saveSiteSettings,
  listSubUsers,
  createSubUser,
  updateSubUser,
  deleteSubUser,
  createBugReport,
  listBugReports,
  updateBugReport,
  deleteBugReport,
  registerAppUser,
  loginAppUser,
  verifyAppUserToken,
  logoutAppUser,
  toggleAppUserActive,
  resetAppUserPassword,
  createAppUserResetCode,
  verifyAppUserResetCode,
  recordTrackingEvent,
  getAnalyticsDashboard,
  getDeviceHistory,
  getAdminOverviewStats,
  savePdfBook,
  listPdfBooks,
  getPdfBookById,
  deletePdfBook,
};
