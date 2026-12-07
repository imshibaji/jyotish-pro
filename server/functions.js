// =====================================================================
//  functions.js — All Vedic astrology, geocoding, and timeline functions
// =====================================================================
const { City, State, Country } = require('country-state-city');
const geoTz = require('geo-tz');
const moment = require('moment-timezone');

const K = require('./constants');
const { bn: BN_LOCALE, hi: HI_LOCALE } = require('./locales');
const BN_KW = BN_LOCALE.keywords;
const HI_KW = HI_LOCALE.keywords;
const {
  swe, C, FLAGS, YEAR_MS,
  RASHI_NAMES, RASHI_LORD, EXALT, PLANETS, NAKSHATRAS, DASHA, GOCHAR_GOOD,
  PLANET_NATURE, PLANET_PREDICTIONS, HOUSE_THEME, SPOUSE_BY_SIGN,
  TOPICS, PLANET_REMEDY, TOPIC_PRACTICAL, REMEDY_NOTE,
  ASPECTS, FRIENDS, NAT_BENEFIC, NAT_MALEFIC, DUSTHANA, COMBUST_DEG, HOUSE_RESULTS, MARRIAGE_STATUS_HINT, GEO,
} = K;
const { NAKSHATRA_DETAILS } = require('./nakshatraData');

// Lahiri (Chitrapaksha) ayanamsha
swe.set_sid_mode(C.SE_SIDM_LAHIRI, 0, 0);

// =====================================================================
//  1. General Helpers
// =====================================================================
const norm = (d) => ((d % 360) + 360) % 360;
const houseFrom = (rIdx, baseIdx) => ((rIdx - baseIdx + 12) % 12) + 1;
const ord = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
let CUR_TZ = 'Asia/Kolkata';
const setTz = (tz) => { CUR_TZ = tz; };
const fmtDate = (ms) => moment(ms).tz(CUR_TZ).format("DD MMM YYYY");
const fmtMon = (ms) => moment(ms).tz(CUR_TZ).format("MMM YYYY");
const fmtDT = (ms) => moment(ms).tz(CUR_TZ).format("DD MMM YYYY HH:mm");
const fmtISO = (ms) => moment(ms).tz(CUR_TZ).format("YYYY-MM-DD");

function decimalToDMS(dec) {
  let total = Math.round(dec * 3600); // Round to total arc-seconds to prevent 60" overflow
  const degree = Math.floor(total / 3600);
  total -= degree * 3600;
  const minute = Math.floor(total / 60);
  return { degree, minute, second: total - minute * 60 };
}

function formatPos(longitude, speed, forceMotion) {
  const lon = norm(longitude);
  const dms = decimalToDMS(lon % 30);
  const m = forceMotion || (speed < 0 ? "Retrograde" : "Direct");
  return {
    rashi: RASHI_NAMES[Math.floor(lon / 30)],
    degree: `${dms.degree}° ${dms.minute}′ ${dms.second}″`,
    fullDegree: parseFloat(lon.toFixed(4)),
    motion: m,
    motionCode: m === "Retrograde" ? "retrograde" : "direct",
  };
}

// =====================================================================
//  2. Location, Time & Chart Calculation
// =====================================================================
// ---------------------------------------------------------------- Place Lookup
// Any city/village worldwide -> latitude, longitude, time zone
// Order: 1) direct lat/lng  2) Open-Meteo  3) OpenStreetMap Nominatim (villages)  4) offline dataset
const stripAccents = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const isBengali = (t) => /[\u0980-\u09FF]/.test(t);
const isDevanagari = (t) => /[\u0900-\u097F]/.test(t);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchJson(url, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), GEO.timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

const tzOf = (lat, lng) => {
  try { const t = geoTz.find(lat, lng); return Array.isArray(t) && t.length ? t[0] : null; } catch { return null; }
};
const validTz = (tz) => !!(tz && moment.tz.zone(tz));

const mkPlace = (name, latitude, longitude, timezone, country, countryCode, admin1, population, source) =>
  ({ name, latitude, longitude, timezone, country: country || null, countryCode: countryCode || null, admin1: admin1 || null, population: population || 0, source });

async function searchOpenMeteo(name, lang) {
  const url = `${GEO.openMeteoUrl}?name=${encodeURIComponent(name)}&count=10&language=${lang}&format=json`;
  const j = await fetchJson(url);
  return (j.results || []).map(r => mkPlace(r.name, r.latitude, r.longitude, r.timezone, r.country, r.country_code, r.admin1, r.population, "open-meteo"));
}

let lastNominatim = 0;
async function searchNominatim(query) {
  const wait = GEO.nominatimGapMs - (Date.now() - lastNominatim);
  if (wait > 0) await sleep(wait);
  lastNominatim = Date.now();
  const url = `${GEO.nominatimUrl}?q=${encodeURIComponent(query)}&format=jsonv2&limit=5&addressdetails=1&accept-language=en`;
  const j = await fetchJson(url, { "User-Agent": GEO.userAgent });
  return (Array.isArray(j) ? j : []).map(r => {
    const a = r.address || {};
    return mkPlace(r.name || String(r.display_name || "").split(",")[0].trim(), parseFloat(r.lat), parseFloat(r.lon), null,
      a.country, (a.country_code || "").toUpperCase(), a.state || a.state_district || a.county, 0, "openstreetmap");
  });
}

let CITY_INDEX = null;
function searchOffline(name) {
  if (!CITY_INDEX) {
    CITY_INDEX = new Map();
    for (const c of City.getAllCities()) {
      const k = stripAccents(c.name);
      if (!CITY_INDEX.has(k)) CITY_INDEX.set(k, []);
      CITY_INDEX.get(k).push(c);
    }
  }
  return (CITY_INDEX.get(stripAccents(name)) || []).map(c => mkPlace(
    c.name, parseFloat(c.latitude), parseFloat(c.longitude), null,
    (Country.getCountryByCode(c.countryCode) || {}).name, c.countryCode,
    (State.getStateByCodeAndCountry(c.stateCode, c.countryCode) || {}).name, 0, "offline"));
}

function parseLocationQuery(src) {
  const parts = String(src.city || src.place || src.village || "").split(",").map(x => x.trim()).filter(Boolean);
  const raw = parts.join(", ");
  const hints = [...parts.slice(1), src.state, src.country].filter(Boolean).map(stripAccents);
  return { raw, name: parts[0] || "", hints };
}

const hintMatch = (r, hints) => hints.every(h => [r.admin1, r.country, r.countryCode].map(stripAccents)
  .some(f => f && (f === h || (h.length >= 3 && f.includes(h)))));

function rankPlaces(list, name) {
  const q = stripAccents(name);
  const exact = (r) => { const n = stripAccents(r.name); return n === q ? 2 : n.startsWith(q) ? 1 : 0; };
  const seen = new Set();
  return list.map((r, i) => ({ r, i }))
    .filter(({ r }) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
    .filter(({ r }) => { const k = `${stripAccents(r.name)}|${r.latitude.toFixed(1)}|${r.longitude.toFixed(1)}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => exact(b.r) - exact(a.r) || (b.r.population || 0) - (a.r.population || 0)
      || (GEO.preferCountries.includes(b.r.countryCode) ? 1 : 0) - (GEO.preferCountries.includes(a.r.countryCode) ? 1 : 0) || a.i - b.i)
    .map(x => x.r);
}

const GEO_CACHE = new Map();

async function getLocationData(src) {
  // 1) Direct latitude/longitude (most accurate, works offline)
  const lat = parseFloat(src.lat ?? src.latitude);
  const lng = parseFloat(src.lng ?? src.lon ?? src.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return { error: "lat must be between -90 and 90, and lng between -180 and 180 (East longitude is positive)." };
    }
    const tz = src.tz || tzOf(lat, lng);
    if (!validTz(tz)) return { error: "Time zone not found for this location. Provide e.g. tz=Asia/Kolkata." };
    return { loc: { name: src.city || src.place || "Custom location", latitude: lat, longitude: lng, timezone: tz, country: null, admin1: null, source: "coordinates", ambiguous: false, candidates: [] } };
  }

  const q = parseLocationQuery(src);
  const raw = q.raw || "Kolkata";
  const name = q.name || "Kolkata";
  const hints = q.hints;
  const key = `${stripAccents(raw)}|${stripAccents(src.country)}|${stripAccents(src.state)}`;

  let entry = GEO_CACHE.get(key);
  if (!entry) {
    const errors = [];
    let pool = [];
    const filt = (list) => hints.length ? list.filter(r => hintMatch(r, hints)) : list;
    const hasExact = (list) => list.some(r => stripAccents(r.name) === stripAccents(name));

    if (!GEO.offlineOnly) {
      try {
        const qLang = isBengali(name) ? "bn" : isDevanagari(name) ? "hi" : "en";
        pool = pool.concat(await searchOpenMeteo(name, qLang));
      } catch (e) { errors.push(`open-meteo: ${e.message}`); }
      // If small villages are missing from Open-Meteo, search OpenStreetMap Nominatim
      if (!hasExact(filt(pool))) {
        try { pool = pool.concat(await searchNominatim(raw)); }
        catch (e) { errors.push(`nominatim: ${e.message}`); }
      }
    }
    if (!filt(pool).length) pool = pool.concat(searchOffline(name));

    let list = filt(pool);
    let warning = null;
    if (!list.length && pool.length) {
      list = pool;
      warning = `'${q.hints.join(", ")}' did not match; showing results by place name only. Please verify state/country.`;
    }

    const ranked = rankPlaces(list, name).map(r => ({ ...r, timezone: validTz(r.timezone) ? r.timezone : tzOf(r.latitude, r.longitude) })).filter(r => r.timezone);
    if (!ranked.length) {
      return { error: `No place found matching '${raw}'.${errors.length ? " (Online geocoder unreachable.)" : ""} Check spelling, add state/country (e.g. city=Bhatpara,West Bengal,India), or provide lat and lng directly.` };
    }
    entry = { ranked, warning };
    if (GEO_CACHE.size >= GEO.cacheMax) GEO_CACHE.delete(GEO_CACHE.keys().next().value);
    GEO_CACHE.set(key, entry);
  }

  const idx = Math.max(1, parseInt(src.placeIndex, 10) || 1) - 1;

  // Offline dataset has no population data: when multiple places share a name, ask instead of guessing
  if (!src.placeIndex) {
    const exactList = entry.ranked.filter(r => stripAccents(r.name) === stripAccents(name));
    if (exactList.length > 1 && exactList[0].source === "offline") {
      // Without population counts, do not guess using preferred countries (e.g., Dhaka: Bangladesh vs small Indian village); always prompt
      const opts = exactList.slice(0, GEO.maxCandidates).map((r, i) => `${i + 1}) ${r.name}, ${r.admin1 || "-"}, ${r.country || "-"}`).join("  ");
      const candidates = exactList.slice(0, GEO.maxCandidates).map((r, i) => ({ placeIndex: i + 1, name: r.name, state: r.admin1, country: r.country, latitude: r.latitude, longitude: r.longitude, timezone: r.timezone }));
      return {
        ambiguous: true,
        candidates,
        error: `Multiple places found for '${name}': ${opts}. Specify city=${name},State,Country, pass placeIndex=N, or enter lat & lng directly.`,
      };
    }
  }
  const pick = entry.ranked[idx] || entry.ranked[0];
  const sameName = entry.ranked.filter(r => stripAccents(r.name) === stripAccents(pick.name));
  const ambiguous = sameName.length > 1;
  const cands = entry.ranked.slice(0, GEO.maxCandidates).map((r, i) => ({
    placeIndex: i + 1, name: r.name, state: r.admin1, country: r.country, latitude: r.latitude, longitude: r.longitude, timezone: r.timezone,
  }));
  return { loc: { ...pick, ambiguous, candidates: cands, warning: entry.warning } };
}

const locationMeta = (loc) => ({
  name: loc.name, state: loc.admin1, country: loc.country,
  latitude: loc.latitude, longitude: loc.longitude, timezone: loc.timezone, source: loc.source,
  ambiguous: loc.ambiguous,
  ...(loc.ambiguous ? { otherMatches: loc.candidates, hint: "Multiple places share this name. Add state/country (city=Name,State,Country), pass placeIndex=2, or enter lat & lng directly." } : {}),
  ...(loc.warning ? { warning: loc.warning } : {}),
});

function toJD(m) {
  const utc = m.clone().utc();
  const h = utc.hour() + utc.minute() / 60 + utc.second() / 3600;
  return swe.julday(utc.year(), utc.month() + 1, utc.date(), h, C.SE_GREG_CAL);
}

// Complete chart for a moment (Ascendant + 9 planets)
function computeChart(jd, lat, lng) {
  const h = swe.houses_ex(jd, C.SEFLG_SIDEREAL, lat, lng, 'W');
  const lagnaLon = norm(h.data.points[0]);
  const bodies = {};
  for (const [name, id] of PLANETS) {
    const r = swe.calc_ut(jd, id, FLAGS);
    if (r.error) throw new Error(r.error);
    const [lon, , , speed] = r.data;
    bodies[name] = { lon: norm(lon), speed, retro: speed < 0 };
  }
  bodies.Rahu.retro = true;
  bodies.Ketu = { lon: norm(bodies.Rahu.lon + 180), speed: bodies.Rahu.speed, retro: true };
  for (const b of Object.values(bodies)) b.rashiIdx = Math.floor(b.lon / 30);
  return { lagnaLon, lagnaIdx: Math.floor(lagnaLon / 30), bodies };
}

// =====================================================================
//  3. Dignity, House Ownership, Dasha
// =====================================================================
function dignityCode(planet, rIdx) {
  if (EXALT[planet] === rIdx) return "exalted";
  if (EXALT[planet] !== undefined && (EXALT[planet] + 6) % 12 === rIdx) return "debilitated";
  if (RASHI_LORD[rIdx] === planet) return "own";
  return "normal";
}

function dignity(planet, rIdx) {
  const c = dignityCode(planet, rIdx);
  if (c === "exalted") return "Exalted";
  if (c === "debilitated") return "Debilitated";
  if (c === "own") return "Own Sign";
  return null;
}

// Which houses a planet owns relative to Lagna
function housesOwned(planet, lagnaIdx) {
  const out = [];
  for (let i = 0; i < 12; i++) if (RASHI_LORD[i] === planet) out.push(houseFrom(i, lagnaIdx));
  return out;
}

const hOf = (natal, p) => houseFrom(natal.bodies[p].rashiIdx, natal.lagnaIdx);
const lordOfHouse = (natal, h) => RASHI_LORD[(natal.lagnaIdx + h - 1) % 12];
const occupants = (natal, h) => Object.keys(natal.bodies).filter(p => hOf(natal, p) === h);

function dashaTimeline(moonLon, birthMoment) {
  const span = 360 / 27;
  const nIdx = Math.floor(moonLon / span);
  const frac = (moonLon % span) / span;
  const startIdx = nIdx % 9;
  let cursor = birthMoment.valueOf() - frac * DASHA[startIdx][1] * YEAR_MS;

  const periods = [];
  const mahadashas = [];
  for (let k = 0; k < 9; k++) {
    const mi = (startIdx + k) % 9;
    const [maha, mYears] = DASHA[mi];
    const mahaStart = cursor;
    const mahaEnd = mahaStart + mYears * YEAR_MS;
    mahadashas.push({ lord: maha, start: mahaStart, end: mahaEnd });
    let aCursor = mahaStart;
    for (let j = 0; j < 9; j++) {
      const [antar, aYears] = DASHA[(mi + j) % 9];
      const len = (mYears * aYears / 120) * YEAR_MS;
      periods.push({ maha, antar, start: aCursor, end: aCursor + len, mahaStart, mahaEnd });
      aCursor += len;
    }
    cursor = mahaEnd;
  }
  return {
    nakshatra: NAKSHATRAS[nIdx],
    nakshatraPada: Math.floor((moonLon % span) / (span / 4)) + 1,
    periods,
    mahadashas,
  };
}

// =====================================================================
//  4. /api/prediction Interpretations
// =====================================================================
function natalReading(chart) {
  const { lagnaIdx, bodies } = chart;
  const lines = [];

  const lagnaLord = RASHI_LORD[lagnaIdx];
  const llHouse = houseFrom(bodies[lagnaLord].rashiIdx, lagnaIdx);
  lines.push(`Ascendant ${RASHI_NAMES[lagnaIdx]}, Ascendant lord ${lagnaLord} in ${ord(llHouse)} house. Primary life focus: ${HOUSE_THEME[llHouse]}.`);

  const moonIdx = bodies.Chandra.rashiIdx;
  const moonHouse = houseFrom(moonIdx, lagnaIdx);
  lines.push(`Moon sign ${RASHI_NAMES[moonIdx]} (${ord(moonHouse)} house from Ascendant): mindset and emotions are tied to ${HOUSE_THEME[moonHouse]}.`);

  for (const name of Object.keys(bodies)) {
    const b = bodies[name];
    const h = houseFrom(b.rashiIdx, lagnaIdx);
    const dg = dignity(name, b.rashiIdx);
    const dgCode = dignityCode(name, b.rashiIdx);
    let s = `${name} in ${ord(h)} house: ${PLANET_NATURE[name]} — influences ${HOUSE_THEME[h]}`;
    if (dg) s += ` (${dg}, ${dgCode === "debilitated" ? "weakened results" : "strong results"})`;
    if (b.retro && !["Rahu", "Ketu"].includes(name)) s += " (Retrograde: results come with delay or inward focus)";
    lines.push(s + ".");
  }

  const yogas = [];
  const moonH = (p) => houseFrom(bodies[p].rashiIdx, moonIdx);
  if ([1, 4, 7, 10].includes(moonH("Guru"))) yogas.push("Gajakesari Yoga: respect, wisdom & reputation");
  if (bodies.Surya.rashiIdx === bodies.Budha.rashiIdx) yogas.push("Budhaditya Yoga: sharp intellect & skill");
  if ([1, 4, 7, 8, 12].includes(houseFrom(bodies.Mangal.rashiIdx, lagnaIdx))) yogas.push("Manglik Dosha: requires extra understanding in marriage & partnerships");
  if (bodies.Shani.rashiIdx === bodies.Chandra.rashiIdx) yogas.push("Vish Yoga: mental weight early on, steadiness with maturity");

  return { lines, yogas };
}

function transitReading(natal, transit) {
  const moonIdx = natal.bodies.Chandra.rashiIdx;
  const lagnaIdx = natal.lagnaIdx;
  const details = [];
  let good = 0, counted = 0;

  for (const name of ["Surya", "Mangal", "Budha", "Guru", "Shukra", "Shani", "Rahu", "Ketu"]) {
    const t = transit.bodies[name];
    const fromMoon = houseFrom(t.rashiIdx, moonIdx);
    const fromLagna = houseFrom(t.rashiIdx, lagnaIdx);
    const favorable = GOCHAR_GOOD[name].includes(fromMoon);
    if (name !== "Rahu" && name !== "Ketu") { counted++; if (favorable) good++; }
    details.push({
      planet: name,
      transitRashi: RASHI_NAMES[t.rashiIdx],
      houseFromMoon: fromMoon,
      houseFromLagna: fromLagna,
      retrograde: t.retro,
      favorable,
      meaning: favorable
        ? `${name} in favorable transit: support in ${PLANET_NATURE[name]}; opportunities for growth in ${HOUSE_THEME[fromLagna]}.`
        : `${name} in mixed/challenging transit: patience needed in ${PLANET_NATURE[name]}; stay cautious in ${HOUSE_THEME[fromLagna]}.`,
    });
  }

  const alerts = [];
  const satFromMoon = houseFrom(transit.bodies.Shani.rashiIdx, moonIdx);
  if ([12, 1, 2].includes(satFromMoon)) {
    const phase = { 12: "1st phase", 1: "Peak / 2nd phase (most intense)", 2: "Final / 3rd phase" }[satFromMoon];
    alerts.push(`Sade Sati active — ${phase}. Effort, responsibility, and mental pressure may rise; patience and discipline pay off.`);
  }
  if (satFromMoon === 8) alerts.push("Ashtama Shani (Dhaiya): possibility of sudden obstacles or delays; avoid major risks.");
  if (satFromMoon === 4) alerts.push("Kantaka Shani (Dhaiya): pressure may affect domestic life and peace of mind.");

  const jupFromMoon = houseFrom(transit.bodies.Guru.rashiIdx, moonIdx);
  if (GOCHAR_GOOD.Guru.includes(jupFromMoon)) alerts.push(`Jupiter in ${ord(jupFromMoon)} house from Moon: favorable period for fortune and growth.`);

  const ratio = good / counted;
  const overallCode = ratio >= 0.57 ? "favorable" : ratio >= 0.34 ? "mixed" : "challenging";
  const overall = overallCode === "favorable"
    ? "Generally favorable period"
    : overallCode === "mixed"
      ? "Mixed results during this period"
      : "Somewhat challenging period; patience needed";

  return { overall, overallCode, favorableCount: `${good}/${counted}`, alerts, details };
}

function dashaReading(natal, timeline, nowMs) {
  const cur = timeline.periods.find(p => nowMs >= p.start && nowMs < p.end);
  if (!cur) return null;

  const describe = (planet) => {
    const b = natal.bodies[planet];
    const h = houseFrom(b.rashiIdx, natal.lagnaIdx);
    const owned = housesOwned(planet, natal.lagnaIdx);
    const dg = dignity(planet, b.rashiIdx);
    let s = `${planet} is in ${ord(h)} house in the natal chart (${HOUSE_THEME[h]})`;
    if (owned.length) s += `, lord of ${owned.map(ord).join(" & ")} house (${owned.map(o => HOUSE_THEME[o]).join(" / ")})`;
    if (dg) s += `, ${dg}`;
    return s + `. Karaka: ${PLANET_NATURE[planet]}.`;
  };

  const upcoming = timeline.periods
    .filter(p => p.start > nowMs).slice(0, 4)
    .map(p => ({ period: `${p.maha}-${p.antar}`, from: fmtDate(p.start), to: fmtDate(p.end) }));

  return {
    mahadasha: { planet: cur.maha, from: fmtDate(cur.mahaStart), to: fmtDate(cur.mahaEnd), meaning: describe(cur.maha) },
    antardasha: { planet: cur.antar, from: fmtDate(cur.start), to: fmtDate(cur.end), meaning: describe(cur.antar) },
    upcomingAntardashas: upcoming,
  };
}

// =====================================================================
//  5. Input Parsing
// =====================================================================
async function parseInput(src) {
  const cityName = src.city || src.place || src.village || 'Kolkata';
  const found = await getLocationData(src);
  if (found.error) {
    return {
      error: found.error,
      ...(found.ambiguous ? { ambiguous: true, candidates: found.candidates } : {}),
    };
  }
  const loc = found.loc;
  setTz(loc.timezone);
  if (!src.date) return { error: "Birth date (YYYY-MM-DD) is required." };
  const birth = moment.tz(`${src.date} ${src.time || '12:00:00'}`, "YYYY-MM-DD HH:mm:ss", loc.timezone);
  if (!birth.isValid()) return { error: "Invalid date/time." };
  const g = String(src.gender || "").toLowerCase();
  const maleTokens = ["male", "m", ...(BN_KW.gender?.male || [])];
  const femaleTokens = ["female", "f", ...(BN_KW.gender?.female || [])];
  const gender = maleTokens.includes(g) ? "male" : femaleTokens.includes(g) ? "female" : "";
  return { cityName, loc, birth, gender };
}

// =====================================================================
//  6. /api/ask — Transit Cache & Timing Windows
// =====================================================================
let TR_CACHE = null;
function transitCache() {
  if (TR_CACHE) return TR_CACHE;
  TR_CACHE = [];
  for (let y = 1900; y <= 2100; y++) {
    for (let m = 1; m <= 12; m++) {
      const jd = swe.julday(y, m, 15, 6, C.SE_GREG_CAL);
      const sign = (id) => Math.floor(norm(swe.calc_ut(jd, id, FLAGS).data[0]) / 30);
      TR_CACHE.push({
        ms: Date.UTC(y, m - 1, 15, 6),
        jup: sign(C.SE_JUPITER), sat: sign(C.SE_SATURN), rahu: sign(C.SE_MEAN_NODE),
      });
    }
  }
  return TR_CACHE;
}

function buildRoles(cfg, natal, gender) {
  const roles = {};
  const add = (p, r) => { (roles[p] = roles[p] || []).push(r); };
  for (const h of cfg.houses) {
    add(RASHI_LORD[(natal.lagnaIdx + h - 1) % 12], `${ord(h)} house lord`);
    for (const [n, b] of Object.entries(natal.bodies)) {
      if (houseFrom(b.rashiIdx, natal.lagnaIdx) === h) add(n, `placed in ${ord(h)} house`);
    }
  }
  if (cfg.karakas) for (const k of cfg.karakas(gender)) add(k, "Significator (Karaka)");
  return roles;
}

function findWindows(cfg, natal, timeline, birthMs, nowMs, gender) {
  const roles = buildRoles(cfg, natal, gender);
  const targets = new Set();
  for (const h of cfg.target) {
    const sIdx = (natal.lagnaIdx + h - 1) % 12;
    targets.add(sIdx);
    targets.add(natal.bodies[RASHI_LORD[sIdx]].rashiIdx);
  }
  const touches = (p, asp) => [...targets].some(t => asp.includes(((t - p + 12) % 12) + 1));
  const maxAge = cfg.max || 85;

  // Monthly score: Dasha (Maha 1 + Antar 2 + Pratyantar 1) + Transit (0-2)
  const rows = [];
  for (const x of transitCache()) {
    if (x.ms < birthMs + cfg.min * YEAR_MS || x.ms > birthMs + maxAge * YEAR_MS) continue;
    const c = chainAt(timeline, x.ms, 1);
    if (!c || !roles[c.antar]) continue;
    const dScore = (roles[c.maha] ? 1 : 0) + 2 + (c.pratyantar && roles[c.pratyantar.lord] ? 1 : 0);
    const sat = touches(x.sat, [1, 3, 7, 10]);
    const tScore = cfg.mode === "good"
      ? (sat ? 1 : 0) + (touches(x.jup, [1, 5, 7, 9]) ? 1 : 0)
      : (sat ? 1 : 0) + (touches(x.rahu, [1, 7]) ? 1 : 0);
    const score = dScore + tScore;
    if (score >= 4) rows.push({ ms: x.ms, maha: c.maha, antar: c.antar, score });
  }

  // Merge consecutive months within the same Maha-Antardasha into a single window
  const wins = [];
  for (const r of rows) {
    const last = wins[wins.length - 1];
    if (last && last.maha === r.maha && last.antar === r.antar && r.ms - last.endMs <= 32 * 86400000) {
      last.endMs = r.ms; last.peak = Math.max(last.peak, r.score);
    } else wins.push({ maha: r.maha, antar: r.antar, startMs: r.ms, endMs: r.ms, peak: r.score });
  }

  const gochar = cfg.mode === "good" ? "Jupiter & Saturn transit" : "Saturn & Rahu/Ketu transit";
  const DAY = 86400000;
  const out = wins.map(w => {
    // Specific dates for signifying Pratyantar and Sookshma periods within the window
    const c = chainAt(timeline, w.startMs, 0);
    const lo = w.startMs - 15 * DAY, hi = w.endMs + 15 * DAY;
    const subs = [];
    if (c) {
      for (const pr of kids(antarNode(c.per))) {
        if (pr.end < lo || pr.start > hi || !roles[pr.lord]) continue;
        const sk = kids(pr).filter(k => k.end >= lo && k.start <= hi && roles[k.lord]).slice(0, 3)
          .map(k => ({ lord: k.lord, from: fmtDate(k.start), to: fmtDate(k.end) }));
        subs.push({ pratyantar: { lord: pr.lord, from: fmtDate(pr.start), to: fmtDate(pr.end) }, sookshma: sk });
        if (subs.length >= 3) break;
      }
    }
    const strengthCode = w.peak >= 5 ? "strong" : "moderate";
    return {
      from: fmtMon(w.startMs),
      to: fmtMon(w.endMs),
      months: Math.round((w.endMs - w.startMs) / (30.4 * DAY)) + 1,
      strength: strengthCode === "strong" ? "Strong" : "Moderate",
      strengthCode,
      score: w.peak,
      dasha: `${w.maha}-${w.antar}`,
      why: `${w.maha} Mahadasha${roles[w.maha] ? ` (${roles[w.maha].join(", ")})` : ""} + ${w.antar} Antardasha (${roles[w.antar].join(", ")}) + ${gochar}`,
      bestSubPeriods: subs,
      startMs: w.startMs, endMs: w.endMs,
    };
  });

  const strip = ({ startMs, endMs, ...rest }) => rest;
  const past = out.filter(w => w.endMs < nowMs)
    .sort((a, b) => b.score - a.score || b.months - a.months).slice(0, 3)
    .sort((a, b) => a.startMs - b.startMs).map(w => ({ ...strip(w), status: "Past", statusCode: "past" }));
  const future = out.filter(w => w.endMs >= nowMs).slice(0, 4)
    .map(w => {
      const isOngoing = w.startMs <= nowMs;
      return {
        ...strip(w),
        ongoing: isOngoing,
        status: isOngoing ? "Ongoing" : "Future",
        statusCode: isOngoing ? "ongoing" : "future",
      };
    });
  return { past, future };
}

// =====================================================================
//  7. Natal Chart Indications by Topic
// =====================================================================
const supportLine = (label, natal, lord) => {
  const h = hOf(natal, lord);
  return [1, 4, 5, 7, 9, 10, 11].includes(h)
    ? `${label}: lord ${lord} is well-placed (${ord(h)} house), supportive.`
    : `${label}: lord ${lord} is in ${ord(h)} house; patience and mutual understanding are needed.`;
};

function marriageNatal(natal, gender) {
  const l7 = lordOfHouse(natal, 7);
  const occ = occupants(natal, 7);
  const lines = [`7th house is ${RASHI_NAMES[(natal.lagnaIdx + 6) % 12]}, 7th lord ${l7} is in ${ord(hOf(natal, l7))} house (${HOUSE_THEME[hOf(natal, l7)]}).`];
  if (occ.length) lines.push(`Placed in 7th house: ${occ.join(", ")}.`);
  const delay = [1, 4, 5, 7].includes(hOf(natal, "Shani")) || occ.includes("Rahu") || occ.includes("Ketu");
  lines.push(delay
    ? "Influence of Saturn/Rahu-Ketu suggests some delay or extra deliberation before marriage."
    : "No strong indicators of major delay in marriage in the chart.");
  if ([1, 4, 7, 8, 12].includes(hOf(natal, "Mangal"))) lines.push("Manglik Dosha is present: extra patience and understanding with partner are advised.");
  const k = gender === "female" ? "Guru" : "Shukra";
  const d = dignity(k, natal.bodies[k].rashiIdx);
  if (d) lines.push(`Marriage Karaka ${k} is ${d}.`);
  return lines;
}

function spouseNatal(natal) {
  const s7 = (natal.lagnaIdx + 6) % 12;
  const l7 = lordOfHouse(natal, 7);
  const lines = [
    `7th house is ${RASHI_NAMES[s7]}: partner is generally ${SPOUSE_BY_SIGN[s7]}.`,
    `With 7th lord ${l7} (${PLANET_NATURE[l7]}) in ${ord(hOf(natal, l7))} house, the core theme of partnership is ${HOUSE_THEME[hOf(natal, l7)]}.`,
  ];
  const occ = occupants(natal, 7);
  if (occ.length) lines.push(`${occ.join(", ")} in the 7th house may color the partner's nature (${occ.map(o => PLANET_NATURE[o]).join("; ")}).`);
  return lines;
}

function childrenNatal(natal) {
  const l5 = lordOfHouse(natal, 5);
  let score = 0;
  const lines = [];
  if ([1, 4, 5, 7, 9, 10, 11].includes(hOf(natal, l5))) { score++; lines.push(`5th lord ${l5} is well-placed (${ord(hOf(natal, l5))} house).`); }
  else lines.push(`5th lord ${l5} is in ${ord(hOf(natal, l5))} house.`);
  const gDigCode = dignityCode("Guru", natal.bodies.Guru.rashiIdx);
  if (![6, 8, 12].includes(hOf(natal, "Guru")) && gDigCode !== "debilitated") { score++; lines.push("Putrakaraka Jupiter is not weakened."); }
  const occ = occupants(natal, 5);
  if (occ.some(p => ["Guru", "Shukra", "Budha"].includes(p))) { score++; lines.push("Benefic planet placed in 5th house."); }
  if (occ.some(p => ["Shani", "Mangal", "Rahu", "Ketu"].includes(p))) { score--; lines.push("Malefic influence in 5th house: may require extra time or patience."); }
  const strength = score >= 2 ? "Strong" : score === 1 ? "Moderate" : "Needs patience & planning";
  lines.push(`Progeny prospects: ${strength}. Exact number of children cannot be reliably determined from astrology, so no count is stated.`);
  return lines;
}

function careerNatal(natal) {
  const l10 = lordOfHouse(natal, 10);
  const h10 = hOf(natal, l10);
  const l6 = lordOfHouse(natal, 6);
  const h6 = hOf(natal, l6);
  const l7 = lordOfHouse(natal, 7);
  const h7 = hOf(natal, l7);
  let govt = 0, priv = 0, jobScore = 0, bizScore = 0;
  const why = [];
  const jbWhy = [];
  const sunH = hOf(natal, "Surya");

  if (["Surya", "Mangal", "Guru", "Chandra"].includes(l10)) { govt++; why.push(`10th lord ${l10} is a royal/authority planet`); }
  if (["Budha", "Shukra", "Rahu", "Shani"].includes(l10)) { priv++; why.push(`10th lord ${l10} leans toward business/service/technology`); }
  if ([1, 9, 10, 11].includes(sunH) || dignityCode("Surya", natal.bodies.Surya.rashiIdx) !== "normal") { govt++; jobScore++; why.push("Sun is in a strong position"); }
  if (occupants(natal, 10).includes("Rahu") || [6, 7, 11].includes(h10)) { priv++; why.push("Rahu / 10th lord placement favors private sector or business"); }
  if (hOf(natal, "Shani") === 10) { govt++; priv++; jobScore++; why.push("Saturn's 10th house influence: long-term service or high responsibility"); }

  // Job (6th) vs Business (7th + Mercury)
  if ([1, 6, 10, 11].includes(h6) || dignityCode(l6, natal.bodies[l6].rashiIdx) !== "normal") {
    jobScore += 2;
    jbWhy.push(`6th lord ${l6} in ${ord(h6)} house supports structured service/employment`);
  }
  if (h10 === 6 || occupants(natal, 6).length > 0) {
    jobScore++;
    jbWhy.push("Active 6th house favors salaried job or institutional service");
  }
  if ([1, 2, 7, 10, 11].includes(h7) || dignityCode(l7, natal.bodies[l7].rashiIdx) !== "normal") {
    bizScore += 2;
    jbWhy.push(`7th lord ${l7} in ${ord(h7)} house supports independent business or partnership`);
  }
  if (h10 === 7 || h10 === 11 || [1, 2, 5, 7, 10, 11].includes(hOf(natal, "Budha"))) {
    bizScore++;
    jbWhy.push(`Mercury (trade Karaka) in ${ord(hOf(natal, "Budha"))} house favors commerce/business`);
  }

  const tendency = govt > priv ? "Stronger inclination toward government or institutional service"
    : priv > govt ? "Stronger inclination toward private sector or business" : "Balanced prospects for both government and private/business roles";
  const jbVerdict = bizScore > jobScore
    ? "Job vs Business Verdict: Business / Independent Venture is stronger than a regular salaried Job."
    : jobScore > bizScore
    ? "Job vs Business Verdict: Salaried Job / Service is stronger than Business."
    : "Job vs Business Verdict: Both Job and Business are equally supported (you can start with a job and grow an independent venture).";

  return [
    `10th lord ${l10} in ${ord(h10)} house: primary career theme is ${HOUSE_THEME[h10]}.`,
    `${tendency}.`,
    jbVerdict,
    ...jbWhy.map(w => `Why (Job/Business): ${w}.`),
    ...why.map(w => `Reason: ${w}.`),
    "Securing government employment also depends on exam performance and job market conditions, not the chart alone.",
  ];
}

function educationNatal(natal) {
  const l4 = lordOfHouse(natal, 4);
  const l5 = lordOfHouse(natal, 5);
  const l9 = lordOfHouse(natal, 9);
  const STREAM_MAP = {
    Budha: "Commerce, Accounting, Finance, IT, Data Science & Communication",
    Guru: "Law, Teaching, Management, Economics, Banking & Philosophy",
    Mangal: "Engineering, Technology, Medicine/Surgery, Defense & Technical Sciences",
    Shukra: "Arts, Design, Architecture, Media, Literature & Hospitality",
    Surya: "Administration, Political Science, Medicine & Leadership Studies",
    Chandra: "Psychology, Biology, Nursing, Hospitality & Social Sciences",
    Shani: "Civil/Mechanical Engineering, Law, Geology, History & Research",
    Rahu: "Computer Science, AI, Electronics, Aviation & Foreign Languages",
    Ketu: "Pure Sciences, Research, Medicine, Mathematics & Spiritual/Occult Studies",
  };
  const candidates = [l5, l4, ...occupants(natal, 5), ...occupants(natal, 4), l9];
  const primary = candidates.find((p) => STREAM_MAP[p]) || "Budha";
  const secondary = candidates.find((p) => p !== primary && STREAM_MAP[p]);
  const sText = STREAM_MAP[primary] + (secondary ? ` · Secondary: ${STREAM_MAP[secondary]}` : "");
  return [
    `Recommended Study Streams: ${sText}.`,
    `Why: 5th lord (intellect/degree) is ${l5} in ${ord(hOf(natal, l5))} house and 4th lord (foundation) is ${l4} in ${ord(hOf(natal, l4))} house.`,
    `Higher education (9th lord ${l9} in ${ord(hOf(natal, l9))} house): supports ${HOUSE_THEME[hOf(natal, l9)]}.`,
  ];
}

function healthNatal(natal) {
  const ll = lordOfHouse(natal, 1);
  const lines = [`Ascendant lord ${ll} is in ${ord(hOf(natal, ll))} house.`];
  if ([6, 8, 12].includes(hOf(natal, ll))) lines.push("With the Ascendant lord in a dusthana house, regular health care and lifestyle discipline are especially important.");
  else lines.push("Ascendant lord's placement is reasonably supportive of vitality.");
  if (occupants(natal, 1).some(p => ["Shani", "Rahu", "Ketu", "Mangal"].includes(p))) lines.push("Malefic influence on the Ascendant: be mindful of fatigue or stress-related issues.");
  lines.push("These are general tendencies only. Astrology cannot diagnose illnesses or predict recovery dates; consult a doctor for medical concerns.");
  return lines;
}

function parentNatal(natal, base, who, karaka) {
  const lord = lordOfHouse(natal, base);
  const lines = [`Lord of ${who}'s house (${ord(base)}) is ${lord} in ${ord(hOf(natal, lord))} house; Karaka ${karaka} is in ${ord(hOf(natal, karaka))} house.`];
  const weak = [6, 8, 12].includes(hOf(natal, lord)) || dignityCode(karaka, natal.bodies[karaka].rashiIdx) === "debilitated";
  lines.push(weak ? `Extra care for ${who} may be needed during sensitive periods.` : `${who}'s house is reasonably well protected.`);
  lines.push("This reflects general tendencies only, with no claims about specific illnesses or lifespan. Regular checkups are always best.");
  return lines;
}

function friendsNatal(natal) {
  const l11 = lordOfHouse(natal, 11);
  const lines = [supportLine("Friends & social circle (11th house)", natal, l11)];
  const OCC = {
    Rahu: "Unusual, online, or foreign friendships",
    Shani: "Fewer but long-lasting, older, or mature friends",
    Guru: "Wise and supportive friends",
    Shukra: "Sociable and artistic friends",
    Budha: "Intelligent and communicative friends",
    Mangal: "Energetic yet argumentative friends",
    Surya: "Influential friends, though ego clashes are possible",
    Chandra: "Emotional and caring friends",
    Ketu: "Few but selfless friendships",
  };
  for (const p of occupants(natal, 11)) lines.push(`${p} in 11th house: ${OCC[p]}.`);
  return lines;
}

function siblingsNatal(natal) {
  const lines = [
    supportLine("Younger siblings (3rd house)", natal, lordOfHouse(natal, 3)),
    supportLine("Elder siblings (11th house)", natal, lordOfHouse(natal, 11)),
  ];
  const m = natal.bodies.Mangal;
  if (dignityCode("Mangal", m.rashiIdx) === "debilitated" || [6, 8, 12].includes(hOf(natal, "Mangal"))) {
    lines.push("Sibling Karaka Mars is weak: communicate openly to avoid misunderstandings or distance.");
  } else lines.push("Sibling Karaka Mars is reasonably supportive.");
  lines.push("No specific claims are made regarding the number of siblings or their personal futures.");
  return lines;
}

function relativesNatal(natal) {
  return [
    supportLine("Paternal relatives / cousins (3rd house)", natal, lordOfHouse(natal, 3)),
    supportLine("Family environment (4th house)", natal, lordOfHouse(natal, 4)),
    supportLine("Maternal relatives (6th house)", natal, lordOfHouse(natal, 6)),
  ];
}

function foreignNatal(natal) {
  const l12 = lordOfHouse(natal, 12), l9 = lordOfHouse(natal, 9);
  const l10 = lordOfHouse(natal, 10), ll = lordOfHouse(natal, 1);
  let score = 0;
  const lines = [];
  if (hOf(natal, l12) === 9 || hOf(natal, l9) === 12) { score += 2; lines.push("Connection between 9th and 12th houses: primary indicator of foreign travel."); }
  if (hOf(natal, ll) === 12 || hOf(natal, l12) === 1) { score++; lines.push("Link between Ascendant and 12th house: tendency to live away from birthplace."); }
  if ([1, 4, 7, 9, 10, 12].includes(hOf(natal, "Rahu"))) { score++; lines.push(`Rahu in ${ord(hOf(natal, "Rahu"))} house: foreign connections and unfamiliar environments.`); }
  if ([0, 3, 6, 9].includes(natal.lagnaIdx) || [0, 3, 6, 9].includes(natal.bodies[l12].rashiIdx)) { score++; lines.push("Movable Ascendant or 12th lord in movable sign: strong tendency for travel and relocation."); }
  if ([12, 9, 3].includes(hOf(natal, l10))) { score++; lines.push(`10th lord ${l10} in ${ord(hOf(natal, l10))} house: career opportunities abroad or in distant places.`); }
  if (occupants(natal, 4).some(p => ["Rahu", "Ketu", "Shani"].includes(p))) { score++; lines.push("Rahu/Ketu/Saturn in 4th house: indication of living away from homeland."); }
  const strength = score >= 3 ? "Strong" : score >= 1 ? "Moderate" : "Low (possibilities of work in a distant city if not abroad)";
  lines.push(`Foreign prospects: ${strength}.`);
  lines.push("Moving abroad depends on visas, job markets, and financial readiness; the chart shows timing and tendencies only.");
  return lines;
}

// =====================================================================
//  8. Remedies
// =====================================================================
const weakPlanet = (natal, p) =>
  dignityCode(p, natal.bodies[p].rashiIdx) === "debilitated" || [6, 8, 12].includes(hOf(natal, p));

function buildRemedies(key, cfg, natal, gender, timeline, nowMs) {
  const roles = buildRoles(cfg, natal, gender);
  const cur = timeline.periods.find(p => nowMs >= p.start && nowMs < p.end);
  const cand = [];
  if (cur) for (const p of [cur.antar, cur.maha]) {
    if (roles[p]) cand.push([p, `Currently running ${p} Dasha, which is a significator for this topic`]);
  }
  for (const p of Object.keys(roles)) {
    if (natal.bodies[p] && weakPlanet(natal, p)) cand.push([p, `${p} is debilitated or placed in a challenging house in the natal chart`]);
  }
  const seen = new Set();
  const traditional = [];
  for (const [p, reason] of cand) {
    if (!seen.has(p) && traditional.length < 2) { seen.add(p); traditional.push({ planet: p, reason, ...PLANET_REMEDY[p] }); }
  }
  return { practical: TOPIC_PRACTICAL[key] || [], traditional, note: REMEDY_NOTE };
}

// =====================================================================
//  10. Sub-Dasha Levels: Pratyantar, Sookshma, Prana
// =====================================================================
function kids(node) {
  if (node._kids) return node._kids;
  const idx = DASHA.findIndex(d => d[0] === node.lord);
  const total = node.end - node.start;
  let cursor = node.start;
  node._kids = [];
  for (let j = 0; j < 9; j++) {
    const [lord, yrs] = DASHA[(idx + j) % 9];
    const len = total * yrs / 120;
    node._kids.push({ lord, start: cursor, end: cursor + len });
    cursor += len;
  }
  return node._kids;
}

const antarNode = (per) => per.node || (per.node = { lord: per.antar, start: per.start, end: per.end });
const SUB_LEVELS = ["pratyantar", "sookshma", "prana"];

// Dasha chain at a moment: Maha -> Antar -> Pratyantar -> Sookshma -> Prana
function chainAt(timeline, ms, depth = 3) {
  const per = timeline.periods.find(p => ms >= p.start && ms < p.end);
  if (!per) return null;
  const chain = { maha: per.maha, antar: per.antar, per };
  let cur = antarNode(per);
  for (let i = 0; i < depth && i < SUB_LEVELS.length; i++) {
    const k = kids(cur).find(c => ms >= c.start && ms < c.end);
    if (!k) break;
    chain[SUB_LEVELS[i]] = k;
    cur = k;
  }
  return chain;
}

// =====================================================================
//  11. Planetary Strength & Dasha Results
// =====================================================================
const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const ratingCodeOf = (s) => s >= 3 ? "auspicious" : s >= 1 ? "fair" : s === 0 ? "mixed" : s >= -2 ? "difficult" : "challenging";
const RATING_LABELS = {
  auspicious: "Auspicious",
  fair: "Fairly Auspicious",
  mixed: "Mixed",
  difficult: "Somewhat Difficult",
  challenging: "Challenging",
};
const ratingOf = (s) => RATING_LABELS[ratingCodeOf(s)];
const aspectsOnRashi = (natal, h, exceptPlanet) => Object.keys(natal.bodies)
  .filter(q => q !== exceptPlanet && ASPECTS[q].includes(((h - hOf(natal, q) + 12) % 12) + 1));

function planetScore(natal, p) {
  const b = natal.bodies[p];
  const h = hOf(natal, p);
  const owned = housesOwned(p, natal.lagnaIdx);
  const OWN = { 1: 2, 2: 0, 3: -1, 4: 1, 5: 2, 6: -2, 7: 0, 8: -2, 9: 2, 10: 1, 11: 1, 12: -1 };
  let score = 0;
  const reasons = [];
  for (const o of owned) score += OWN[o];
  if (owned.length) reasons.push(`Lord of ${owned.map(ord).join(" & ")} house`);

  if (NAT_MALEFIC.includes(p) && [3, 6, 11].includes(h)) { score += 1; reasons.push(`Malefic in ${ord(h)} house (Upachaya) gives favorable results`); }
  else if ([1, 4, 5, 7, 9, 10, 11].includes(h)) { score += 1; reasons.push(`Well-placed in ${ord(h)} house`); }
  else if (DUSTHANA.includes(h)) { score -= 2; reasons.push(`Placed in ${ord(h)} house (Dusthana)`); }
  else reasons.push(`Placed in ${ord(h)} house`);

  const dgCode = dignityCode(p, b.rashiIdx);
  if (dgCode === "exalted") { score += 2; reasons.push("Exalted"); }
  else if (dgCode === "own") { score += 1; reasons.push("Own Sign"); }
  else if (dgCode === "debilitated") { score -= 2; reasons.push("Debilitated"); }

  if (COMBUST_DEG[p] && angDiff(b.lon, natal.bodies.Surya.lon) < COMBUST_DEG[p]) { score -= 1; reasons.push("Combust near Sun"); }

  for (const q of aspectsOnRashi(natal, h, p)) {
    if (q === "Guru") { score += 1; reasons.push("Aspected by Jupiter"); }
    else if (["Shani", "Mangal", "Rahu", "Ketu"].includes(q)) { score -= 1; reasons.push(`Aspected by ${q}`); }
  }
  score = Math.max(-6, Math.min(6, score));
  const ratingCode = ratingCodeOf(score);
  return { score, rating: RATING_LABELS[ratingCode], ratingCode, reasons, h, owned };
}

// Expected good and challenging results during a planet's Dasha
function periodMeaning(natal, p) {
  const ps = planetScore(natal, p);
  const rel = [...new Set([...ps.owned, ps.h])];
  const good = [], bad = [];
  for (const x of rel) {
    const R = HOUSE_RESULTS[x];
    const dus = DUSTHANA.includes(x);
    if (ps.score >= 1) { if (dus) bad.push(R.bad[0]); else good.push(...R.good.slice(0, 2)); }
    else if (ps.score <= -1) bad.push(...R.bad.slice(0, 2));
    else { good.push(R.good[0]); bad.push(R.bad[0]); }
  }
  return {
    planet: p, rating: ps.rating, ratingCode: ps.ratingCode, score: ps.score,
    themes: rel.map(x => `${ord(x)} house (${HOUSE_THEME[x]})`),
    reasons: ps.reasons,
    good: [...new Set(good)], bad: [...new Set(bad)],
  };
}

// Sub-period level (Antar/Pratyantar/Sookshma): combines relation with parent lord
function levelResult(natal, parentLord, lord) {
  const base = periodMeaning(natal, lord);
  let score = base.score;
  const rel = houseFrom(natal.bodies[lord].rashiIdx, natal.bodies[parentLord].rashiIdx);
  let relation;
  if (DUSTHANA.includes(rel)) { score -= 1; relation = `${lord} is ${ord(rel)} from ${parentLord}: lower harmony, tendency for delays or obstacles`; }
  else if ([1, 4, 5, 7, 9, 10, 11].includes(rel)) { score += 1; relation = `${lord} is ${ord(rel)} from ${parentLord}: harmonious, results flow more easily`; }
  else relation = `${lord} is ${ord(rel)} from ${parentLord}: mixed harmony`;
  if (parentLord !== lord) {
    if (FRIENDS[parentLord].f.includes(lord)) { score += 1; relation += "; natural friend"; }
    else if (FRIENDS[parentLord].e.includes(lord)) { score -= 1; relation += "; natural enemy"; }
  }
  const ratingCode = ratingCodeOf(score);
  return { ...base, score, rating: RATING_LABELS[ratingCode], ratingCode, relation };
}

// =====================================================================
//  12. Analysis of All 12 Houses
// =====================================================================
function houseAnalysis(natal) {
  const out = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (natal.lagnaIdx + h - 1) % 12;
    const lord = RASHI_LORD[signIdx];
    const lh = hOf(natal, lord);
    const occ = occupants(natal, h);
    const asp = Object.keys(natal.bodies).filter(p => hOf(natal, p) !== h && ASPECTS[p].includes(((h - hOf(natal, p) + 12) % 12) + 1));
    let s = 0;
    const notes = [];

    if ([1, 4, 5, 7, 9, 10].includes(lh)) { s += 1; notes.push(`Lord ${lord} in ${ord(lh)} house (favorable)`); }
    else if (DUSTHANA.includes(lh)) {
      if (DUSTHANA.includes(h)) { s += 1; notes.push(`Lord ${lord} in Dusthana: Dusthana lord in Dusthana produces Vipareeta Rajayoga-like resilience`); }
      else { s -= 1.5; notes.push(`Lord ${lord} in ${ord(lh)} house (Dusthana)`); }
    } else notes.push(`Lord ${lord} in ${ord(lh)} house`);

    const dg = dignity(lord, natal.bodies[lord].rashiIdx);
    const dgCode = dignityCode(lord, natal.bodies[lord].rashiIdx);
    if (dgCode === "exalted" || dgCode === "own") { s += 1; notes.push(`Lord is ${dg}`); }
    else if (dgCode === "debilitated") { s -= 1; notes.push("Lord is Debilitated"); }

    for (const p of occ) {
      if (NAT_BENEFIC.includes(p)) { s += 1; notes.push(`${p} (benefic) occupies this house`); }
      else if ([3, 6, 10, 11].includes(h)) { s += 0.5; notes.push(`${p} in Upachaya house, gives constructive results`); }
      else { s -= 1; notes.push(`${p} (malefic) occupies this house`); }
    }
    for (const p of asp) {
      if (p === "Guru") { s += 1; notes.push("Aspected by Jupiter"); }
      else if (["Shukra", "Budha", "Chandra"].includes(p)) { s += 0.5; notes.push(`Aspected by ${p}`); }
      else if (["Shani", "Mangal", "Rahu", "Ketu"].includes(p)) { s -= 0.5; notes.push(`Aspected by ${p}`); }
    }

    const strengthCode = s >= 2 ? "strong" : s >= 0.5 ? "moderate_good" : s > -1 ? "mixed" : "weak";
    const strength = { strong: "Strong", moderate_good: "Moderately Good", mixed: "Mixed", weak: "Weak" }[strengthCode];
    const R = HOUSE_RESULTS[h];
    const modArr = R.moderate || [];
    const inChart = strengthCode === "strong" ? { good: R.good, moderate: [], bad: [] }
      : strengthCode === "moderate_good" ? { good: R.good.slice(0, 2), moderate: modArr, bad: R.bad.slice(0, 1) }
      : strengthCode === "mixed" ? { good: R.good.slice(0, 1), moderate: modArr, bad: R.bad.slice(0, 1) }
      : { good: R.good.slice(0, 1), moderate: [], bad: R.bad };

    out.push({
      house: h, theme: HOUSE_THEME[h], sign: RASHI_NAMES[signIdx], lord, lordIn: lh,
      occupants: occ, aspectedBy: asp, strength, strengthCode, notes,
      note: DUSTHANA.includes(h) ? "Dusthana house: 'Strong' here means its themes are active — bringing competition, foreign ties, or research alongside challenges" : undefined,
      inThisChart: inChart,
      ifGood: R.good, ifModerate: modArr, ifBad: R.bad,
    });
  }
  return out;
}

// =====================================================================
//  13. Complete Planetary Table
// =====================================================================
function planetTable(natal) {
  const span = 360 / 27;
  return Object.entries(natal.bodies).map(([name, b]) => {
    const h = hOf(natal, name);
    const ps = planetScore(natal, name);
    const nIdx = Math.floor(b.lon / span);
    const nakName = NAKSHATRAS[nIdx];
    const pada = Math.floor((b.lon % span) / (span / 4)) + 1;
    const nak = NAKSHATRA_DETAILS[nakName];
    const padaInfo = nak && nak.padas ? nak.padas[String(pada)] : null;
    const pp = PLANET_PREDICTIONS[name] || {};
    const activeTier = (ps.ratingCode === "auspicious" || ps.ratingCode === "fairly_auspicious")
      ? "good" : (ps.ratingCode === "mixed" ? "moderate" : "bad");
    const dgCode = dignityCode(name, b.rashiIdx);
    return {
      planet: name,
      ...formatPos(b.lon, b.speed, b.retro ? "Retrograde" : "Direct"),
      nakshatra: nakName,
      pada,
      nakshatraDetail: nak ? {
        lord: nak.lord,
        gana: nak.gana,
        deity: nak.deity,
        symbol: nak.symbol,
        good: nak.good,
        moderate: nak.moderate,
        bad: nak.bad,
        padaInfo,
      } : null,
      house: h,
      owns: housesOwned(name, natal.lagnaIdx),
      dignity: dignity(name, b.rashiIdx),
      dignityCode: dgCode,
      combust: !!(COMBUST_DEG[name] && angDiff(b.lon, natal.bodies.Surya.lon) < COMBUST_DEG[name]),
      conjunctWith: Object.keys(natal.bodies).filter(q => q !== name && natal.bodies[q].rashiIdx === b.rashiIdx),
      aspectsHouses: ASPECTS[name].map(o => ((h + o - 2) % 12) + 1),
      aspectedBy: aspectsOnRashi(natal, h, name),
      rating: ps.rating, ratingCode: ps.ratingCode, score: ps.score, reasons: ps.reasons,
      predictionTiers: pp,
      activePrediction: pp[activeTier] || "",
      effect: `${name} in ${ord(h)} house (${HOUSE_THEME[h]}): influences ${PLANET_NATURE[name]}. ${ps.rating}.`,
    };
  });
}

// =====================================================================
//  14. Yogas (Planetary Combinations)
// =====================================================================
function detectYogas(natal) {
  const B = natal.bodies;
  const out = [];
  const seen = new Set();
  const TYPE_LABELS = { auspicious: "Auspicious", inauspicious: "Inauspicious", mixed: "Mixed" };
  const add = (name, typeCode, meaning) => {
    if (!seen.has(name)) {
      seen.add(name);
      out.push({ name, type: TYPE_LABELS[typeCode], typeCode, meaning });
    }
  };
  const same = (a, b) => B[a].rashiIdx === B[b].rashiIdx;
  const moonIdx = B.Chandra.rashiIdx;
  const fromMoon = (p) => houseFrom(B[p].rashiIdx, moonIdx);
  const exchange = (a, b) => RASHI_LORD[B[a].rashiIdx] === b && RASHI_LORD[B[b].rashiIdx] === a;
  const seven = ["Surya", "Chandra", "Mangal", "Budha", "Guru", "Shukra", "Shani"];

  if ([1, 4, 7, 10].includes(fromMoon("Guru"))) add("Gajakesari Yoga", "auspicious", "Respect, wisdom, good reputation, and support in crises");
  if (same("Surya", "Budha")) add("Budhaditya Yoga", "auspicious", "Sharp intellect and capability (effect softens if Mercury is very close to Sun)");
  if (same("Chandra", "Mangal")) add("Chandra-Mangal Yoga", "mixed", "Drive and earning potential, though prone to emotional haste");

  const MP = { Mangal: "Ruchaka", Budha: "Bhadra", Guru: "Hamsa", Shukra: "Malavya", Shani: "Shasha" };
  for (const [p, n] of Object.entries(MP)) {
    const dgCode = dignityCode(p, B[p].rashiIdx);
    if ((dgCode === "exalted" || dgCode === "own") && [1, 4, 7, 10].includes(hOf(natal, p))) {
      add(`${n} Yoga (Panchamahapurusha)`, "auspicious", `${p} in own/exalted sign in a Kendra: notable success in ${PLANET_NATURE[p]}`);
    }
  }

  const kLords = [4, 7, 10].map(h => lordOfHouse(natal, h));
  const tLords = [5, 9].map(h => lordOfHouse(natal, h));
  for (const k of new Set(kLords)) if (tLords.includes(k)) add(`Yogakaraka ${k}`, "auspicious", `${k} rules both a Kendra and a Trikona: rise and status during its Dasha`);
  for (const k of new Set(kLords)) for (const t of new Set(tLords)) {
    if (k === t) continue;
    if (same(k, t)) add(`Rajayoga (${k}+${t} conjunction)`, "auspicious", "Union of Kendra and Trikona lords: position, honor, and success");
    else if (exchange(k, t)) add(`Rajayoga (${k}↔${t} exchange)`, "auspicious", "Mutual sign exchange of Kendra and Trikona lords: position, honor, and success");
  }

  const dLords = [...new Set([2, 5, 9, 11].map(h => lordOfHouse(natal, h)))];
  for (let i = 0; i < dLords.length; i++) for (let j = i + 1; j < dLords.length; j++) {
    if (same(dLords[i], dLords[j]) || exchange(dLords[i], dLords[j])) add(`Dhana Yoga (${dLords[i]}-${dLords[j]})`, "auspicious", "Connection of wealth, fortune, and income lords: financial gain potential");
  }

  for (const h of [6, 8, 12]) {
    const l = lordOfHouse(natal, h);
    if (DUSTHANA.includes(hOf(natal, l))) add(`Vipareeta Rajayoga (${ord(h)} lord in Dusthana)`, "auspicious", "Unexpected rise and recovery after setbacks");
  }

  // Sign exchange (Parivartana Yoga)
  for (let i = 0; i < seven.length; i++) for (let j = i + 1; j < seven.length; j++) {
    if (exchange(seven[i], seven[j])) add(`Parivartana Yoga (${seven[i]}↔${seven[j]})`, "mixed", "Mutual exchange links two houses strongly, amplifying both themes");
  }

  // 2nd and 12th from Moon
  const others = ["Mangal", "Budha", "Guru", "Shukra", "Shani"];
  const in2 = others.some(p => fromMoon(p) === 2), in12 = others.some(p => fromMoon(p) === 12);
  if (in2 && in12) add("Durudhara Yoga", "auspicious", "Planets flanking the Moon: comfort, wealth, and ease");
  else if (in2) add("Sunapha Yoga", "auspicious", "Self-earned wealth and reputation");
  else if (in12) add("Anapha Yoga", "auspicious", "Good health, personality, and renown");
  else {
    const conj = others.some(p => same(p, "Chandra"));
    const kendraSupport = [...others, "Surya"].some(p => [1, 4, 7, 10].includes(fromMoon(p)) && p !== "Surya");
    if (!conj && !kendraSupport) add("Kemadruma Yoga", "inauspicious", "Tendency toward emotional loneliness or financial ups and downs (mitigated by effort and family support)");
  }

  if ([1, 4, 7, 8, 12].includes(hOf(natal, "Mangal"))) {
    const dgCode = dignityCode("Mangal", B.Mangal.rashiIdx);
    const softened = dgCode === "own" || dgCode === "exalted";
    add("Manglik Dosha", softened ? "mixed" : "inauspicious", softened
      ? "Mars is in own or exalted sign, softening the dosha; patience in relationships is still wise"
      : "Extra patience and mutual understanding needed in marriage and partnerships");
  }

  const rl = B.Rahu.lon;
  const inArc = (lon) => ((lon - rl + 360) % 360) < 180;
  if (seven.every(p => inArc(B[p].lon)) || seven.every(p => !inArc(B[p].lon))) {
    add("Kaal Sarp Yoga", "inauspicious", "Tendency for struggle and delayed success; perseverance often brings major achievement later");
  }
  if (same("Guru", "Rahu")) add("Guru-Chandal Yoga", "inauspicious", "Confusion in beliefs or judgment; unconventional thinking");
  if (["Surya", "Chandra"].some(l => ["Rahu", "Ketu"].some(n => same(l, n)))) add("Grahan Yoga", "inauspicious", "Fluctuations in confidence or peace of mind");
  if (same("Shani", "Chandra")) add("Vish Yoga", "inauspicious", "Mental heaviness early on, leading to steadiness with age");

  for (const p of seven) {
    if (dignityCode(p, B[p].rashiIdx) === "debilitated") {
      const disp = RASHI_LORD[B[p].rashiIdx];
      if ([1, 4, 7, 10].includes(hOf(natal, disp)) || [1, 4, 7, 10].includes(fromMoon(disp))) {
        add(`Neechabhanga Rajayoga (${p})`, "auspicious", `Although ${p} is debilitated, its sign dispositor is in a Kendra, canceling weakness into positive results`);
      }
    }
  }
  const sar = ["Guru", "Shukra", "Budha"];
  if (sar.every(p => [1, 2, 4, 5, 7, 9, 10].includes(hOf(natal, p)))) add("Saraswati Yoga", "auspicious", "Mastery in learning, arts, and eloquence");

  return out;
}

// =====================================================================
//  15. Transits: Current Positions, Sade Sati History, Sign Ingresses, 12-Month Outlook
// =====================================================================
function saturnPhases(natal, birthMs, nowMs) {
  const moonIdx = natal.bodies.Chandra.rashiIdx;
  const MONTH = 30.4 * 86400000;
  // Capture Saturn's retrogressions across sign boundaries into raw segments first
  const runs = [];
  let cur = null;
  for (const x of transitCache()) {
    if (x.ms < birthMs || x.ms > birthMs + 85 * YEAR_MS) continue;
    const h = houseFrom(x.sat, moonIdx);
    if ([12, 1, 2, 4, 8].includes(h)) {
      if (cur && cur.house === h) cur.endMs = x.ms;
      else { if (cur) runs.push(cur); cur = { house: h, startMs: x.ms, endMs: x.ms }; }
    } else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);

  const statusCodeOf = (a, b) => b < nowMs ? "past" : a <= nowMs ? "ongoing" : "future";
  const STATUS_LABELS = { past: "Past", ongoing: "Ongoing", future: "Future" };
  const out = [];

  // Sade Sati: nearby segments in 12th -> 1st -> 2nd from Moon form one cycle
  const sade = runs.filter(r => [12, 1, 2].includes(r.house));
  const cycles = [];
  for (const r of sade) {
    const last = cycles[cycles.length - 1];
    if (last && r.startMs - last.endMs <= 3 * YEAR_MS) { last.runs.push(r); last.endMs = Math.max(last.endMs, r.endMs); }
    else cycles.push({ startMs: r.startMs, endMs: r.endMs, runs: [r] });
  }
  const PH = { 12: "1st Phase", 1: "Peak Phase (Most Intense)", 2: "Final Phase" };
  for (const c of cycles) {
    const parts = [12, 1, 2].map(h => {
      const rs = c.runs.filter(r => r.house === h);
      return rs.length ? { name: PH[h], from: fmtMon(Math.min(...rs.map(r => r.startMs))), to: fmtMon(Math.max(...rs.map(r => r.endMs))) } : null;
    }).filter(Boolean);
    const sc = statusCodeOf(c.startMs, c.endMs);
    out.push({
      startMs: c.startMs, phase: "Sade Sati", from: fmtMon(c.startMs), to: fmtMon(c.endMs),
      status: STATUS_LABELS[sc], statusCode: sc, parts,
      note: "Phase boundaries may overlap slightly when Saturn turns retrograde",
    });
  }

  // Dhaiya (4th & 8th from Moon): merge nearby segments in the same house
  for (const h of [4, 8]) {
    const merged = [];
    for (const r of runs.filter(x => x.house === h)) {
      const last = merged[merged.length - 1];
      if (last && r.startMs - last.endMs <= 18 * MONTH) last.endMs = r.endMs;
      else merged.push({ startMs: r.startMs, endMs: r.endMs });
    }
    for (const m of merged) {
      const sc = statusCodeOf(m.startMs, m.endMs);
      out.push({
        startMs: m.startMs,
        phase: h === 4 ? "Kantaka Shani (Dhaiya)" : "Ashtama Shani (Dhaiya)",
        from: fmtMon(m.startMs), to: fmtMon(m.endMs),
        status: STATUS_LABELS[sc], statusCode: sc,
      });
    }
  }
  return out.sort((a, b) => a.startMs - b.startMs).map(({ startMs, ...rest }) => rest);
}

function transitFull(natal, transit, nowMs, birthMs) {
  const moonIdx = natal.bodies.Chandra.rashiIdx;
  const positions = {};
  for (const name of ["Surya", "Chandra", "Mangal", "Budha", "Guru", "Shukra", "Shani", "Rahu", "Ketu"]) {
    const t = transit.bodies[name];
    const fromLagna = houseFrom(t.rashiIdx, natal.lagnaIdx);
    const fromMoon = houseFrom(t.rashiIdx, moonIdx);
    const favorable = GOCHAR_GOOD[name].includes(fromMoon);
    positions[name] = {
      ...formatPos(t.lon, t.speed, t.retro ? "Retrograde" : "Direct"),
      houseFromLagna: fromLagna, houseFromMoon: fromMoon, favorable,
      overNatalPlanets: Object.keys(natal.bodies).filter(q => natal.bodies[q].rashiIdx === t.rashiIdx),
      meaning: `${name} is in ${ord(fromLagna)} house from Ascendant (${HOUSE_THEME[fromLagna]}) and ${ord(fromMoon)} from Moon: ${favorable ? "Favorable" : "Mixed/Challenging"}.`,
    };
  }

  const cache = transitCache();
  const nowIdx = Math.max(0, cache.findIndex(x => x.ms >= nowMs));

  // Sign ingresses for Jupiter, Saturn, and Rahu-Ketu over the next 36 months (approx month)
  const ingresses = [];
  for (let i = nowIdx + 1; i < Math.min(cache.length, nowIdx + 37); i++) {
    for (const [key, name] of [["jup", "Guru"], ["sat", "Shani"], ["rahu", "Rahu/Ketu"]]) {
      if (cache[i][key] !== cache[i - 1][key]) {
        const sign = cache[i][key];
        ingresses.push({
          planet: name, aroundMonth: fmtMon(cache[i].ms),
          to: name === "Rahu/Ketu" ? `Rahu ${RASHI_NAMES[sign]}, Ketu ${RASHI_NAMES[(sign + 6) % 12]}` : RASHI_NAMES[sign],
          houseFromLagna: houseFrom(sign, natal.lagnaIdx), houseFromMoon: houseFrom(sign, moonIdx),
        });
      }
    }
  }

  const outlook12 = [];
  for (let i = nowIdx; i < Math.min(cache.length, nowIdx + 12); i++) {
    const jH = houseFrom(cache[i].jup, moonIdx), sH = houseFrom(cache[i].sat, moonIdx);
    const g = GOCHAR_GOOD.Guru.includes(jH), sa = GOCHAR_GOOD.Shani.includes(sH);
    const overallCode = g && sa ? "favorable" : g || sa ? "mixed" : "challenging";
    outlook12.push({
      month: fmtMon(cache[i].ms),
      guruFromMoon: jH, shaniFromMoon: sH, rahuFromMoon: houseFrom(cache[i].rahu, moonIdx),
      overall: overallCode === "favorable" ? "Favorable" : overallCode === "mixed" ? "Mixed" : "Time for Patience",
      overallCode,
    });
  }

  return { asOf: fmtDate(nowMs), positions, saturnPhases: saturnPhases(natal, birthMs, nowMs), ingresses, outlook12 };
}

// =====================================================================
//  16. Full Dasha Timeline, Current Chain, Level Listing
// =====================================================================
const statusCodeOf = (start, end, nowMs) => end < nowMs ? "past" : start <= nowMs ? "ongoing" : "future";
const statusOf = (start, end, nowMs) => ({ past: "Past", ongoing: "Ongoing", future: "Future" }[statusCodeOf(start, end, nowMs)]);

// 90-year Mahadasha and Antardasha overview from birth with auspicious & challenging effects
function dashaOverview(natal, timeline, nowMs, birthMs) {
  const limit = birthMs + 90 * YEAR_MS;
  return timeline.mahadashas.filter(m => m.end > birthMs && m.start < limit).map(m => {
    const mp = periodMeaning(natal, m.lord);
    const mStatusCode = statusCodeOf(m.start, m.end, nowMs);
    const antars = timeline.periods.filter(p => p.maha === m.lord && p.mahaStart === m.start && p.end > birthMs && p.start < limit).map(p => {
      const r = levelResult(natal, m.lord, p.antar);
      const aStatusCode = statusCodeOf(p.start, p.end, nowMs);
      return {
        antardasha: p.antar,
        from: p.start < birthMs ? "From birth" : fmtDate(p.start), to: fmtDate(p.end),
        fromISO: fmtISO(Math.max(p.start, birthMs)), toISO: fmtISO(p.end),
        status: statusOf(p.start, p.end, nowMs), statusCode: aStatusCode,
        rating: r.rating, ratingCode: r.ratingCode, relation: r.relation, themes: r.themes, good: r.good, bad: r.bad, reasons: r.reasons,
      };
    });
    return {
      mahadasha: m.lord,
      from: m.start < birthMs ? "From birth (active at birth)" : fmtDate(m.start), to: fmtDate(m.end),
      status: statusOf(m.start, m.end, nowMs), statusCode: mStatusCode,
      rating: mp.rating, ratingCode: mp.ratingCode, themes: mp.themes, reasons: mp.reasons, good: mp.good, bad: mp.bad,
      antardashas: antars,
    };
  });
}

const subLine = (natal, parentLord, n, withTime) => {
  const r = levelResult(natal, parentLord, n.lord);
  const f = withTime ? fmtDT : fmtDate;
  return { lord: n.lord, from: f(n.start), to: f(n.end), fromISO: fmtISO(n.start), toISO: fmtISO(n.end), rating: r.rating, ratingCode: r.ratingCode, relation: r.relation };
};

// Currently running: Maha -> Antar -> Pratyantar -> Sookshma -> Prana, plus upcoming sub-periods
function currentChain(natal, timeline, nowMs) {
  const c = chainAt(timeline, nowMs, 3);
  if (!c) return null;
  const mahaNode = timeline.mahadashas.find(m => nowMs >= m.start && nowMs < m.end);
  const res = {
    mahadasha: { lord: c.maha, from: fmtDate(mahaNode.start), to: fmtDate(mahaNode.end), ...periodMeaning(natal, c.maha) },
    antardasha: { lord: c.antar, from: fmtDate(c.per.start), to: fmtDate(c.per.end), ...levelResult(natal, c.maha, c.antar) },
  };
  let parent = c.antar;
  for (const lv of SUB_LEVELS) {
    if (!c[lv]) break;
    res[lv === "pratyantar" ? "pratyantardasha" : lv === "sookshma" ? "sookshmadasha" : "pranadasha"] = subLine(natal, parent, c[lv], lv !== "pratyantar");
    parent = c[lv].lord;
  }
  if (c.pratyantar) {
    res.upcomingPratyantar = kids(antarNode(c.per)).filter(k => k.start >= c.pratyantar.end).slice(0, 5).map(k => subLine(natal, c.antar, k, false));
    if (c.sookshma) {
      const out = [];
      const sibs = kids(antarNode(c.per));
      for (let i = sibs.indexOf(c.pratyantar); i >= 0 && i < sibs.length && out.length < 6; i++) {
        for (const k of kids(sibs[i])) {
          if (k.start >= c.sookshma.end) { out.push({ ...subLine(natal, sibs[i].lord, k, true), under: sibs[i].lord }); if (out.length >= 6) break; }
        }
      }
      res.upcomingSookshma = out;
    }
  }
  return res;
}

// List Dasha periods at any level within a date range
function listLevel(natal, timeline, level, fromMs, toMs, cap = 300) {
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
  return items.map(({ node, path }) => {
    const parent = path[path.length - 1];
    const r = levelResult(natal, parent, node.lord);
    return {
      path: [...path.slice(0), node.lord].join("-"),
      lord: node.lord, from: withTime ? fmtDT(node.start) : fmtDate(node.start), to: withTime ? fmtDT(node.end) : fmtDate(node.end),
      fromISO: fmtISO(node.start), toISO: fmtISO(node.end),
      rating: r.rating, ratingCode: r.ratingCode, relation: r.relation,
    };
  });
}

// =====================================================================
//  17. Event Verification (Dasha Match) & Marital Status
// =====================================================================
function verifyEvent(cfg, natal, timeline, ms, gender) {
  const roles = buildRoles(cfg, natal, gender);
  const c = chainAt(timeline, ms, 3);
  if (!c) return null;
  const m = !!roles[c.maha], a = !!roles[c.antar], pr = !!(c.pratyantar && roles[c.pratyantar.lord]);
  const verdict = a && (m || pr) ? "Dasha matches completely"
    : a || m ? "Partial match"
    : "Does not match: birth time may have a slight error or event occurred due to other factors";
  return {
    date: fmtDate(ms),
    dashaThen: `${c.maha}-${c.antar}${c.pratyantar ? "-" + c.pratyantar.lord : ""}${c.sookshma ? "-" + c.sookshma.lord : ""}`,
    mahadashaIsIndicator: m, antardashaIsIndicator: a, pratyantarIsIndicator: pr,
    verdict,
  };
}

function parseMaritalStatus(src, question) {
  const s = String((src && src.status) || "").trim().toLowerCase();
  if (["married", ...(BN_KW.marital?.statusMarried || [])].includes(s)) return "married";
  if (["unmarried", "single", ...(BN_KW.marital?.statusUnmarried || [])].includes(s)) return "unmarried";
  const q = String(question || "").slice(0, 1000).replace(/[\u2018\u2019]/g, "'");
  if (
    /\b(unmarried|single)\b|\bnot\s+(?:yet\s+|currently\s+|even\s+)?(?:been\s+|gotten\s+|got\s+)?married\b|\bnever\s+(?:been\s+|got\s+|gotten\s+)?married\b|\bhaven'?t\s+(?:been\s+|gotten\s+|got\s+)?married\b|\bhasn'?t\s+(?:been\s+|gotten\s+|got\s+)?married\b|\bdid(?:n't|\s+not)\s+(?:get\s+)?married\b/i.test(q) ||
    BN_KW.marital?.qUnmarriedRe?.test(q)
  ) return "unmarried";
  const futureOrHyp =
    /\b(?:get|getting|be|being|to\s+(?:get|be)|will\s+(?:i|we)\s+be)\s+married\b|\bwhen\s+(?:will|would|am|are|is|do|did|can|could|might|shall|should|i\s+am|i'm|we\s+are|we're)\b[^.?!]{0,160}\bmarried\b|\b(?:if|once|until|unless|provided|suppose|whether|before|after|by\s+the\s+time|assuming)\b[^.?!]{0,160}\bmarried\b|\b(?:will|would|could|might|shall|should)\b[^.?!]{0,160}\b(?:be|get|have\s+been)\s+married\b/i;
  const posMarried =
    /\b(?:i|we)\s+(?:am|are|was|were|got|have\s+been)\s+(?:already\s+|currently\s+|happily\s+|now\s+|still\s+|recently\s+)?married\b|\b(?:i'm|we're|i've\s+been|we've\s+been)\s+(?:already\s+|currently\s+|happily\s+|now\s+|still\s+|recently\s+)?married\b|^\s*(?:already|got)\s+married\b|^\s*married\s+(?:in\s+\d{4}|since\b|for\s+\d)/i;
  const sentences = q.split(/[.?!।]+/).map((part) => part.trim()).filter(Boolean);
  for (const part of sentences) {
    const bnMarried = Boolean(BN_KW.marital?.qMarriedRe?.test(part) && !BN_KW.marital?.qHypRe?.test(part));
    if ((posMarried.test(part) && !futureOrHyp.test(part)) || bnMarried) {
      return "married";
    }
  }
  return "unknown";
}

// =====================================================================
//  18. Life Report Summary
// =====================================================================
function lifeSummary(natal, timeline, nowMs, houses, yogas, chain) {
  const lines = [];
  lines.push(`Ascendant ${RASHI_NAMES[natal.lagnaIdx]}, Moon sign ${RASHI_NAMES[natal.bodies.Chandra.rashiIdx]}, Birth Nakshatra ${timeline.nakshatra} (Pada ${timeline.nakshatraPada}).`);
  if (chain) {
    lines.push(`Currently running ${chain.mahadasha.lord} Mahadasha (${chain.mahadasha.rating}) & ${chain.antardasha.lord} Antardasha (${chain.antardasha.rating}). ${chain.antardasha.relation}.`);
    if (chain.pratyantardasha) lines.push(`Pratyantar ${chain.pratyantardasha.lord} (${chain.pratyantardasha.from} – ${chain.pratyantardasha.to}): ${chain.pratyantardasha.rating}.`);
  }
  const strong = houses.filter(h => h.strengthCode === "strong").map(h => `${ord(h.house)} (${h.theme})`);
  const weak = houses.filter(h => h.strengthCode === "weak").map(h => `${ord(h.house)} (${h.theme})`);
  if (strong.length) lines.push(`Strong houses: ${strong.join("; ")}.`);
  if (weak.length) lines.push(`Houses needing extra care: ${weak.join("; ")}.`);
  const good = yogas.filter(y => y.typeCode === "auspicious").map(y => y.name);
  const bad = yogas.filter(y => y.typeCode === "inauspicious").map(y => y.name);
  if (good.length) lines.push(`Auspicious yogas: ${good.join(", ")}.`);
  if (bad.length) lines.push(`Cautionary yogas: ${bad.join(", ")}.`);
  return lines;
}

// =====================================================================
//  19. Topic Detection & Answer Generation (with Marital Status & Verification)
// =====================================================================
const normQuery = (s) => String(s || "").normalize("NFC").replace(/\u09AF\u09BC/g, "\u09DF").toLowerCase();
const matchKeyword = (text, kw) => {
  const k = normQuery(kw);
  if (!k) return false;
  if (/^[a-z0-9\s-]+$/.test(k)) {
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("\\b" + esc + "\\b", "i").test(text);
  }
  return text.includes(k);
};

function detectTopics(q) {
  const raw = String(q || "").normalize("NFC").replace(/\u09AF\u09BC/g, "\u09DF");
  const text = raw.toLowerCase();
  const found = [];
  for (const [key, t] of Object.entries(TOPICS)) {
    const kws = [...t.kw, ...(BN_KW.topics?.[key] || []), ...(HI_KW.topics?.[key] || [])];
    if (kws.some(k => matchKeyword(text, k))) found.push(key);
  }
  // Bengali/Hindi single-word "Ma" is matched as a standalone word boundary
  if (!found.includes("mother") && BN_KW.motherWordRegex?.test(raw)) found.push("mother");
  if (!found.includes("mother") && HI_KW.motherWordRegex?.test(raw)) found.push("mother");
  return found;
}

function computeVedicNearTerm(cfg, natal, timeline, nowMs, gender) {
  const DAY = 86400000;
  const roles = buildRoles(cfg, natal, gender);
  const scanEnd = nowMs + 365 * DAY;
  const allSookshmas = [];
  const allPratyantars = [];

  for (const per of timeline.periods) {
    if (per.end <= nowMs || per.start >= scanEnd) continue;
    const rAn = roles[per.antar];
    for (const pr of kids(antarNode(per))) {
      if (pr.end <= nowMs || pr.start >= scanEnd) continue;
      const rPr = roles[pr.lord];
      allPratyantars.push({
        startMs: Math.max(pr.start, nowMs),
        endMs: Math.min(pr.end, scanEnd),
        from: fmtDate(Math.max(pr.start, nowMs)),
        to: fmtDate(Math.min(pr.end, scanEnd)),
        shortPath: `${per.maha}›${per.antar}›${pr.lord}`,
        lord: pr.lord,
        qualifies: Boolean(rPr || (rAn && roles[per.maha])),
      });
      for (const sk of kids(pr)) {
        if (sk.end <= nowMs || sk.start >= scanEnd) continue;
        const rSk = roles[sk.lord];
        allSookshmas.push({
          startMs: Math.max(sk.start, nowMs),
          endMs: Math.min(sk.end, scanEnd),
          from: fmtDT(Math.max(sk.start, nowMs)),
          to: fmtDT(Math.min(sk.end, scanEnd)),
          shortPath: `${per.antar}›${pr.lord}›${sk.lord}`,
          lord: sk.lord,
          qualifies: Boolean(rSk),
        });
      }
    }
  }

  const nearest = allSookshmas.find((x) => x.qualifies) || allPratyantars.find((x) => x.qualifies) || null;
  const stripTimes = ({ startMs, endMs, ...rest }) => rest;

  const buildBucket = (days, label, sourceArr, usePratyantar) => {
    const hEnd = nowMs + days * DAY;
    const items = sourceArr.filter((x) => x.startMs < hEnd && x.endMs > nowMs);
    const goodItems = items.filter((x) => x.qualifies);
    let ratingCode = 'moderate';
    let verdict = 'Moderate / Mixed';
    if (goodItems.length > 0 && goodItems.length >= Math.ceil(items.length / 2)) {
      ratingCode = 'good';
      verdict = 'Favorable';
    } else if (goodItems.length === 0) {
      ratingCode = 'bad';
      verdict = 'Challenging / Wait';
    }
    const unit = usePratyantar ? 'Pratyantar' : 'Sookshma';
    const summary =
      ratingCode === 'good'
        ? `${goodItems.length} favorable ${unit} periods support this topic within the next ${days} days.`
        : ratingCode === 'moderate'
        ? `${goodItems.length} supportive ${unit} periods appear alongside mixed phases over the next ${days} days.`
        : `Current ${unit} periods in the next ${days} days show slower activation; steady effort advised.`;

    return {
      days,
      label,
      ratingCode,
      verdict,
      summary,
      goodCount: goodItems.length,
      totalCount: items.length,
      periods: items.slice(0, usePratyantar ? 10 : 8).map(stripTimes),
    };
  };

  return {
    nearest: nearest ? stripTimes(nearest) : null,
    horizons: {
      '7d': buildBucket(7, 'Next 1 Week (7 Days)', allSookshmas, false),
      '14d': buildBucket(14, 'Next 2 Weeks (14 Days)', allSookshmas, false),
      '30d': buildBucket(30, 'Next 1 Month (30 Days)', allSookshmas, false),
      '90d': buildBucket(90, 'Next 3 Months (90 Days)', allPratyantars, true),
      '180d': buildBucket(180, 'Next 6 Months (180 Days)', allPratyantars, true),
      '365d': buildBucket(365, 'Next 1 Year (365 Days)', allPratyantars, true),
    },
  };
}

function answerTopic(key, ctx) {
  const { natal, timeline, birthMs, nowMs, gender, status, marriageMs } = ctx;
  const cfg = TOPICS[key];
  const res = { topic: key };

  switch (key) {
    case "marriage": res.indication = marriageNatal(natal, gender); break;
    case "spouse": res.indication = spouseNatal(natal); return res;
    case "children": res.indication = childrenNatal(natal); break;
    case "career": res.indication = careerNatal(natal); break;
    case "education": res.indication = educationNatal(natal); break;
    case "health": res.indication = healthNatal(natal); break;
    case "father": res.indication = parentNatal(natal, 9, "Father", "Surya"); break;
    case "mother": res.indication = parentNatal(natal, 4, "Mother", "Chandra"); break;
    case "friends": res.indication = friendsNatal(natal); break;
    case "siblings": res.indication = siblingsNatal(natal); break;
    case "relatives": res.indication = relativesNatal(natal); break;
    case "foreign": res.indication = foreignNatal(natal); break;
  }

  const w = findWindows(cfg, natal, timeline, birthMs, nowMs, gender);
  res.windowsLabel = cfg.label;

  if (key === "marriage") {
    res.maritalStatus = status;
    if (marriageMs) res.verification = verifyEvent(cfg, natal, timeline, marriageMs, gender);
    if (status === "married") {
      res.pastWindows = w.past;
      res.note = "Since status is married, future marriage windows are omitted. Match your marriage date against the past windows below.";
    } else if (status === "unmarried") {
      res.futureWindows = w.future;
      if (!w.future.length) res.note = `No strong or moderate windows found within age ${cfg.max}. This does not rule out marriage; the chart simply shows milder indicators.`;
    } else {
      res.pastWindows = w.past;
      res.futureWindows = w.future;
      res.note = MARRIAGE_STATUS_HINT;
    }
  } else {
    res.futureWindows = w.future;
    res.pastWindows = w.past;
    if (!w.future.length) res.futureNote = `No further strong indicators found within age ${cfg.max || 85} for this topic.`;
  }

  if (cfg.relief) {
    const r = findWindows(cfg.relief, natal, timeline, birthMs, nowMs, gender);
    res.reliefLabel = cfg.relief.label;
    res.reliefFuture = r.future;
    res.reliefPast = r.past;
  }
  if (cfg.stress && (key !== "marriage" || status === "married")) {
    const s = findWindows(cfg.stress, natal, timeline, birthMs, nowMs, gender);
    res.stressLabel = cfg.stress.label;
    res.stressFuture = s.future;
    res.stressPast = s.past;
  }

  res.nearTerm = computeVedicNearTerm(cfg, natal, timeline, nowMs, gender);
  res.remedies = buildRemedies(key, cfg, natal, gender, timeline, nowMs);
  return res;
}

module.exports = {
  // helpers
  norm, houseFrom, ord, fmtDate, fmtMon, fmtDT, fmtISO, decimalToDMS, formatPos, setTz,
  // chart
  getLocationData, locationMeta, toJD, computeChart, dignity, dignityCode, housesOwned, dashaTimeline,
  // prediction
  natalReading, transitReading, dashaReading, parseInput,
  // ask
  transitCache, buildRoles, findWindows, buildRemedies, detectTopics, answerTopic,
  verifyEvent, parseMaritalStatus,
  // life report
  kids, antarNode, chainAt, planetScore, periodMeaning, levelResult,
  houseAnalysis, planetTable, detectYogas, transitFull, saturnPhases,
  dashaOverview, currentChain, listLevel, lifeSummary,
  ratingCodeOf, statusCodeOf,
};
