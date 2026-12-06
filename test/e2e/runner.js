// =====================================================================
//  test/e2e/runner.js — Unified CLI Runner for Opaque-Box E2E Tests
//  R2 Compliant: zero literal Bengali (\u0980-\u09FF) characters anywhere.
// =====================================================================
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const helpers = require('./helpers');

const {
  ROOT_DIR,
  E2E_DIR,
  REQUIRED_FEATURES,
  startApiServer,
  stopApiServer,
  apiRequest,
  launchElectronApp,
  closeElectronApp,
  closeAllElectronApps,
  scanDirForRawBengali,
  validateTestDescriptor,
} = helpers;

const ALL_TIERS = [1, 2, 3, 4];

const TIER_THRESHOLDS = {
  1: { minTotal: 60, minPerFeature: 5 },
  2: { minTotal: 60, minPerFeature: 5 },
  3: { minTotal: 12, minPerFeature: 0 },
  4: { minTotal: 6, minPerFeature: 0 },
};

const EXPECTED_HELPER_EXPORTS = [
  'ROOT_DIR',
  'E2E_DIR',
  'BENGALI_RE',
  'DEVANAGARI_RE',
  'VALID_MODES',
  'REQUIRED_FEATURES',
  'startApiServer',
  'stopApiServer',
  'apiRequest',
  'launchElectronApp',
  'closeElectronApp',
  'closeAllElectronApps',
  'assertNoBengali',
  'assertHasBengali',
  'assertHasDevanagari',
  'assertNoLeftoverEnglishInHindi',
  'collectDisplayText',
  'scanRepoForUnintendedBengali',
  'scanDirForRawBengali',
  'assert',
  'assertEqual',
  'assertDeepEqual',
  'assertIncludes',
  'assertMatch',
  'assertThrowsAsync',
  'validateTestDescriptor',
];

function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    tiers: null,
    list: false,
    selfCheck: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--list') {
      opts.list = true;
    } else if (arg === '--self-check') {
      opts.selfCheck = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--tier' || arg.startsWith('--tier=')) {
      const rawVal = arg === '--tier' ? argv[++i] : arg.slice('--tier='.length);
      if (!rawVal) {
        throw new Error('Missing value for --tier (expected 1..4 or comma-separated list like --tier=1,2)');
      }
      const parsed = rawVal.split(',').map((s) => Number(s.trim()));
      for (const t of parsed) {
        if (!Number.isInteger(t) || t < 1 || t > 4) {
          throw new Error(`Invalid tier value "${rawVal}" (expected integers in 1..4)`);
        }
      }
      opts.tiers = Array.from(new Set([...(opts.tiers || []), ...parsed])).sort((a, b) => a - b);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  return opts;
}

function printHelp() {
  const lines = [
    'Usage: node test/e2e/runner.js [options]',
    '',
    'Options:',
    '  --tier=1|2|3|4     Run only the specified tier(s) (also supports --tier=1,2 or --tier 1)',
    '  --list             List loaded tests grouped by tier and feature without executing',
    '  --self-check       Verify R2 compliance, helper contracts, tier files, HTTP & Electron smoke checks',
    '  --json             Emit structured JSON report to stdout',
    '  -h, --help         Show this help message',
  ];
  process.stdout.write(lines.join('\n') + '\n');
}

function loadTierFile(tierNum) {
  const filePath = path.join(E2E_DIR, `tier${tierNum}.js`);
  if (!fs.existsSync(filePath)) {
    return { tier: tierNum, filePath, exists: false, tests: [] };
  }

  const mod = require(filePath);
  const collected = [];
  if (typeof mod === 'function') {
    const res = mod({ helpers });
    if (Array.isArray(res)) collected.push(...res);
  } else if (mod && typeof mod.registerTests === 'function') {
    const suite = {
      helpers,
      tests: [],
      add(desc) { this.tests.push(desc); },
    };
    const res = mod.registerTests(suite);
    if (Array.isArray(res)) collected.push(...res);
    else if (suite.tests.length > 0) collected.push(...suite.tests);
  } else if (mod && typeof mod.getTests === 'function') {
    const res = mod.getTests({ helpers });
    if (Array.isArray(res)) collected.push(...res);
  } else if (Array.isArray(mod)) {
    collected.push(...mod);
  } else if (mod && Array.isArray(mod.tests)) {
    collected.push(...mod.tests);
  } else {
    throw new Error(`tier${tierNum}.js must export registerTests(suite), getTests(), or an array of test descriptors`);
  }

  const validated = collected.map((desc) => {
    const d = validateTestDescriptor(desc);
    if (d.tier !== tierNum) {
      throw new Error(`Test "${d.id}" in tier${tierNum}.js has mismatched tier=${d.tier}`);
    }
    return d;
  });

  return { tier: tierNum, filePath, exists: true, tests: validated };
}

function loadTiers(tierNumbers = ALL_TIERS) {
  const loaded = [];
  const seenIds = new Set();

  for (const tierNum of tierNumbers) {
    const info = loadTierFile(tierNum);
    for (const t of info.tests) {
      if (seenIds.has(t.id)) {
        throw new Error(`Duplicate test id detected: "${t.id}" (tier ${tierNum})`);
      }
      seenIds.add(t.id);
    }
    loaded.push(info);
  }

  return loaded;
}

function groupByFeature(tests) {
  const map = {};
  for (const t of tests) {
    if (!map[t.feature]) map[t.feature] = [];
    map[t.feature].push(t);
  }
  return map;
}

function handleList(tiersToLoad, asJson) {
  const loaded = loadTiers(tiersToLoad);
  const summary = {
    tiers: loaded.map((info) => {
      const byFeature = groupByFeature(info.tests);
      return {
        tier: info.tier,
        status: info.exists ? 'loaded' : 'not-yet-created',
        file: path.relative(ROOT_DIR, info.filePath).split(path.sep).join('/'),
        count: info.tests.length,
        byFeature: Object.fromEntries(
          Object.entries(byFeature).map(([f, list]) => [f, list.map((t) => ({ id: t.id, mode: t.mode, title: t.title }))])
        ),
      };
    }),
    totalTests: loaded.reduce((acc, t) => acc + t.tests.length, 0),
  };

  if (asJson) {
    process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
    return 0;
  }

  process.stdout.write('E2E Test Inventory:\n');
  for (const tInfo of summary.tiers) {
    if (tInfo.status === 'not-yet-created') {
      process.stdout.write(`  Tier ${tInfo.tier}: [not yet created] (${tInfo.file})\n`);
      continue;
    }
    process.stdout.write(`  Tier ${tInfo.tier}: ${tInfo.count} test(s) (${tInfo.file})\n`);
    for (const [feature, list] of Object.entries(tInfo.byFeature)) {
      process.stdout.write(`    ${feature} (${list.length}):\n`);
      for (const item of list) {
        process.stdout.write(`      - [${item.mode}] ${item.id}: ${item.title}\n`);
      }
    }
  }
  process.stdout.write(`Total registered tests: ${summary.totalTests}\n`);
  return 0;
}

async function runSelfCheck(asJson = false) {
  const checks = [];
  let overallOk = true;

  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    if (!ok) overallOk = false;
  };

  // 1. R2 strict scan on test/e2e/
  try {
    const scan = scanDirForRawBengali(E2E_DIR);
    record(
      'r2-raw-bengali-scan',
      scan.ok,
      scan.ok
        ? `0 raw Bengali characters across ${scan.filesScanned} file(s) in test/e2e`
        : `${scan.violations.length} raw Bengali violation(s): ${JSON.stringify(scan.violations.slice(0, 5))}`
    );
  } catch (err) {
    record('r2-raw-bengali-scan', false, err.message);
  }

  // 2. Helpers exports & validateTestDescriptor contract check
  try {
    const missing = EXPECTED_HELPER_EXPORTS.filter((k) => helpers[k] === undefined);
    if (missing.length > 0) {
      throw new Error(`Missing helpers exports: ${missing.join(', ')}`);
    }
    validateTestDescriptor({
      id: 'SELF-VALID-1',
      tier: 1,
      feature: 'EF1',
      title: 'Valid descriptor',
      mode: 'static',
      run: async () => {},
    });
    let rejectedBad = false;
    try {
      validateTestDescriptor({ id: '', tier: 9, feature: 'EF1', title: 'Bad', mode: 'invalid', run: null });
    } catch {
      rejectedBad = true;
    }
    if (!rejectedBad) {
      throw new Error('validateTestDescriptor failed to reject invalid descriptor');
    }
    let rejectedUnknownFeature = false;
    try {
      validateTestDescriptor({ id: 'SELF-BAD-FEAT', tier: 1, feature: 'UNKNOWN_FEAT', title: 'Bad feature', mode: 'static', run: async () => {} });
    } catch {
      rejectedUnknownFeature = true;
    }
    if (!rejectedUnknownFeature) {
      throw new Error('validateTestDescriptor failed to reject unknown feature');
    }
    record('helpers-contract', true, `All ${EXPECTED_HELPER_EXPORTS.length} exports present and descriptor validator works`);
  } catch (err) {
    record('helpers-contract', false, err.message);
  }

  // 3. Tier files load & threshold check
  try {
    const loaded = loadTiers(ALL_TIERS);
    const existing = loaded.filter((t) => t.exists);
    const missingTiers = loaded.filter((t) => !t.exists).map((t) => `tier${t.tier}.js`);

    if (existing.length === 0) {
      record(
        'tier-suites',
        true,
        `No tier files created yet (${missingTiers.join(', ')} marked not-yet-created)`
      );
    } else {
      const failures = [];
      for (const tInfo of existing) {
        const thresh = TIER_THRESHOLDS[tInfo.tier];
        if (tInfo.tests.length < thresh.minTotal) {
          failures.push(`T${tInfo.tier} has ${tInfo.tests.length} < ${thresh.minTotal}`);
        }
        if (thresh.minPerFeature > 0) {
          const byFeature = groupByFeature(tInfo.tests);
          for (const ef of REQUIRED_FEATURES) {
            const c = (byFeature[ef] || []).length;
            if (c < thresh.minPerFeature) {
              failures.push(`T${tInfo.tier} ${ef} has ${c} < ${thresh.minPerFeature}`);
            }
          }
        }
      }
      const counts = existing.map((t) => `T${t.tier}=${t.tests.length}`).join(', ');
      if (failures.length > 0) {
        const missingNote = missingTiers.length > 0 ? ` (not-yet-created: ${missingTiers.join(', ')})` : '';
        record('tier-suites', false, `Threshold failures (${counts})${missingNote}: ${failures.join('; ')}`);
      } else if (missingTiers.length > 0) {
        record('tier-suites', true, `Loaded existing tiers meet thresholds (${counts}); not-yet-created: ${missingTiers.join(', ')}`);
      } else {
        record('tier-suites', true, `All 4 tier suites loaded and meet thresholds (${counts})`);
      }
    }
  } catch (err) {
    record('tier-suites', false, err.message);
  }

  // 4. Real HTTP smoke check
  let serverHandle = null;
  try {
    serverHandle = await startApiServer();
    const res = await apiRequest(serverHandle.baseUrl, '/api/horoscope', {
      method: 'GET',
      lang: 'en',
      query: { city: 'Kolkata', date: '1995-03-14', time: '06:30:00' },
    });
    if (res.status !== 200 || !res.data || res.data.success !== true || !res.data.planetaryPositions) {
      throw new Error(`Unexpected /api/horoscope response: status=${res.status}, body=${res.raw.slice(0, 200)}`);
    }
    record('http-smoke', true, `HTTP server ${serverHandle.baseUrl} served /api/horoscope -> 200 OK`);
  } catch (err) {
    record('http-smoke', false, err.message);
  } finally {
    await stopApiServer(serverHandle).catch(() => {});
  }

  // 5. Real Electron smoke check
  let appCtx = null;
  let capturedUserDataDir = null;
  try {
    appCtx = await launchElectronApp();
    capturedUserDataDir = appCtx.userDataDir;
    const tmpBase = fs.realpathSync(os.tmpdir());
    const userDirReal = fs.realpathSync(capturedUserDataDir);
    if (!userDirReal.startsWith(tmpBase)) {
      throw new Error(`Expected userDataDir (${userDirReal}) inside os.tmpdir() (${tmpBase})`);
    }
    const menu = await appCtx.getMenuSnapshot();
    if (!menu || menu.windowCount < 1 || !Array.isArray(menu.items) || menu.items.length === 0) {
      throw new Error(`Unexpected getMenuSnapshot(): ${JSON.stringify(menu)}`);
    }
    const pageInfo = await appCtx.eval(() => ({
      readyState: document.readyState,
      isDesktop: Boolean(window.desktop && window.desktop.isDesktop),
      hasI18n: Boolean(window.I18N),
      hasJY: Boolean(window.JY),
      lang: document.documentElement.lang,
    }));
    if (pageInfo.readyState !== 'complete' || !pageInfo.isDesktop || !pageInfo.hasI18n || !pageInfo.hasJY) {
      throw new Error(`Unexpected renderer state: ${JSON.stringify(pageInfo)}`);
    }
    appCtx.assertNoErrors('self-check');
    await closeElectronApp(appCtx);
    appCtx = null;
    if (fs.existsSync(capturedUserDataDir)) {
      throw new Error(`userDataDir was not removed after closeElectronApp: ${capturedUserDataDir}`);
    }
    record(
      'electron-smoke',
      true,
      `Electron CDP+Inspector ok (windowCount=${menu.windowCount}, menus=${menu.items.length}, title=${JSON.stringify(menu.title)}, lang=${JSON.stringify(pageInfo.lang)}, temp userData cleaned)`
    );
  } catch (err) {
    record('electron-smoke', false, err.message);
  } finally {
    if (appCtx) await closeElectronApp(appCtx).catch(() => {});
    await closeAllElectronApps().catch(() => {});
  }

  const report = { ok: overallOk, checks };
  if (asJson) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    process.stdout.write('E2E Self-Check Results:\n');
    for (const c of checks) {
      process.stdout.write(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}\n`);
    }
    process.stdout.write(`Self-check ${overallOk ? 'PASSED' : 'FAILED'}.\n`);
  }

  return overallOk ? 0 : 1;
}

async function runSuites(tiersToRun, asJson = false) {
  const loaded = loadTiers(tiersToRun);

  for (const info of loaded) {
    if (!info.exists) {
      const msg = `Requested tier ${info.tier} file not found: ${path.relative(ROOT_DIR, info.filePath)}`;
      if (asJson) {
        process.stdout.write(JSON.stringify({ ok: false, error: msg, tiers: [], total: 0, passed: 0, failed: 0 }, null, 2) + '\n');
      } else {
        process.stderr.write(`ERROR: ${msg}\n`);
      }
      return 1;
    }
    if (info.tests.length === 0) {
      const msg = `Requested tier ${info.tier} exported 0 tests: ${path.relative(ROOT_DIR, info.filePath)}`;
      if (asJson) {
        process.stdout.write(JSON.stringify({ ok: false, error: msg, tiers: [], total: 0, passed: 0, failed: 0 }, null, 2) + '\n');
      } else {
        process.stderr.write(`ERROR: ${msg}\n`);
      }
      return 1;
    }
  }

  const allTests = loaded.flatMap((info) => info.tests);
  const needsHttp = allTests.some((t) => t.mode === 'http');

  let serverHandle = null;
  const results = [];
  const startAll = Date.now();

  try {
    if (needsHttp) {
      serverHandle = await startApiServer();
    }

    for (const testCase of allTests) {
      const t0 = Date.now();
      let passed = false;
      let errorMsg = null;

      try {
        await testCase.run({
          helpers,
          baseUrl: serverHandle ? serverHandle.baseUrl : null,
          serverHandle,
          rootDir: ROOT_DIR,
        });
        passed = true;
      } catch (err) {
        passed = false;
        errorMsg = err && err.stack ? err.stack : String(err);
      }

      const durationMs = Date.now() - t0;
      results.push({
        id: testCase.id,
        tier: testCase.tier,
        feature: testCase.feature,
        title: testCase.title,
        mode: testCase.mode,
        passed,
        durationMs,
        error: errorMsg,
      });

      if (!asJson) {
        const tag = passed ? 'PASS' : 'FAIL';
        process.stdout.write(`[${tag}] (T${testCase.tier}/${testCase.feature}) ${testCase.id}: ${testCase.title} (${durationMs}ms)\n`);
        if (!passed) {
          process.stdout.write(`       ${errorMsg.split('\n')[0]}\n`);
        }
      }
    }
  } finally {
    await closeAllElectronApps().catch(() => {});
    await stopApiServer(serverHandle).catch(() => {});
  }

  const totalDurationMs = Date.now() - startAll;
  const perTier = loaded.map((info) => {
    const tierRes = results.filter((r) => r.tier === info.tier);
    const passed = tierRes.filter((r) => r.passed).length;
    const failed = tierRes.length - passed;
    return { tier: info.tier, total: tierRes.length, passed, failed };
  });

  const passedTotal = results.filter((r) => r.passed).length;
  const failedTotal = results.length - passedTotal;
  const ok = results.length > 0 && failedTotal === 0;

  const summary = {
    ok,
    total: results.length,
    passed: passedTotal,
    failed: failedTotal,
    durationMs: totalDurationMs,
    perTier,
    results,
  };

  if (asJson) {
    process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  } else {
    process.stdout.write('\nSummary by Tier:\n');
    for (const pt of perTier) {
      process.stdout.write(`  Tier ${pt.tier}: ${pt.passed}/${pt.total} passed (${pt.failed} failed)\n`);
    }
    process.stdout.write(`Total: ${passedTotal}/${results.length} passed, ${failedTotal} failed (${totalDurationMs}ms)\n`);
  }

  return ok ? 0 : 1;
}

async function main() {
  const opts = parseArgs();
  if (opts.help) {
    printHelp();
    process.exitCode = 0;
    return;
  }

  const tiers = opts.tiers || ALL_TIERS;

  if (opts.list) {
    process.exitCode = handleList(tiers, opts.json);
    return;
  }

  if (opts.selfCheck) {
    process.exitCode = await runSelfCheck(opts.json);
    return;
  }

  process.exitCode = await runSuites(tiers, opts.json);
}

if (require.main === module) {
  main().catch(async (err) => {
    await closeAllElectronApps().catch(() => {});
    process.stderr.write(`Fatal runner error: ${err && err.stack ? err.stack : String(err)}\n`);
    process.exitCode = 1;
  });
}

module.exports = {
  ALL_TIERS,
  TIER_THRESHOLDS,
  parseArgs,
  loadTierFile,
  loadTiers,
  runSelfCheck,
  runSuites,
};
