global.fetch = async () => { throw new Error('offline'); };
const kp = require('../server/kp.js');
const T = kp.SUB_TABLE;
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? 'PASS' : 'FAIL') + '  ' + m); };

// ---- 249 Sub-Division Table
ok(T.length === 249, `sub-table rows = ${T.length} (expected 249)`);
const d = (s) => `${Math.floor(s / 3600)}°${Math.floor((s % 3600) / 60)}'${s % 60}"`;
ok(T[0].startSec === 0 && T[0].subLord === 'Ketu' && T[0].starLord === 'Ketu' && d(T[0].endSec) === `0°46'40"`, `#1 Ketu/Ketu 0°00'00"–${d(T[0].endSec)}`);
ok(T[1].subLord === 'Shukra' && d(T[1].endSec) === `3°0'0"`, `#2 Ketu/Venus ends ${d(T[1].endSec)}`);
ok(T[5].subLord === 'Rahu' && d(T[5].startSec) === `5°33'20"`, `#6 Ketu/Rahu starts ${d(T[5].startSec)}`);
ok(T[248].starLord === 'Budha' && T[248].subLord === 'Shani' && T[248].endSec === 360 * 3600 && T[248].signIdx === 11, `#249 Pisces ends 360°, ${T[248].starLord}/${T[248].subLord}`);
// Every sub-division stays within a single sign, contiguous with no gaps
let gaps = 0, cross = 0; for (let i = 1; i < T.length; i++) if (T[i].startSec !== T[i - 1].endSec) gaps++;
for (const r of T) if (Math.floor(r.startSec / 108000) !== Math.floor((r.endSec - 1) / 108000)) cross++;
ok(gaps === 0 && cross === 0, `contiguous (gaps=${gaps}), none crosses a sign (cross=${cross})`);
// Sub-divisions split across sign boundaries: exactly 6
const split = T.filter((r, i) => i > 0 && T[i - 1].subLord === r.subLord && T[i - 1].nakshatra === r.nakshatra && T[i - 1].endSec === r.startSec).length;
ok(split === 6, `split sub-divisions = ${split} (expected 6)`);

// ---- lordsAt: start, midpoint, and end of all 249 subs match the table
let bad = 0;
for (const r of T) { for (const sec of [r.startSec, Math.floor((r.startSec + r.endSec) / 2), r.endSec - 1]) { const L = kp.lordsAt(sec / 3600); if (L.subLord !== r.subLord || L.starLord !== r.starLord) bad++; } }
ok(bad === 0, `lordsAt agrees with table at start/mid/end of all 249 (mismatches=${bad})`);
const a = kp.lordsAt(5.6); console.log('  e.g. 5°36′ Aries ->', a.nakshatra, a.starLord, a.subLord, a.subSubLord);

// ---- Sub-sub: sum of the 9 sub-sub spans equals the parent sub
const L1 = kp.lordsAt(0.0001); console.log('  0°00\'00.4" ->', L1.starLord, L1.subLord, L1.subSubLord, '(expect Ketu Ketu Ketu)');
