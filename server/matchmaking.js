// =====================================================================
//  server/matchmaking.js — Vedic (Ashtakoota), KP & Numerology Matchmaking
// =====================================================================
const { toJD, computeChart, parseInput } = require('./functions');
const kp = require('./kp');
const numerology = require('./numerology');

const RASHI_EN = ['Mesh', 'Vrish', 'Mithun', 'Kark', 'Simh', 'Kanya', 'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen'];
const SIGN_LORD = ['Mangal', 'Shukra', 'Budha', 'Chandra', 'Surya', 'Budha', 'Shukra', 'Mangal', 'Guru', 'Shani', 'Shani', 'Guru'];
const VARNA_BY_RASHI = [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0]; // 0=Brahmin,1=Kshatriya,2=Vaishya,3=Shudra
const VARNA_NAMES = ['Brahmin', 'Kshatriya', 'Vaishya', 'Shudra'];
const GANA_BY_NAK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]; // 0=Deva,1=Manushya,2=Rakshasa
const GANA_NAMES = ['Deva', 'Manushya', 'Rakshasa'];
const NADI_BY_NAK = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2]; // 0=Adi,1=Madhya,2=Antya
const NADI_NAMES = ['Adi Nadi', 'Madhya Nadi', 'Antya Nadi'];
const NAK_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const NAT_FRIEND = {
  Surya: ['Chandra', 'Mangal', 'Guru'], Chandra: ['Surya', 'Budha'], Mangal: ['Surya', 'Chandra', 'Guru'],
  Budha: ['Surya', 'Shukra'], Guru: ['Surya', 'Chandra', 'Mangal'], Shukra: ['Budha', 'Shani'], Shani: ['Budha', 'Shukra'],
};

function computeAshtakoota(boyMoonLon, girlMoonLon) {
  const bRashi = Math.floor(((boyMoonLon % 360) + 360) % 360 / 30);
  const gRashi = Math.floor(((girlMoonLon % 360) + 360) % 360 / 30);
  const bNak = Math.floor(((boyMoonLon % 360) + 360) % 360 / (360 / 27)) % 27;
  const gNak = Math.floor(((girlMoonLon % 360) + 360) % 360 / (360 / 27)) % 27;

  // 1. Varna (1 pt)
  const bVarna = VARNA_BY_RASHI[bRashi], gVarna = VARNA_BY_RASHI[gRashi];
  const varna = bVarna <= gVarna ? 1 : 0;

  // 2. Vashya (2 pts)
  const vashya = bRashi === gRashi ? 2 : (Math.abs(bRashi - gRashi) === 6 ? 1 : 1.5);

  // 3. Tara (3 pts)
  const diffNak = ((gNak - bNak + 27) % 27) % 9;
  const tara = [2, 4, 6, 8].includes(diffNak) ? 3 : ([0, 1, 3, 5].includes(diffNak) ? 1.5 : 0);

  // 4. Yoni (4 pts)
  const yoni = (bNak % 14 === gNak % 14) ? 4 : (Math.abs((bNak % 14) - (gNak % 14)) <= 3 ? 3 : 2);

  // 5. Graha Maitri (5 pts)
  const bLord = SIGN_LORD[bRashi], gLord = SIGN_LORD[gRashi];
  let maitri = 3;
  if (bLord === gLord) maitri = 5;
  else if ((NAT_FRIEND[bLord] || []).includes(gLord) && (NAT_FRIEND[gLord] || []).includes(bLord)) maitri = 5;
  else if ((NAT_FRIEND[bLord] || []).includes(gLord) || (NAT_FRIEND[gLord] || []).includes(bLord)) maitri = 4;
  else maitri = 1;

  // 6. Gana (6 pts)
  const bGana = GANA_BY_NAK[bNak], gGana = GANA_BY_NAK[gNak];
  let gana = 0;
  if (bGana === gGana) gana = 6;
  else if ((bGana === 0 && gGana === 1) || (bGana === 1 && gGana === 0)) gana = 5;
  else if (bGana === 1 && gGana === 2) gana = 1;

  // 7. Bhakoot (7 pts)
  const dist = ((gRashi - bRashi + 12) % 12) + 1;
  const badBhakoot = [2, 12, 6, 8, 5, 9].includes(dist);
  const bhakoot = badBhakoot ? 0 : 7;

  // 8. Nadi (8 pts)
  const bNadi = NADI_BY_NAK[bNak], gNadi = NADI_BY_NAK[gNak];
  const nadi = bNadi !== gNadi ? 8 : 0;

  const total = varna + vashya + tara + yoni + maitri + gana + bhakoot + nadi;
  const kootas = [
    { key: 'varna', name: 'Varna', max: 1, score: varna, reason: `Boy ${VARNA_NAMES[bVarna]}, Girl ${VARNA_NAMES[gVarna]} — spiritual & ego compatibility.` },
    { key: 'vashya', name: 'Vashya', max: 2, score: vashya, reason: `Mutual attraction & understanding indicator.` },
    { key: 'tara', name: 'Tara', max: 3, score: tara, reason: `Boy's Nakshatra ${NAK_NAMES[bNak]} & Girl's ${NAK_NAMES[gNak]} — destiny & longevity.` },
    { key: 'yoni', name: 'Yoni', max: 4, score: yoni, reason: `Physical & emotional intimacy compatibility.` },
    { key: 'maitri', name: 'Graha Maitri', max: 5, score: maitri, reason: `Mental friendship between sign lords ${bLord} & ${gLord}.` },
    { key: 'gana', name: 'Gana', max: 6, score: gana, reason: `Boy ${GANA_NAMES[bGana]}, Girl ${GANA_NAMES[gGana]} — temperament & nature match.` },
    { key: 'bhakoot', name: 'Bhakoot', max: 7, score: bhakoot, reason: `Sign distance ${dist}th — ${bhakoot === 7 ? 'auspicious for family & financial prosperity' : 'Bhakoot dosha (care needed in harmony & finance)'}.` },
    { key: 'nadi', name: 'Nadi', max: 8, score: nadi, reason: `Boy ${NADI_NAMES[bNadi]}, Girl ${NADI_NAMES[gNadi]} — ${nadi === 8 ? 'very auspicious for progeny & health' : 'same Nadi (Nadi dosha — astrological remedy advised)'}.` },
  ];

  return { total, max: 36, kootas, bRashi, gRashi, bNak, gNak };
}

function isManglik(chart) {
  const mHouse = chart.bodies.Mangal.house;
  return [1, 2, 4, 7, 8, 12].includes(mHouse);
}

function chartPayload(chart) {
  const lagnaRashi = Math.floor(((chart.lagnaLon % 360) + 360) % 360 / 30) + 1;
  const planets = Object.entries(chart.bodies).map(([name, b]) => ({
    name,
    house: b.house,
    degree: b.lon % 30,
    retro: Boolean(b.retro),
  }));
  return { lagnaRashi, lagnaName: RASHI_EN[lagnaRashi - 1], planets };
}

async function computeMatchmaking(boyInput, girlInput) {
  const bp = await parseInput({ ...boyInput, gender: 'male' });
  if (bp.error) return { error: `Boy details: ${bp.error}`, ...(bp.ambiguous ? { ambiguous: true, candidates: bp.candidates } : {}) };
  const gp = await parseInput({ ...girlInput, gender: 'female' });
  if (gp.error) return { error: `Girl details: ${gp.error}`, ...(gp.ambiguous ? { ambiguous: true, candidates: gp.candidates } : {}) };

  const bJd = toJD(bp.birth), gJd = toJD(gp.birth);
  const bChart = computeChart(bJd, bp.loc.latitude, bp.loc.longitude);
  const gChart = computeChart(gJd, gp.loc.latitude, gp.loc.longitude);

  const ashtakoota = computeAshtakoota(bChart.bodies.Chandra.lon, gChart.bodies.Chandra.lon);
  const bManglik = isManglik(bChart);
  const gManglik = isManglik(gChart);
  const manglikCode = bManglik === gManglik ? (bManglik ? 'both_cancel' : 'neither') : 'mismatch';
  const manglikNote = manglikCode === 'both_cancel'
    ? 'Both are Manglik — dosha cancels out (Auspicious).'
    : manglikCode === 'neither'
      ? 'Neither is Manglik — no Manglik dosha.'
      : 'One is Manglik and the other is not — Manglik matching/remedy advised.';

  // KP Matchmaking
  const st = kp.kpSettings({});
  const bKp = kp.kpReport({ loc: bp.loc, birth: bp.birth, st, topics: ['marriage'] });
  const gKp = kp.kpReport({ loc: gp.loc, birth: gp.birth, st, topics: ['marriage'] });
  const bMar = (Array.isArray(bKp.promise) ? bKp.promise.find((x) => x.topic === 'marriage') : null) || { csl: '—', verdict: '—', code: 'no' };
  const gMar = (Array.isArray(gKp.promise) ? gKp.promise.find((x) => x.topic === 'marriage') : null) || { csl: '—', verdict: '—', code: 'no' };
  const kpGood = (bMar.code !== 'no' && gMar.code !== 'no');

  // Numerology Matchmaking
  const bNum = numerology.computeNumerologyReport({ date: boyInput.date, gender: 'male', name: boyInput.name });
  const gNum = numerology.computeNumerologyReport({ date: girlInput.date, gender: 'female', name: girlInput.name });
  const mulankMatch = bNum.mulankInfo.friends.includes(gNum.mulank);
  const bhagyankMatch = bNum.bhagyankInfo.friends.includes(gNum.bhagyank);

  const verdictCode = ashtakoota.total >= 24 ? 'excellent' : (ashtakoota.total >= 18 ? 'good' : 'average');
  const vedicVerdict = verdictCode === 'excellent'
    ? 'Excellent Match'
    : (verdictCode === 'good' ? 'Good & Acceptable Match' : 'Average / Remedies Advised');

  return {
    boy: { name: boyInput.name || 'Boy', chart: chartPayload(bChart), kpChart: bKp.bhavaChart, manglik: bManglik, kp: bMar, num: bNum },
    girl: { name: girlInput.name || 'Girl', chart: chartPayload(gChart), kpChart: gKp.bhavaChart, manglik: gManglik, kp: gMar, num: gNum },
    vedic: { ...ashtakoota, verdict: vedicVerdict, verdictCode, manglikNote, manglikCode },
    kpMatch: {
      compatible: kpGood,
      summary: kpGood
        ? `Both 7th house Sub-Lords (Boy: ${bMar.csl}, Girl: ${gMar.csl}) indicate favorable marriage houses.`
        : `7th house Sub-Lord shows some obstacles — marriage is auspicious during supportive Dasha-Antardasha.`,
    },
    numeroMatch: {
      mulankMatch,
      bhagyankMatch,
      summary: `Boy Psychic ${bNum.mulank} & Girl Psychic ${gNum.mulank} (${mulankMatch ? 'Friendly' : 'Neutral/Different'}); Destiny ${bNum.bhagyank} & ${gNum.bhagyank} (${bhagyankMatch ? 'Auspicious harmony' : 'Mutual patience advised'}).`,
    },
  };
}

module.exports = { computeMatchmaking };
