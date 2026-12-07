// =====================================================================
//  test/e2e-integrity.test.js — End-to-End Integrity, i18n, Seed & Export Check
// =====================================================================
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

// 1. Version & Lockfile Consistency
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const lockRaw = fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8');
const lock = JSON.parse(lockRaw);
assert.strictEqual(pkg.version, lock.version, 'package.json and package-lock.json versions must match');
assert(!lockRaw.includes('1.0.36001830'), 'package-lock.json must not contain corrupted caniuse-lite version');
assert(fs.readFileSync(path.join(ROOT, 'src/config/appMeta.js'), 'utf8').includes(`'${pkg.version}'`), 'appMeta.js version mismatch');
assert(fs.readFileSync(path.join(ROOT, 'server/mcp.js'), 'utf8').includes(`'${pkg.version}'`), 'server/mcp.js version mismatch');

// 2. Node Syntax Check on all CJS/Locale files
const walkJs = (dir) => {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out;
};
const nodeFiles = [
  path.join(ROOT, 'main.js'),
  path.join(ROOT, 'preload.js'),
  ...walkJs(path.join(ROOT, 'server')),
  ...walkJs(path.join(ROOT, 'scripts')),
  ...walkJs(path.join(ROOT, 'test')),
  ...walkJs(path.join(ROOT, 'src/locales')),
];
for (const jf of nodeFiles) {
  execFileSync(process.execPath, ['-c', jf], { stdio: 'pipe' });
}

// 3. Frontend Named-Export & Relative-Import Check
const srcFiles = [];
const walkSrc = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full);
    else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.jsx'))) srcFiles.push(full);
  }
};
walkSrc(path.join(ROOT, 'src'));

const exportsMap = new Map();
for (const p of srcFiles) {
  const txt = fs.readFileSync(p, 'utf8');
  const names = new Set();
  for (const m of txt.matchAll(/export\s+(?:const|let|var|function|class|async\s+function)\s+([A-Za-z0-9_$]+)/g)) {
    names.add(m[1]);
  }
  for (const m of txt.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const clean = part.trim();
      if (!clean) continue;
      names.add(clean.includes(' as ') ? clean.split(' as ').pop().trim() : clean);
    }
  }
  exportsMap.set(path.normalize(p), names);
}

for (const p of srcFiles) {
  const txt = fs.readFileSync(p, 'utf8');
  for (const m of txt.matchAll(/import\s+(?:[A-Za-z0-9_$]+\s*,\s*)?\{([^}]+)\}\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const impNames = m[1].split(',').map((x) => x.trim().split(' as ')[0].trim()).filter(Boolean);
    const base = path.normalize(path.resolve(path.dirname(p), m[2]));
    const candidates = [base, `${base}.js`, `${base}.jsx`, path.join(base, 'index.js'), path.join(base, 'index.jsx')];
    const target = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
    assert(target, `${path.relative(ROOT, p)}: missing import target '${m[2]}'`);
    const exp = exportsMap.get(path.normalize(target));
    if (exp) {
      for (const nm of impNames) {
        assert(exp.has(nm), `${path.relative(ROOT, p)}: '${nm}' is not exported by ${path.relative(ROOT, target)}`);
      }
    }
  }
}

// 4. Seeds & Translations Integrity
const seedIdx = JSON.parse(fs.readFileSync(path.join(ROOT, 'seeds/index.json'), 'utf8'));
assert.strictEqual(seedIdx.meta.counts.nakshatras, 27, 'Expected 27 Nakshatras in seeds');
assert.strictEqual(seedIdx.meta.counts.nakshatraPadas, 108, 'Expected 108 Padas in seeds');
const seedTr = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/seedTranslations.json'), 'utf8'));
assert(Object.keys(seedTr).length >= 300, 'Expected 300+ seed translations');

// 5. Nakshatra 27x4 & Numerology Breakdown Functional Tests
const { NAKSHATRA_DETAILS } = require('../server/nakshatraData');
assert.strictEqual(Object.keys(NAKSHATRA_DETAILS).length, 27, 'Expected 27 Nakshatras in nakshatraData.js');
for (const [name, nd] of Object.entries(NAKSHATRA_DETAILS)) {
  for (const p of ['1', '2', '3', '4']) {
    const pd = nd.padas[p];
    assert(pd && pd.good && pd.moderate && pd.bad && pd.navamsha, `Incomplete Pada ${p} for ${name}`);
  }
}

const numerology = require('../server/numerology');
const numRep = numerology.computeNumerologyReport({ date: '1995-03-14', gender: 'male', name: 'Shibaji' });
assert(numRep.mulankInfo.good && numRep.mulankInfo.moderate && numRep.mulankInfo.bad, 'Numerology 3-tier missing');
assert(numRep.nameReport && numRep.nameReport.chaldean.formula && numRep.nameReport.pythagorean.info, 'Name numerology breakdown missing');
assert(numRep.nameReport.soulInfo && numRep.nameReport.personalityInfo, 'Soul/Personality info missing');

console.log(`E2E integrity checks PASSED (v${pkg.version}, ${nodeFiles.length} JS files, ${srcFiles.length} src files).`);
