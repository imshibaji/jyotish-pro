global.fetch = async () => { throw new Error('offline'); };
process.env.GEOCODER_OFFLINE = '1';
const moment = require('moment-timezone');
const F = require('../server/functions.js');
const kp = require('../server/kp.js');
const swe = require('sweph');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? 'PASS' : 'FAIL') + '  ' + m); };

const birth = moment.tz('1995-03-14 06:30:00', 'YYYY-MM-DD HH:mm:ss', 'Asia/Kolkata');
F.setTz('Asia/Kolkata');
const lat = 22.5726, lng = 88.3639;
const st = { ayanamsa: 'kp', node: 'mean' };
const jd = kp.jdFromMs(birth.valueOf());
const chart = kp.computeKPChart(jd, lat, lng, st);
console.log('house system:', chart.houseSystem, '| KP ayanamsa:', chart.ayan.toFixed(4));

// 1) Global ayanamsa restored to Lahiri
const lahiriNow = swe.get_ayanamsa_ut(jd);
ok(lahiriNow - chart.ayan > 0.05 && lahiriNow - chart.ayan < 0.15, `global sid mode restored to Lahiri (${lahiriNow.toFixed(4)} vs KP ${chart.ayan.toFixed(4)})`);

// 2) KP Ascendant differs from Lahiri Ascendant by the ayanamsa difference
const nat = F.computeChart(F.toJD(birth), lat, lng);
const gap = ((nat.lagnaLon - chart.ascendant + 540) % 360) - 180;
console.log('  Lahiri lagna', nat.lagnaLon.toFixed(4), '| KP asc', chart.ascendant.toFixed(4), '| gap', gap.toFixed(4));
ok(Math.abs(gap + (lahiriNow - chart.ayan)) < 0.02, 'Lahiri lagna − KP lagna = −(Lahiri ayanamsa − KP ayanamsa): bigger ayanamsa ⇒ smaller sidereal longitude');

// 3) Cusps
let mono = true;
for (let i = 0; i < 12; i++) { const s = ((chart.cuspLons[(i + 1) % 12] - chart.cuspLons[i]) + 360) % 360; if (s <= 0 || s >= 180) mono = false; }
ok(mono, 'cusps increase around the zodiac, each house < 180°');
ok(Math.abs(chart.cuspLons[0] - chart.ascendant) < 1e-6, 'cusp 1 = ascendant');
ok(Math.abs((((chart.cuspLons[9] - chart.mc) + 540) % 360) - 180) < 1e-3, 'cusp 10 = MC');

// 4) Planets
const P = Object.values(chart.planets);
ok(P.length === 9 && P.every(p => p.house >= 1 && p.house <= 12), 'nine bodies each in a house 1–12: ' + P.map(p => p.name + '→' + p.house).join(' '));
ok(Math.abs((((chart.planets.Ketu.lon - chart.planets.Rahu.lon) + 360) % 360) - 180) < 1e-6, 'Ketu = Rahu + 180°');
console.log('  cusps:'); chart.cusps.forEach(c => console.log('   ', String(c.house).padStart(2), c.lon.toFixed(3).padStart(8), 'sign', String(c.signIdx + 1).padStart(2), 'lord', c.signLord.padEnd(7), 'star', c.starLord.padEnd(7), 'sub', c.subLord.padEnd(7), 'subsub', c.subSubLord));
console.log('  planets:'); P.forEach(p => console.log('   ', p.name.padEnd(8), p.lon.toFixed(3).padStart(8), 'H' + String(p.house).padEnd(2), p.nakshatra.padEnd(16), 'star', p.starLord.padEnd(7), 'sub', p.subLord.padEnd(7), p.retro ? '(R)' : ''));

// 5) Significators
const sig = kp.kpSignificators(chart);
ok(Object.values(sig.owns).flat().sort((a, b) => a - b).join(',') === '1,2,3,4,5,6,7,8,9,10,11,12', 'every house has exactly one owner');
console.log('  Shani signifies:', sig.byPlanet.Shani.houses.map(x => x.house + '(L' + x.level + ')').join(' '));
console.log('  Rahu signifies :', sig.byPlanet.Rahu.houses.map(x => x.house + '(L' + x.level + ')').join(' '));
console.log('  house 7 rows   :', JSON.stringify(sig.byHouse[6]));

// 6) Topic-based promises
console.log('  promise table:');
for (const k of ['marriage','children','career','money','foreign','education','property','health']) {
  const p = kp.kpPromise(k, chart, sig);
  console.log('   ', k.padEnd(10), 'cusp', String(p.cusp).padEnd(2), 'CSL', p.csl.padEnd(7), 'signifies', p.signifies.join(',').padEnd(18), '| fav', (p.favourable.join(',') || '-').padEnd(8), 'den', (p.denial.join(',') || '-').padEnd(6), '=>', p.code.padEnd(6), p.verdict);
}
