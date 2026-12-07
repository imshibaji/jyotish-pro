// =====================================================================
//  server/numerology.js — Numerology (Lo Shu Grid, Vedic & Name Numerology)
// =====================================================================

function reduceNum(n) {
  let x = Math.abs(Number(n) || 0);
  while (x > 9) x = String(x).split('').reduce((a, b) => a + Number(b), 0);
  return x;
}

const NUM_DATA = {
  1: { planet: 'Sun (Surya)', trait: 'Leadership, confidence, independence & ambition', career: 'Administration, business, management, politics, self-employment', health: 'Take care of heart, eyes & blood pressure', love: 'Loyal but slightly dominating; patience brings harmony', color: 'Gold, Yellow, Orange', day: 'Sunday', gem: 'Ruby', friends: [1, 2, 3, 5, 9], enemies: [8] , good: 'Strong leadership, authority, and independent breakthroughs.', moderate: 'Steady progress when balancing confidence with teamwork.', bad: 'Ego clashes, stubbornness, or impatience under stress.'},
  2: { planet: 'Moon (Chandra)', trait: 'Sensitivity, imagination, diplomacy & cooperation', career: 'Arts, music, psychology, hospitality, liquid/water business', health: 'Take care of stress, cold/cough & digestion', love: 'Very romantic & caring; emotional harmony is key', color: 'White, Cream, Light Green', day: 'Monday', gem: 'Pearl', friends: [1, 2, 3, 5], enemies: [4, 8, 9] , good: 'Warm intuition, creative harmony, and supportive partnerships.', moderate: 'Balanced emotional flow; avoid overthinking small issues.', bad: 'Mood swings, hesitation, or over-sensitivity.'},
  3: { planet: 'Jupiter (Guru)', trait: 'Wisdom, creativity, optimism & advisory ability', career: 'Teaching, law, consulting, writing, finance', health: 'Watch liver, thyroid & weight management', love: 'Prefers wise & stable partner; auspicious married life', color: 'Yellow, Purple, Gold', day: 'Thursday', gem: 'Yellow Sapphire', friends: [1, 2, 3, 5, 9], enemies: [6] , good: 'Wise expansion, academic/advisory success, and optimism.', moderate: 'Steady creative growth; stay focused on one goal at a time.', bad: 'Over-promising, scattered focus, or financial carelessness.'},
  4: { planet: 'Rahu', trait: 'Practicality, discipline, hard work & unconventional thinking', career: 'Technology, engineering, research, accounting, foreign travel', health: 'Watch nerves, allergies & sudden ailments', love: 'Seeks stability; avoid unnecessary doubts', color: 'Blue, Grey, Khaki', day: 'Sunday / Saturday', gem: 'Hessonite (Gomed)', friends: [1, 5, 6, 7], enemies: [2, 8, 9] , good: 'Structured mastery, technical breakthroughs, and solid savings.', moderate: 'Slow, disciplined progress; keep routines organized.', bad: 'Rigidity, sudden disruptions, or excessive worry.'},
  5: { planet: 'Mercury (Budha)', trait: 'Intelligence, communication, versatility & quick decisions', career: 'Trade, marketing, media, banking, IT, travel', health: 'Take care of nervous fatigue & skin', love: 'Friendly & charming; values freedom in relationships', color: 'Green, Light Grey', day: 'Wednesday', gem: 'Emerald', friends: [1, 2, 3, 5, 6], enemies: [] , good: 'Quick wit, business/travel wins, and versatile adaptability.', moderate: 'Lively communication; double-check commitments before signing.', bad: 'Restlessness, inconsistency, or scattered energy.'},
  6: { planet: 'Venus (Shukra)', trait: 'Aesthetics, love, luxury & family responsibility', career: 'Fashion, design, cinema, hospitality, jewelry, luxury goods', health: 'Watch throat, kidneys & sugar-related issues', love: 'Loving & attractive; enjoys family harmony', color: 'White, Pink, Light Blue', day: 'Friday', gem: 'Diamond / Opal', friends: [4, 5, 6, 7, 8], enemies: [3] , good: 'Family bliss, artistic success, luxury, and magnetic charm.', moderate: 'Pleasant social ties; keep spending balanced.', bad: 'Over-indulgence, relationship friction, or attachment.'},
  7: { planet: 'Ketu', trait: 'Deep analysis, spirituality, intuition & research', career: 'Research, astrology, philosophy, medicine, IT, occult sciences', health: 'Watch insomnia, restlessness & stomach', love: 'Introverted nature; seeks deep spiritual connection', color: 'Light Yellow, White, Grey', day: 'Monday / Thursday', gem: 'Cat’s Eye', friends: [4, 5, 6, 8], enemies: [2, 9] , good: 'Deep research, spiritual clarity, and intuitive accuracy.', moderate: 'Quiet progress in analysis; share thoughts clearly with others.', bad: 'Isolation, skepticism, or restless sleep.'},
  8: { planet: 'Saturn (Shani)', trait: 'Perseverance, justice, karma & slow but lasting success', career: 'Law, real estate, iron/minerals, administration, large industry', health: 'Take care of bones, joints, teeth & chronic issues', love: 'Responsible but serious; patience strengthens bonds', color: 'Dark Blue, Black, Purple', day: 'Saturday', gem: 'Blue Sapphire', friends: [3, 5, 6, 7], enemies: [1, 2, 4, 8] , good: 'Lasting authority, property/industrial gains, and karmic rewards.', moderate: 'Steady, patient effort overcomes initial delays.', bad: 'Heavy workload, delays, or rigid outlook.'},
  9: { planet: 'Mars (Mangal)', trait: 'Courage, energy, humanitarianism & strong willpower', career: 'Defense, police, sports, surgery, real estate, leadership', health: 'Control blood pressure, fever, injuries & anger', love: 'Passionate & protective; avoid ego clashes', color: 'Red, Maroon, Pink', day: 'Tuesday', gem: 'Red Coral', friends: [1, 3, 5, 9], enemies: [2, 4, 7] , good: 'Courageous leadership, humanitarian impact, and decisive wins.', moderate: 'Active drive; channel passion into constructive goals.', bad: 'Anger, impulsiveness, or unnecessary conflicts.'},
};

const MISSING_REMEDY = {
  1: 'Missing 1: Offer water to the Sun and use a wooden pen to boost leadership & self-expression.',
  2: 'Missing 2: Drink water in a silver glass and seek mother’s blessings for peace & relationships.',
  3: 'Missing 3: Use yellow colors and respect elders/teachers to enhance wisdom & creativity.',
  4: 'Missing 4: Wear a wooden/Tulsi bracelet and organize tasks to improve discipline & savings.',
  5: 'Missing 5: Use green colors and care for plants to improve balance & communication.',
  6: 'Missing 6: Use pleasant fragrances and white/pink attire for family harmony & comfort.',
  7: 'Missing 7: Practice regular meditation and feed dogs to strengthen intuition & spirituality.',
  8: 'Missing 8: Help the needy and wear a crystal bracelet to balance karma & patience.',
  9: 'Missing 9: Tie a red thread on the wrist and recite Hanuman Chalisa for courage & fame.',
};

const LOSHU_PLANES = [
  { key: 'mental', nums: [4, 9, 2], name: 'Mental Plane (4-9-2)', desc: 'Sharp memory, intellect & analytical ability.', good: 'Sharp memory, quick analysis, and intellectual edge.', moderate: 'Balanced reasoning; avoid over-analyzing routine choices.', bad: 'Mental fatigue or overthinking if ungrounded.' },
  { key: 'emotional', nums: [3, 5, 7], name: 'Emotional Plane (3-5-7)', desc: 'Deep feelings, spirituality & generosity.', good: 'Deep empathy, spiritual warmth, and artistic grace.', moderate: 'Steady feelings; balance heart and practicality.', bad: 'Emotional sensitivity or moodiness under pressure.' },
  { key: 'practical', nums: [8, 1, 6], name: 'Practical Plane (8-1-6)', desc: 'Practical wisdom, wealth & logical mind.', good: 'Strong financial sense, execution, and material stability.', moderate: 'Dependable work ethic; stay open to creative ideas.', bad: 'Over-caution or stubborn focus on details.' },
  { key: 'thought', nums: [4, 3, 8], name: 'Thought Plane (4-3-8)', desc: 'Structured thinking & foresight.', good: 'Clear foresight, structured planning, and strategic vision.', moderate: 'Good planning; pair ideas with timely action.', bad: 'Over-planning without execution.' },
  { key: 'will', nums: [9, 5, 1], name: 'Will Plane (9-5-1)', desc: 'Strong determination, focus & success.', good: 'Unshakeable determination, focus, and goal achievement.', moderate: 'Steady persistence; pace yourself to avoid burnout.', bad: 'Rigidity or frustration when things move slowly.' },
  { key: 'action', nums: [2, 7, 6], name: 'Action Plane (2-7-6)', desc: 'Quick decisions & execution power.', good: 'Fast execution, adaptability, and practical initiative.', moderate: 'Active momentum; verify details before acting.', bad: 'Hasty decisions without full planning.' },
  { key: 'golden', nums: [4, 5, 6], name: 'Golden Rajyog (4-5-6)', desc: 'Special Rajyog for wealth, fame & happiness!', good: 'Auspicious Golden Rajyog for wealth, fame, and comfort.', moderate: 'Steady prosperity through balanced relationships and skill.', bad: 'Complacency or over-spending if discipline slips.' },
  { key: 'silver', nums: [2, 5, 8], name: 'Silver Rajyog (2-5-8)', desc: 'Special Rajyog for property, land & perseverance!', good: 'Strong Silver Rajyog for property, land, and enduring growth.', moderate: 'Gradual asset building through patience and calm focus.', bad: 'Slow returns requiring sustained patience.' },
];

const CHALDEAN = { a: 1, i: 1, j: 1, q: 1, y: 1, b: 2, k: 2, r: 2, c: 3, g: 3, l: 3, s: 3, d: 4, m: 4, t: 4, e: 5, h: 5, n: 5, x: 5, u: 6, v: 6, w: 6, o: 7, z: 7, f: 8, p: 8 };
const PYTHAGOREAN = { a: 1, j: 1, s: 1, b: 2, k: 2, t: 2, c: 3, l: 3, u: 3, d: 4, m: 4, v: 4, e: 5, n: 5, w: 5, f: 6, o: 6, x: 6, g: 7, p: 7, y: 7, h: 8, q: 8, z: 8, i: 9, r: 9 };

const YEAR_FORECAST = {
  1: 'Year of new beginnings, initiative, promotion & confidence. Best time to start new ventures.',
  2: 'Year of cooperation, patience, relationship growth & emotional stability. Avoid rushing.',
  3: 'Year of creativity, learning, travel, socializing & joy.',
  4: 'Year of hard work, discipline, savings & building strong foundations. Avoid big risks.',
  5: 'Dynamic year of change, new opportunities, travel, business & communication.',
  6: 'Auspicious year for family, love, marriage, home comfort, luxury & financial prosperity.',
  7: 'Year of introspection, research, spirituality & higher learning. Care for health & rest.',
  8: 'Year of karma, major financial transactions, property & authority. Integrity brings big success.',
  9: 'Year of completion, preparing for a new cycle, humanitarian work & reaping rewards.',
};

function computeNumerologyReport({ date, gender, name }) {
  const dateStr = (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? date : new Date().toISOString().slice(0, 10);
  const [yyyy, mm, dd] = dateStr.split('-').map(Number);
  const mulank = reduceNum(dd || 1);
  const allDigits = dateStr.replace(/\D/g, '').split('').map(Number).filter((x) => x > 0);
  const bhagyank = reduceNum(allDigits.reduce((a, b) => a + b, 0));

  const ySum = reduceNum(yyyy || 1990);
  const kuaRaw = gender === 'female' ? reduceNum(ySum + 4) : reduceNum(11 - ySum);
  const kua = kuaRaw === 5 ? (gender === 'female' ? 8 : 2) : kuaRaw;

  const curYear = new Date().getFullYear();
  const personalYear = reduceNum(reduceNum(dd) + reduceNum(mm) + reduceNum(curYear));

  const yearlyForecast = Array.from({ length: 5 }, (_, i) => {
    const yr = curYear + i;
    const py = reduceNum(reduceNum(dd) + reduceNum(mm) + reduceNum(yr));
    return { year: yr, personalYear: py, planet: NUM_DATA[py].planet, prediction: YEAR_FORECAST[py] };
  });

  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  allDigits.forEach((d) => { counts[d] += 1; });
  const loshuCounts = { ...counts };
  loshuCounts[mulank] += 1;
  loshuCounts[bhagyank] += 1;

  const missing = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => loshuCounts[n] === 0);
  const activePlanes = LOSHU_PLANES.filter((pl) => pl.nums.every((x) => loshuCounts[x] > 0));
  const missingRemedies = missing.map((n) => ({ number: n, remedy: MISSING_REMEDY[n] }));

  const M = NUM_DATA[mulank];
  const B = NUM_DATA[bhagyank];
  const PY = NUM_DATA[personalYear];
  const commonLucky = M.friends.filter((n) => B.friends.includes(n));
  const luckyNumbers = commonLucky.length ? commonLucky : M.friends;
  const avoidNumbers = [...new Set([...M.enemies, ...B.enemies])].filter((n) => !luckyNumbers.includes(n));
  const luckyDates = [...new Set(luckyNumbers.flatMap((n) => [n, n + 9, n + 18, n + 27].filter((d) => d <= 31)))].sort((a, b) => a - b);
  const relationCode = M.friends.includes(bhagyank) ? 'friendly' : (M.enemies.includes(bhagyank) ? 'challenging' : 'balanced');
  const relation = relationCode === 'friendly'
    ? 'Very Auspicious Friendly Match'
    : (relationCode === 'challenging' ? 'Challenging (requires patience & effort)' : 'Balanced Match');

  const kuaGroupCode = [1, 3, 4, 9].includes(kua) ? 'east' : 'west';

  // Name Numerology
  const rawName = String(name || '').trim();
  const letters = rawName.toLowerCase().replace(/[^a-z]/g, '').split('');
  let nameReport = null;
  if (letters.length > 0) {
    const mkBreakdown = (arr, tbl) => arr.map((c) => ({ letter: c.toUpperCase(), value: tbl[c] || 0 }));
    const mkFormula = (bd, sum, num) => {
      if (!bd.length) return '';
      const left = bd.map((x) => `${x.letter}(${x.value})`).join(' + ');
      return sum > 9 ? `${left} = ${sum} → ${num}` : `${left} = ${sum}`;
    };

    const chBd = mkBreakdown(letters, CHALDEAN);
    const chSum = chBd.reduce((a, x) => a + x.value, 0);
    const chNum = reduceNum(chSum);

    const pyBd = mkBreakdown(letters, PYTHAGOREAN);
    const pySum = pyBd.reduce((a, x) => a + x.value, 0);
    const pyNum = reduceNum(pySum);

    const vowels = letters.filter((c) => 'aeiou'.includes(c));
    const soulBd = mkBreakdown(vowels, PYTHAGOREAN);
    const soulSum = soulBd.reduce((a, x) => a + x.value, 0);
    const soulNum = reduceNum(soulSum);

    const cons = letters.filter((c) => !'aeiou'.includes(c));
    const persBd = mkBreakdown(cons, PYTHAGOREAN);
    const persSum = persBd.reduce((a, x) => a + x.value, 0);
    const persNum = reduceNum(persSum);

    nameReport = {
      name: rawName,
      chaldean: {
        sum: chSum,
        number: chNum,
        breakdown: chBd,
        formula: mkFormula(chBd, chSum, chNum),
        info: NUM_DATA[chNum] || NUM_DATA[1],
      },
      pythagorean: {
        sum: pySum,
        number: pyNum,
        breakdown: pyBd,
        formula: mkFormula(pyBd, pySum, pyNum),
        info: NUM_DATA[pyNum] || NUM_DATA[1],
      },
      soulNumber: soulNum,
      soulSum,
      soulBreakdown: soulBd,
      soulFormula: mkFormula(soulBd, soulSum, soulNum),
      soulInfo: soulNum ? (NUM_DATA[soulNum] || NUM_DATA[1]) : null,
      personalityNumber: persNum,
      personalitySum: persSum,
      personalityBreakdown: persBd,
      personalityFormula: mkFormula(persBd, persSum, persNum),
      personalityInfo: persNum ? (NUM_DATA[persNum] || NUM_DATA[1]) : null,
      compatibleWithMulank: M.friends.includes(chNum),
    };
  }

  return {
    date: dateStr,
    mulank,
    bhagyank,
    kua,
    kuaGroup: kuaGroupCode === 'east' ? 'East Group' : 'West Group',
    kuaGroupCode,
    personalYear,
    curYear,
    yearlyForecast,
    luckyNumbers,
    avoidNumbers,
    luckyDates,
    relation,
    relationCode,
    vedicGridCounts: counts,
    loshuGridCounts: loshuCounts,
    activePlanes,
    missingRemedies,
    mulankInfo: M,
    bhagyankInfo: B,
    personalYearInfo: PY,
    nameReport,
  };
}


// =====================================================================
//  Business-name / vehicle / phone / property matching
//  Each number is reduced to a single digit and compared with the owner's
//  Root (Mulank), Destiny (Bhagyank) and name numbers using the friend/enemy
//  tables above. Everything returns codes + short English sentences.
// =====================================================================
const MATCH_RATINGS = ['excellent', 'good', 'average', 'poor'];
const RATING_LABEL = {
  excellent: 'Highly Compatible',
  good: 'Compatible',
  average: 'Neutral / Average',
  poor: 'Needs Caution',
};

const REASON_TEXT = {
  same_root: 'Same as your Root number',
  same_destiny: 'Same as your Destiny number',
  friend_root: 'Friendly to your Root number',
  friend_destiny: 'Friendly to your Destiny number',
  friend_name: 'Friendly to your name number',
  enemy_root: 'Conflicts with your Root number',
  enemy_destiny: 'Conflicts with your Destiny number',
  enemy_name: 'Conflicts with your name number',
};

const VERDICT_TEXT = {
  business: {
    excellent: 'This business name vibrates strongly with your destiny: good prospects for growth, reputation and steady profit.',
    good: 'This business name supports you: success is likely with consistent effort.',
    average: 'This business name is neutral for you: results depend mostly on effort, planning and timing.',
    poor: 'This business name does not harmonise with your numbers: expect obstacles or slow growth unless the spelling is adjusted.',
  },
  vehicle: {
    excellent: 'This vehicle number suits you well: smooth journeys, safety and gains are indicated.',
    good: 'This vehicle number is supportive for you.',
    average: 'This vehicle number is neutral for you: drive carefully and keep the vehicle well maintained.',
    poor: 'This vehicle number clashes with your numbers: extra care on the road and regular maintenance are advised.',
  },
  phone: {
    excellent: 'This phone number strongly supports your destiny: good for communication, contacts and opportunities.',
    good: 'This phone number is supportive for you.',
    average: 'This phone number is neutral for you.',
    poor: 'This phone number clashes with your numbers: consider choosing a number whose digits total to a friendly number.',
  },
  property: {
    excellent: 'This property number matches your fortune well: peace, stability and growth of assets are indicated.',
    good: 'This property number is supportive for you.',
    average: 'This property number is neutral for you: peace of mind depends on care, upkeep and good neighbours.',
    poor: 'This property number clashes with your numbers: consider remedies or a different unit number if you have a choice.',
  },
};

const PYTH_LETTER = PYTHAGOREAN;

function relationScore(n, ctx) {
  const { M, B, nameNum, MD, BD, ND } = ctx;
  let score = 0; const reasons = [];
  const add = (v, code) => { score += v; reasons.push(code); };
  if (n === M) add(3, 'same_root');
  if (n === B) add(3, 'same_destiny');
  if (MD.friends.includes(n)) add(2, 'friend_root');
  if (BD.friends.includes(n)) add(2, 'friend_destiny');
  if (ND && ND.friends.includes(n)) add(1, 'friend_name');
  if (MD.enemies.includes(n)) add(-3, 'enemy_root');
  if (BD.enemies.includes(n)) add(-3, 'enemy_destiny');
  if (ND && ND.enemies.includes(n)) add(-1, 'enemy_name');
  const rating = score >= 5 ? 'excellent' : score >= 2 ? 'good' : score >= -1 ? 'average' : 'poor';
  const percent = Math.max(5, Math.min(98, Math.round(50 + score * 7)));
  return { score, percent, rating, ratingLabel: RATING_LABEL[rating], reasons: reasons.map((c) => ({ code: c, text: REASON_TEXT[c] })) };
}

function ownerContext({ date, name }) {
  const dateStr = (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? date : null;
  if (!dateStr) return null;
  const [, mm, dd] = dateStr.split('-').map(Number);
  const mulank = reduceNum(dd || 1);
  const allDigits = dateStr.replace(/\D/g, '').split('').map(Number).filter((x) => x > 0);
  const bhagyank = reduceNum(allDigits.reduce((a, b) => a + b, 0));
  const letters = String(name || '').toLowerCase().replace(/[^a-z]/g, '').split('').filter(Boolean);
  const nameNum = letters.length ? reduceNum(letters.reduce((a, c) => a + (CHALDEAN[c] || 0), 0)) : null;
  return {
    M: mulank, B: bhagyank, nameNum,
    MD: NUM_DATA[mulank], BD: NUM_DATA[bhagyank], ND: nameNum ? NUM_DATA[nameNum] : null,
    mm, dd,
  };
}

function friendlyRoots(ctx) {
  const common = ctx.MD.friends.filter((n) => ctx.BD.friends.includes(n));
  const base = common.length ? common : ctx.MD.friends;
  return [...new Set([ctx.M, ctx.B, ...base])].filter((n) => !ctx.MD.enemies.includes(n) && !ctx.BD.enemies.includes(n)).sort((a, b) => a - b);
}

function evaluateBusinessName(raw, ctx) {
  const letters = String(raw || '').toLowerCase().replace(/[^a-z]/g, '').split('').filter(Boolean);
  if (!letters.length) return null;
  const chSum = letters.reduce((a, c) => a + (CHALDEAN[c] || 0), 0);
  const chRoot = reduceNum(chSum);
  const pySum = letters.reduce((a, c) => a + (PYTHAGOREAN[c] || 0), 0);
  const pyRoot = reduceNum(pySum);
  const rel = relationScore(chRoot, ctx);
  // a supporting Pythagorean vibration adds a little, a conflicting one subtracts a little
  const pyRel = relationScore(pyRoot, ctx);
  const adj = pyRel.score >= 2 ? 1 : (pyRel.score <= -3 ? -1 : 0);
  const score = rel.score + adj;
  const rating = score >= 5 ? 'excellent' : score >= 2 ? 'good' : score >= -1 ? 'average' : 'poor';
  const percent = Math.max(5, Math.min(98, Math.round(50 + score * 7)));
  const lucky = friendlyRoots(ctx);
  const suggestedTotals = [];
  for (let t = Math.max(10, chSum - 6); t <= chSum + 8 && suggestedTotals.length < 5; t++) {
    if (t !== chSum && lucky.includes(reduceNum(t))) suggestedTotals.push(t);
  }
  return {
    kind: 'business',
    input: String(raw).trim(),
    chaldean: { sum: chSum, root: chRoot, info: NUM_DATA[chRoot] },
    pythagorean: { sum: pySum, root: pyRoot },
    relation: { ...rel, score, percent, rating, ratingLabel: RATING_LABEL[rating] },
    verdict: VERDICT_TEXT.business[rating],
    suitedBusiness: NUM_DATA[chRoot].career,
    luckyRoots: lucky,
    suggestedTotals: rating === 'excellent' ? [] : suggestedTotals,
  };
}

function evaluateNumberItem(kind, raw, ctx) {
  const str = String(raw || '').trim();
  const digits = str.replace(/\D/g, '').split('').map(Number);
  // property: letters count only when attached to the number (12B, B-4); words like "Flat" / "Plot" are ignored
  const extraLetters = kind === 'property'
    ? str.toLowerCase().split(/[^a-z0-9]+/).filter((tok) => tok && (/\d/.test(tok) || tok.length <= 2)).join('').replace(/[^a-z]/g, '').split('').filter(Boolean)
    : [];
  if (!digits.length && !extraLetters.length) return null;
  const digitSum = digits.reduce((a, b) => a + b, 0);
  const letterSum = extraLetters.reduce((a, c) => a + (PYTH_LETTER[c] || 0), 0);
  const total = digitSum + letterSum;
  const root = reduceNum(total);
  if (root === 0) return null;
  const rel = relationScore(root, ctx);
  const counts = {};
  digits.forEach((d) => { counts[d] = (counts[d] || 0) + 1; });
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  const hostile = digits.filter((d) => d && (ctx.MD.enemies.includes(d) || ctx.BD.enemies.includes(d))).length;
  const nonZero = digits.filter(Boolean).length || 1;
  const lucky = friendlyRoots(ctx);
  return {
    kind,
    input: str,
    digitCount: digits.length,
    total,
    root,
    info: { planet: NUM_DATA[root].planet, trait: NUM_DATA[root].trait },
    lastDigit: digits.length ? digits[digits.length - 1] : null,
    dominantDigit: dominant ? { digit: Number(dominant[0]), times: dominant[1] } : null,
    hostileDigitShare: Math.round((hostile / nonZero) * 100),
    relation: rel,
    verdict: VERDICT_TEXT[kind][rel.rating],
    luckyRoots: lucky,
  };
}

function splitList(v) {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  return String(v || '').split(/[\n;,]+/).map((x) => x.trim()).filter(Boolean);
}

function computeNumerologyMatch({ date, gender, name, businessNames, vehicles, phones, properties }) {
  const ctx = ownerContext({ date, name });
  if (!ctx) return { error: 'Please provide a valid birth date (YYYY-MM-DD) for the owner.' };
  const business = splitList(businessNames).slice(0, 5).map((b) => evaluateBusinessName(b, ctx)).filter(Boolean);
  const items = [
    ...splitList(vehicles).slice(0, 8).map((v) => evaluateNumberItem('vehicle', v, ctx)),
    ...splitList(phones).slice(0, 8).map((v) => evaluateNumberItem('phone', v, ctx)),
    ...splitList(properties).slice(0, 8).map((v) => evaluateNumberItem('property', v, ctx)),
  ].filter(Boolean);
  const lucky = friendlyRoots(ctx);
  return {
    owner: {
      name: String(name || '').trim(),
      mulank: ctx.M, bhagyank: ctx.B, nameNumber: ctx.nameNum,
      mulankPlanet: ctx.MD.planet, bhagyankPlanet: ctx.BD.planet,
      luckyRoots: lucky,
      avoidRoots: [...new Set([...ctx.MD.enemies, ...ctx.BD.enemies])].filter((n) => !lucky.includes(n)).sort((a, b) => a - b),
    },
    business,
    items,
    note: 'Numerology is a traditional belief system and not a scientific guarantee. A business succeeds mainly through planning, capital, skill and effort; use these numbers only as a gentle guide.',
  };
}

module.exports = { computeNumerologyReport, computeNumerologyMatch, NUM_DATA, MISSING_REMEDY, LOSHU_PLANES, YEAR_FORECAST };
