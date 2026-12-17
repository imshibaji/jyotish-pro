const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['node_modules', 'dist', 'release', '.git', '.vite', '__MACOSX']);
const BENGALI_RE = /[\u0980-\u09FF]/;
const DEVANAGARI_RE = /[\u0900-\u097F]/;
const LATIN_WORD_RE = /[A-Za-z]{4,}/g;
const SECRET_RE = /\b(sk-[A-Za-z0-9_-]{24,}|AIza[0-9A-Za-z_-]{32,})\b/;

const ALLOWED_ACRONYMS = new Set([
  'KP', 'SVG', 'PDF', 'API', 'JSON', 'HTML', 'CSS', 'HTTP', 'HTTPS', 'URL', 'GMT', 'IST', 'UTC',
  'Mantra', 'Daan', 'Practice', 'Lagna', 'Rashi', 'Dasha', 'Pada', 'Yoga', 'Dosha', 'Admin',
  'Email', 'OpenAI', 'Gemini', 'Ollama', 'Claude', 'Groq', 'HTML', 'UTF', 'A4', 'MCP',
]);

function hasMostlyEnglishInIndicSlot(text) {
  const s = String(text || '').trim();
  if (!s || s.length < 4) return false;
  if (/^(https?:\/\/|\/|\+?\d|[\d\s°′″.,:/()-]+$)/i.test(s)) return false;
  const latinWords = s.match(LATIN_WORD_RE) || [];
  if (latinWords.length === 0) return false;
  const realEng = latinWords.filter((w) => !ALLOWED_ACRONYMS.has(w));
  if (realEng.length === 0) return false;
  const hasIndic = BENGALI_RE.test(s) || DEVANAGARI_RE.test(s);
  if (!hasIndic && realEng.length >= 1) return true;
  return realEng.length >= 2;
}

function escapeJsString(str) {
  return JSON.stringify(String(str ?? ''));
}

function walkFiles(rootDir, subDirs) {
  const results = [];
  for (const sub of subDirs) {
    const startDir = path.join(rootDir, sub);
    if (!fs.existsSync(startDir)) continue;
    const stack = [startDir];
    while (stack.length > 0) {
      const cur = stack.pop();
      let entries = [];
      try {
        entries = fs.readdirSync(cur, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entries) {
        if (SKIP_DIRS.has(ent.name)) continue;
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) {
          stack.push(full);
        } else if (/\.(js|jsx|mjs|cjs)$/.test(ent.name)) {
          results.push(full);
        }
      }
    }
  }
  return results.sort();
}

/**
 * Parses both pair-array format: ["bnKey", "translatedVal"],
 * and object-map format: "key": "value",
 */
function parseLocalePairs(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const entries = [];
  const pairRe = /\[\s*"((?:\\.|[^"\\])*)"\s*,\s*"((?:\\.|[^"\\])*)"\s*\]/g;
  let m;
  while ((m = pairRe.exec(raw)) !== null) {
    let key = m[1];
    let val = m[2];
    try { key = JSON.parse(`"${m[1]}"`); } catch {}
    try { val = JSON.parse(`"${m[2]}"`); } catch {}
    entries.push({ key, val, rawMatch: m[0] });
  }
  return { raw, entries };
}

async function runSystemScan({ scopes = {}, tutorialDb, projectRoot }) {
  const startedAt = new Date().toISOString();
  const scanDb = scopes.db !== false;
  const scanI18n = scopes.i18n !== false;
  const scanModules = scopes.modules !== false;

  const report = [];
  const findings = [];
  let totalDbRecords = 0;
  let totalScannedFiles = 0;
  let seq = 1;
  const nextId = (prefix) => `${prefix}-${seq++}`;

  // 1. DATABASE & PREDICTION RULES SCAN (BN + HI + EN)
  if (scanDb && tutorialDb) {
    try {
      const rules = await tutorialDb.getAllPredictionRules();
      totalDbRecords += rules.length;
      let ruleIssues = 0;
      const seenKeys = new Set();

      for (const rule of rules) {
        const dupKey = `${rule.category}::${rule.ruleKey}`;
        if (seenKeys.has(dupKey)) {
          ruleIssues += 1;
          findings.push({
            id: nextId('db'),
            severity: 'HIGH_RISK',
            category: 'database',
            target: `prediction_rules #${rule.id} (${dupKey})`,
            field: 'rule_key',
            title: 'ডুপ্লিকেট প্রেডিকশন রুল পাওয়া গেছে',
            description: `একই ক্যাটাগরি ও কী (${dupKey}) ডেটাবেসে একাধিকবার রয়েছে।`,
            currentValue: rule.title || dupKey,
            suggestedFix: 'অতিরিক্ত ডুপ্লিকেট রেকর্ডটি রিভিউ করে একটি রাখুন।',
            needsAiTranslation: false,
            fixAction: { type: 'advisory' },
          });
        }
        seenKeys.add(dupKey);

        const data = rule.data || {};
        const bnObj = (data.i18n && data.i18n.bn) || {};
        const hiObj = (data.i18n && data.i18n.hi) || {};
        const textFields = ['good', 'moderate', 'bad', 'summary', 'meaning', 'remedy'];

        for (const field of textFields) {
          const enVal = typeof data[field] === 'string' ? data[field].trim() : '';
          const bnVal = typeof bnObj[field] === 'string' ? bnObj[field].trim() : '';
          const hiVal = typeof hiObj[field] === 'string' ? hiObj[field].trim() : '';

          if (scanI18n) {
            // Check BN missing or mostly English
            if (enVal && !bnVal) {
              ruleIssues += 1;
              findings.push({
                id: nextId('bn'),
                severity: 'WARNING',
                category: 'translation',
                targetLang: 'bn',
                target: `prediction_rules #${rule.id} · ${rule.category}/${rule.ruleKey}`,
                field: `i18n.bn.${field}`,
                title: 'বাংলা অনুবাদ অনুপস্থিত (BN)',
                description: `"${rule.title || rule.ruleKey}" রেকর্ডের "${field}" ফিল্ডে ইংরেজি আছে কিন্তু বাংলা অনুবাদ নেই।`,
                currentValue: enVal.slice(0, 360),
                suggestedFix: '',
                needsAiTranslation: true,
                fixAction: {
                  type: 'prediction_rule_i18n',
                  lang: 'bn',
                  ruleId: rule.id,
                  field,
                  sourceText: enVal,
                },
              });
            } else if (bnVal && hasMostlyEnglishInIndicSlot(bnVal)) {
              ruleIssues += 1;
              findings.push({
                id: nextId('bn'),
                severity: 'WARNING',
                category: 'translation',
                targetLang: 'bn',
                target: `prediction_rules #${rule.id} · ${rule.category}/${rule.ruleKey}`,
                field: `i18n.bn.${field}`,
                title: 'বাংলা ফিল্ডে ইংরেজি/মিশ্র লেখা (BN)',
                description: `"${rule.title || rule.ruleKey}" রেকর্ডের বাংলা ফিল্ডে ("${field}") অনুবাদবিহীন ইংরেজি শব্দ রয়েছে।`,
                currentValue: bnVal.slice(0, 360),
                suggestedFix: '',
                needsAiTranslation: true,
                fixAction: {
                  type: 'prediction_rule_i18n',
                  lang: 'bn',
                  ruleId: rule.id,
                  field,
                  sourceText: bnVal,
                },
              });
            }

            // Check HI missing or mostly English
            if (enVal && !hiVal) {
              ruleIssues += 1;
              findings.push({
                id: nextId('hi'),
                severity: 'WARNING',
                category: 'translation',
                targetLang: 'hi',
                target: `prediction_rules #${rule.id} · ${rule.category}/${rule.ruleKey}`,
                field: `i18n.hi.${field}`,
                title: 'হিন্দি অনুবাদ অনুপস্থিত (HI)',
                description: `"${rule.title || rule.ruleKey}" রেকর্ডের "${field}" ফিল্ডে ইংরেজি আছে কিন্তু হিন্দি অনুবাদ নেই।`,
                currentValue: enVal.slice(0, 360),
                suggestedFix: '',
                needsAiTranslation: true,
                fixAction: {
                  type: 'prediction_rule_i18n',
                  lang: 'hi',
                  ruleId: rule.id,
                  field,
                  sourceText: enVal,
                },
              });
            } else if (hiVal && hasMostlyEnglishInIndicSlot(hiVal)) {
              ruleIssues += 1;
              findings.push({
                id: nextId('hi'),
                severity: 'WARNING',
                category: 'translation',
                targetLang: 'hi',
                target: `prediction_rules #${rule.id} · ${rule.category}/${rule.ruleKey}`,
                field: `i18n.hi.${field}`,
                title: 'হিন্দি ফিল্ডে ইংরেজি/মিশ্র লেখা (HI)',
                description: `"${rule.title || rule.ruleKey}" রেকর্ডের হিন্দি ফিল্ডে ("${field}") অনুবাদবিহীন ইংরেজি শব্দ রয়েছে।`,
                currentValue: hiVal.slice(0, 360),
                suggestedFix: '',
                needsAiTranslation: true,
                fixAction: {
                  type: 'prediction_rule_i18n',
                  lang: 'hi',
                  ruleId: rule.id,
                  field,
                  sourceText: hiVal,
                },
              });
            }
          }
        }
      }

      report.push({
        type: 'db',
        target: 'SQLite: prediction_rules (BN/HI/EN)',
        checkedCount: rules.length,
        issueCount: ruleIssues,
        status: ruleIssues === 0 ? 'ok' : ruleIssues > 15 ? 'risk' : 'warning',
      });
    } catch (err) {
      report.push({
        type: 'db',
        target: 'SQLite: prediction_rules',
        checkedCount: 0,
        issueCount: 1,
        status: 'risk',
      });
      findings.push({
        id: nextId('db'),
        severity: 'HIGH_RISK',
        category: 'database',
        target: 'SQLite: prediction_rules',
        field: 'connection',
        title: 'prediction_rules টেবিল স্ক্যান করা যায়নি',
        description: err.message || 'Database read error',
        currentValue: '',
        suggestedFix: 'ডেটাবেস কানেকশন ও স্কিমা পরীক্ষা করুন।',
        needsAiTranslation: false,
        fixAction: { type: 'advisory' },
      });
    }

    try {
      const books = await tutorialDb.listPdfBooks();
      totalDbRecords += books.length;
      let bookIssues = 0;
      for (const b of books) {
        if (!b.estimatedPages || b.estimatedPages <= 0) {
          bookIssues += 1;
          findings.push({
            id: nextId('pdf'),
            severity: 'STANDARD',
            category: 'database',
            target: `pdf_books #${b.id} (${b.nativeName || 'Unknown'})`,
            field: 'estimated_pages',
            title: 'PDF বইয়ের পেজ সংখ্যা অনুপস্থিত',
            description: `"${b.bookTitle || 'PDF Book'}" রেকর্ডে আনুমানিক পেজ সংখ্যা ০ বা ফাঁকা।`,
            currentValue: String(b.estimatedPages || 0),
            suggestedFix: 'বইটি পুনরায় জেনারেট করলে পেজ সংখ্যা সঠিকভাবে সেভ হবে।',
            needsAiTranslation: false,
            fixAction: { type: 'advisory' },
          });
        }
      }
      report.push({
        type: 'db',
        target: 'SQLite: pdf_books',
        checkedCount: books.length,
        issueCount: bookIssues,
        status: bookIssues === 0 ? 'ok' : 'warning',
      });
    } catch {
      report.push({
        type: 'db',
        target: 'SQLite: pdf_books',
        checkedCount: 0,
        issueCount: 0,
        status: 'ok',
      });
    }
  }

  // 2. UI LOCALES CROSS-CHECK (BN <-> EN <-> HI)
  if (scanI18n) {
    const enPath = path.join(projectRoot, 'src/locales/en.js');
    const hiPath = path.join(projectRoot, 'src/locales/hi.js');
    const enData = fs.existsSync(enPath) ? parseLocalePairs(enPath) : { entries: [] };
    const hiData = fs.existsSync(hiPath) ? parseLocalePairs(hiPath) : { entries: [] };
    if (fs.existsSync(enPath)) totalScannedFiles += 1;
    if (fs.existsSync(hiPath)) totalScannedFiles += 1;

    const enMap = new Map();
    const hiMap = new Map();
    let enDups = 0;
    let hiDups = 0;

    for (const e of enData.entries) {
      if (enMap.has(e.key)) enDups += 1;
      else enMap.set(e.key, e.val);
    }
    for (const h of hiData.entries) {
      if (hiMap.has(h.key)) hiDups += 1;
      else hiMap.set(h.key, h.val);
    }

    let enIssues = enDups;
    let hiIssues = hiDups;

    // Keys present in EN but missing in HI (cap at 30 per scan for clean UX)
    let missingHi = 0;
    for (const [bnKey, enVal] of enMap.entries()) {
      if (!hiMap.has(bnKey)) {
        missingHi += 1;
        hiIssues += 1;
        if (missingHi <= 30) {
          findings.push({
            id: nextId('lhi'),
            severity: 'WARNING',
            category: 'translation',
            targetLang: 'hi',
            target: 'src/locales/hi.js',
            field: 'missing_key (HI)',
            title: 'হিন্দি UI অনুবাদ অনুপস্থিত (hi.js)',
            description: `en.js-এ এই কী আছে কিন্তু hi.js-এ নেই।`,
            currentValue: `${bnKey}  [EN: ${enVal}]`,
            suggestedFix: '',
            needsAiTranslation: true,
            fixAction: {
              type: 'locale_add',
              filePath: 'src/locales/hi.js',
              bnKey,
              targetLang: 'hi',
              sourceText: bnKey,
            },
          });
        }
      }
    }

    // Keys present in HI but missing in EN
    let missingEn = 0;
    for (const [bnKey, hiVal] of hiMap.entries()) {
      if (!enMap.has(bnKey)) {
        missingEn += 1;
        enIssues += 1;
        if (missingEn <= 30) {
          findings.push({
            id: nextId('len'),
            severity: 'WARNING',
            category: 'translation',
            targetLang: 'en',
            target: 'src/locales/en.js',
            field: 'missing_key (EN)',
            title: 'ইংরেজি UI অনুবাদ অনুপস্থিত (en.js)',
            description: `hi.js-এ এই কী আছে কিন্তু en.js-এ নেই।`,
            currentValue: `${bnKey}  [HI: ${hiVal}]`,
            suggestedFix: '',
            needsAiTranslation: true,
            fixAction: {
              type: 'locale_add',
              filePath: 'src/locales/en.js',
              bnKey,
              targetLang: 'en',
              sourceText: bnKey,
            },
          });
        }
      }
    }

    // Check empty or untranslated Bengali left inside en.js
    for (const [bnKey, enVal] of enMap.entries()) {
      if (!String(enVal || '').trim() || (BENGALI_RE.test(enVal) && BENGALI_RE.test(bnKey) && enVal === bnKey)) {
        enIssues += 1;
        findings.push({
          id: nextId('lenu'),
          severity: 'WARNING',
          category: 'translation',
          targetLang: 'en',
          target: 'src/locales/en.js',
          field: 'untranslated_en',
          title: 'en.js-এ বাংলা অনুবাদ অপরিবর্তিত',
          description: `ইংরেজি ফাইলে বাংলা টেক্সটটি অনুবাদ হয়নি।`,
          currentValue: bnKey,
          suggestedFix: '',
          needsAiTranslation: true,
          fixAction: {
            type: 'locale_update',
            filePath: 'src/locales/en.js',
            bnKey,
            oldVal: enVal,
            targetLang: 'en',
            sourceText: bnKey,
          },
        });
      }
    }

    // Check empty or untranslated Bengali left inside hi.js
    for (const [bnKey, hiVal] of hiMap.entries()) {
      if (!String(hiVal || '').trim() || (BENGALI_RE.test(hiVal) && hiVal === bnKey)) {
        hiIssues += 1;
        findings.push({
          id: nextId('lhiu'),
          severity: 'WARNING',
          category: 'translation',
          targetLang: 'hi',
          target: 'src/locales/hi.js',
          field: 'untranslated_hi',
          title: 'hi.js-এ বাংলা অনুবাদ অপরিবর্তিত',
          description: `হিন্দি ফাইলে বাংলা টেক্সটটি অনুবাদ হয়নি।`,
          currentValue: bnKey,
          suggestedFix: '',
          needsAiTranslation: true,
          fixAction: {
            type: 'locale_update',
            filePath: 'src/locales/hi.js',
            bnKey,
            oldVal: hiVal,
            targetLang: 'hi',
            sourceText: bnKey,
          },
        });
      }
    }

    report.push({
      type: 'i18n',
      target: 'src/locales/en.js (BN→EN)',
      checkedCount: enData.entries.length,
      issueCount: enIssues,
      status: enIssues === 0 ? 'ok' : 'warning',
    });
    report.push({
      type: 'i18n',
      target: 'src/locales/hi.js (BN→HI)',
      checkedCount: hiData.entries.length,
      issueCount: hiIssues,
      status: hiIssues === 0 ? 'ok' : 'warning',
    });
  }

  // 3. SOURCE MODULES & CODE INTEGRITY SCAN
  if (scanModules) {
    const files = walkFiles(projectRoot, ['src', 'server']);
    for (const fullPath of files) {
      const rel = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
      if (rel === 'src/locales/en.js' || rel === 'src/locales/hi.js') continue;
      totalScannedFiles += 1;
      let content = '';
      let sizeKb = 0;
      try {
        content = fs.readFileSync(fullPath, 'utf8');
        sizeKb = Math.round(Buffer.byteLength(content, 'utf8') / 1024);
      } catch {
        continue;
      }
      const lines = content.split('\n');
      let fileIssues = 0;
      let fileHasRisk = false;

      // Hardcoded API keys / secrets
      const secretMatch = content.match(SECRET_RE);
      if (secretMatch) {
        fileIssues += 1;
        fileHasRisk = true;
        findings.push({
          id: nextId('sec'),
          severity: 'HIGH_RISK',
          category: 'security',
          target: rel,
          field: 'secret',
          title: 'সম্ভাব্য হার্ডকোডেড API কী পাওয়া গেছে',
          description: `সোর্স ফাইলে (${rel}) সরাসরি API কী-এর মতো স্ট্রিং রয়েছে।`,
          currentValue: `${secretMatch[1].slice(0, 8)}...`,
          suggestedFix: 'API কী সোর্স কোড থেকে সরিয়ে এনভায়রনমেন্ট ভেরিয়েবল বা সেটিংস ডেটাবেসে রাখুন।',
          needsAiTranslation: false,
          fixAction: { type: 'advisory' },
        });
      }

      // debugger statements
      const dbgIdx = lines.findIndex((ln) => /^\s*debugger\s*;?\s*$/.test(ln));
      if (dbgIdx !== -1) {
        fileIssues += 1;
        findings.push({
          id: nextId('bug'),
          severity: 'WARNING',
          category: 'code',
          target: `${rel}:${dbgIdx + 1}`,
          field: 'debugger',
          title: 'debugger স্টেটমেন্ট রয়ে গেছে',
          description: `লাইন ${dbgIdx + 1}-এ debugger পাওয়া গেছে যা প্রোডাকশনে অ্যাপ আটকে দিতে পারে।`,
          currentValue: lines[dbgIdx],
          suggestedFix: '',
          needsAiTranslation: false,
          fixAction: {
            type: 'file_replace',
            filePath: rel,
            oldText: lines[dbgIdx],
            newText: '',
          },
        });
      }

      // FIXME/BUG/HACK comments
      let todoCount = 0;
      for (let i = 0; i < lines.length; i += 1) {
        if (/\/\/.*\b(FIXME|BUG|HACK)\b/.test(lines[i])) {
          todoCount += 1;
          if (todoCount <= 2) {
            fileIssues += 1;
            findings.push({
              id: nextId('todo'),
              severity: 'STANDARD',
              category: 'code',
              target: `${rel}:${i + 1}`,
              field: 'comment',
              title: 'FIXME/BUG নোট পাওয়া গেছে',
              description: `লাইন ${i + 1}-এ অসম্পূর্ণ ফিক্স বা বাগ নোট আছে।`,
              currentValue: lines[i].trim().slice(0, 220),
              suggestedFix: 'নোটটি পর্যালোচনা করে সমাধান হলে মুছে দিন।',
              needsAiTranslation: false,
              fixAction: { type: 'advisory' },
            });
          }
        }
      }

      // Oversized module files (> 120 KB)
      if (sizeKb > 120 && !rel.startsWith('src/locales/')) {
        fileIssues += 1;
        findings.push({
          id: nextId('perf'),
          severity: 'STANDARD',
          category: 'performance',
          target: rel,
          field: 'size',
          title: `বড় মডিউল ফাইল (${sizeKb} KB)`,
          description: `${rel} ফাইলটি বেশ বড় (${sizeKb} KB)। ভবিষ্যতে ছোট কম্পোনেন্টে ভাগ করলে রক্ষণাবেক্ষণ সহজ হবে।`,
          currentValue: `${sizeKb} KB`,
          suggestedFix: 'ধাপে ধাপে সাব-কম্পোনেন্টে ভাগ করার পরামর্শ।',
          needsAiTranslation: false,
          fixAction: { type: 'advisory' },
        });
      }

      report.push({
        type: 'module',
        target: rel,
        checkedCount: lines.length,
        issueCount: fileIssues,
        status: fileHasRisk ? 'risk' : fileIssues > 0 ? 'warning' : 'ok',
      });
    }
  }

  const rank = { HIGH_RISK: 0, WARNING: 1, STANDARD: 2 };
  findings.sort((a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9));

  const summary = {
    totalScannedFiles,
    totalDbRecords,
    totalIssues: findings.length,
    highRisk: findings.filter((f) => f.severity === 'HIGH_RISK').length,
    warning: findings.filter((f) => f.severity === 'WARNING').length,
    standard: findings.filter((f) => f.severity === 'STANDARD').length,
    translationIssues: findings.filter((f) => f.category === 'translation').length,
    bnIssues: findings.filter((f) => f.targetLang === 'bn').length,
    hiIssues: findings.filter((f) => f.targetLang === 'hi').length,
    enIssues: findings.filter((f) => f.targetLang === 'en').length,
  };

  return {
    scanId: `scan-${Date.now()}`,
    startedAt,
    finishedAt: new Date().toISOString(),
    summary,
    report,
    findings,
  };
}

async function applySingleFix({ finding, approvedValue, tutorialDb, projectRoot }) {
  if (!finding || !finding.fixAction) {
    return { ok: false, error: 'Invalid finding payload' };
  }
  const action = finding.fixAction;

  // DB Prediction rule translation (supports BOTH bn and hi)
  if (action.type === 'prediction_rule_i18n' || action.type === 'prediction_rule_bn') {
    const lang = action.lang || 'bn';
    const val = String(approvedValue ?? finding.suggestedFix ?? '').trim();
    if (!val) return { ok: false, error: 'অনুবাদের মান ফাঁকা রাখা যাবে না।' };
    const allRules = await tutorialDb.getAllPredictionRules();
    const target = allRules.find((r) => Number(r.id) === Number(action.ruleId));
    if (!target) return { ok: false, error: 'প্রেডিকশন রুল ডেটাবেসে পাওয়া যায়নি।' };

    const nextData = { ...(target.data || {}) };
    nextData.i18n = { ...(nextData.i18n || {}) };
    nextData.i18n[lang] = { ...(nextData.i18n[lang] || {}), [action.field]: val };

    const updated = await tutorialDb.updatePredictionRule(target.id, { data: nextData });
    return {
      ok: true,
      appliedType: 'prediction_rule_i18n',
      message: `prediction_rules #${target.id} এর i18n.${lang}.${action.field} সফলভাবে আপডেট হয়েছে।`,
      updated,
    };
  }

  // UI Locale: add missing ["bnKey", "translatedValue"] row
  if (action.type === 'locale_add') {
    const val = String(approvedValue ?? finding.suggestedFix ?? '').trim();
    if (!val) return { ok: false, error: 'অনুবাদের মান ফাঁকা রাখা যাবে না।' };
    const rel = String(action.filePath || '').replace(/\\/g, '/');
    const abs = path.resolve(projectRoot, rel);
    const rootResolved = path.resolve(projectRoot);
    if (!abs.startsWith(rootResolved + path.sep) || !fs.existsSync(abs)) {
      return { ok: false, error: 'লোকাল ফাইল পাওয়া যায়নি।' };
    }
    const content = fs.readFileSync(abs, 'utf8');
    const keyLiteral = escapeJsString(action.bnKey);
    if (content.includes(`[${keyLiteral},`)) {
      return { ok: false, error: 'এই কী ইতিমধ্যেই ফাইলে যুক্ত আছে।' };
    }
    const markerIdx = content.lastIndexOf('  ],');
    if (markerIdx === -1) {
      return { ok: false, error: 'লোকাল ফাইলের ফরম্যাট মেলেনি।' };
    }
    const newLine = `    [${keyLiteral}, ${escapeJsString(val)}],\n`;
    const updated = content.slice(0, markerIdx) + newLine + content.slice(markerIdx);
    fs.writeFileSync(abs, updated, 'utf8');
    return {
      ok: true,
      appliedType: 'locale_add',
      message: `${rel} ফাইলে শুধু নতুন "${action.bnKey}" অনুবাদটি যুক্ত হয়েছে।`,
    };
  }

  // UI Locale: update existing ["bnKey", "oldVal"] row
  if (action.type === 'locale_update') {
    const val = String(approvedValue ?? finding.suggestedFix ?? '').trim();
    if (!val) return { ok: false, error: 'অনুবাদের মান ফাঁকা রাখা যাবে না।' };
    const rel = String(action.filePath || '').replace(/\\/g, '/');
    const abs = path.resolve(projectRoot, rel);
    const rootResolved = path.resolve(projectRoot);
    if (!abs.startsWith(rootResolved + path.sep) || !fs.existsSync(abs)) {
      return { ok: false, error: 'লোকাল ফাইল পাওয়া যায়নি।' };
    }
    const content = fs.readFileSync(abs, 'utf8');
    const oldEntry = `[${escapeJsString(action.bnKey)}, ${escapeJsString(action.oldVal)}]`;
    const newEntry = `[${escapeJsString(action.bnKey)}, ${escapeJsString(val)}]`;
    if (content.split(oldEntry).length - 1 !== 1) {
      return { ok: false, error: 'ফাইলে exact মিল পাওয়া যায়নি — নিরাপত্তার জন্য পরিবর্তন বাতিল করা হয়েছে।' };
    }
    fs.writeFileSync(abs, content.replace(oldEntry, newEntry), 'utf8');
    return {
      ok: true,
      appliedType: 'locale_update',
      message: `${rel} ফাইলে শুধু "${action.bnKey}" অনুবাদটি আপডেট হয়েছে।`,
    };
  }

  // Safe single unique source replacement
  if (action.type === 'file_replace') {
    const rel = String(action.filePath || '').replace(/\\/g, '/');
    const abs = path.resolve(projectRoot, rel);
    const rootResolved = path.resolve(projectRoot);
    if (!abs.startsWith(rootResolved + path.sep) || !fs.existsSync(abs)) {
      return { ok: false, error: 'অবৈধ ফাইল পাথ বা ফাইল পাওয়া যায়নি।' };
    }
    const content = fs.readFileSync(abs, 'utf8');
    const oldText = String(action.oldText ?? '');
    const newText = String(approvedValue ?? action.newText ?? '');
    if (!oldText) return { ok: false, error: 'oldText অনুপস্থিত।' };
    const occurrences = content.split(oldText).length - 1;
    if (occurrences !== 1) {
      return { ok: false, error: `ফাইলে exact মিল পাওয়া যায়নি (মিল: ${occurrences})। নিরাপত্তার জন্য অটো-ফিক্স বাতিল করা হয়েছে।` };
    }
    fs.writeFileSync(abs, content.replace(oldText, newText), 'utf8');
    return {
      ok: true,
      appliedType: 'file_replace',
      message: `${rel} ফাইলে শুধু অনুমোদিত পরিবর্তনটি সফলভাবে প্রয়োগ হয়েছে।`,
    };
  }

  return {
    ok: false,
    advisory: true,
    error: 'এই সমস্যাটি অ্যাডভাইজরি—ম্যানুয়াল রিভিউ প্রয়োজন।',
  };
}

module.exports = {
  runSystemScan,
  applySingleFix,
  hasMostlyEnglishInIndicSlot,
  parseLocalePairs,
};
