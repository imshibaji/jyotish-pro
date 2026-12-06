global.fetch = async () => { throw new Error('offline'); };
process.env.GEOCODER_OFFLINE = '1';
const moment = require('moment-timezone');
const F = require('../server/functions.js');
const kp = require('../server/kp.js');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? 'PASS' : 'FAIL') + '  ' + m); };

const tz = 'Asia/Kolkata', lat = 22.5726, lng = 88.3639;
const birth = moment.tz('1995-03-14 06:30:00', 'YYYY-MM-DD HH:mm:ss', tz);
F.setTz(tz);
const now = moment.tz('2026-12-01 12:00', 'YYYY-MM-DD HH:mm', tz);
const loc = { latitude: lat, longitude: lng, timezone: tz, name: 'Kolkata' };
const st = { ayanamsa: 'kp', node: 'mean' };

// ---------------- Full Report
const t0 = Date.now();
const R = kp.kpReport({ loc, birth, st, topics: 'all', nowMs: now.valueOf(), marriageMs: null, status: 'unmarried', question: '' });
console.log('kpReport(all topics) took', Date.now() - t0, 'ms');
ok(R.cusps.length === 12 && R.planets.length === 9 && R.promise.length === 8, 'report shape: 12 cusps, 9 planets, 8 topic promises');
ok(JSON.stringify(R).length < 1500000, `payload size ${(JSON.stringify(R).length / 1024).toFixed(0)} KB`);

// ---------------- Marriage Timing Windows: age bounds & eligibility checks
const m = R.answers.marriage;
console.log('marriage promise:', m.promise.csl, m.promise.verdict, '| status', m.maritalStatus, '| note', m.note || m.futureNote || '-');
console.log('future windows:'); m.windows.future.forEach(w => console.log('  ', w.from, '→', w.to, w.strength.padEnd(6), w.dasha.padEnd(14), 'Jup', w.transit.guru.confirmed ? '✓' : '✗', 'Sat', w.transit.shani.confirmed ? '✓' : '✗', w.ongoing ? '(ongoing)' : '', '| RP hits:', w.rpHits.join(',') || '-'));
const ageOf = (iso) => moment.tz(iso, 'YYYY-MM-DD', tz).diff(birth, 'years', true);
ok(m.windows.future.length > 0 && m.windows.future.every(w => ageOf(w.fromISO) >= 17.9 && ageOf(w.toISO) <= 50.1), `all marriage windows within age 18–50 (ages ${m.windows.future.map(w => ageOf(w.fromISO).toFixed(1)).join(', ')})`);
ok(m.windows.future.every(w => w.pratyantars.length >= 1 && w.score >= 3), 'each window has ≥1 pratyantar and score ≥ 3');
console.log('  first window why:', m.windows.future[0].why);
console.log('  first window fine dates:', JSON.stringify(m.windows.future[0].fine.slice(0, 2)));

// ---------------- When 'married', future windows are hidden and marriageDate is verified
const R2 = kp.kpReport({ loc, birth, st, topics: ['marriage'], nowMs: now.valueOf(), marriageMs: moment.tz('2020-02-10', 'YYYY-MM-DD', tz).hour(12).valueOf(), status: 'married', question: '' });
const m2 = R2.answers.marriage;
ok(m2.windows.future.length === 0 && /married/i.test(m2.note), 'status=married hides future windows');
console.log('  verification:', JSON.stringify(m2.verification));
console.log('  past windows:', m2.windows.past.map(w => w.from + '→' + w.to + ' ' + w.strength).join(' | '));

// ---------------- Health: two types of timing windows
const h = R.answers.health;
ok(h.windows && h.caution, `health has relief windows (${h.windows.future.length} future) and caution windows (${h.caution.future.length} future)`);

// ---------------- Ruling Planets
const rp = R.rulingPlanets;
console.log('RP at', rp.at, ':', rp.roles.map(r => r.role + '=' + r.planet).join(' | '));
console.log('RP ranked:', rp.list.map(x => x.planet + '×' + x.count).join(' '));
ok(rp.roles.length === 7 && rp.list.reduce((a, x) => a + x.count, 0) === 7, 'RP has 7 roles, counts add up');
// 1 Dec 2026 is Tuesday (Mangal) in Kolkata; at 12:00 IST after sunrise
ok(rp.roles[6].planet === 'Mangal', `day lord at 2026-12-01 12:00 IST (Tuesday) = ${rp.roles[6].planet}`);
const rpEarly = kp.rulingPlanets(moment.tz('2026-12-01 04:30', 'YYYY-MM-DD HH:mm', tz).valueOf(), lat, lng, tz, st);
ok(rpEarly.roles[6].planet === 'Chandra', `day lord at 04:30 IST before sunrise (~05:59) = ${rpEarly.roles[6].planet} (Monday's lord, as Vedic day starts at sunrise)`);

// ---------------- Dasha Drill-Down
const lv = kp.kpDashaLevel({ loc, birth, st, level: 'pratyantar', fromMs: now.valueOf(), toMs: now.valueOf() + 400 * 86400000 });
ok(lv.length > 3 && lv.every(x => x.houses.length && x.path.split('-').length === 3), `pratyantar listing: ${lv.length} rows, e.g. ${lv[0].path} houses ${lv[0].houses.join(',')} tags ${lv[0].tags.join(',')}`);
const sk = kp.kpDashaLevel({ loc, birth, st, level: 'sookshma', fromMs: now.valueOf(), toMs: now.valueOf() + 20 * 86400000 });
ok(sk.length >= 2 && sk.every(x => x.path.split('-').length === 4), `sookshma listing: ${sk.length} rows, e.g. ${sk[0].path} ${sk[0].from}`);
console.log('current chain:', ['mahadasha', 'antardasha', 'pratyantardasha', 'sookshmadasha', 'pranadasha'].map(k => R.dasha.current[k].lord).join(' › '));
