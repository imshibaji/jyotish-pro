// =====================================================================
//  server/tutorialDb.js — SQLite Database (sql.js) for Tutorial CMS
//  & Live Prediction Rules (Houses, Planets, Topics, KP, Transits).
//  Persists to JYOTISH_DATA_DIR/tutorials.sqlite
// =====================================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const initSqlJs = require('sql.js');
const adminConfig = require('./adminConfig');
const constants = require('./constants');
const rashiTransit = require('./rashiTransit');
const nakshatraData = require('./nakshatraData');
const numerology = require('./numerology');

const DATA_DIR = process.env.JYOTISH_DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'tutorials.sqlite');
const SYSTEM_MODULE_SLUGS = ['vedic', 'kp', 'numerology', 'matchmaking', 'vargas'];

const CUSTOM_I18N = { bn: {}, hi: {} };

function registerCustomI18n(enVal, bnVal, hiVal) {
  if (Array.isArray(enVal)) {
    const bnArr = Array.isArray(bnVal) ? bnVal : toArr(bnVal);
    const hiArr = Array.isArray(hiVal) ? hiVal : toArr(hiVal);
    enVal.forEach((enItem, idx) => {
      const k = String(enItem || '').trim();
      if (!k) return;
      if (bnArr[idx]) CUSTOM_I18N.bn[k] = bnArr[idx];
      if (hiArr[idx]) CUSTOM_I18N.hi[k] = hiArr[idx];
    });
  } else if (typeof enVal === 'string' && enVal.trim()) {
    const k = enVal.trim();
    if (typeof bnVal === 'string' && bnVal.trim()) CUSTOM_I18N.bn[k] = bnVal.trim();
    if (typeof hiVal === 'string' && hiVal.trim()) CUSTOM_I18N.hi[k] = hiVal.trim();
  }
}

function getCustomI18n() {
  return CUSTOM_I18N;
}

let SQL = null;
let db = null;
let initPromise = null;

function persistDb() {
  if (!db) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const bytes = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(bytes));
}

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 32).toString('hex');
  return { salt: s, hash };
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

function runSql(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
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
      if (data.donate !== undefined) constants.PLANET_REMEDY[ruleKey].daan = data.donate;
      if (data.habit !== undefined) constants.PLANET_REMEDY[ruleKey].habit = data.habit;
    }
  } else if (category === 'topic') {
    if (constants.TOPICS[ruleKey]) {
      if (data.title !== undefined) constants.TOPICS[ruleKey].label = data.title;
      if (data.good !== undefined) constants.TOPICS[ruleKey].good = data.good;
      if (data.moderate !== undefined) constants.TOPICS[ruleKey].moderate = data.moderate;
      if (data.bad !== undefined) constants.TOPICS[ruleKey].bad = data.bad;
    }
    if (data.practical !== undefined && constants.TOPIC_PRACTICAL[ruleKey] !== undefined) {
      constants.TOPIC_PRACTICAL[ruleKey] = toArr(data.practical);
    }
  } else if (category === 'kp_topic') {
    if (constants.KP_TOPICS[ruleKey]) {
      if (data.label !== undefined) constants.KP_TOPICS[ruleKey].label = data.label;
      if (data.rule !== undefined) constants.KP_TOPICS[ruleKey].rule = data.rule;
      if (data.good !== undefined) constants.KP_TOPICS[ruleKey].goodText = data.good;
      if (data.moderate !== undefined) constants.KP_TOPICS[ruleKey].moderateText = data.moderate;
      if (data.bad !== undefined) constants.KP_TOPICS[ruleKey].badText = data.bad;
    }
  } else if (category === 'transit') {
    if (data.goodNote !== undefined && rashiTransit.PARASHARI_GOOD_NOTES[ruleKey] !== undefined) {
      rashiTransit.PARASHARI_GOOD_NOTES[ruleKey] = data.goodNote;
    }
    if (data.moderateNote !== undefined && rashiTransit.PARASHARI_MODERATE_NOTES && rashiTransit.PARASHARI_MODERATE_NOTES[ruleKey] !== undefined) {
      rashiTransit.PARASHARI_MODERATE_NOTES[ruleKey] = data.moderateNote;
    }
    if (data.badNote !== undefined && rashiTransit.PARASHARI_BAD_NOTES[ruleKey] !== undefined) {
      rashiTransit.PARASHARI_BAD_NOTES[ruleKey] = data.badNote;
    }
  } else if (category === 'nakshatra') {
    const nak = nakshatraData.NAKSHATRA_DETAILS[ruleKey];
    if (nak) {
      for (const k of ['lord', 'gana', 'deity', 'symbol', 'good', 'moderate', 'bad']) {
        if (data[k] !== undefined) nak[k] = data[k];
      }
      if (data.padas && typeof data.padas === 'object') {
        for (const pNum of ['1', '2', '3', '4']) {
          if (data.padas[pNum] && nak.padas[pNum]) {
            Object.assign(nak.padas[pNum], data.padas[pNum]);
          }
        }
      }
    }
  } else if (category === 'numerology') {
    const num = Number(ruleKey);
    const nd = numerology.NUM_DATA[num];
    if (nd) {
      for (const k of ['planet', 'trait', 'career', 'health', 'love', 'color', 'day', 'gem', 'good', 'moderate', 'bad']) {
        if (data[k] !== undefined) nd[k] = data[k];
      }
    }
    if (data.missingRemedy !== undefined && numerology.MISSING_REMEDY[num] !== undefined) {
      numerology.MISSING_REMEDY[num] = data.missingRemedy;
    }
    if (data.yearForecast !== undefined && numerology.YEAR_FORECAST[num] !== undefined) {
      numerology.YEAR_FORECAST[num] = data.yearForecast;
    }
  } else if (category === 'numerology_plane') {
    const pl = (numerology.LOSHU_PLANES || []).find((x) => x.key === ruleKey);
    if (pl) {
      for (const k of ['name', 'desc', 'good', 'moderate', 'bad']) {
        if (data[k] !== undefined) pl[k] = data[k];
      }
    }
  }

  // Register custom BN/HI overrides for live multilingual reports
  if (data.i18n && typeof data.i18n === 'object') {
    const bnMap = data.i18n.bn || {};
    const hiMap = data.i18n.hi || {};
    for (const k of new Set([...Object.keys(bnMap), ...Object.keys(hiMap)])) {
      registerCustomI18n(data[k], bnMap[k], hiMap[k]);
    }
  }
  if (category === 'nakshatra' && data.padas && typeof data.padas === 'object') {
    for (const pNum of ['1', '2', '3', '4']) {
      const pd = data.padas[pNum];
      if (pd && pd.i18n && typeof pd.i18n === 'object') {
        const bnMap = pd.i18n.bn || {};
        const hiMap = pd.i18n.hi || {};
        for (const k of new Set([...Object.keys(bnMap), ...Object.keys(hiMap)])) {
          registerCustomI18n(pd[k], bnMap[k], hiMap[k]);
        }
      }
    }
  }
}

function seedPredictionRulesIfEmpty() {
  const now = new Date().toISOString();
  const insertIgnore = (cat, key, title, dataObj) => {
    runSql(
      'INSERT OR IGNORE INTO prediction_rules (category, rule_key, title, is_system, data_json, updated_at) VALUES (?, ?, ?, 1, ?, ?)',
      [cat, key, title, JSON.stringify(dataObj), now]
    );
  };

  // 1. 12 Houses
  for (let h = 1; h <= 12; h++) {
    const hr = constants.HOUSE_RESULTS[h] || {};
    const data = {
      theme: constants.HOUSE_THEME[h] || '',
      good: hr.good || [],
      moderate: hr.moderate || [],
      bad: hr.bad || [],
      note: hr.note || '',
    };
    insertIgnore('house', String(h), `House ${h}: ${data.theme}`, data);
  }

  // 2. 9 Planets
  for (const pName of Object.keys(constants.PLANET_NATURE)) {
    const rem = constants.PLANET_REMEDY[pName] || {};
    const pp = (constants.PLANET_PREDICTIONS && constants.PLANET_PREDICTIONS[pName]) || {};
    const data = {
      nature: constants.PLANET_NATURE[pName] || '',
      good: pp.good || '',
      moderate: pp.moderate || '',
      bad: pp.bad || '',
      mantra: rem.mantra || '',
      daan: rem.daan || '',
      habit: rem.habit || '',
    };
    insertIgnore('planet', pName, `Planet: ${pName}`, data);
  }

  // 3. 11 Life Topics
  for (const [key, cfg] of Object.entries(constants.TOPICS)) {
    const data = {
      title: cfg.label || key,
      houses: cfg.houses || [],
      karakas: typeof cfg.karakas === 'function' ? cfg.karakas() : (cfg.karakas || []),
      good: cfg.good || '',
      moderate: cfg.moderate || '',
      bad: cfg.bad || '',
      practical: constants.TOPIC_PRACTICAL[key] || [],
    };
    insertIgnore('topic', key, `Topic: ${data.title}`, data);
  }

  // 4. 8 KP Topics
  for (const [key, cfg] of Object.entries(constants.KP_TOPICS)) {
    const data = {
      label: cfg.label || key,
      cusp: cfg.cusp,
      good: cfg.goodText || '',
      moderate: cfg.moderateText || '',
      bad: cfg.badText || '',
      rule: cfg.rule || '',
    };
    insertIgnore('kp_topic', key, `KP: ${data.label}`, data);
  }

  // 5. 9 Transit Notes
  for (const pName of Object.keys(rashiTransit.PARASHARI_GOOD_NOTES)) {
    const data = {
      goodNote: rashiTransit.PARASHARI_GOOD_NOTES[pName] || '',
      moderateNote: (rashiTransit.PARASHARI_MODERATE_NOTES && rashiTransit.PARASHARI_MODERATE_NOTES[pName]) || '',
      badNote: rashiTransit.PARASHARI_BAD_NOTES[pName] || '',
    };
    insertIgnore('transit', pName, `Transit: ${pName}`, data);
  }

  // 6. 27 Nakshatras (each with 4 Padas + Good/Moderate/Bad)
  for (const [nakName, nd] of Object.entries(nakshatraData.NAKSHATRA_DETAILS)) {
    insertIgnore('nakshatra', nakName, `Nakshatra ${nd.index}: ${nakName} (${nd.lord})`, nd);
  }

  // 7. 9 Numerology Numbers (Mulank / Bhagyank / Personal Year / Remedies)
  for (const [numKey, nd] of Object.entries(numerology.NUM_DATA)) {
    const data = {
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
    };
    insertIgnore('numerology', String(numKey), `Numerology ${numKey}: ${nd.planet}`, data);
  }

  // 8. 8 Numerology Lo Shu Planes
  for (const pl of numerology.LOSHU_PLANES || []) {
    const data = {
      name: pl.name,
      nums: pl.nums,
      desc: pl.desc,
      good: pl.good || '',
      moderate: pl.moderate || '',
      bad: pl.bad || '',
    };
    insertIgnore('numerology_plane', pl.key, `Plane: ${pl.name}`, data);
  }

  persistDb();
}

function applyAllStoredPredictionRules() {
  const rows = queryAll('SELECT * FROM prediction_rules');
  for (const r of rows) {
    try {
      const parsed = JSON.parse(r.data_json || '{}');
      applyPredictionRuleLive(r.category, r.rule_key, parsed);
    } catch {}
  }
}

async function seedIfEmpty() {
  const { getSeedModules } = require('./tutorialSeed');
  const modules = getSeedModules();
  const now = new Date().toISOString();
  const modCountRow = queryOne('SELECT COUNT(*) AS cnt FROM tutorial_modules');
  const lesCountRow = queryOne('SELECT COUNT(*) AS cnt FROM tutorial_lessons');
  const alreadySeeded = modCountRow && modCountRow.cnt > 0 && lesCountRow && lesCountRow.cnt > 0;

  // Ensure core modules remain marked is_system = 1
  if (alreadySeeded) {
    for (const slug of SYSTEM_MODULE_SLUGS) {
      runSql('UPDATE tutorial_modules SET is_system = 1 WHERE slug = ?', [slug]);
    }
    return;
  }

  modules.forEach((mod, mIdx) => {
    const isSys = SYSTEM_MODULE_SLUGS.includes(mod.id) ? 1 : 0;
    runSql(
      `INSERT OR IGNORE INTO tutorial_modules (slug, sort_order, is_system, title_bn, title_en, title_hi, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [mod.id, mIdx + 1, isSys, mod.title.bn, mod.title.en, mod.title.hi, now, now]
    );
    const modRow = queryOne('SELECT id FROM tutorial_modules WHERE slug = ?', [mod.id]);
    if (!modRow) return;
    const modId = modRow.id;

    (mod.lessons || []).forEach((les, lIdx) => {
      runSql(
        `INSERT OR IGNORE INTO tutorial_lessons (
          module_id, slug, step_order,
          title_bn, title_en, title_hi,
          summary_bn, summary_en, summary_hi,
          content_json, chart_json, video_url,
          practice_bn, practice_en, practice_hi,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          modId,
          les.id,
          les.step || lIdx + 1,
          les.title.bn,
          les.title.en,
          les.title.hi,
          les.summary.bn,
          les.summary.en,
          les.summary.hi,
          JSON.stringify(les.sections || []),
          JSON.stringify(les.chart || null),
          String(les.videoUrl || ''),
          les.practice ? les.practice.bn : '',
          les.practice ? les.practice.en : '',
          les.practice ? les.practice.hi : '',
          now,
          now,
        ]
      );
    });
  });

  persistDb();
}

async function ensureDb() {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    SQL = await initSqlJs();
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_PATH)) {
      const buf = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buf);
    } else {
      db = new SQL.Database();
    }

    db.run(`
      CREATE TABLE IF NOT EXISTS admin_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tutorial_modules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 1,
        is_system INTEGER NOT NULL DEFAULT 0,
        title_bn TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_hi TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tutorial_lessons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        module_id INTEGER NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        step_order INTEGER NOT NULL DEFAULT 1,
        title_bn TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_hi TEXT NOT NULL,
        summary_bn TEXT NOT NULL DEFAULT '',
        summary_en TEXT NOT NULL DEFAULT '',
        summary_hi TEXT NOT NULL DEFAULT '',
        content_json TEXT NOT NULL DEFAULT '[]',
        chart_json TEXT DEFAULT 'null',
        video_url TEXT NOT NULL DEFAULT '',
        practice_bn TEXT NOT NULL DEFAULT '',
        practice_en TEXT NOT NULL DEFAULT '',
        practice_hi TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (module_id) REFERENCES tutorial_modules(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS prediction_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        rule_key TEXT NOT NULL,
        title TEXT NOT NULL,
        is_system INTEGER NOT NULL DEFAULT 1,
        data_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(category, rule_key)
      );
    `);

    // Safe migration if upgrading from v1.0.23-1.0.27 SQLite DB
    try {
      const cols = queryAll('PRAGMA table_info(tutorial_modules)');
      if (!cols.some((c) => c.name === 'is_system')) {
        db.run('ALTER TABLE tutorial_modules ADD COLUMN is_system INTEGER NOT NULL DEFAULT 0');
      }
    } catch {}
    try {
      const lCols = queryAll('PRAGMA table_info(tutorial_lessons)');
      if (!lCols.some((c) => c.name === 'video_url')) {
        db.run("ALTER TABLE tutorial_lessons ADD COLUMN video_url TEXT NOT NULL DEFAULT ''");
      }
    } catch {}

    // Ensure developer default admin exists
    const existingAdmin = queryOne('SELECT * FROM admin_config WHERE username = ?', [
      adminConfig.defaultUsername,
    ]);
    if (!existingAdmin) {
      const { salt, hash } = hashPassword(adminConfig.defaultPassword);
      runSql(
        'INSERT INTO admin_config (username, password_hash, salt, updated_at) VALUES (?, ?, ?, ?)',
        [adminConfig.defaultUsername, hash, salt, new Date().toISOString()]
      );
      persistDb();
    }

    await seedIfEmpty();
    seedPredictionRulesIfEmpty();
    applyAllStoredPredictionRules();
    return db;
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

async function loginAdmin(username, password) {
  await ensureDb();
  const user = queryOne('SELECT * FROM admin_config WHERE username = ?', [String(username || '').trim()]);
  if (!user) return null;
  const { hash } = hashPassword(String(password || ''), user.salt);
  if (hash !== user.password_hash) return null;

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  runSql('INSERT INTO admin_sessions (token, username, expires_at) VALUES (?, ?, ?)', [
    token,
    user.username,
    expiresAt,
  ]);
  persistDb();
  return { token, username: user.username, expiresAt };
}

async function verifyAdminToken(token) {
  if (!token) return null;
  await ensureDb();
  const row = queryOne('SELECT * FROM admin_sessions WHERE token = ?', [token]);
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    runSql('DELETE FROM admin_sessions WHERE token = ?', [token]);
    persistDb();
    return null;
  }
  return { username: row.username };
}

async function logoutAdmin(token) {
  if (!token) return;
  await ensureDb();
  runSql('DELETE FROM admin_sessions WHERE token = ?', [token]);
  persistDb();
}

function formatLesson(row) {
  let sections = [];
  let chart = null;
  try {
    sections = JSON.parse(row.content_json || '[]');
  } catch {}
  try {
    chart = JSON.parse(row.chart_json || 'null');
  } catch {}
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
  await ensureDb();
  const mods = queryAll('SELECT * FROM tutorial_modules ORDER BY sort_order ASC, id ASC');
  const lessons = queryAll('SELECT * FROM tutorial_lessons ORDER BY step_order ASC, id ASC');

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
  await ensureDb();
  const maxRow = queryOne('SELECT COALESCE(MAX(sort_order), 0) AS mx FROM tutorial_modules');
  const sortOrder = (maxRow ? maxRow.mx : 0) + 1;
  const now = new Date().toISOString();
  const slug = data.slug || `mod-${Date.now()}`;
  const t = data.title || {};
  runSql(
    `INSERT INTO tutorial_modules (slug, sort_order, is_system, title_bn, title_en, title_hi, created_at, updated_at)
     VALUES (?, ?, 0, ?, ?, ?, ?, ?)`,
    [slug, sortOrder, t.bn || t.en || 'New Module', t.en || t.bn || 'New Module', t.hi || t.en || 'New Module', now, now]
  );
  const created = queryOne('SELECT * FROM tutorial_modules WHERE slug = ?', [slug]);
  persistDb();
  return created;
}

async function updateModule(id, data) {
  await ensureDb();
  const t = data.title || {};
  const now = new Date().toISOString();
  runSql(
    `UPDATE tutorial_modules
     SET title_bn = COALESCE(?, title_bn),
         title_en = COALESCE(?, title_en),
         title_hi = COALESCE(?, title_hi),
         updated_at = ?
     WHERE id = ?`,
    [t.bn || null, t.en || null, t.hi || null, now, Number(id)]
  );
  persistDb();
  return queryOne('SELECT * FROM tutorial_modules WHERE id = ?', [Number(id)]);
}

async function deleteModule(id) {
  await ensureDb();
  const mod = queryOne('SELECT * FROM tutorial_modules WHERE id = ?', [Number(id)]);
  if (mod && mod.is_system) {
    const err = new Error('Core system modules cannot be deleted; only updates are allowed.');
    err.status = 403;
    throw err;
  }
  runSql('DELETE FROM tutorial_lessons WHERE module_id = ?', [Number(id)]);
  runSql('DELETE FROM tutorial_modules WHERE id = ?', [Number(id)]);
  persistDb();
  return { deleted: true };
}

async function reorderModules(orderedDbIds) {
  await ensureDb();
  (orderedDbIds || []).forEach((id, idx) => {
    runSql('UPDATE tutorial_modules SET sort_order = ? WHERE id = ?', [idx + 1, Number(id)]);
  });
  persistDb();
  return { reordered: true };
}

async function createLesson(data) {
  await ensureDb();
  const modId = Number(data.moduleId);
  const maxRow = queryOne('SELECT COALESCE(MAX(step_order), 0) AS mx FROM tutorial_lessons WHERE module_id = ?', [modId]);
  const stepOrder = data.step ? Number(data.step) : (maxRow ? maxRow.mx : 0) + 1;
  const now = new Date().toISOString();
  const slug = data.slug || `lesson-${Date.now()}`;
  const t = data.title || {};
  const s = data.summary || {};
  const p = data.practice || {};

  runSql(
    `INSERT INTO tutorial_lessons (
      module_id, slug, step_order,
      title_bn, title_en, title_hi,
      summary_bn, summary_en, summary_hi,
      content_json, chart_json,
      practice_bn, practice_en, practice_hi,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      modId,
      slug,
      stepOrder,
      t.bn || t.en || 'New Lesson',
      t.en || t.bn || 'New Lesson',
      t.hi || t.en || 'New Lesson',
      s.bn || '',
      s.en || '',
      s.hi || '',
      JSON.stringify(data.sections || []),
      JSON.stringify(data.chart || null),
      String(data.videoUrl || '').trim(),
      p.bn || '',
      p.en || '',
      p.hi || '',
      now,
      now,
    ]
  );
  const created = queryOne('SELECT * FROM tutorial_lessons WHERE slug = ?', [slug]);
  persistDb();
  return formatLesson(created);
}

async function updateLesson(id, data) {
  await ensureDb();
  const now = new Date().toISOString();
  const t = data.title || {};
  const s = data.summary || {};
  const p = data.practice || {};
  runSql(
    `UPDATE tutorial_lessons
     SET module_id = COALESCE(?, module_id),
         step_order = COALESCE(?, step_order),
         title_bn = COALESCE(?, title_bn),
         title_en = COALESCE(?, title_en),
         title_hi = COALESCE(?, title_hi),
         summary_bn = COALESCE(?, summary_bn),
         summary_en = COALESCE(?, summary_en),
         summary_hi = COALESCE(?, summary_hi),
         content_json = COALESCE(?, content_json),
         chart_json = COALESCE(?, chart_json),
         video_url = COALESCE(?, video_url),
         practice_bn = COALESCE(?, practice_bn),
         practice_en = COALESCE(?, practice_en),
         practice_hi = COALESCE(?, practice_hi),
         updated_at = ?
     WHERE id = ?`,
    [
      data.moduleId != null ? Number(data.moduleId) : null,
      data.step != null ? Number(data.step) : null,
      t.bn !== undefined ? t.bn : null,
      t.en !== undefined ? t.en : null,
      t.hi !== undefined ? t.hi : null,
      s.bn !== undefined ? s.bn : null,
      s.en !== undefined ? s.en : null,
      s.hi !== undefined ? s.hi : null,
      data.sections !== undefined ? JSON.stringify(data.sections) : null,
      data.chart !== undefined ? JSON.stringify(data.chart) : null,
      data.videoUrl !== undefined ? String(data.videoUrl || '').trim() : null,
      p.bn !== undefined ? p.bn : null,
      p.en !== undefined ? p.en : null,
      p.hi !== undefined ? p.hi : null,
      now,
      Number(id),
    ]
  );
  const updated = queryOne('SELECT * FROM tutorial_lessons WHERE id = ?', [Number(id)]);
  persistDb();
  return updated ? formatLesson(updated) : null;
}

async function deleteLesson(id) {
  await ensureDb();
  runSql('DELETE FROM tutorial_lessons WHERE id = ?', [Number(id)]);
  persistDb();
  return { deleted: true };
}

async function reorderLessons(moduleId, orderedDbIds) {
  await ensureDb();
  (orderedDbIds || []).forEach((id, idx) => {
    runSql('UPDATE tutorial_lessons SET step_order = ? WHERE id = ? AND module_id = ?', [
      idx + 1,
      Number(id),
      Number(moduleId),
    ]);
  });
  persistDb();
  return { reordered: true };
}

async function getAllPredictionRules() {
  await ensureDb();
  const rows = queryAll('SELECT * FROM prediction_rules ORDER BY category ASC, id ASC');
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    ruleKey: r.rule_key,
    title: r.title,
    isSystem: Boolean(r.is_system),
    data: JSON.parse(r.data_json || '{}'),
    updatedAt: r.updated_at,
  }));
}

async function updatePredictionRule(id, payload) {
  await ensureDb();
  const existing = queryOne('SELECT * FROM prediction_rules WHERE id = ?', [Number(id)]);
  if (!existing) return null;
  const curData = JSON.parse(existing.data_json || '{}');
  const nextData = { ...curData, ...(payload.data || payload) };
  const nextTitle = payload.title || existing.title;
  const now = new Date().toISOString();

  runSql('UPDATE prediction_rules SET title = ?, data_json = ?, updated_at = ? WHERE id = ?', [
    nextTitle,
    JSON.stringify(nextData),
    now,
    Number(id),
  ]);
  applyPredictionRuleLive(existing.category, existing.rule_key, nextData);
  persistDb();
  const updated = queryOne('SELECT * FROM prediction_rules WHERE id = ?', [Number(id)]);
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

module.exports = {
  DB_PATH,
  ensureDb,
  loginAdmin,
  verifyAdminToken,
  logoutAdmin,
  getAllTutorials,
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
};
