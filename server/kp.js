// =====================================================================
//  kp.js — Krishnamurti Paddhati (KP): Cusps, Sub-Lords, Significators,
//  Timing Windows, Ruling Planets & Horary (Numbers 1-249)
// =====================================================================
const moment = require('moment-timezone');
const K = require('./constants');
const F = require('./functions');
const { bn: BN_LOCALE, hi: HI_LOCALE } = require('./locales');
const BN_KW = BN_LOCALE.keywords;
const HI_KW = HI_LOCALE.keywords;

const { swe, C, FLAGS, YEAR_MS, DASHA, RASHI_LORD, NAKSHATRAS, HOUSE_THEME, PLANET_NATURE, KP, KP_TOPICS, DEATH_KW } = K;
const { norm, ord, kids, antarNode, chainAt, dashaTimeline, fmtDate, fmtISO, fmtDT, formatPos } = F;

const PLANET_ORDER = ['Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];
const KP_PLANETS = [['Surya', C.SE_SUN], ['Chandra', C.SE_MOON], ['Mangal', C.SE_MARS], ['Budha', C.SE_MERCURY], ['Guru', C.SE_JUPITER], ['Shukra', C.SE_VENUS], ['Shani', C.SE_SATURN]];
const SPAN = 360 / 27;
const LORDS = DASHA.map((d) => d[0]);
const YEARS = DASHA.map((d) => d[1]);
const DAY = 86400000;
const RP_ASC_ROLES = ['Ascendant Sub-Lord', 'Ascendant Star-Lord', 'Ascendant Sign-Lord'];

// ---------------------------------------------------------------------
//  1. Settings & Ayanamsa
// ---------------------------------------------------------------------
const ayanOpt = (key) => KP.ayanamsaOptions.find((o) => o.key === key) || KP.ayanamsaOptions[0];

// swe ayanamsa is global; always restore Lahiri after KP calculations (rest of app assumes Lahiri)
function withSid(key, fn) {
  swe.set_sid_mode(ayanOpt(key).id, 0, 0);
  try { return fn(); } finally { swe.set_sid_mode(C.SE_SIDM_LAHIRI, 0, 0); }
}

function kpSettings(src) {
  const ayanamsa = KP.ayanamsaOptions.some((o) => o.key === src.ayanamsa) ? src.ayanamsa : KP.defaultAyanamsa;
  const node = src.node === 'true' || src.node === 'mean' ? src.node : KP.defaultNode;
  return { ayanamsa, node };
}

const jdFromMs = (ms) => ms / DAY + 2440587.5;
const jdToMs = (jd) => (jd - 2440587.5) * DAY;

// ---------------------------------------------------------------------
//  2. Star, Sub & Sub-Sub Lords
// ---------------------------------------------------------------------
// Integer arc-seconds prevent boundary drift: Nakshatra = 48000", Sub = 400" * Vimshottari years
function lordsAt(lonDeg) {
  const lon = norm(lonDeg);
  const sec = Math.floor(lon * 3600 + 1e-7);
  const nIdx = Math.min(26, Math.floor(sec / 48000));
  const rem = sec - nIdx * 48000;
  const start = nIdx % 9;

  let acc = 0, subIdx = (start + 8) % 9, subStart = 0, subLen = 400 * YEARS[subIdx];
  for (let j = 0; j < 9; j++) {
    const idx = (start + j) % 9;
    const len = 400 * YEARS[idx];
    if (rem < acc + len) { subIdx = idx; subStart = acc; subLen = len; break; }
    acc += len;
  }
  const rem2 = rem - subStart;
  let acc2 = 0, subSubIdx = subIdx;
  for (let j = 0; j < 9; j++) {
    const idx = (subIdx + j) % 9;
    const len = (subLen * YEARS[idx]) / 120;
    if (rem2 < acc2 + len) { subSubIdx = idx; break; }
    acc2 += len;
  }
  const signIdx = Math.floor(lon / 30);
  return {
    signIdx, signLord: RASHI_LORD[signIdx],
    nIdx, nakshatra: NAKSHATRAS[nIdx], pada: Math.floor(((rem / 48000) * 4)) + 1,
    starLord: LORDS[start], subLord: LORDS[subIdx], subSubLord: LORDS[subSubIdx],
  };
}

// 1-249 Sub-Division Table (6 subs split across sign boundaries: 243 + 6 = 249)
function buildSubTable() {
  const rows = [];
  let no = 0;
  for (let n = 0; n < 27; n++) {
    let pos = n * 48000;
    for (let j = 0; j < 9; j++) {
      const idx = ((n % 9) + j) % 9;
      const len = 400 * YEARS[idx];
      const segStart = pos, segEnd = pos + len;
      const cut = (Math.floor(segStart / 108000) + 1) * 108000;
      const pieces = cut > segStart && cut < segEnd ? [[segStart, cut], [cut, segEnd]] : [[segStart, segEnd]];
      for (const [a, b] of pieces) {
        rows.push({
          no: ++no, startSec: a, endSec: b, signIdx: Math.floor(a / 108000),
          nakshatra: NAKSHATRAS[n], starLord: LORDS[n % 9], subLord: LORDS[idx],
        });
      }
      pos = segEnd;
    }
  }
  return rows;
}
const SUB_TABLE = buildSubTable();

const dms = (sec) => { const s = Math.round(sec); return `${Math.floor(s / 3600)}° ${Math.floor((s % 3600) / 60)}′ ${s % 60}″`; };
const subTablePublic = () => SUB_TABLE.map((r) => ({
  no: r.no, signIdx: r.signIdx, from: dms(r.startSec % 108000), to: dms(r.endSec - Math.floor(r.startSec / 108000) * 108000),
  nakshatra: r.nakshatra, starLord: r.starLord, subLord: r.subLord,
}));

// ---------------------------------------------------------------------
//  3. Cusps & Planets (KP Chart)
// ---------------------------------------------------------------------
function houseOfLon(lon, cusps) {
  for (let h = 0; h < 12; h++) {
    const a = cusps[h], b = cusps[(h + 1) % 12];
    const span = ((b - a) + 360) % 360;
    if (((lon - a) + 360) % 360 < span) return h + 1;
  }
  return 12;
}

function planetsAt(jd, cuspLons, st) {
  const planets = {};
  const add = (name, lon, speed) => {
    const L = lordsAt(lon);
    planets[name] = { name, lon: norm(lon), speed, retro: speed < 0, house: houseOfLon(norm(lon), cuspLons), ...L };
  };
  for (const [name, id] of KP_PLANETS) {
    const r = swe.calc_ut(jd, id, FLAGS);
    if (r.error) throw new Error(r.error);
    add(name, r.data[0], r.data[3]);
  }
  const rn = swe.calc_ut(jd, st.node === 'true' ? C.SE_TRUE_NODE : C.SE_MEAN_NODE, FLAGS);
  add('Rahu', rn.data[0], rn.data[3]);
  add('Ketu', rn.data[0] + 180, rn.data[3]);
  planets.Rahu.retro = true; planets.Ketu.retro = true;
  return planets;
}

function assembleChart(jd, cuspLons, ascLon, mcLon, st, houseSystem, ayan) {
  const cusps = cuspLons.map((lon, i) => ({ house: i + 1, lon, ...lordsAt(lon) }));
  return { jd, ayan, houseSystem, ascendant: norm(ascLon), mc: norm(mcLon), cusps, cuspLons, planets: planetsAt(jd, cuspLons, st) };
}

// Complete KP chart for birth/horary moment (Placidus cusps, KP ayanamsa)
function computeKPChart(jd, lat, lng, st) {
  return withSid(st.ayanamsa, () => {
    const ayan = swe.get_ayanamsa_ut(jd);
    const h = swe.houses_ex(jd, C.SEFLG_SIDEREAL, lat, lng, 'P');
    const fallback = h.flag < 0; // At extreme latitudes, swe automatically falls back to Porphyry
    return assembleChart(jd, h.data.houses.map(norm), h.data.points[0], h.data.points[1], st,
      fallback ? 'Porphyry (Placidus not possible at extreme latitude)' : 'Placidus', ayan);
  });
}

// ---------------------------------------------------------------------
//  4. Horary: Number -> Ascendant -> Cusps
// ---------------------------------------------------------------------
function armcFromAsc(ascTropDeg, latDeg, epsDeg) {
  const rad = Math.PI / 180;
  const lam = ascTropDeg * rad, e = epsDeg * rad, phi = latDeg * rad;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(e), Math.cos(lam));
  const dec = Math.asin(Math.sin(e) * Math.sin(lam));
  const H0 = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec))));
  return (((ra - H0) / rad) + 720) % 360;
}

function computeHoraryChart(number, jd, lat, lng, st) {
  const sub = SUB_TABLE[number - 1];
  const target = norm(sub.startSec / 3600 + 1e-6); // Start of the sub-division is taken as the Ascendant
  return withSid(st.ayanamsa, () => {
    const ayan = swe.get_ayanamsa_ut(jd);
    const eps = swe.calc_ut(jd, C.SE_ECL_NUT, 0).data[0];
    const armc = armcFromAsc(norm(target + ayan), lat, eps);
    const h = swe.houses_armc(armc, lat, eps, 'P');
    const fallback = h.flag < 0;
    const cuspLons = h.data.houses.map((x) => norm(x - ayan));
    const chart = assembleChart(jd, cuspLons, target, norm(h.data.points[1] - ayan), st,
      fallback ? 'Porphyry (Placidus not possible at extreme latitude)' : 'Placidus', ayan);
    chart.horary = { number, signIdx: sub.signIdx, nakshatra: sub.nakshatra, starLord: sub.starLord, subLord: sub.subLord,
      from: dms(sub.startSec % 108000), to: dms(sub.endSec - Math.floor(sub.startSec / 108000) * 108000) };
    return chart;
  });
}

// ---------------------------------------------------------------------
//  5. Significators (4 Levels + Rahu-Ketu Agents)
// ---------------------------------------------------------------------
function kpSignificators(chart) {
  const owns = {}, occ = {};
  PLANET_ORDER.forEach((p) => { owns[p] = []; });
  for (let h = 1; h <= 12; h++) occ[h] = [];
  chart.cusps.forEach((c) => owns[c.signLord].push(c.house));
  PLANET_ORDER.forEach((p) => occ[chart.planets[p].house].push(p));

  const byPlanet = {};
  for (const P of PLANET_ORDER) {
    const pl = chart.planets[P];
    const lv = {
      1: [chart.planets[pl.starLord].house],
      2: [pl.house],
      3: owns[pl.starLord].slice(),
      4: owns[P].slice(),
      5: [],
    };
    if (P === 'Rahu' || P === 'Ketu') {
      // Rahu and Ketu act as agents of their sign lord and conjunct planets
      const agents = [pl.signLord, ...PLANET_ORDER.filter((q) => q !== P && chart.planets[q].signIdx === pl.signIdx && q !== 'Rahu' && q !== 'Ketu')];
      for (const a of agents) lv[5].push(chart.planets[a].house, ...owns[a]);
    }
    const best = new Map();
    for (const level of [1, 2, 3, 4, 5]) for (const h of lv[level]) if (!best.has(h)) best.set(h, level);
    for (const level of [1, 2, 3, 4, 5]) lv[level] = [...new Set(lv[level])].sort((a, b) => a - b);
    byPlanet[P] = {
      levels: lv,
      houses: [...best.entries()].map(([house, level]) => ({ house, level })).sort((a, b) => a.level - b.level || a.house - b.house),
    };
  }

  const byHouse = [];
  for (let h = 1; h <= 12; h++) {
    const A = PLANET_ORDER.filter((p) => byPlanet[p].levels[1].includes(h));
    const B = occ[h].slice();
    const Cc = PLANET_ORDER.filter((p) => byPlanet[p].levels[3].includes(h));
    const D = PLANET_ORDER.filter((p) => owns[p].includes(h));
    const shown = new Set([...A, ...B, ...Cc, ...D]);
    const agents = PLANET_ORDER.filter((p) => byPlanet[p].levels[5].includes(h) && !shown.has(p));
    byHouse.push({ house: h, A, B, C: Cc, D, agents });
  }
  return { byPlanet, byHouse, owns };
}

// ---------------------------------------------------------------------
//  6. Topic-Based Judgment: Promise
// ---------------------------------------------------------------------
function planetTopic(sig, planet, view) {
  let sf = 0, sd = 0;
  const f = [], d = [];
  for (const { house, level } of sig.byPlanet[planet].houses) {
    const w = KP.weights[level];
    if (view.good.includes(house)) { sf += w; f.push(house); }
    if (view.bad.includes(house)) { sd += w; d.push(house); }
  }
  return { sf, sd, f, d, qualifies: f.length >= 1 && sf > sd };
}

const nums = (a) => a.join(', ');

function kpPromise(key, chart, sig) {
  const topic = KP_TOPICS[key];
  const cusp = chart.cusps[topic.cusp - 1];
  const csl = cusp.subLord;
  const t = planetTopic(sig, csl, topic);
  const star = chart.planets[csl].starLord;

  let code, verdict;
  if (t.f.length >= 2 && t.sf - t.sd >= 3) { code = 'strong'; verdict = 'Yes (Strong Possibility)'; }
  else if (t.f.length >= 1 && t.sf > t.sd) { code = 'yes'; verdict = 'Yes (Possible)'; }
  else if (t.f.length >= 1) { code = 'mixed'; verdict = 'Mixed (with obstacles or delay)'; }
  else { code = 'no'; verdict = 'Weak Indicator'; }
  if (topic.dual) {
    // Health: favorable = wellness, unfavorable = extra care
    verdict = code === 'strong' || code === 'yes' ? 'Good Health Indicator' : code === 'mixed' ? 'Mixed: Care Needed' : 'Extra Care Needed';
  }

  const reasons = [
    `${ord(topic.cusp)} cusp Sub-Lord is ${csl} (in star of ${star}).`,
    `Houses signified by ${csl}: ${nums(sig.byPlanet[csl].houses.map((x) => x.house)) || '—'}.`,
    t.f.length ? `Matches favorable houses (${nums(topic.good)}): ${nums(t.f)}.` : `Does not signify any favorable houses (${nums(topic.good)}).`,
    t.d.length ? `Also signifies unfavorable houses (${nums(topic.bad)}): ${nums(t.d)}.` : `Does not signify unfavorable houses (${nums(topic.bad)}).`,
    topic.rule + '.',
  ];
  return { topic: key, label: topic.label, cusp: topic.cusp, csl, cslStar: star, cslSign: cusp.signLord,
    signifies: sig.byPlanet[csl].houses.map((x) => x.house), favourable: t.f, denial: t.d, score: { favourable: t.sf, denial: t.sd }, code, verdict, reasons };
}

// Which topics each planet supports (shown as tags next to Dasha lords)
function planetTags(sig) {
  const tags = {};
  for (const p of PLANET_ORDER) tags[p] = Object.keys(KP_TOPICS).filter((k) => planetTopic(sig, p, KP_TOPICS[k]).qualifies);
  return tags;
}

function planetTopicDetails(sig) {
  const out = {};
  for (const p of PLANET_ORDER) {
    const good = [], mixed = [], bad = [];
    for (const [k, view] of Object.entries(KP_TOPICS)) {
      const t = planetTopic(sig, p, view);
      if (!t.f.length && !t.d.length) continue;
      const item = { topic: k, label: view.label, fav: t.f, bad: t.d, sf: t.sf, sd: t.sd };
      if (t.f.length >= 1 && t.sf > t.sd) good.push(item);
      else if (t.f.length >= 1 && t.d.length >= 1) mixed.push(item);
      else if (t.d.length >= 1) bad.push(item);
    }
    out[p] = { good, mixed, bad };
  }
  return out;
}

// ---------------------------------------------------------------------
//  7. Ruling Planets
// ---------------------------------------------------------------------
function dayLordAt(atMs, lat, lng, tz) {
  const local = moment.tz(atMs, tz);
  let d = local.day();
  try {
    const rs = swe.rise_trans(jdFromMs(local.clone().startOf('day').valueOf()), C.SE_SUN, '', C.SEFLG_MOSEPH, C.SE_CALC_RISE, [lng, lat, 0], 1013.25, 15);
    if (rs && rs.flag >= 0 && rs.data && atMs < jdToMs(rs.data)) d = (d + 6) % 7; // Before sunrise belongs to previous Vedic day
  } catch (e) { /* Fallback to standard weekday if sunrise calculation fails */ }
  return KP.dayLords[d];
}

function rulingPlanets(atMs, lat, lng, tz, st) {
  return withSid(st.ayanamsa, () => {
    const jd = jdFromMs(atMs);
    const h = swe.houses_ex(jd, C.SEFLG_SIDEREAL, lat, lng, 'P');
    const asc = lordsAt(h.data.points[0]);
    const moonLon = swe.calc_ut(jd, C.SE_MOON, FLAGS).data[0];
    const moon = lordsAt(moonLon);
    const day = dayLordAt(atMs, lat, lng, tz);
    const roles = [
      [RP_ASC_ROLES[0], asc.subLord], [RP_ASC_ROLES[1], asc.starLord], [RP_ASC_ROLES[2], asc.signLord],
      ['Moon Sub-Lord', moon.subLord], ['Moon Star-Lord', moon.starLord], ['Moon Sign-Lord', moon.signLord],
      ['Day Lord', day],
    ];
    const map = new Map();
    roles.forEach(([role, planet], order) => {
      if (!map.has(planet)) map.set(planet, { planet, count: 0, roles: [], order });
      const e = map.get(planet); e.count++; e.roles.push(role);
    });
    const list = [...map.values()].sort((a, b) => b.count - a.count || a.order - b.order).map(({ order, ...r }) => r);
    return { at: fmtDT(atMs), roles: roles.map(([role, planet]) => ({ role, planet })), list, planets: list.map((x) => x.planet),
      note: 'Ruling Planets are derived from the Ascendant, Moon, and weekday lord at the moment of judgment. When Dasha lords appear in Ruling Planets and signify the topic, results are strongest.' };
  });
}

// ---------------------------------------------------------------------
//  8. Timing Windows: Dasha-Antar-Pratyantar + Jupiter-Saturn Transits
// ---------------------------------------------------------------------
const trCache = new Map();
function transitLordsAt(ms, st) {
  const key = `${st.ayanamsa}|${Math.floor(ms / (10 * DAY))}`;
  if (trCache.has(key)) return trCache.get(key);
  const jd = jdFromMs(ms);
  const out = {};
  for (const [n, id] of [['Guru', C.SE_JUPITER], ['Shani', C.SE_SATURN]]) out[n] = lordsAt(norm(swe.calc_ut(jd, id, FLAGS).data[0]));
  if (trCache.size > 20000) trCache.clear();
  trCache.set(key, out);
  return out;
}

// view: { good, bad } (swapped for health caution windows)
function kpWindows(chart, sig, view, ctx, st, rp) {
  const { timeline, nowMs, fromMs, toMs } = ctx;
  const Q = {};
  PLANET_ORDER.forEach((p) => { Q[p] = planetTopic(sig, p, view); });
  const lordText = (p) => `${p}${Q[p].f.length ? ` (H ${nums(Q[p].f)})` : ''}`;

  const raw = [];
  for (const per of timeline.periods) {
    if (per.end <= fromMs || per.start >= toMs) continue;
    if (!Q[per.antar].qualifies) continue;
    const mahaOk = Q[per.maha].qualifies, mahaPartial = Q[per.maha].f.length >= 1;
    for (const pr of kids(antarNode(per))) {
      if (pr.end <= fromMs || pr.start >= toMs || !Q[pr.lord].qualifies) continue;
      const strong = mahaOk;
      if (!strong && !mahaPartial) continue;
      const start = Math.max(pr.start, fromMs), end = Math.min(pr.end, toMs);
      const mid = (start + end) / 2;
      const tl = transitLordsAt(mid, st);
      const gu = Q[tl.Guru.starLord].qualifies, sa = Q[tl.Shani.starLord].qualifies;
      const score = (strong ? 3 : 2) + (gu ? 1 : 0) + (sa ? 1 : 0);
      if (score < 3) continue;
      raw.push({ per, pr, start, end, score, gu, sa, tl });
    }
  }

  // Merge contiguous Pratyantar periods within the same Maha-Antardasha into one window
  const wins = [];
  for (const r of raw) {
    const last = wins[wins.length - 1];
    if (last && last.per === r.per && r.start - last.end <= DAY) { last.end = r.end; last.score = Math.max(last.score, r.score); last.parts.push(r); }
    else wins.push({ per: r.per, start: r.start, end: r.end, score: r.score, parts: [r] });
  }

  const out = wins.map((w) => {
    const strengthCode = w.score >= 5 ? 'strong' : w.score === 4 ? 'moderate_good' : 'moderate';
    const strength = strengthCode === 'strong' ? 'Strong' : strengthCode === 'moderate_good' ? 'Good' : 'Moderate';
    const lords = new Set([w.per.maha, w.per.antar, ...w.parts.map((x) => x.pr.lord)]);
    const rpHits = rp ? [...lords].filter((l) => rp.planets.includes(l)) : [];
    const fine = [];
    for (const part of w.parts) {
      for (const k of kids(part.pr)) {
        if (k.end > part.start && k.start < part.end && Q[k.lord].qualifies && fine.length < 4) {
          fine.push({ path: `${w.per.antar}›${part.pr.lord}›${k.lord}`, lord: k.lord, from: fmtDT(Math.max(k.start, part.start)), to: fmtDT(Math.min(k.end, part.end)) });
        }
      }
    }
    const best = w.parts.reduce((a, b) => (b.score > a.score ? b : a), w.parts[0]);
    return {
      from: fmtDate(w.start), to: fmtDate(w.end), fromISO: fmtISO(w.start), toISO: fmtISO(w.end),
      days: Math.max(1, Math.round((w.end - w.start) / DAY)),
      strength, strengthCode, score: w.score, dasha: `${w.per.maha}-${w.per.antar}`,
      pratyantars: w.parts.map((x) => ({ lord: x.pr.lord, from: fmtDate(x.start), to: fmtDate(x.end) })),
      why: `${lordText(w.per.maha)} Mahadasha · ${lordText(w.per.antar)} Antardasha · Pratyantar ${[...new Set(w.parts.map((x) => lordText(x.pr.lord)))].join(', ')}`,
      transit: {
        guru: { confirmed: best.gu, starLord: best.tl.Guru.starLord }, shani: { confirmed: best.sa, starLord: best.tl.Shani.starLord },
      },
      rpHits, fine, startMs: w.start, endMs: w.end,
    };
  });

  const strip = ({ startMs, endMs, ...rest }) => rest;
  const past = out.filter((w) => w.endMs < nowMs).sort((a, b) => b.score - a.score || b.days - a.days).slice(0, 3)
    .sort((a, b) => a.startMs - b.startMs).map((w) => ({ ...strip(w), status: 'Past', statusCode: 'past' }));
  const future = out.filter((w) => w.endMs >= nowMs).slice(0, 6).map((w) => {
    const isOngoing = w.startMs <= nowMs;
    return {
      ...strip(w),
      ongoing: isOngoing,
      status: isOngoing ? 'Ongoing' : 'Future',
      statusCode: isOngoing ? 'ongoing' : 'future',
    };
  });
  return { past, future };
}

// Verify whether an actual event date matches the running Dasha
function kpVerify(chart, sig, view, timeline, ms) {
  const chain = chainAt(timeline, ms, 2);
  if (!chain) return null;
  const q = (p) => planetTopic(sig, p, view);
  const m = q(chain.maha).qualifies, a = q(chain.antar).qualifies, pr = chain.pratyantar ? q(chain.pratyantar.lord).qualifies : false;
  return {
    date: fmtDate(ms),
    dashaThen: `${chain.maha}-${chain.antar}${chain.pratyantar ? '-' + chain.pratyantar.lord : ''}`,
    mahaOk: m, antarOk: a, pratyantarOk: pr,
    verdict: a && (m || pr) ? 'Dasha matches completely' : a || m ? 'Partial match' : 'Does not match: birth time may have a slight error or event occurred due to other factors',
  };
}

// ---------------------------------------------------------------------
//  9. Detailed Topic Answer
// ---------------------------------------------------------------------
function topicIndications(key, chart, sig, promise) {
  const lines = [];
  const csl = chart.planets[promise.csl];
  if (key === 'marriage') lines.push(`7th cusp Sub-Lord ${promise.csl} (${PLANET_NATURE[promise.csl]}): may reflect in your life partner's nature.`);
  if (key === 'career') {
    const hs = promise.signifies;
    const svc = hs.includes(6), biz = hs.includes(7);
    const sig6 = PLANET_ORDER.filter((p) => (sig.byPlanet[p]?.houses || []).some((x) => x.house === 6)).length;
    const sig7 = PLANET_ORDER.filter((p) => (sig.byPlanet[p]?.houses || []).some((x) => x.house === 7)).length;
    if (svc && !biz) {
      lines.push('Job vs Business Verdict: Salaried Job / Service is strongly favored over Business.');
      lines.push(`Why: 10th cusp Sub-Lord ${promise.csl} signifies house 6 (service/employment) without house 7 (business), and ${sig6} planets activate the 6th house.`);
    } else if (biz && !svc) {
      lines.push('Job vs Business Verdict: Business / Independent Venture is strongly favored over regular Job.');
      lines.push(`Why: 10th cusp Sub-Lord ${promise.csl} signifies house 7 (trade/business) without house 6 (service), and ${sig7} planets activate the 7th house.`);
    } else if (svc && biz) {
      const winner = sig7 > sig6 ? 'Business / Consulting alongside Job' : 'Salaried Job with scope for independent growth';
      lines.push(`Job vs Business Verdict: Both Job and Business are supported (${winner}).`);
      lines.push(`Why: 10th cusp Sub-Lord ${promise.csl} links both 6th (service) and 7th (business) houses (${sig6} planets signify H6 vs ${sig7} planets signify H7).`);
    } else {
      const winner = sig6 >= sig7 ? 'Job / Service' : 'Business / Self-Employment';
      lines.push(`Job vs Business Verdict: Mild inclination toward ${winner}.`);
      lines.push(`Why: 10th cusp Sub-Lord ${promise.csl} signifies [${nums(hs)}]; overall chart shows ${sig6} planets for H6 (job) vs ${sig7} for H7 (business).`);
    }
    if (promise.csl === 'Surya' || promise.cslStar === 'Surya') lines.push('Sub-Lord or its Star-Lord is Sun: suggests government or institutional roles (not guaranteed).');
  }
  if (key === 'education') {
    const STREAM_BY_PLANET = {
      Budha: 'Commerce, Accounting, Finance, IT, Data Science & Communication',
      Guru: 'Law, Teaching, Management, Economics, Banking & Philosophy',
      Mangal: 'Engineering, Technology, Medicine/Surgery, Defense & Technical Sciences',
      Shukra: 'Arts, Design, Architecture, Media, Literature & Hospitality',
      Surya: 'Administration, Political Science, Medicine & Leadership Studies',
      Chandra: 'Psychology, Biology, Nursing, Hospitality & Social Sciences',
      Shani: 'Civil/Mechanical Engineering, Law, Geology, History & Research',
      Rahu: 'Computer Science, AI, Electronics, Aviation & Foreign Languages',
      Ketu: 'Pure Sciences, Research, Medicine, Mathematics & Spiritual/Occult Studies',
    };
    const p1 = promise.csl;
    const p2 = promise.cslStar;
    const s1 = STREAM_BY_PLANET[p1] || 'General Academic & Analytical Studies';
    const s2 = p2 !== p1 && STREAM_BY_PLANET[p2] ? ` & ${STREAM_BY_PLANET[p2]}` : '';
    lines.push(`Recommended Study Streams: ${s1}${s2}.`);
    lines.push(`Why: 4th cusp Sub-Lord ${p1} (in ${p2} star) governs your academic direction and signifies houses [${nums(promise.signifies)}].`);
  }
  if (key === 'children') lines.push('Exact number of children cannot be reliably determined even in KP, so no count is stated.');
  if (key === 'health') lines.push('This reflects wellness and care tendencies only. No medical diagnosis or recovery date is predicted; consult a doctor when unwell.');
  if (key === 'foreign') lines.push('Foreign travel also depends on visa rules and job market conditions.');
  lines.push(`Position of ${promise.csl}: ${ord(csl.house)} house, in ${csl.starLord} star, Sub-Lord ${csl.subLord}.`);
  return lines;
}

function computeNearTermTiming(chart, sig, topic, ctx, st, rp) {
  const nowMs = ctx.nowMs;
  const view = topic.dual ? { good: topic.good, bad: topic.bad } : topic;
  const Q = {};
  PLANET_ORDER.forEach((p) => { Q[p] = planetTopic(sig, p, view); });

  const scanEnd = nowMs + 365 * DAY;
  const allSookshmas = [];
  for (const per of ctx.timeline.periods) {
    if (per.end <= nowMs || per.start >= scanEnd) continue;
    for (const pr of kids(antarNode(per))) {
      if (pr.end <= nowMs || pr.start >= scanEnd) continue;
      for (const sk of kids(pr)) {
        if (sk.end <= nowMs || sk.start >= scanEnd) continue;
        const s = Math.max(sk.start, nowMs);
        const e = Math.min(sk.end, scanEnd);
        const qSk = Q[sk.lord];
        const qPr = Q[pr.lord];
        const qAn = Q[per.antar];
        const score = (qSk.qualifies ? 2 : 0) + (qPr.qualifies ? 1 : 0) + (qAn.qualifies ? 1 : 0);
        allSookshmas.push({
          startMs: s,
          endMs: e,
          from: fmtDT(s),
          to: fmtDT(e),
          days: Math.max(1, Math.round((e - s) / DAY)),
          path: `${per.maha}›${per.antar}›${pr.lord}›${sk.lord}`,
          shortPath: `${per.antar}›${pr.lord}›${sk.lord}`,
          lord: sk.lord,
          qualifies: qSk.qualifies,
          favorableHouses: qSk.f || [],
          badHouses: qSk.d || [],
          score,
          ongoing: sk.start <= nowMs && sk.end >= nowMs,
        });
      }
    }
  }

  const nearest = allSookshmas.find((x) => x.score >= 2) || allSookshmas.find((x) => x.qualifies) || null;
  const stripTimes = ({ startMs, endMs, ...rest }) => rest;

  const buildHorizon = (days, label) => {
    const hEnd = nowMs + days * DAY;
    const items = allSookshmas.filter((x) => x.startMs < hEnd && x.endMs > nowMs);
    const goodItems = items.filter((x) => x.qualifies);
    const badItems = items.filter((x) => !x.qualifies && x.badHouses.length > 0);
    const bestScore = items.reduce((mx, x) => Math.max(mx, x.score), 0);

    let ratingCode = 'moderate';
    let verdict = 'Moderate / Mixed';
    if (goodItems.length > 0 && (bestScore >= 3 || goodItems.length >= Math.ceil(items.length / 2))) {
      ratingCode = 'good';
      verdict = 'Favorable';
    } else if (goodItems.length === 0 && badItems.length > 0) {
      ratingCode = 'bad';
      verdict = 'Challenging / Wait';
    }

    const summary =
      ratingCode === 'good'
        ? `${goodItems.length} favorable sub-periods (Sookshma) activate supporting houses within the next ${days} days.`
        : ratingCode === 'moderate'
        ? `${goodItems.length} supportive sub-periods appear alongside neutral/mixed phases over the next ${days} days.`
        : `Current sub-periods in the next ${days} days lack strong favorable house activation; patience advised.`;

    return {
      days,
      label,
      ratingCode,
      verdict,
      summary,
      goodCount: goodItems.length,
      totalCount: items.length,
      periods: items.slice(0, 8).map(stripTimes),
    };
  };

  const allPratyantars = [];
  for (const per of ctx.timeline.periods) {
    if (per.end <= nowMs || per.start >= scanEnd) continue;
    for (const pr of kids(antarNode(per))) {
      if (pr.end <= nowMs || pr.start >= scanEnd) continue;
      const s = Math.max(pr.start, nowMs);
      const e = Math.min(pr.end, scanEnd);
      const qPr = Q[pr.lord];
      const qAn = Q[per.antar];
      allPratyantars.push({
        startMs: s,
        endMs: e,
        from: fmtDate(s),
        to: fmtDate(e),
        days: Math.max(1, Math.round((e - s) / DAY)),
        shortPath: `${per.maha}›${per.antar}›${pr.lord}`,
        lord: pr.lord,
        qualifies: qPr.qualifies || (qAn.qualifies && qPr.f.length >= 1),
        favorableHouses: qPr.f || [],
        badHouses: qPr.d || [],
        score: (qPr.qualifies ? 2 : 0) + (qAn.qualifies ? 1 : 0),
      });
    }
  }

  const buildLongHorizon = (days, label) => {
    const hEnd = nowMs + days * DAY;
    const items = allPratyantars.filter((x) => x.startMs < hEnd && x.endMs > nowMs);
    const goodItems = items.filter((x) => x.qualifies);
    const badItems = items.filter((x) => !x.qualifies && x.badHouses.length > 0);
    let ratingCode = 'moderate';
    let verdict = 'Moderate / Mixed';
    if (goodItems.length > 0 && goodItems.length >= Math.ceil(items.length / 2)) {
      ratingCode = 'good';
      verdict = 'Favorable';
    } else if (goodItems.length === 0 && badItems.length > 0) {
      ratingCode = 'bad';
      verdict = 'Challenging / Wait';
    }
    const summary =
      ratingCode === 'good'
        ? `${goodItems.length} favorable Pratyantar periods activate supporting houses over the next ${days} days.`
        : ratingCode === 'moderate'
        ? `${goodItems.length} supportive Pratyantar periods appear alongside mixed phases over the next ${days} days.`
        : `Pratyantar periods in the next ${days} days show slower house activation; steady effort advised.`;

    return {
      days,
      label,
      ratingCode,
      verdict,
      summary,
      goodCount: goodItems.length,
      totalCount: items.length,
      periods: items.slice(0, 10).map(stripTimes),
    };
  };

  return {
    nearest: nearest ? stripTimes(nearest) : null,
    horizons: {
      '7d': buildHorizon(7, 'Next 1 Week (7 Days)'),
      '14d': buildHorizon(14, 'Next 2 Weeks (14 Days)'),
      '30d': buildHorizon(30, 'Next 1 Month (30 Days)'),
      '90d': buildLongHorizon(90, 'Next 3 Months (90 Days)'),
      '180d': buildLongHorizon(180, 'Next 6 Months (180 Days)'),
      '365d': buildLongHorizon(365, 'Next 1 Year (365 Days)'),
    },
  };
}

function answerKPTopic(key, chart, sig, ctx, st, rp, extra) {
  const topic = KP_TOPICS[key];
  const promise = kpPromise(key, chart, sig);
  const ageWindow = (min, max) => ({ ...ctx, fromMs: ctx.birthMs + min * YEAR_MS, toMs: ctx.birthMs + max * YEAR_MS });
  const res = { topic: key, label: topic.label, promise, indication: topicIndications(key, chart, sig, promise), rule: topic.rule };
  const range = ctx.horary ? { ...ctx, fromMs: ctx.nowMs, toMs: ctx.nowMs + KP.horizonYears * 365.25 * DAY } : ageWindow(topic.min, topic.max);

  res.windowsLabel = topic.dual ? 'Favorable Periods for Relief & Wellness' : `${topic.label}: Probable Timing`;
  res.windows = withSid(st.ayanamsa, () => kpWindows(chart, sig, topic, range, st, rp));
  if (topic.dual) {
    res.cautionLabel = 'Periods Requiring Extra Health Care';
    res.caution = withSid(st.ayanamsa, () => kpWindows(chart, sig, { good: topic.bad, bad: topic.good }, range, st, rp));
  }
  // Core KP rule: promise before timing. If Sub-Lord does not signify favorable houses, timing is omitted.
  if (promise.code === 'no' && !topic.dual) {
    res.windows = { past: [], future: [] };
    res.note = `${ord(promise.cusp)} cusp Sub-Lord ${promise.csl} does not signify favorable houses (${nums(topic.good)}), so KP timing is omitted.` +
      (ctx.horary ? '' : ' If this event has already occurred, birth time may be slightly off; verify using the actual date.');
  } else if (promise.code === 'mixed' && !topic.dual) {
    res.note = 'Promise is mixed: timing windows appear, though obstacles or delays remain possible.';
  }
  if (extra && extra.marriageMs && key === 'marriage') res.verification = kpVerify(chart, sig, topic, ctx.timeline, extra.marriageMs);
  if (extra && extra.status && key === 'marriage') {
    res.maritalStatus = extra.status;
    if (extra.status === 'married') {
      res.windows = { past: res.windows.past, future: [] };
      res.note = [res.note, 'Since status is married, future windows are omitted. Match your marriage date against the past windows.'].filter(Boolean).join(' ');
    }
    if (extra.status === 'unmarried') res.windows = { past: [], future: res.windows.future };
  }
  if (!ctx.horary && promise.code !== 'no' && !res.windows.future.length && !topic.dual && extra && extra.status !== 'married') {
    res.futureNote = `No strong, good, or moderate windows found within age ${topic.max}.`;
  }
  res.nearTerm = withSid(st.ayanamsa, () => computeNearTermTiming(chart, sig, topic, ctx, st, rp));
  return res;
}

// ---------------------------------------------------------------------
//  10. KP Dasha: with Signifying Houses & Topic Tags
// ---------------------------------------------------------------------
const houseList = (sig, p, n = 8) => sig.byPlanet[p].houses.slice(0, n).map((x) => x.house);
const statusCodeOf = (a, b, now) => (b < now ? 'past' : a <= now ? 'ongoing' : 'future');
const statusOf = (a, b, now) => ({ past: 'Past', ongoing: 'Ongoing', future: 'Future' }[statusCodeOf(a, b, now)]);

function kpDashaOverview(sig, tags, timeline, nowMs, birthMs) {
  const limit = birthMs + 90 * YEAR_MS;
  return timeline.mahadashas.filter((m) => m.end > birthMs && m.start < limit).map((m) => {
    const mSc = statusCodeOf(m.start, m.end, nowMs);
    return {
      mahadasha: m.lord, from: m.start < birthMs ? 'From birth' : fmtDate(m.start), to: fmtDate(m.end),
      fromISO: fmtISO(Math.max(m.start, birthMs)), toISO: fmtISO(m.end), status: statusOf(m.start, m.end, nowMs), statusCode: mSc,
      houses: houseList(sig, m.lord), tags: tags[m.lord],
      antardashas: timeline.periods.filter((p) => p.maha === m.lord && p.mahaStart === m.start && p.end > birthMs && p.start < limit).map((p) => {
        const aSc = statusCodeOf(p.start, p.end, nowMs);
        return {
          antardasha: p.antar, from: p.start < birthMs ? 'From birth' : fmtDate(p.start), to: fmtDate(p.end),
          fromISO: fmtISO(Math.max(p.start, birthMs)), toISO: fmtISO(p.end), status: statusOf(p.start, p.end, nowMs), statusCode: aSc,
          houses: houseList(sig, p.antar), tags: tags[p.antar],
        };
      }),
    };
  });
}

function kpCurrentChain(sig, tags, timeline, nowMs) {
  const c = chainAt(timeline, nowMs, 3);
  if (!c) return null;
  const mahaNode = timeline.mahadashas.find((m) => nowMs >= m.start && nowMs < m.end);
  const row = (lord, from, to, withTime) => ({
    lord, from: withTime ? fmtDT(from) : fmtDate(from), to: withTime ? fmtDT(to) : fmtDate(to), fromISO: fmtISO(from), toISO: fmtISO(to),
    houses: houseList(sig, lord), tags: tags[lord],
  });
  const res = { mahadasha: row(c.maha, mahaNode.start, mahaNode.end), antardasha: row(c.antar, c.per.start, c.per.end) };
  if (c.pratyantar) res.pratyantardasha = row(c.pratyantar.lord, c.pratyantar.start, c.pratyantar.end);
  if (c.sookshma) res.sookshmadasha = row(c.sookshma.lord, c.sookshma.start, c.sookshma.end, true);
  if (c.prana) res.pranadasha = row(c.prana.lord, c.prana.start, c.prana.end, true);
  if (c.pratyantar) {
    res.upcomingPratyantar = kids(antarNode(c.per)).filter((k) => k.start >= c.pratyantar.end).slice(0, 5).map((k) => row(k.lord, k.start, k.end));
  }
  return res;
}

function kpListLevel(sig, tags, timeline, level, fromMs, toMs, cap = 300) {
  const target = { antar: 0, pratyantar: 1, sookshma: 2, prana: 3 }[level];
  if (target === undefined) return null;
  const items = [];
  const rec = (node, path, d) => {
    if (items.length >= cap) return;
    if (d === target) { items.push({ node, path }); return; }
    for (const k of kids(node)) {
      if (k.end <= fromMs || k.start >= toMs) continue;
      rec(k, [...path, node.lord], d + 1);
      if (items.length >= cap) return;
    }
  };
  for (const per of timeline.periods) {
    if (per.end <= fromMs || per.start >= toMs) continue;
    rec(antarNode(per), [per.maha], 0);
  }
  const withTime = target >= 2;
  return items.map(({ node, path }) => ({
    path: [...path, node.lord].join('-'), lord: node.lord,
    from: withTime ? fmtDT(node.start) : fmtDate(node.start), to: withTime ? fmtDT(node.end) : fmtDate(node.end),
    fromISO: fmtISO(node.start), toISO: fmtISO(node.end),
    houses: houseList(sig, node.lord), tags: tags[node.lord],
  }));
}

// ---------------------------------------------------------------------
//  11. API Table Formatters
// ---------------------------------------------------------------------
function cuspRows(chart) {
  return chart.cusps.map((c) => ({
    house: c.house, theme: HOUSE_THEME[c.house], ...formatPos(c.lon, 1, 'Forward'),
    signLord: c.signLord, nakshatra: c.nakshatra, pada: c.pada, starLord: c.starLord, subLord: c.subLord, subSubLord: c.subSubLord,
  }));
}
function planetRows(chart, sig) {
  return PLANET_ORDER.map((n) => {
    const p = chart.planets[n];
    return {
      planet: n, ...formatPos(p.lon, p.speed, p.retro ? 'Retrograde' : 'Direct'), house: p.house, signLord: p.signLord,
      nakshatra: p.nakshatra, pada: p.pada, starLord: p.starLord, subLord: p.subLord, subSubLord: p.subSubLord,
      signifies: sig.byPlanet[n].houses, houseList: sig.byPlanet[n].houses.map((x) => x.house),
    };
  });
}
function bhavaChart(chart) {
  return {
    houseSigns: [null, ...chart.cusps.map((c) => c.signIdx + 1)],
    planets: PLANET_ORDER.map((n) => ({ name: n, house: chart.planets[n].house, degree: chart.planets[n].lon % 30, retro: chart.planets[n].retro })),
  };
}
function cuspalTable(chart, sig) {
  return chart.cusps.map((c) => ({
    house: c.house, theme: HOUSE_THEME[c.house], subLord: c.subLord, starLord: chart.planets[c.subLord].starLord,
    signifies: sig.byPlanet[c.subLord].houses.map((x) => x.house),
  }));
}
function transitNow(chart, nowMs, st) {
  return withSid(st.ayanamsa, () => {
    const jd = jdFromMs(nowMs);
    const planets = planetsAt(jd, chart.cuspLons, st);
    return PLANET_ORDER.map((n) => {
      const p = planets[n];
      return { planet: n, ...formatPos(p.lon, p.speed, p.retro ? 'Retrograde' : 'Direct'), houseInBirthChart: p.house, starLord: p.starLord, subLord: p.subLord };
    });
  });
}

function detectKpTopics(q) {
  const text = (q || '').toLowerCase();
  return Object.keys(KP_TOPICS).filter((k) => {
    const kws = [...KP_TOPICS[k].kw, ...(BN_KW.kpTopics?.[k] || []), ...(HI_KW.kpTopics?.[k] || [])];
    return kws.some((w) => text.includes(w.toLowerCase()));
  });
}

const topicMeta = () => Object.entries(KP_TOPICS).map(([key, t]) => ({ key, label: t.label, cusp: t.cusp, good: t.good, bad: t.bad, rule: t.rule }));
// Default English payload returns English-only topicKeywords so default/en JSON has 0 Bengali chars
const topicKeywords = () => Object.fromEntries(Object.entries(KP_TOPICS).map(([k, t]) => [k, t.kw]));

// ---------------------------------------------------------------------
//  12. Complete Natal KP Report
// ---------------------------------------------------------------------
function kpReport({ loc, birth, st, topics, nowMs, marriageMs, status, question }) {
  const birthMs = birth.valueOf();
  const chart = computeKPChart(jdFromMs(birthMs), loc.latitude, loc.longitude, st);
  const sig = kpSignificators(chart);
  const tags = planetTags(sig);
  const timeline = dashaTimeline(chart.planets.Chandra.lon, birth);
  const rp = rulingPlanets(nowMs, loc.latitude, loc.longitude, loc.timezone, st);
  const ctx = { timeline, birthMs, nowMs };

  const wanted = topics === 'all' ? Object.keys(KP_TOPICS) : topics;
  const answers = {};
  for (const k of wanted) answers[k] = answerKPTopic(k, chart, sig, ctx, st, rp, { marriageMs, status });

  const notes = [];
  const deathKws = [...DEATH_KW, ...(BN_KW.death || []), ...(HI_KW.death || [])];
  if (question && deathKws.some((k) => question.toLowerCase().includes(k.toLowerCase()))) {
    notes.push('I do not make predictions regarding death or lifespan.');
  }

  return {
    meta: {
      ayanamsa: { key: st.ayanamsa, label: ayanOpt(st.ayanamsa).label, value: parseFloat(chart.ayan.toFixed(4)) },
      node: st.node, houseSystem: chart.houseSystem,
      moon: { nakshatra: chart.planets.Chandra.nakshatra, pada: chart.planets.Chandra.pada, starLord: chart.planets.Chandra.starLord },
      topics: topicMeta(), topicKeywords: topicKeywords(),
    },
    cusps: cuspRows(chart), planets: planetRows(chart, sig), bhava: bhavaChart(chart),
    significators: {
      houses: sig.byHouse.map((x) => ({ ...x, theme: HOUSE_THEME[x.house] })),
      planets: PLANET_ORDER.map((p) => ({ planet: p, levels: sig.byPlanet[p].levels, houses: sig.byPlanet[p].houses })),
    },
    cuspal: cuspalTable(chart, sig),
    promise: Object.keys(KP_TOPICS).map((k) => kpPromise(k, chart, sig)),
    answers, notes,
    dasha: { current: kpCurrentChain(sig, tags, timeline, nowMs), timeline: kpDashaOverview(sig, tags, timeline, nowMs, birthMs) },
    rulingPlanets: rp,
    transit: transitNow(chart, nowMs, st),
    planetTags: tags, planetDetails: planetTopicDetails(sig),
  };
}

// KP Dasha drill-down at any level
function kpDashaLevel({ loc, birth, st, level, fromMs, toMs }) {
  const chart = computeKPChart(jdFromMs(birth.valueOf()), loc.latitude, loc.longitude, st);
  const sig = kpSignificators(chart);
  const timeline = dashaTimeline(chart.planets.Chandra.lon, birth);
  return kpListLevel(sig, planetTags(sig), timeline, level, fromMs, toMs);
}

// Horary (Prashna chart): number 1-249, topic, moment of question
function kpHorary({ number, topicKey, loc, atMs, st }) {
  const chart = computeHoraryChart(number, jdFromMs(atMs), loc.latitude, loc.longitude, st);
  const sig = kpSignificators(chart);
  const tags = planetTags(sig);
  const atMoment = moment.tz(atMs, loc.timezone);
  const timeline = dashaTimeline(chart.planets.Chandra.lon, atMoment);
  const rp = rulingPlanets(atMs, loc.latitude, loc.longitude, loc.timezone, st);
  // In Horary, Ascendant comes from the horary number, so Ascendant Ruling Planets use the number's lords
  const hAsc = chart.cusps[0];
  rp.roles[0] = { role: RP_ASC_ROLES[0], planet: hAsc.subLord };
  rp.roles[1] = { role: RP_ASC_ROLES[1], planet: hAsc.starLord };
  rp.roles[2] = { role: RP_ASC_ROLES[2], planet: hAsc.signLord };
  const map = new Map();
  rp.roles.forEach(({ role, planet }, order) => {
    if (!map.has(planet)) map.set(planet, { planet, count: 0, roles: [], order });
    const e = map.get(planet); e.count++; e.roles.push(role);
  });
  rp.list = [...map.values()].sort((a, b) => b.count - a.count || a.order - b.order).map(({ order, ...r }) => r);
  rp.planets = rp.list.map((x) => x.planet);

  const ctx = { timeline, birthMs: atMs, nowMs: atMs, horary: true };
  const answer = answerKPTopic(topicKey, chart, sig, ctx, st, rp, null);
  // Combined Horary confirmation: promise + Ruling Planets
  const cslIsRP = rp.planets.includes(answer.promise.csl);
  const starIsRP = rp.planets.includes(answer.promise.cslStar);
  return {
    horary: chart.horary,
    meta: { ayanamsa: { key: st.ayanamsa, label: ayanOpt(st.ayanamsa).label, value: parseFloat(chart.ayan.toFixed(4)) }, node: st.node, houseSystem: chart.houseSystem, at: fmtDT(atMs), topic: KP_TOPICS[topicKey].label },
    cusps: cuspRows(chart), planets: planetRows(chart, sig), bhava: bhavaChart(chart),
    significators: { houses: sig.byHouse.map((x) => ({ ...x, theme: HOUSE_THEME[x.house] })) },
    answer, rulingPlanets: rp,
    confirmation: { cslIsRulingPlanet: cslIsRP, cslStarIsRulingPlanet: starIsRP,
      text: cslIsRP || starIsRP ? 'Sub-lord or its star-lord is among Ruling Planets: verdict is stronger.' : 'Neither sub-lord nor its star-lord is in Ruling Planets: verdict is comparatively weak; reconsider.' },
  };
}

module.exports = {
  kpSettings, kpReport, kpDashaLevel, kpHorary, detectKpTopics, subTablePublic, SUB_TABLE,
  // For tests
  lordsAt, computeKPChart, kpSignificators, kpPromise, buildSubTable, houseOfLon, armcFromAsc, withSid, rulingPlanets, jdFromMs,
};
