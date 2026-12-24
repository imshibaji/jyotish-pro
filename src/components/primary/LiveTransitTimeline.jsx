import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';

const DEG2RAD = Math.PI / 180;
const J2000_JD = 2451545.0;

function norm360(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

/** Convert astronomical year (1 BCE = 0, 3000 BCE = -2999), month (1-12), day (1-31) to Julian Day */
function ymdToJd(year, month, day, hourFrac = 0.5) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  // Use Gregorian calendar for dates on/after Oct 15, 1582; Julian calendar before
  const isGregorian = year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)));
  const B = isGregorian ? 2 - A + Math.floor(A / 4) : 0;
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    hourFrac +
    B -
    1524.5
  );
}

/** Convert Julian Day back to { year, month, day } (astronomical year: 1 BCE = 0) */
function jdToYmd(jd) {
  const Z = Math.floor(jd + 0.5);
  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  return { year, month, day };
}

function calcAyanamsa(daysSinceJ2000, mode = 'lahiri') {
  const years = daysSinceJ2000 / 365.25;
  const lahiri = 23.85675 + 0.013968 * years;
  // Standard KP (Krishnamurti) is ~6'02" (0.10055 deg) less than Lahiri
  return mode === 'kp' ? lahiri - 0.10055 : lahiri;
}

const VIM_ORDER = ['Ketu', 'Shukra', 'Surya', 'Chandra', 'Mangal', 'Rahu', 'Guru', 'Shani', 'Budha'];
const VIM_YEARS = { Ketu: 7, Shukra: 20, Surya: 6, Chandra: 10, Mangal: 7, Rahu: 18, Guru: 16, Shani: 19, Budha: 17 };
const SIGN_LORDS = [
  'Mangal', 'Shukra', 'Budha', 'Chandra', 'Surya', 'Budha',
  'Shukra', 'Mangal', 'Guru', 'Shani', 'Shani', 'Guru',
];

function computeKpLords(siderealLon) {
  const lon = norm360(siderealLon);
  const rashiIdx = Math.floor(lon / 30);
  const signLord = SIGN_LORDS[rashiIdx];

  const nakSpan = 360 / 27; // 13°20'
  const nakIdx = Math.floor(lon / nakSpan);
  const starIdx = nakIdx % 9;
  const starLord = VIM_ORDER[starIdx];

  const posInNak = lon - nakIdx * nakSpan;
  const totalYears = 120;
  let acc = 0;
  let subLord = starLord;
  for (let i = 0; i < 9; i += 1) {
    const k = VIM_ORDER[(starIdx + i) % 9];
    const span = (nakSpan * VIM_YEARS[k]) / totalYears;
    acc += span;
    if (posInNak <= acc + 1e-9) {
      subLord = k;
      break;
    }
  }
  return { signLord, starLord, subLord };
}

const PLANET_ORDER = [
  'Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu',
  'Uranus', 'Neptune', 'Pluto',
];

const VEDIC_PLANETS = PLANET_ORDER.slice(0, 9);

/**
 * Pure-JS approximate geocentric sidereal longitudes (Lahiri) for
 * 9 Vedic grahas + 3 outer planets (Uranus, Neptune, Pluto).
 * Supports BCE & CE dates seamlessly via Julian Day offset.
 */
function computeTropicalLongitudes(days) {
  const sinD = (d) => Math.sin(d * DEG2RAD);
  const cosD = (d) => Math.cos(d * DEG2RAD);

  const helio = (L0, n, M0, nM, e, w, a) => {
    const M = norm360(M0 + nM * days);
    const E =
      M +
      (180 / Math.PI) *
        (e * sinD(M) + 0.5 * e * e * sinD(2 * M));
    const r = a * (1 - e * cosD(E));
    const v =
      M +
      (180 / Math.PI) *
        ((2 * e - 0.25 * e * e * e) * sinD(M) +
          1.25 * e * e * sinD(2 * M));
    const lon = norm360(v + w);
    return { lon, r, x: r * cosD(lon), y: r * sinD(lon) };
  };

  // Earth
  const earth = helio(100.46435, 0.9856091, 357.5291, 0.98560028, 0.016709, 102.93735, 1.0);
  const sunLon = norm360(earth.lon + 180);

  // Moon (geocentric)
  const Lm = norm360(218.3165 + 13.17639648 * days);
  const Mm = norm360(134.9634 + 13.06499295 * days);
  const D = norm360(297.8502 + 12.19074912 * days);
  const Ms = norm360(357.5291 + 0.98560028 * days);
  const Fm = norm360(93.2721 + 13.22935024 * days);
  const moonLon = norm360(
    Lm +
      6.289 * sinD(Mm) +
      1.274 * sinD(2 * D - Mm) +
      0.658 * sinD(2 * D) +
      0.214 * sinD(2 * Mm) -
      0.186 * sinD(Ms) -
      0.114 * sinD(2 * Fm)
  );

  const toGeo = (p) => norm360((Math.atan2(p.y - earth.y, p.x - earth.x) * 180) / Math.PI);

  const merc = helio(252.25084, 4.09233445, 174.7948, 4.09233445, 0.20563, 77.45645, 0.387098);
  const venus = helio(181.97973, 1.60213034, 50.4161, 1.60213034, 0.00677, 131.53298, 0.723332);
  const mars = helio(355.45332, 0.52403295, 19.373, 0.52403295, 0.09341, 336.04084, 1.523662);
  const jup = helio(34.40438, 0.08309121, 20.0202, 0.08309121, 0.04849, 14.75385, 5.203363);
  const sat = helio(49.94432, 0.03345965, 317.0207, 0.03345965, 0.05555, 92.43194, 9.53707);

  // Outer Planets (approximate J2000.0 mean orbital elements)
  const ura = helio(313.23218, 0.01172834, 142.5905, 0.01172834, 0.047168, 170.96424, 19.19126);
  const nep = helio(304.88003, 0.00598103, 256.228, 0.00598103, 0.008586, 44.97135, 30.06896);
  const plu = helio(238.92881, 0.00397845, 14.86205, 0.00397845, 0.248808, 224.06676, 39.48169);

  // Mean Lunar Node (Rahu) — retrograde motion
  const rahuLon = norm360(125.04452 - 0.05295376 * days);
  const ketuLon = norm360(rahuLon + 180);

  return {
    Surya: sunLon,
    Chandra: moonLon,
    Mangal: toGeo(mars),
    Budha: toGeo(merc),
    Guru: toGeo(jup),
    Shukra: toGeo(venus),
    Shani: toGeo(sat),
    Rahu: rahuLon,
    Ketu: ketuLon,
    Uranus: toGeo(ura),
    Neptune: toGeo(nep),
    Pluto: toGeo(plu),
  };
}

function computeSiderealSnapshot(jd, ayanamsaMode = 'lahiri') {
  const days = jd - J2000_JD;
  const ayan = calcAyanamsa(days, ayanamsaMode);
  const nowTrop = computeTropicalLongitudes(days);
  const prevTrop = computeTropicalLongitudes(days - 0.5);
  const nextTrop = computeTropicalLongitudes(days + 0.5);

  const planets = {};
  for (const key of PLANET_ORDER) {
    const lon = norm360(nowTrop[key] - ayan);
    const pLon = norm360(prevTrop[key] - ayan);
    const nLon = norm360(nextTrop[key] - ayan);
    let delta = nLon - pLon;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const rashi = Math.floor(lon / 30);
    const degInSign = lon - rashi * 30;
    const nakIndex = Math.floor(lon / (360 / 27));
    const pada = Math.floor((lon % (360 / 27)) / (360 / 108)) + 1;
    const retrograde =
      key === 'Rahu' || key === 'Ketu'
        ? true
        : key === 'Surya' || key === 'Chandra'
        ? false
        : delta < 0;

    planets[key] = {
      key,
      lon,
      rashi,
      degInSign,
      nakIndex,
      pada,
      retrograde,
      kpLords: computeKpLords(lon),
    };
  }
  return { planets, ayanamsa: ayan };
}

const PLANET_META = {
  Surya: { color: '#ea580c', radius: 12, sym: '☉', outer: false, fav: [3, 6, 10, 11], names: { en: 'Sun', bn: 'রবি', hi: 'सूर्य' }, short: { en: 'Su', bn: 'র', hi: 'सू' } },
  Chandra: { color: '#2563eb', radius: 12, sym: '☽', outer: false, fav: [1, 3, 6, 7, 10, 11], names: { en: 'Moon', bn: 'চন্দ্র', hi: 'चंद्र' }, short: { en: 'Mo', bn: 'চ', hi: 'चं' } },
  Mangal: { color: '#dc2626', radius: 11, sym: '♂', outer: false, fav: [3, 6, 11], names: { en: 'Mars', bn: 'মঙ্গল', hi: 'मंगल' }, short: { en: 'Ma', bn: 'ম', hi: 'मं' } },
  Budha: { color: '#16a34a', radius: 11, sym: '☿', outer: false, fav: [2, 4, 6, 8, 10, 11], names: { en: 'Mercury', bn: 'বুধ', hi: 'बुध' }, short: { en: 'Me', bn: 'বু', hi: 'बु' } },
  Guru: { color: '#ca8a04', radius: 13, sym: '♃', outer: false, fav: [2, 5, 7, 9, 11], names: { en: 'Jupiter', bn: 'বৃহস্পতি', hi: 'गुरु' }, short: { en: 'Ju', bn: 'বৃ', hi: 'गु' } },
  Shukra: { color: '#db2777', radius: 11, sym: '♀', outer: false, fav: [1, 2, 3, 4, 5, 8, 9, 11, 12], names: { en: 'Venus', bn: 'শুক্র', hi: 'शुक्र' }, short: { en: 'Ve', bn: 'শু', hi: 'शु' } },
  Shani: { color: '#475569', radius: 12, sym: '♄', outer: false, fav: [3, 6, 11], names: { en: 'Saturn', bn: 'শনি', hi: 'शनि' }, short: { en: 'Sa', bn: 'শ', hi: 'श' } },
  Rahu: { color: '#6d28d9', radius: 10, sym: '☊', outer: false, fav: [3, 6, 11], names: { en: 'Rahu', bn: 'রাহু', hi: 'राहु' }, short: { en: 'Ra', bn: 'রা', hi: 'रा' } },
  Ketu: { color: '#92400e', radius: 10, sym: '☋', outer: false, fav: [3, 6, 11], names: { en: 'Ketu', bn: 'কেতু', hi: 'केतु' }, short: { en: 'Ke', bn: 'কে', hi: 'के' } },
  Uranus: { color: '#0891b2', radius: 10, sym: '♅', outer: true, fav: [3, 5, 9, 11], names: { en: 'Uranus', bn: 'ইউরেনাস', hi: 'यूरेनस' }, short: { en: 'Ur', bn: 'ইউ', hi: 'यू' } },
  Neptune: { color: '#0d9488', radius: 10, sym: '♆', outer: true, fav: [1, 5, 9, 12], names: { en: 'Neptune', bn: 'নেপচুন', hi: 'नेपच्यून' }, short: { en: 'Ne', bn: 'নে', hi: 'ने' } },
  Pluto: { color: '#7e22ce', radius: 10, sym: '♇', outer: true, fav: [3, 8, 10, 11], names: { en: 'Pluto', bn: 'প্লুটো', hi: 'प्लूटो' }, short: { en: 'Pl', bn: 'প্লু', hi: 'प्लू' } },
};

const OUTER_MEANINGS = {
  Uranus: {
    en: 'Innovation, sudden breakthroughs, independence & unexpected shifts in {theme}.',
    bn: 'নতুন উদ্ভাবন, আকস্মিক পরিবর্তন, স্বাধীনতা ও অপ্রত্যাশিত মোড়: {theme}।',
    hi: 'नवाचार, अचानक परिवर्तन, स्वतंत्रता और अप्रत्याशित मोड़: {theme}।',
  },
  Neptune: {
    en: 'Intuition, imagination, spiritual sensitivity & need for clarity in {theme}.',
    bn: 'অন্তর্দৃষ্টি, কল্পনাশক্তি, আধ্যাত্মিকতা ও বিভ্রান্তি এড়িয়ে স্পষ্টতার প্রয়োজন: {theme}।',
    hi: 'अंतर्ज्ञान, कल्पनाशक्ति, आध्यात्मिक संवेदनशीलता और स्पष्टता की आवश्यकता: {theme}।',
  },
  Pluto: {
    en: 'Deep transformation, resilience, rebirth & hidden power dynamics in {theme}.',
    bn: 'গভীর রূপান্তর, মানসিক দৃঢ়তা, পুনরুত্থান ও লুকানো শক্তির প্রভাব: {theme}।',
    hi: 'गहरा रूपांतरण, मानसिक दृढ़ता, पुनर्जागरण और छिपी शक्ति का प्रभाव: {theme}।',
  },
};

const RASHIS = [
  { key: 'Mesh', en: 'Aries', bn: 'মেষ', hi: 'मेष', short: { en: 'Ari', bn: 'মেষ', hi: 'मेष' }, elem: 'fire' },
  { key: 'Vrishabh', en: 'Taurus', bn: 'বৃষ', hi: 'वृष', short: { en: 'Tau', bn: 'বৃষ', hi: 'वृष' }, elem: 'earth' },
  { key: 'Mithun', en: 'Gemini', bn: 'মিথুন', hi: 'मिथुन', short: { en: 'Gem', bn: 'মিথু', hi: 'मिथु' }, elem: 'air' },
  { key: 'Kark', en: 'Cancer', bn: 'কর্কট', hi: 'कर्क', short: { en: 'Can', bn: 'কর্ক', hi: 'कर्क' }, elem: 'water' },
  { key: 'Singh', en: 'Leo', bn: 'সিংহ', hi: 'सिंह', short: { en: 'Leo', bn: 'সিং', hi: 'सिंह' }, elem: 'fire' },
  { key: 'Kanya', en: 'Virgo', bn: 'কন্যা', hi: 'कन्या', short: { en: 'Vir', bn: 'কন্যা', hi: 'कन्या' }, elem: 'earth' },
  { key: 'Tula', en: 'Libra', bn: 'তুলা', hi: 'तुला', short: { en: 'Lib', bn: 'তুলা', hi: 'तुला' }, elem: 'air' },
  { key: 'Vrishchik', en: 'Scorpio', bn: 'বৃশ্চিক', hi: 'वृश्चिक', short: { en: 'Sco', bn: 'বৃশ্চি', hi: 'वृश्चि' }, elem: 'water' },
  { key: 'Dhanu', en: 'Sagittarius', bn: 'ধনু', hi: 'धनु', short: { en: 'Sag', bn: 'ধনু', hi: 'धनु' }, elem: 'fire' },
  { key: 'Makar', en: 'Capricorn', bn: 'মকর', hi: 'मकर', short: { en: 'Cap', bn: 'মকর', hi: 'मकर' }, elem: 'earth' },
  { key: 'Kumbh', en: 'Aquarius', bn: 'কুম্ভ', hi: 'कुंभ', short: { en: 'Aqu', bn: 'কুম্ভ', hi: 'कुंभ' }, elem: 'air' },
  { key: 'Meen', en: 'Pisces', bn: 'মীন', hi: 'मीन', short: { en: 'Pis', bn: 'মীন', hi: 'मीन' }, elem: 'water' },
];

const RASHI_KEY_TO_IDX = RASHIS.reduce((acc, r, i) => {
  acc[r.key.toLowerCase()] = i;
  acc[r.en.toLowerCase()] = i;
  acc[r.bn] = i;
  return acc;
}, {});

const NAKSHATRAS = {
  en: [
    'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
    'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
    'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
  ],
  bn: [
    'অশ্বিনী', 'ভরণী', 'কৃত্তিকা', 'রোহিণী', 'মৃগশিরা', 'আর্দ্রা', 'পুনর্বসু', 'পুষ্যা', 'অশ্লেষা',
    'মঘা', 'পূর্বফাল্গুনী', 'উত্তরফাল্গুনী', 'হস্তা', 'চিত্রা', 'স্বাতী', 'বিশাখা', 'অনুরাধা', 'জ্যেষ্ঠা',
    'মূলা', 'পূর্বাষাঢ়া', 'উত্তরাষাঢ়া', 'শ্রবণা', 'ধনিষ্ঠা', 'শতভিষা', 'পূর্বভাদ্রপদ', 'উত্তরভাদ্রপদ', 'রেবতী',
  ],
  hi: [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा',
    'मघा', 'पूर्वफाल्गुनी', 'उत्तरफाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
    'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वभाद्रपद', 'उत्तरभाद्रपद', 'रेवती',
  ],
};

const MONTHS_SHORT = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  bn: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
  hi: ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सितं', 'अक्टू', 'नवं', 'दिसं'],
};

const ELEM_BG = {
  fire: 'rgba(251, 146, 60, 0.14)',
  earth: 'rgba(132, 204, 22, 0.13)',
  air: 'rgba(56, 189, 248, 0.13)',
  water: 'rgba(129, 140, 248, 0.14)',
};

const HOUSE_THEMES = {
  en: {
    1: 'Self, vitality & new initiatives',
    2: 'Wealth, family & speech',
    3: 'Courage, efforts & short travels',
    4: 'Home, peace of mind & property',
    5: 'Wisdom, creativity & children',
    6: 'Health, service & overcoming obstacles',
    7: 'Partnerships, marriage & public life',
    8: 'Transformation, research & sudden shifts',
    9: 'Fortune, mentors & long journeys',
    10: 'Career, authority & recognition',
    11: 'Gains, income & social network',
    12: 'Expenses, solitude & foreign links',
  },
  bn: {
    1: 'ব্যক্তিত্ব, স্বাস্থ্য ও নতুন শুরু',
    2: 'ধন, পরিবার ও বাক্য',
    3: 'সাহস, প্রচেষ্টা ও ছোট ভ্রমণ',
    4: 'গৃহ, মানসিক শান্তি ও সম্পত্তি',
    5: 'বুদ্ধি, সৃজনশীলতা ও সন্তান',
    6: 'স্বাস্থ্য, কর্মসেবা ও বাধা জয়',
    7: 'সম্পর্ক, বিবাহ ও অংশীদারিত্ব',
    8: 'পরিবর্তন, গবেষণা ও আকস্মিক ঘটনা',
    9: 'ভাগ্য, গুরুজন ও দূর ভ্রমণ',
    10: 'কর্মজীবন, পদমর্যাদা ও সাফল্য',
    11: 'আয়, লাভ ও বন্ধু-নেটওয়ার্ক',
    12: 'ব্যয়, বিশ্রাম ও বিদেশযোগ',
  },
  hi: {
    1: 'व्यक्तित्व, स्वास्थ्य और नई शुरुआत',
    2: 'धन, परिवार और वाणी',
    3: 'साहस, प्रयास और छोटी यात्राएं',
    4: 'घर, मानसिक शांति और संपत्ति',
    5: 'बुद्धि, रचनात्मकता और संतान',
    6: 'स्वास्थ्य, सेवा और बाधाओं पर विजय',
    7: 'संबंध, विवाह और साझेदारी',
    8: 'परिवर्तन, शोध और आकस्मिक घटनाएं',
    9: 'भाग्य, गुरु और लंबी यात्राएं',
    10: 'करियर, अधिकार और प्रतिष्ठा',
    11: 'आय, लाभ और सामाजिक नेटवर्क',
    12: 'व्यय, एकांत और विदेश योग',
  },
};

const UI_TEXT = {
  en: {
    badge: 'Live Animated Transit Clock',
    serverLive: 'Server Synced',
    localLive: 'Local Clock',
    title: 'Primary Transit & Destiny Wheel',
    subtitleNoLife: 'Watch all 9 Vedic grahas plus Uranus, Neptune & Pluto rotate live with the clock. Jump to any year (BCE or CE) or scrub the timeline to inspect Nakshatra Pada and live favorability trends.',
    subtitleLife: 'Personalized animated transits (9 Vedic + 3 Outer Planets) overlaid on {name}\'s birth chart. Jump to any historical or future year (BCE/CE) to preview shifting planetary cycles.',
    ranges: { '30d': '±30 Days', '1y': '±1 Year', '5y': '±5 Years', '12y': '±12 Years' },
    play: 'Play',
    pause: 'Pause',
    today: 'Today',
    speed: 'Speed',
    refMoon: 'From Natal Moon',
    refLagna: 'From Natal Lagna',
    refGlobal: 'Select Rashi',
    personalizeBtn: 'Personalize Birth Chart',
    favorability: 'Live Transit Score',
    favorable: 'Favorable',
    mixed: 'Mixed',
    caution: 'Challenging',
    retro: 'Retrograde',
    direct: 'Direct',
    houseSuffix: 'H',
    pada: 'Pada',
    outerTag: 'Outer Planet (Modern)',
    sadeSatiRise: 'Saturn Sade Sati — Rising Phase (12th from Moon): manage expenses and stay grounded.',
    sadeSatiPeak: 'Saturn Sade Sati — Peak Phase (1st from Moon): discipline, patience, and focus pay off.',
    sadeSatiSet: 'Saturn Sade Sati — Setting Phase (2nd from Moon): financial caution and steady family planning.',
    dhaiya4: 'Saturn Dhaiya (4th from Moon): focus on domestic peace and careful property decisions.',
    dhaiya8: 'Saturn Dhaiya (8th from Moon): prioritize health routines and avoid unnecessary risks.',
    noMajorAlert: 'No major Sade Sati or Dhaiya phase active on this date for the selected reference sign.',
    jupFav: 'Jupiter in H{h} supports growth in {theme}.',
    jupMix: 'Jupiter in H{h} invites patience and steady learning in {theme}.',
    satFav: 'Saturn in H{h} rewards disciplined effort in {theme}.',
    satMix: 'Saturn in H{h} tests resilience and structure in {theme}.',
    livePredictions: 'Live Predictions',
    selectedPlanet: 'Selected Planet',
    ayanamsa: 'Lahiri Ayanamsa',
    ayanamsaKp: 'KP Ayanamsa',
    lahiriBtn: 'Lahiri',
    kpBtn: 'KP (Krishnamurti)',
    kpChainLabel: 'KP Lords (Sign / Star / Sub)',
    kpVerdictTitle: 'KP Transit Analysis',
    kpVerdictGood: 'KP Verdict: Supportive — Star Lord {star} (H{sh}) and Sub Lord {sub} (H{bh}) reinforce positive delivery.',
    kpVerdictMix: 'KP Verdict: Mixed — Star Lord {star} (H{sh}) initiates momentum while Sub Lord {sub} (H{bh}) moderates results.',
    kpVerdictCaution: 'KP Verdict: Effort-based — Star Lord {star} (H{sh}) and Sub Lord {sub} (H{bh}) call for patience and careful timing.',
    approxNote: 'Clock-synced Lahiri ephemeris supporting deep BCE/CE dates and outer planets (Uranus, Neptune, Pluto); server-synced when online.',
    natalLegend: 'Natal marker',
    transitLegend: 'Vedic graha',
    outerLegend: 'Outer planet',
    conjAlert: 'Transit conjunction near natal {list}',
    goodImpact: 'Supportive transit in House {h} — {theme}.',
    mixImpact: 'Mixed or effort-driven transit in House {h} — {theme}.',
    eraJump: 'Historical / Future Date Jump (BCE / CE)',
    yearPh: 'Year',
    ce: 'CE',
    bce: 'BCE',
    jumpBtn: 'Jump',
    graphTitle: 'Live Favorability Trend (Green = Favorable Periods)',
    graphHint: 'Click any point on the chart to jump directly to that date.',
  },
  bn: {
    badge: 'লাইভ অ্যানিমেটেড গোচর ঘড়ি',
    serverLive: 'সার্ভার সিঙ্ক',
    localLive: 'লোকাল ঘড়ি',
    title: 'প্রাথমিক গোচর ও ভাগ্য চক্র',
    subtitleNoLife: '৯টি বৈদিক গ্রহ ও ইউরেনাস, নেপচুন, প্লুটোর লাইভ মুভমেন্ট দেখুন। যেকোনো খ্রিষ্টাব্দ (CE) বা খ্রিষ্টপূর্বাব্দ (BCE) বছরে গিয়ে নক্ষত্র-পদ ও শুভ সময়ের গ্রাফ পরীক্ষা করুন।',
    subtitleLife: '{name}-এর জন্ম ছকের উপর ব্যক্তিগতকৃত অ্যানিমেটেড গোচর (৯টি বৈদিক + ৩টি বহিঃগ্রহ)। অতীত বা ভবিষ্যতের যেকোনো বছরে গিয়ে গ্রহের প্রভাব দেখুন।',
    ranges: { '30d': '±৩০ দিন', '1y': '±১ বছর', '5y': '±৫ বছর', '12y': '±১২ বছর' },
    play: 'প্লে',
    pause: 'থামুন',
    today: 'আজ',
    speed: 'গতি',
    refMoon: 'জন্ম চন্দ্র রাশি থেকে',
    refLagna: 'জন্ম লগ্ন থেকে',
    refGlobal: 'রাশি নির্বাচন করুন',
    personalizeBtn: 'জন্মছক তৈরি করুন',
    favorability: 'লাইভ গোচর স্কোর',
    favorable: 'অনুকূল',
    mixed: 'মিশ্র',
    caution: 'সতর্কতা',
    retro: 'বক্রী',
    direct: 'সরল',
    houseSuffix: ' ভাব',
    pada: 'পদ',
    outerTag: 'বহিঃগ্রহ (আধুনিক)',
    sadeSatiRise: 'শনির সাড়ে সাতি — প্রথম পর্যায় (চন্দ্র থেকে ১২তম): ব্যয় নিয়ন্ত্রণ ও ধৈর্য বজায় রাখুন।',
    sadeSatiPeak: 'শনির সাড়ে সাতি — মধ্য পর্যায় (চন্দ্র থেকে ১ম): শৃঙ্খলা ও একাগ্রতা আপনাকে এগিয়ে নিয়ে যাবে।',
    sadeSatiSet: 'শনির সাড়ে সাতি — শেষ পর্যায় (চন্দ্র থেকে ২য়): আর্থিক সতর্কতা ও পারিবারিক স্থিরতা জরুরি।',
    dhaiya4: 'শনির ঢাইয়া (চন্দ্র থেকে ৪র্থ): মানসিক শান্তি ও সম্পত্তি সংক্রান্ত সিদ্ধান্তে সতর্ক থাকুন।',
    dhaiya8: 'শনির ঢাইয়া (চন্দ্র থেকে ৮ম): স্বাস্থ্য ও ঝুঁকিপূর্ণ কাজে বাড়তি যত্ন নিন।',
    noMajorAlert: 'নির্বাচিত রাশির জন্য এই তারিখে বড় কোনো সাড়ে সাতি বা ঢাইয়া চলছে না।',
    jupFav: 'বৃহস্পতি {h}ম ভাবে শুভ ফল দিচ্ছে: {theme}।',
    jupMix: 'বৃহস্পতি {h}ম ভাবে রয়েছে: {theme}-এ ধৈর্য ও পরিকল্পনা সহায়ক হবে।',
    satFav: 'শনি {h}ম ভাবে অনুকূল: {theme}-এ পরিশ্রমের ফল পাবেন।',
    satMix: 'শনি {h}ম ভাবে পরীক্ষামূলক: {theme}-এ শৃঙ্খলা বজায় রাখুন।',
    livePredictions: 'লাইভ ভবিষ্যৎফল',
    selectedPlanet: 'নির্বাচিত গ্রহ',
    ayanamsa: 'লাহিড়ী অয়নাংশ',
    ayanamsaKp: 'KP অয়নাংশ',
    lahiriBtn: 'লাহিড়ী',
    kpBtn: 'KP (কৃষ্ণমূর্তি)',
    kpChainLabel: 'KP অধিপতি (রাশি / নক্ষত্র / সাব)',
    kpVerdictTitle: 'KP গোচর বিশ্লেষণ',
    kpVerdictGood: 'KP মতামত: অনুকূল — স্টার লর্ড {star} ({sh}ম ভাব) ও সাব লর্ড {sub} ({bh}ম ভাব) শুভ ফল নিশ্চিত করছে।',
    kpVerdictMix: 'KP মতামত: মিশ্র — স্টার লর্ড {star} ({sh}ম ভাব) গতি তৈরি করছে, কিন্তু সাব লর্ড {sub} ({bh}ম ভাব) ফলে ভারসাম্য রাখছে।',
    kpVerdictCaution: 'KP মতামত: পরিশ্রমসাপেক্ষ — স্টার লর্ড {star} ({sh}ম ভাব) ও সাব লর্ড {sub} ({bh}ম ভাব) ধৈর্য ও সতর্কতার ইঙ্গিত দিচ্ছে।',
    approxNote: 'খ্রিষ্টপূর্বাব্দ/খ্রিষ্টাব্দ তারিখ ও ইউরেনাস-নেপচুন-প্লুটো সহ ঘড়ির কাঁটায় সিঙ্ক করা লাহিড়ী গণনা; অনলাইনে সার্ভার সময়ের সাথে সিঙ্ক থাকে।',
    natalLegend: 'জন্ম চিহ্ন',
    transitLegend: 'বৈদিক গ্রহ',
    outerLegend: 'বহিঃগ্রহ',
    conjAlert: 'জন্মের {list}-এর কাছাকাছি গোচর সংযোগ',
    goodImpact: '{h}ম ভাবে শুভ গোচর — {theme}।',
    mixImpact: '{h}ম ভাবে মিশ্র বা পরিশ্রমসাপেক্ষ গোচর — {theme}।',
    eraJump: 'ঐতিহাসিক / ভবিষ্যৎ তারিখ (খ্রিষ্টপূর্বাব্দ / খ্রিষ্টাব্দ)',
    yearPh: 'সাল',
    ce: 'খ্রিষ্টাব্দ (CE)',
    bce: 'খ্রিষ্টপূর্বাব্দ (BCE)',
    jumpBtn: 'যান',
    graphTitle: 'শুভ সময়ের লাইভ গ্রাফ (সবুজ = অনুকূল সময়)',
    graphHint: 'গ্রাফের যেকোনো বিন্দুতে ক্লিক করলে সরাসরি সেই তারিখে চলে যাবে।',
  },
  hi: {
    badge: 'लाइव एनिमेटेड गोचर घड़ी',
    serverLive: 'सर्वर सिंक',
    localLive: 'लोकल घड़ी',
    title: 'प्राथमिक गोचर और भाग्य चक्र',
    subtitleNoLife: 'सभी 9 वैदिक ग्रहों और यूरेनस, नेपच्यून, प्लूटो की लाइव गति देखें। किसी भी ईसवी (CE) या ईसा पूर्व (BCE) वर्ष में जाकर नक्षत्र-पद और शुभ समय ग्राफ जांचें।',
    subtitleLife: '{name} की जन्म कुंडली पर व्यक्तिगत एनिमेटेड गोचर (9 वैदिक + 3 बाहरी ग्रह)। किसी भी ऐतिहासिक या भविष्य के वर्ष में जाकर ग्रह प्रभाव देखें।',
    ranges: { '30d': '±30 दिन', '1y': '±1 वर्ष', '5y': '±5 वर्ष', '12y': '±12 वर्ष' },
    play: 'प्ले',
    pause: 'रोकें',
    today: 'आज',
    speed: 'गति',
    refMoon: 'जन्म चंद्र राशि से',
    refLagna: 'जन्म लग्न से',
    refGlobal: 'राशि चुनें',
    personalizeBtn: 'व्यक्तिगत कुंडली बनाएं',
    favorability: 'लाइव गोचर स्कोर',
    favorable: 'अनुकूल',
    mixed: 'मिश्रित',
    caution: 'सावधानी',
    retro: 'वक्री',
    direct: 'मार्गी',
    houseSuffix: ' भाव',
    pada: 'पद',
    outerTag: 'बाहरी ग्रह (आधुनिक)',
    sadeSatiRise: 'शनि साढ़े साती — प्रथम चरण (चंद्र से 12वें): व्यय पर नियंत्रण और संयम रखें।',
    sadeSatiPeak: 'शनि साढ़े साती — मध्य चरण (चंद्र से 1ले): अनुशासन और धैर्य से प्रगति होगी।',
    sadeSatiSet: 'शनि साढ़े साती — अंतिम चरण (चंद्र से 2रे): आर्थिक सावधानी और पारिवारिक संतुलन रखें।',
    dhaiya4: 'शनि ढैय्या (चंद्र से 4थे): मानसिक शांति और संपत्ति निर्णयों में सावधानी बरतें।',
    dhaiya8: 'शनि ढैय्या (चंद्र से 8वें): स्वास्थ्य का ध्यान रखें और अनावश्यक जोखिम टालें।',
    noMajorAlert: 'चयनित राशि के लिए इस तिथि पर कोई बड़ी साढ़े साती या ढैय्या सक्रिय नहीं है।',
    jupFav: 'गुरु {h}वें भाव में शुभ परिणाम दे रहा है: {theme}।',
    jupMix: 'गुरु {h}वें भाव में है: {theme} में धैर्य और योजना सहायक होगी।',
    satFav: 'शनि {h}वें भाव में अनुकूल है: {theme} में मेहनत का फल मिलेगा।',
    satMix: 'शनि {h}वें भाव में परीक्षा ले रहा है: {theme} में अनुशासन रखें।',
    livePredictions: 'लाइव भविष्यफल',
    selectedPlanet: 'चयनित ग्रह',
    ayanamsa: 'लाहिड़ी अयनांश',
    ayanamsaKp: 'KP अयनांश',
    lahiriBtn: 'लाहिड़ी',
    kpBtn: 'KP (कृष्णमूर्ति)',
    kpChainLabel: 'KP स्वामी (राशि / नक्षत्र / सब)',
    kpVerdictTitle: 'KP गोचर विश्लेषण',
    kpVerdictGood: 'KP निष्कर्ष: अनुकूल — स्टार लॉर्ड {star} ({sh}वें भाव) और सब लॉर्ड {sub} ({bh}वें भाव) शुभ परिणाम का समर्थन कर रहे हैं।',
    kpVerdictMix: 'KP निष्कर्ष: मिश्रित — स्टार लॉर्ड {star} ({sh}वें भाव) गति दे रहा है जबकि सब लॉर्ड {sub} ({bh}वें भाव) फल को संतुलित कर रहा है।',
    kpVerdictCaution: 'KP निष्कर्ष: प्रयास-आधारित — स्टार लॉर्ड {star} ({sh}वें भाव) और सब लॉर्ड {sub} ({bh}वें भाव) धैर्य और सावधानी का संकेत देते हैं।',
    approxNote: 'ईसा पूर्व/ईसवी तिथियों और यूरेनस-नेपच्यून-प्लूटो सहित घड़ी से सिंक लाहिड़ी गणना; ऑनलाइन रहने पर सर्वर समय से सिंक रहता है।',
    natalLegend: 'जन्म चिह्न',
    transitLegend: 'वैदिक ग्रह',
    outerLegend: 'बाहरी ग्रह',
    conjAlert: 'जन्म के {list} के समीप गोचर युति',
    goodImpact: '{h}वें भाव में अनुकूल गोचर — {theme}।',
    mixImpact: '{h}वें भाव में मिश्रित या प्रयास-आधारित गोचर — {theme}।',
    eraJump: 'ऐतिहासिक / भविष्य तिथि (BCE / CE)',
    yearPh: 'वर्ष',
    ce: 'ईसवी (CE)',
    bce: 'ईसा पूर्व (BCE)',
    jumpBtn: 'जाएं',
    graphTitle: 'शुभ समय का लाइव ग्राफ (हरा = अनुकूल अवधि)',
    graphHint: 'ग्राफ के किसी भी बिंदु पर क्लिक करके सीधे उस तिथि पर जाएं।',
  },
};

const RANGE_DAYS = {
  '30d': 30,
  '1y': 365,
  '5y': 365 * 5,
  '12y': 365 * 12,
};

function parseRashiIndex(raw) {
  if (typeof raw === 'number' && raw >= 0 && raw < 12) return raw;
  if (!raw) return null;
  const s = String(raw).trim();
  if (RASHI_KEY_TO_IDX[s] !== undefined) return RASHI_KEY_TO_IDX[s];
  const low = s.toLowerCase();
  for (const [k, idx] of Object.entries(RASHI_KEY_TO_IDX)) {
    if (low.startsWith(k)) return idx;
  }
  return null;
}

function fmtJdDate(jd, lang) {
  const { year, month, day } = jdToYmd(jd);
  const mName = MONTHS_SHORT[lang][Math.max(0, Math.min(11, month - 1))];
  if (year <= 0) {
    const bceYear = 1 - year;
    const era = lang === 'bn' ? 'খ্রিষ্টপূর্বাব্দ' : lang === 'hi' ? 'ईसा पूर्व' : 'BCE';
    return `${day} ${mName} ${bceYear} ${era}`;
  }
  const era = lang === 'bn' ? 'খ্রিষ্টাব্দ' : lang === 'hi' ? 'ई.' : 'CE';
  return `${day} ${mName} ${year} ${year < 1800 ? era : ''}`.trim();
}

function fmtShortYear(jd, lang) {
  const { year } = jdToYmd(jd);
  if (year <= 0) {
    return `${1 - year} ${lang === 'bn' ? 'খ্রিঃপূঃ' : lang === 'hi' ? 'ई.पू.' : 'BCE'}`;
  }
  return String(year);
}

export default function LiveTransitTimeline({ compact = false, forceGeneric = false }) {
  const { life: ctxLife, profileSnapshot: ctxProfileSnapshot, maskName, setSidebarOpen } = useApp();
  const life = forceGeneric ? null : ctxLife;
  const profileSnapshot = forceGeneric ? null : ctxProfileSnapshot;
  const { lang } = useI18n();
  const safeLang = lang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en';
  const copy = UI_TEXT[safeLang];

  const todayJd = useMemo(() => {
    const d = new Date();
    return ymdToJd(d.getFullYear(), d.getMonth() + 1, d.getDate(), 0.5);
  }, []);

  const [baseJd, setBaseJd] = useState(todayJd);
  const [rangeKey, setRangeKey] = useState('5y');
  const [offsetDays, setOffsetDays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selectedPlanet, setSelectedPlanet] = useState('Guru');
  const [refMode, setRefMode] = useState('moon');
  const [ayanamsaMode, setAyanamsaMode] = useState('lahiri'); // 'lahiri' | 'kp'
  const [globalRashiIdx, setGlobalRashiIdx] = useState(0);
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [serverSynced, setServerSynced] = useState(false);

  // Era / Historical Jump controls
  const [jumpYear, setJumpYear] = useState(() => String(new Date().getFullYear()));
  const [jumpEra, setJumpEra] = useState('CE'); // 'CE' | 'BCE'
  const [jumpMonth, setJumpMonth] = useState(() => new Date().getMonth() + 1);
  const [jumpDay, setJumpDay] = useState(() => new Date().getDate());

  const rafRef = useRef(null);
  const lastFrameRef = useRef(0);
  const maxDays = RANGE_DAYS[rangeKey];

  // Server time sync on mount
  useEffect(() => {
    let active = true;
    const syncFromServer = async () => {
      try {
        const res = await fetch('/api/horoscope', { cache: 'no-store' });
        if (!res.ok) return;
        const dateHeader = res.headers.get('date');
        if (dateHeader && active) {
          const srvMs = Date.parse(dateHeader);
          if (!Number.isNaN(srvMs)) {
            setServerOffsetMs(srvMs - Date.now());
            setServerSynced(true);
          }
        }
        const data = await res.json().catch(() => null);
        if (data && active) setServerSynced(true);
      } catch {
        if (active) setServerSynced(false);
      }
    };
    syncFromServer();
    return () => { active = false; };
  }, []);

  // 1-second clock tick for live sweeping second hand
  useEffect(() => {
    const timer = setInterval(() => {
      setClockNowMs(Date.now() + serverOffsetMs);
    }, 1000);
    return () => clearInterval(timer);
  }, [serverOffsetMs]);

  useEffect(() => {
    setOffsetDays((prev) => Math.max(-maxDays, Math.min(maxDays, prev)));
  }, [maxDays]);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = 0;
      return;
    }
    const daysPerSec =
      rangeKey === '30d' ? 1 : rangeKey === '1y' ? 10 : rangeKey === '5y' ? 36 : 90;

    const tick = (now) => {
      if (!lastFrameRef.current) lastFrameRef.current = now;
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      setOffsetDays((prev) => {
        const next = prev + dt * daysPerSec * speed;
        return next > maxDays ? -maxDays : next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, speed, rangeKey, maxDays]);

  const applyJump = (yearNum, era, month = jumpMonth, day = jumpDay) => {
    const y = Math.max(1, Math.min(10000, Math.abs(Math.round(Number(yearNum) || 1))));
    const astroYear = era === 'BCE' ? 1 - y : y;
    const targetJd = ymdToJd(astroYear, month, day, 0.5);
    setPlaying(false);
    setBaseJd(targetJd);
    setOffsetDays(0);
    setJumpYear(String(y));
    setJumpEra(era);
    setJumpMonth(month);
    setJumpDay(day);
  };

  const resetToToday = () => {
    const d = new Date();
    setPlaying(false);
    setBaseJd(todayJd);
    setOffsetDays(0);
    setJumpYear(String(d.getFullYear()));
    setJumpEra('CE');
    setJumpMonth(d.getMonth() + 1);
    setJumpDay(d.getDate());
  };

  const natalData = useMemo(() => {
    if (!life || !Array.isArray(life.planets)) return null;
    const moon = life.planets.find((p) => p.planet === 'Chandra');
    const moonIdx = moon ? parseRashiIndex(moon.rashi) : null;
    const lagnaRaw =
      (life.meta && (life.meta.lagna || life.meta.ascendant)) ||
      (life.houses && life.houses[0] && life.houses[0].rashi) ||
      null;
    const lagnaIdx = parseRashiIndex(lagnaRaw);

    const natalPlanets = life.planets
      .map((p) => {
        const rIdx = parseRashiIndex(p.rashi);
        if (rIdx === null) return null;
        const degVal =
          typeof p.longitude === 'number'
            ? norm360(p.longitude)
            : rIdx * 30 + (parseFloat(p.degree) || 15);
        return { key: p.planet, rashi: rIdx, lon: degVal };
      })
      .filter(Boolean);

    return {
      moonIdx: moonIdx !== null ? moonIdx : 0,
      lagnaIdx: lagnaIdx !== null ? lagnaIdx : 0,
      planets: natalPlanets,
    };
  }, [life]);

  const refSignIdx = natalData
    ? refMode === 'lagna'
      ? natalData.lagnaIdx
      : natalData.moonIdx
    : globalRashiIdx;

  const currentJd = baseJd + offsetDays;
  const snapshot = useMemo(() => computeSiderealSnapshot(currentJd, ayanamsaMode), [currentJd, ayanamsaMode]);

  const clockDate = new Date(clockNowMs);
  const liveSec = clockDate.getSeconds();
  const liveTimeStr = `${String(clockDate.getHours()).padStart(2, '0')}:${String(clockDate.getMinutes()).padStart(2, '0')}:${String(liveSec).padStart(2, '0')}`;

  const enriched = useMemo(() => {
    let favCountVedic = 0;
    const list = PLANET_ORDER.map((key) => {
      const p = snapshot.planets[key];
      const meta = PLANET_META[key];
      const house = ((p.rashi - refSignIdx + 12) % 12) + 1;
      const isFav = meta.fav.includes(house);
      if (!meta.outer && isFav) favCountVedic += 1;

      const overNatal = [];
      if (natalData) {
        for (const np of natalData.planets) {
          let diff = Math.abs(p.lon - np.lon);
          if (diff > 180) diff = 360 - diff;
          if (diff <= 6 || np.rashi === p.rashi) overNatal.push(np.key);
        }
      }

      const theme = HOUSE_THEMES[safeLang][house];
      const meaning = meta.outer
        ? OUTER_MEANINGS[key][safeLang].replace('{theme}', theme)
        : (isFav ? copy.goodImpact : copy.mixImpact)
            .replace('{h}', String(house))
            .replace('{theme}', theme);

      return {
        ...p,
        meta,
        house,
        isFav,
        overNatal,
        meaning,
        rashiName: RASHIS[p.rashi][safeLang],
        nakName: NAKSHATRAS[safeLang][p.nakIndex],
        planetName: meta.names[safeLang],
      };
    });

    const sat = list.find((x) => x.key === 'Shani');
    const jup = list.find((x) => x.key === 'Guru');

    let cycleAlert = copy.noMajorAlert;
    let cycleTone = 'neutral';
    if (sat) {
      if (sat.house === 12) { cycleAlert = copy.sadeSatiRise; cycleTone = 'warn'; }
      else if (sat.house === 1) { cycleAlert = copy.sadeSatiPeak; cycleTone = 'alert'; }
      else if (sat.house === 2) { cycleAlert = copy.sadeSatiSet; cycleTone = 'warn'; }
      else if (sat.house === 4) { cycleAlert = copy.dhaiya4; cycleTone = 'warn'; }
      else if (sat.house === 8) { cycleAlert = copy.dhaiya8; cycleTone = 'alert'; }
    }

    const score = Math.round((favCountVedic / VEDIC_PLANETS.length) * 100);
    const overallLabel = score >= 60 ? copy.favorable : score >= 40 ? copy.mixed : copy.caution;
    const overallTone = score >= 60 ? 'emerald' : score >= 40 ? 'amber' : 'rose';

    const jupHighlight = jup
      ? (jup.isFav ? copy.jupFav : copy.jupMix)
          .replace('{h}', String(jup.house))
          .replace('{theme}', HOUSE_THEMES[safeLang][jup.house])
      : '';
    const satHighlight = sat
      ? (sat.isFav ? copy.satFav : copy.satMix)
          .replace('{h}', String(sat.house))
          .replace('{theme}', HOUSE_THEMES[safeLang][sat.house])
      : '';

    return {
      list,
      favCount: favCountVedic,
      score,
      overallLabel,
      overallTone,
      cycleAlert,
      cycleTone,
      jupHighlight,
      satHighlight,
    };
  }, [snapshot, refSignIdx, natalData, safeLang, copy]);

  // Sample 25 points across timeline span for the live Green Favorability Trend Graph
  const trendSeries = useMemo(() => {
    const N = 25;
    const pts = [];
    for (let i = 0; i < N; i += 1) {
      const frac = i / (N - 1);
      const off = -maxDays + frac * (maxDays * 2);
      const jd = baseJd + off;
      const snap = computeSiderealSnapshot(jd, ayanamsaMode);
      let fav = 0;
      for (const k of VEDIC_PLANETS) {
        const h = ((snap.planets[k].rashi - refSignIdx + 12) % 12) + 1;
        if (PLANET_META[k].fav.includes(h)) fav += 1;
      }
      pts.push({
        idx: i,
        off,
        jd,
        score: Math.round((fav / VEDIC_PLANETS.length) * 100),
      });
    }
    return pts;
  }, [baseJd, maxDays, refSignIdx, ayanamsaMode]);

  const activePlanetData =
    enriched.list.find((p) => p.key === selectedPlanet) || enriched.list[4];

  const activeKpInsight = useMemo(() => {
    if (!activePlanetData || !activePlanetData.kpLords) return null;
    const { signLord, starLord, subLord } = activePlanetData.kpLords;
    const starObj = enriched.list.find((x) => x.key === starLord);
    const subObj = enriched.list.find((x) => x.key === subLord);
    const starFav = starObj ? starObj.isFav : false;
    const subFav = subObj ? subObj.isFav : false;
    const sh = starObj ? starObj.house : 1;
    const bh = subObj ? subObj.house : 1;
    const starName = PLANET_META[starLord] ? PLANET_META[starLord].names[safeLang] : starLord;
    const subName = PLANET_META[subLord] ? PLANET_META[subLord].names[safeLang] : subLord;
    const signName = PLANET_META[signLord] ? PLANET_META[signLord].names[safeLang] : signLord;
    const tpl = starFav && subFav ? copy.kpVerdictGood : starFav || subFav ? copy.kpVerdictMix : copy.kpVerdictCaution;
    const text = tpl
      .replace('{star}', starName)
      .replace('{sh}', String(sh))
      .replace('{sub}', subName)
      .replace('{bh}', String(bh));
    const tone = starFav && subFav ? 'emerald' : starFav || subFav ? 'amber' : 'rose';
    return { signName, starName, subName, text, tone };
  }, [activePlanetData, enriched.list, safeLang, copy]);

  const SIZE = 420;
  const CX = SIZE / 2;
  const CY = SIZE / 2;
  const OUTER_R = 192;
  const ZODIAC_INNER_R = 152;
  const NATAL_R = 140;

  const lonToAngleDeg = (lon) => -90 + norm360(lon - refSignIdx * 30);
  const polar = (r, angleDeg) => {
    const rad = angleDeg * DEG2RAD;
    return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
  };

  const nativeDisplayName = life
    ? maskName(profileSnapshot && profileSnapshot.name, safeLang === 'bn' ? 'জাতক' : safeLang === 'hi' ? 'जातक' : 'Native')
    : '';

  const offsetLabel = useMemo(() => {
    const d = Math.round(offsetDays);
    if (d === 0) return fmtShortYear(currentJd, safeLang);
    const sign = d > 0 ? '+' : '−';
    const abs = Math.abs(d);
    if (abs >= 365) {
      return `${sign}${(abs / 365).toFixed(1)}${safeLang === 'en' ? 'y' : safeLang === 'bn' ? ' বছর' : ' वर्ष'}`;
    }
    if (abs >= 30) {
      return `${sign}${Math.round(abs / 30)}${safeLang === 'en' ? 'm' : safeLang === 'bn' ? ' মাস' : ' माह'}`;
    }
    return `${sign}${abs}${safeLang === 'en' ? 'd' : safeLang === 'bn' ? ' দিন' : ' दिन'}`;
  }, [offsetDays, currentJd, safeLang]);

  const cursorPct = ((offsetDays + maxDays) / (maxDays * 2)) * 100;

  return (
    <section
      id="primary-live-timeline"
      className={`card overflow-hidden border border-[#d8b768]/60 bg-gradient-to-br from-[#fffaf0]/95 via-[#fdf3dc]/85 to-[#f9ebd0]/90 dark:border-amber-500/30 dark:from-[#1d160b]/95 dark:via-[#19130c]/95 dark:to-[#13111c]/95 ${
        compact ? 'p-4' : 'p-4 sm:p-6'
      }`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron-500/15 px-2.5 py-0.5 text-[11px] font-bold text-saffron-800 dark:bg-amber-500/20 dark:text-amber-300">
              <span className={`inline-block h-2 w-2 rounded-full ${playing ? 'animate-pulse bg-emerald-500' : 'bg-saffron-500'}`} />
              {copy.badge}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                serverSynced
                  ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-stone-200/80 text-stone-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${serverSynced ? 'bg-emerald-500' : 'bg-stone-400'}`} />
              {serverSynced ? copy.serverLive : copy.localLive}
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-stone-900 sm:text-xl dark:text-white">
            {copy.title}
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-stone-600 dark:text-slate-300">
            {life ? copy.subtitleLife.replace('{name}', nativeDisplayName) : copy.subtitleNoLife}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-amber-300/60 bg-white/75 p-0.5 text-[11px] font-bold dark:border-amber-500/30 dark:bg-slate-900/70">
            <button
              type="button"
              onClick={() => setAyanamsaMode('lahiri')}
              className={`rounded-lg px-2.5 py-1 transition ${
                ayanamsaMode === 'lahiri'
                  ? 'bg-saffron-600 text-white shadow-sm'
                  : 'text-stone-700 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {copy.lahiriBtn}
            </button>
            <button
              type="button"
              onClick={() => setAyanamsaMode('kp')}
              className={`rounded-lg px-2.5 py-1 transition ${
                ayanamsaMode === 'kp'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-stone-700 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {copy.kpBtn}
            </button>
          </div>
          {life ? (
            <div className="inline-flex rounded-xl border border-amber-300/60 bg-white/70 p-0.5 text-[11px] font-semibold dark:border-amber-500/30 dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => setRefMode('moon')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  refMode === 'moon'
                    ? 'bg-saffron-600 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {copy.refMoon} ({RASHIS[natalData.moonIdx][safeLang]})
              </button>
              <button
                type="button"
                onClick={() => setRefMode('lagna')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  refMode === 'lagna'
                    ? 'bg-saffron-600 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {copy.refLagna} ({RASHIS[natalData.lagnaIdx][safeLang]})
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-white/70 px-2.5 py-1 text-xs dark:border-amber-500/30 dark:bg-slate-900/70">
              <span className="font-semibold text-stone-600 dark:text-slate-300">{copy.refGlobal}:</span>
              <select
                value={globalRashiIdx}
                onChange={(e) => setGlobalRashiIdx(Number(e.target.value))}
                className="bg-transparent font-bold text-stone-900 outline-none dark:text-amber-200"
              >
                {RASHIS.map((r, idx) => (
                  <option key={r.key} value={idx} className="text-stone-900">
                    {r[safeLang]}
                  </option>
                ))}
              </select>
            </div>
          )}
          {!life && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              {copy.personalizeBtn}
            </button>
          )}
        </div>
      </div>

      {/* Historical / Future Date Jump Bar (BCE & CE) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/50 bg-white/75 px-3 py-2 text-xs dark:border-amber-500/20 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-stone-700 dark:text-amber-200">{copy.eraJump}:</span>
          <input
            type="number"
            min="1"
            max="10000"
            value={jumpYear}
            onChange={(e) => setJumpYear(e.target.value)}
            placeholder={copy.yearPh}
            className="w-20 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-bold text-stone-900 outline-none focus:border-saffron-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select
            value={jumpEra}
            onChange={(e) => setJumpEra(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-semibold text-stone-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="CE">{copy.ce}</option>
            <option value="BCE">{copy.bce}</option>
          </select>
          <select
            value={jumpMonth}
            onChange={(e) => setJumpMonth(Number(e.target.value))}
            className="rounded-lg border border-stone-300 bg-white px-1.5 py-1 text-xs text-stone-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {MONTHS_SHORT[safeLang].map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            max="31"
            value={jumpDay}
            onChange={(e) => setJumpDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))}
            className="w-12 rounded-lg border border-stone-300 bg-white px-1.5 py-1 text-xs text-stone-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={() => applyJump(jumpYear, jumpEra, jumpMonth, jumpDay)}
            className="btn-primary px-2.5 py-1 text-xs"
          >
            {copy.jumpBtn}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {[
            { label: safeLang === 'bn' ? '৩০০০ খ্রিঃপূঃ' : safeLang === 'hi' ? '3000 ई.पू.' : '3000 BCE', y: 3000, era: 'BCE' },
            { label: safeLang === 'bn' ? '৫০০ খ্রিঃ' : safeLang === 'hi' ? '500 ई.' : '500 CE', y: 500, era: 'CE' },
            { label: safeLang === 'bn' ? '১৭০০ খ্রিঃ' : safeLang === 'hi' ? '1700 ई.' : '1700 CE', y: 1700, era: 'CE' },
            { label: safeLang === 'bn' ? '২০০০' : '2000', y: 2000, era: 'CE' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyJump(preset.y, preset.era, 1, 1)}
              className="rounded-md border border-amber-300/60 bg-amber-50/80 px-2 py-0.5 text-[10.5px] font-semibold text-amber-900 hover:bg-amber-200/70 dark:border-amber-500/25 dark:bg-slate-800 dark:text-amber-200 dark:hover:bg-slate-700"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Animated Wheel + Live Predictions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(280px,420px)_minmax(0,1fr)] lg:gap-5">
        {/* Left: SVG Animated Orbital Clock Wheel */}
        <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-amber-200/80 bg-white/75 p-2.5 shadow-inner sm:p-3 dark:border-amber-500/20 dark:bg-slate-950/60">
          <div className="relative w-full max-w-[390px]">
            <svg viewBox={`-10 -10 ${SIZE + 20} ${SIZE + 20}`} className="h-auto w-full select-none">
              <defs>
                <radialGradient id="wheelCenterGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(245, 158, 11, 0.22)" />
                  <stop offset="100%" stopColor="rgba(245, 158, 11, 0.01)" />
                </radialGradient>
              </defs>

              <circle cx={CX} cy={CY} r={ZODIAC_INNER_R} fill="url(#wheelCenterGlow)" />

              {/* 60-Second Clock Bezel Ticks */}
              {Array.from({ length: 60 }).map((_, sIdx) => {
                const a = -90 + sIdx * 6;
                const isMajor = sIdx % 5 === 0;
                const [tx1, ty1] = polar(OUTER_R + (isMajor ? 6 : 3), a);
                const [tx2, ty2] = polar(OUTER_R - 1, a);
                return (
                  <line
                    key={`tick-${sIdx}`}
                    x1={tx1}
                    y1={ty1}
                    x2={tx2}
                    y2={ty2}
                    stroke={isMajor ? 'rgba(217, 119, 6, 0.7)' : 'rgba(180, 130, 50, 0.35)'}
                    strokeWidth={isMajor ? 1.8 : 0.9}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* 12 Zodiac Wedges */}
              {Array.from({ length: 12 }).map((_, hIdx) => {
                const rIdx = (refSignIdx + hIdx) % 12;
                const rInfo = RASHIS[rIdx];
                const startA = -90 + hIdx * 30;
                const endA = startA + 30;
                const [x1, y1] = polar(OUTER_R, startA);
                const [x2, y2] = polar(OUTER_R, endA);
                const [x3, y3] = polar(ZODIAC_INNER_R, endA);
                const [x4, y4] = polar(ZODIAC_INNER_R, startA);
                const midA = startA + 15;
                const [lx, ly] = polar((OUTER_R + ZODIAC_INNER_R) / 2, midA);
                const [hx, hy] = polar(ZODIAC_INNER_R - 14, midA);
                const pathD = `M ${x1} ${y1} A ${OUTER_R} ${OUTER_R} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${ZODIAC_INNER_R} ${ZODIAC_INNER_R} 0 0 0 ${x4} ${y4} Z`;
                const [sx, sy] = polar(OUTER_R, startA);
                const [ix, iy] = polar(38, startA);

                return (
                  <g key={rInfo.key}>
                    <path d={pathD} fill={ELEM_BG[rInfo.elem]} stroke="rgba(180, 130, 50, 0.35)" strokeWidth="1" />
                    <line x1={sx} y1={sy} x2={ix} y2={iy} stroke="rgba(180, 130, 50, 0.2)" strokeDasharray="3 3" strokeWidth="0.9" />
                    <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" className="fill-stone-800 text-[10px] font-bold dark:fill-amber-200">
                      {rInfo.short[safeLang]}
                    </text>
                    <text x={hx} y={hy} textAnchor="middle" dominantBaseline="central" className="fill-stone-400 text-[9px] font-semibold dark:fill-slate-400">
                      {hIdx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Concentric Orbit Rings */}
              {[144, 130, 114, 98, 84, 72, 60, 48].map((rr) => (
                <circle key={rr} cx={CX} cy={CY} r={rr} fill="none" stroke="rgba(180, 130, 50, 0.14)" strokeWidth="0.8" />
              ))}

              {/* Natal Markers */}
              {natalData &&
                natalData.planets.map((np) => {
                  const [nx, ny] = polar(NATAL_R, lonToAngleDeg(np.lon));
                  const m = PLANET_META[np.key] || { color: '#64748b' };
                  return <circle key={`natal-${np.key}`} cx={nx} cy={ny} r={3.8} fill="white" stroke={m.color} strokeWidth="1.5" />;
                })}

              {/* Center Clock Dial */}
              <circle cx={CX} cy={CY} r={38} className="fill-[#fffaf0] stroke-amber-400/75 dark:fill-slate-900 dark:stroke-amber-500/55" strokeWidth="1.6" />
              <text x={CX} y={CY - 10} textAnchor="middle" className="fill-saffron-700 text-[9px] font-extrabold dark:fill-amber-300">
                {offsetLabel}
              </text>
              <text x={CX} y={CY + 3} textAnchor="middle" className="fill-stone-800 text-[9px] font-bold tabular-nums dark:fill-white">
                {liveTimeStr}
              </text>
              <text x={CX} y={CY + 15} textAnchor="middle" className="fill-stone-500 text-[7.5px] font-semibold dark:fill-slate-400">
                {fmtShortYear(currentJd, safeLang)}
              </text>

              {/* 12 Animated Planets (9 Vedic + Uranus, Neptune, Pluto) */}
              {enriched.list.map((p) => {
                const ang = lonToAngleDeg(p.lon);
                const orbitMap = {
                  Pluto: 147,
                  Neptune: 138,
                  Uranus: 130,
                  Shani: 122,
                  Chandra: 112,
                  Guru: 102,
                  Mangal: 91,
                  Surya: 80,
                  Shukra: 70,
                  Budha: 59,
                  Rahu: 49,
                  Ketu: 49,
                };
                const [px, py] = polar(orbitMap[p.key] || 90, ang);
                const isSelected = selectedPlanet === p.key;
                const hasConj = p.overNatal.length > 0;

                return (
                  <g key={p.key} className="cursor-pointer" onClick={() => setSelectedPlanet(p.key)}>
                    {isSelected && (
                      <line x1={CX} y1={CY} x2={px} y2={py} stroke={p.meta.color} strokeWidth="1.2" strokeDasharray="2 2" opacity="0.6" />
                    )}
                    {(isSelected || hasConj) && (
                      <circle cx={px} cy={py} r={isSelected ? p.meta.radius + 5 : p.meta.radius + 3} fill={p.meta.color} opacity={isSelected ? 0.24 : 0.14} />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={p.meta.radius}
                      fill={p.meta.color}
                      stroke="white"
                      strokeDasharray={p.meta.outer ? '2.5 1.5' : undefined}
                      strokeWidth={isSelected ? 2.4 : 1.4}
                    />
                    <text x={px} y={py} textAnchor="middle" dominantBaseline="central" className="fill-white text-[8.5px] font-bold">
                      {p.meta.short[safeLang]}
                    </text>
                    {p.retrograde && (
                      <circle cx={px + p.meta.radius - 2} cy={py - p.meta.radius + 2} r={3.8} fill="#111827" stroke="white" strokeWidth="0.9" />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-stone-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-saffron-600" />
              {copy.transitLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full border border-dashed border-white bg-cyan-600" />
              {copy.outerLegend}
            </span>
            {natalData && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-saffron-600 bg-white" />
                {copy.natalLegend}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-gray-900" />
              {copy.retro}
            </span>
          </div>
        </div>

        {/* Right: Live Favorability + Alerts + 12-Planet Grid */}
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-200/80 bg-white/80 p-3 dark:border-amber-500/20 dark:bg-slate-900/70">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                {ayanamsaMode === 'kp' ? copy.ayanamsaKp : copy.ayanamsa}: {snapshot.ayanamsa.toFixed(2)}°
              </div>
              <div className="mt-1 text-base font-extrabold text-stone-900 sm:text-lg dark:text-white">
                {fmtJdDate(currentJd, safeLang)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-saffron-700 dark:text-amber-300">
                {RASHIS[refSignIdx][safeLang]} • {offsetLabel}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-white/80 p-3 dark:border-amber-500/20 dark:bg-slate-900/70">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-stone-600 dark:text-slate-300">{copy.favorability}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    enriched.overallTone === 'emerald'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : enriched.overallTone === 'amber'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                  }`}
                >
                  {enriched.overallLabel} ({enriched.score}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    enriched.overallTone === 'emerald' ? 'bg-emerald-500' : enriched.overallTone === 'amber' ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${enriched.score}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-stone-500 dark:text-slate-400">
                {enriched.favCount}/{VEDIC_PLANETS.length} {copy.favorable}
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-amber-200/80 bg-white/80 p-3 text-xs dark:border-amber-500/20 dark:bg-slate-900/70">
            <div className="font-bold text-stone-900 dark:text-white">{copy.livePredictions}</div>
            <div
              className={`rounded-lg px-2.5 py-1.5 font-medium ${
                enriched.cycleTone === 'alert'
                  ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                  : enriched.cycleTone === 'warn'
                  ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                  : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              }`}
            >
              {enriched.cycleAlert}
            </div>
            <p className="leading-relaxed text-stone-700 dark:text-slate-200">{enriched.jupHighlight}</p>
            <p className="leading-relaxed text-stone-700 dark:text-slate-200">{enriched.satHighlight}</p>
          </div>

          {activePlanetData && (
            <div
              className="rounded-xl border p-3 text-xs transition dark:bg-slate-900/80"
              style={{ borderColor: `${activePlanetData.meta.color}55`, backgroundColor: `${activePlanetData.meta.color}10` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-stone-900 dark:text-white">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs text-white" style={{ backgroundColor: activePlanetData.meta.color }}>
                    {activePlanetData.meta.sym}
                  </span>
                  <span>
                    {copy.selectedPlanet}: {activePlanetData.planetName} ({activePlanetData.rashiName} {activePlanetData.degInSign.toFixed(1)}°)
                  </span>
                  {activePlanetData.meta.outer && (
                    <span className="rounded bg-cyan-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-800 dark:text-cyan-300">
                      {copy.outerTag}
                    </span>
                  )}
                </div>
                <span className="rounded bg-white/80 px-2 py-0.5 font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-200">
                  {activePlanetData.nakName} · {copy.pada} {activePlanetData.pada} · {activePlanetData.retrograde ? copy.retro : copy.direct}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-stone-700 dark:text-slate-200">{activePlanetData.meaning}</p>
              {ayanamsaMode === 'kp' && activeKpInsight && (
                <div
                  className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    activeKpInsight.tone === 'emerald'
                      ? 'border-emerald-300/70 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : activeKpInsight.tone === 'amber'
                      ? 'border-amber-300/70 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-rose-300/70 bg-rose-50/90 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200'
                  }`}
                >
                  <div className="font-bold">
                    {copy.kpChainLabel}: {activeKpInsight.signName} → {activeKpInsight.starName} → {activeKpInsight.subName}
                  </div>
                  <div className="mt-0.5 leading-relaxed">{activeKpInsight.text}</div>
                </div>
              )}
              {activePlanetData.overNatal.length > 0 && (
                <p className="mt-1 font-semibold text-saffron-800 dark:text-amber-300">
                  {copy.conjAlert.replace(
                    '{list}',
                    activePlanetData.overNatal.map((k) => (PLANET_META[k] ? PLANET_META[k].names[safeLang] : k)).join(', ')
                  )}
                </p>
              )}
            </div>
          )}

          {/* 12-Planet Grid (9 Vedic + Uranus, Neptune, Pluto) */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4">
            {enriched.list.map((p) => {
              const active = selectedPlanet === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedPlanet(p.key)}
                  className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition ${
                    active
                      ? 'border-saffron-500 bg-saffron-50 shadow-sm dark:border-amber-400 dark:bg-amber-950/40'
                      : 'border-stone-200 bg-white/75 hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold text-stone-900 dark:text-white">
                    <span className="truncate">
                      <span style={{ color: p.meta.color }}>●</span> {p.planetName}
                    </span>
                    <span className={`text-[10px] ${p.isFav ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {p.house}{copy.houseSuffix}
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-stone-500 dark:text-slate-400">
                    {p.rashiName} {p.retrograde ? `(${copy.retro})` : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Green Favorability Trend Graph */}
      <div className="mt-4 rounded-2xl border border-emerald-300/60 bg-white/85 p-3.5 shadow-sm dark:border-emerald-500/25 dark:bg-slate-900/80">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-stone-900 dark:text-white">{copy.graphTitle}</span>
          <span className="text-[11px] text-stone-500 dark:text-slate-400">{copy.graphHint}</span>
        </div>
        <div className="relative h-24 w-full">
          <div className="flex h-full items-end gap-1">
            {trendSeries.map((pt) => {
              const barColor =
                pt.score >= 60
                  ? 'bg-emerald-500 hover:bg-emerald-400'
                  : pt.score >= 40
                  ? 'bg-amber-400 hover:bg-amber-300'
                  : 'bg-rose-400/85 hover:bg-rose-300';
              return (
                <button
                  key={pt.idx}
                  type="button"
                  title={`${fmtJdDate(pt.jd, safeLang)} — ${pt.score}%`}
                  onClick={() => {
                    setPlaying(false);
                    setOffsetDays(pt.off);
                  }}
                  className={`flex-1 rounded-t-sm transition-all ${barColor}`}
                  style={{ height: `${Math.max(14, pt.score)}%` }}
                />
              );
            })}
          </div>
          {/* Live cursor marker */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-stone-900 shadow dark:bg-white"
            style={{ left: `${Math.max(0, Math.min(100, cursorPct))}%` }}
          />
        </div>
        <div className="mt-1 flex items-center justify-between text-[10.5px] font-medium text-stone-500 dark:text-slate-400">
          <span>{fmtShortYear(baseJd - maxDays, safeLang)}</span>
          <span className="font-bold text-emerald-700 dark:text-emerald-300">
            {fmtJdDate(currentJd, safeLang)} ({enriched.score}%)
          </span>
          <span>{fmtShortYear(baseJd + maxDays, safeLang)}</span>
        </div>
      </div>

      {/* Bottom Interactive Timeline Slider Bar */}
      <div className="mt-3 rounded-2xl border border-amber-300/60 bg-white/85 p-3.5 shadow-sm dark:border-amber-500/25 dark:bg-slate-900/80">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setPlaying((v) => !v)} className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
              <span>{playing ? '⏸' : '▶'}</span>
              <span>{playing ? copy.pause : copy.play}</span>
            </button>
            <button type="button" onClick={resetToToday} className="btn-ghost px-2.5 py-1.5 text-xs">
              {copy.today}
            </button>
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-800">
              <span className="text-stone-500 dark:text-slate-400">{copy.speed}:</span>
              {[0.25, 0.5, 0.75, 1, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded px-1.5 py-0.5 font-bold ${
                    speed === s ? 'bg-saffron-600 text-white' : 'text-stone-600 hover:bg-stone-200 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 p-0.5 text-[11px] font-semibold dark:border-amber-500/20 dark:bg-slate-800">
            {Object.keys(RANGE_DAYS).map((rk) => (
              <button
                key={rk}
                type="button"
                onClick={() => setRangeKey(rk)}
                className={`rounded-md px-2 py-1 transition ${
                  rangeKey === rk ? 'bg-saffron-600 text-white shadow-sm' : 'text-stone-700 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {copy.ranges[rk]}
              </button>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={-maxDays}
          max={maxDays}
          step={rangeKey === '30d' ? 0.25 : 1}
          value={offsetDays}
          onChange={(e) => {
            setPlaying(false);
            setOffsetDays(Number(e.target.value));
          }}
          className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-gradient-to-r from-amber-200 via-saffron-400 to-amber-200 accent-saffron-600 dark:from-slate-700 dark:via-amber-500 dark:to-slate-700"
          aria-label={copy.title}
        />

        <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-stone-500 dark:text-slate-400">
          <span>{fmtJdDate(baseJd - maxDays, safeLang)}</span>
          <span className="font-bold text-stone-800 dark:text-amber-200">{fmtJdDate(currentJd, safeLang)}</span>
          <span>{fmtJdDate(baseJd + maxDays, safeLang)}</span>
        </div>
        <p className="mt-1.5 text-[10.5px] text-stone-500 dark:text-slate-400">{copy.approxNote}</p>
      </div>
    </section>
  );
}
