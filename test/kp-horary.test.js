global.fetch = async () => { throw new Error('offline'); };
process.env.GEOCODER_OFFLINE = '1';
const moment = require('moment-timezone');
const F = require('../server/functions.js');
const kp = require('../server/kp.js');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? 'PASS' : 'FAIL') + '  ' + m); };

const tz = 'Asia/Kolkata';
F.setTz(tz);
const at = moment.tz('2026-12-01 12:00', 'YYYY-MM-DD HH:mm', tz).valueOf();
const st = { ayanamsa: 'kp', node: 'mean' };
const places = [['Kolkata', 22.5726, 88.3639], ['Delhi', 28.6139, 77.209], ['Chennai', 13.0827, 80.2707], ['London', 51.5074, -0.1278], ['Sydney', -33.8688, 151.2093], ['Tromsø', 69.6492, 18.9553]];

// ---- Across all 249 numbers: Cusp-1 sign/star/sub lords match the horary number
let badLords = 0, badMono = 0, badAsc = 0, fallback = 0;
for (const [name, lat, lng] of places) {
  for (let n = 1; n <= 249; n++) {
    const chart = kp.computeKPChartForTest ? null : null; // placeholder (kpHorary tested directly below)
  }
}
const loc = (n, lat, lng) => ({ name: n, latitude: lat, longitude: lng, timezone: tz });
const t0 = Date.now();
let checked = 0;
for (const [name, lat, lng] of places.slice(0, 5)) {
  for (let n = 1; n <= 249; n++) {
    const r = kp.kpHorary({ number: n, topicKey: 'marriage', loc: loc(name, lat, lng), atMs: at, st });
    const c1 = r.cusps[0], sub = kp.SUB_TABLE[n - 1];
    if (c1.subLord !== sub.subLord || c1.starLord !== sub.starLord) badLords++;
    const exp = ((sub.startSec / 3600 + 1e-6) % 360);
    if (Math.abs(c1.fullDegree - exp) > 2e-4) badAsc++;
    let mono = true;
    for (let i = 0; i < 12; i++) { const a = r.cusps[i].fullDegree, b = r.cusps[(i + 1) % 12].fullDegree; const s = ((b - a) + 360) % 360; if (s <= 0 || s >= 180) mono = false; }
    if (!mono) badMono++;
    checked++;
  }
}
ok(badLords === 0, `cusp-1 star & sub lords equal the horary number's lords for all ${checked} (number × city) cases`);
ok(badAsc === 0, `ascendant degree equals the start of the sub-division (mismatch ${badAsc})`);
ok(badMono === 0, `cusps increase monotonically, every house < 180° (bad ${badMono})`);
console.log('  ', checked, 'horary charts in', Date.now() - t0, 'ms');

// ---- High latitude (Tromsø 69.6°N): Placidus not possible, falls back to Porphyry without crashing
const hi = kp.kpHorary({ number: 100, topicKey: 'marriage', loc: loc('Tromsø', 69.6492, 18.9553), atMs: at, st });
ok(/Porphyry/.test(hi.meta.houseSystem), `Tromsø falls back: ${hi.meta.houseSystem}`);

// ---- Sample Horary Question
const r = kp.kpHorary({ number: 108, topicKey: 'marriage', loc: loc('Kolkata', 22.5726, 88.3639), atMs: at, st });
console.log('horary #108:', JSON.stringify(r.horary));
console.log('  verdict:', r.answer.promise.csl, r.answer.promise.verdict, '| fav', r.answer.promise.favourable.join(','), 'den', r.answer.promise.denial.join(','));
console.log('  RP:', r.rulingPlanets.list.map(x => x.planet + '×' + x.count).join(' '), '|', r.confirmation.text);
console.log('  timing (next 5y):', r.answer.windows.future.slice(0, 4).map(w => w.from + '→' + w.to + ' ' + w.strength).join(' | ') || 'none');
ok(r.answer.windows.past.length === 0, 'horary has no "past" windows');
ok(r.answer.windows.future.every(w => moment.tz(w.toISO, 'YYYY-MM-DD', tz).valueOf() <= at + 5.1 * 365.25 * 86400000), 'horary windows lie within the next 5 years');
