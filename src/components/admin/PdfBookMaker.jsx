import React, { useEffect, useMemo, useState } from 'react';
import { cleanParams } from '../../api/client';
import { translateText, localizeName } from '../../utils/i18n';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, RASHI_EN, RASHI_BN } from '../../utils/constants';
import { VARGAS, buildVargaData } from '../../utils/varga';
import { trackUsage } from '../../utils/deviceTracker';

const STORAGE_KEY = 'jyotish.pdfBookSettings.v1';

const PLANET_ABBR = {
  bn: { Lagna: 'ল', Surya: 'সূ', Chandra: 'চ', Mangal: 'ম', Budha: 'বু', Guru: 'গু', Shukra: 'শু', Shani: 'শ', Rahu: 'রা', Ketu: 'কে' },
  hi: { Lagna: 'ल', Surya: 'सू', Chandra: 'चं', Mangal: 'मं', Budha: 'बु', Guru: 'गु', Shukra: 'शु', Shani: 'श', Rahu: 'रा', Ketu: 'के' },
  en: { Lagna: 'As', Surya: 'Su', Chandra: 'Mo', Mangal: 'Ma', Budha: 'Me', Guru: 'Ju', Shukra: 'Ve', Shani: 'Sa', Rahu: 'Ra', Ketu: 'Ke' },
};
const BENEFIC = ['Guru', 'Shukra', 'Budha', 'Chandra'];

const BOOK_TEXT = {
  bn: {
    om: 'ॐ শ্রী গণেশায় নমঃ',
    shubham: '॥ শুভমস্তু ॥',
    completeEdition: 'সম্পূর্ণ বিস্তারিত গ্রন্থ',
    nativeName: 'জাতকের নাম',
    birthDT: 'জন্ম তারিখ ও সময়',
    birthLocal: 'জন্ম (স্থানীয় সময়)',
    birthPlace: 'জন্মস্থান',
    lagnaRashi: 'লগ্ন / রাশি',
    lagna: 'লগ্ন',
    moonRashi: 'চন্দ্ররাশি',
    nakshatra: 'জন্মনক্ষত্র',
    pada: 'পাদ',
    ayanamsha: 'অয়নাংশ',
    introToc: 'ভূমিকা ও সূচিপত্র',
    toc: 'সূচিপত্র',
    chProfile: 'অধ্যায়: জন্মপরিচয় ও জীবন সারসংক্ষেপ',
    chCharts: 'অধ্যায়: বৈদিক কুণ্ডলী, গোচর, চন্দ্র ও ষোড়শবর্গ চার্টসমূহ',
    chHouses: 'অধ্যায়: দ্বাদশ ভাব (প্রতিটি ঘরের বিস্তারিত বর্ণনা) ও নবগ্রহ বিচার',
    chYogas: 'অধ্যায়: বিশিষ্ট যোগ, দোষ ও শাস্ত্রীয় প্রতিকার',
    chNakshatra: 'অধ্যায়: নক্ষত্র ও পাদ ফল বিচার',
    chDasha: 'অধ্যায়: সম্পূর্ণ বিংশোত্তরী দশা ও অন্তর্দশা পঞ্জিকা',
    chAsk: 'অধ্যায়: জীবনের প্রধান বিষয়ভিত্তিক বিস্তারিত প্রশ্নোত্তর (বৈদিক)',
    chKp: 'অধ্যায়: কৃষ্ণমূর্তি পদ্ধতি (KP) ভাব-চলিত ও গোচর চার্ট, কাস্প ও সিগনিফিকেটর',
    chNum: 'অধ্যায়: সংখ্যাতত্ত্ব, লু-শু গ্রিড ও নাম বিচার',
    chTransit: 'অধ্যায়: বর্তমান গোচর ও সাড়ে সাতি বিশ্লেষণ',
    natalChart: 'জন্ম কুণ্ডলী (লগ্ন ছক)',
    transitChart: 'বর্তমান গোচর ছক',
    moonChart: 'চন্দ্র কুণ্ডলী',
    vargaChartsTitle: 'ষোড়শবর্গ (১৬টি বর্গ চার্ট ও বর্ণনা)',
    kpBhavaChart: 'KP ভাব-চলিত চার্ট',
    kpTransitChart: 'KP বর্তমান গোচর চার্ট',
    loshuGrid: 'লু-শু গ্রিড (Lo Shu Grid)',
    lifeSummary: 'জীবন সারসংক্ষেপ',
    planetsPos: 'গ্রহের অবস্থান ও বিস্তারিত ফল',
    planet: 'গ্রহ',
    rashi: 'রাশি',
    degree: 'ডিগ্রি',
    house: 'ভাব',
    result: 'ফল',
    houses12: '১২টি ঘরের বিস্তারিত বর্ণনা',
    lord: 'অধিপতি',
    strength: 'শক্তি',
    occupants: 'অবস্থিত গ্রহ',
    aspects: 'দৃষ্টি',
    remedies: 'প্রতিকার ও পরামর্শ',
    mahadasha: 'মহাদশা',
    antardasha: 'অন্তর্দশা',
    from: 'শুরু',
    to: 'শেষ',
    cusp: 'কাস্প',
    starLord: 'নক্ষত্রপতি',
    subLord: 'সাব-লর্ড',
    subSubLord: 'সাব-সাব',
    mulank: 'মূলাঙ্ক',
    bhagyank: 'ভাগ্যাঙ্ক',
    kua: 'কুয়া নম্বর',
    chaldean: 'ক্যালডিয়ান নামাঙ্ক',
    pythagorean: 'পাইথাগোরিয়ান নামাঙ্ক',
    transitDate: 'গোচরের তারিখ',
    transitRashi: 'গোচর রাশি',
    houseFromLagna: 'লগ্ন থেকে ভাব',
    favorable: 'অনুকূল',
    mixed: 'মিশ্র',
    closingTitle: 'প্রস্তুতকারক ও জ্যোতিষী পরিচিতি',
    goodLabel: 'শুভ ফল',
    modLabel: 'মাঝারি ফল',
    badLabel: 'সতর্কতা',
  },
  hi: {
    om: 'ॐ श्री गणेशाय नमः',
    shubham: '॥ शुभमस्तु ॥',
    completeEdition: 'संपूर्ण विस्तृत ग्रंथ',
    nativeName: 'जातक का नाम',
    birthDT: 'जन्म तिथि और समय',
    birthLocal: 'जन्म (स्थानीय समय)',
    birthPlace: 'जन्म स्थान',
    lagnaRashi: 'लग्न / राशि',
    lagna: 'लग्न',
    moonRashi: 'चंद्र राशि',
    nakshatra: 'जन्म नक्षत्र',
    pada: 'पद',
    ayanamsha: 'अयनांश',
    introToc: 'भूमिका एवं विषय-सूची',
    toc: 'विषय-सूची',
    chProfile: 'अध्याय: जन्म परिचय एवं जीवन सारांश',
    chCharts: 'अध्याय: वैदिक कुंडली, गोचर, चंद्र एवं षोडशवर्ग चार्ट',
    chHouses: 'अध्याय: द्वादश भाव (प्रत्येक घर का विस्तृत विवरण) एवं नवग्रह विचार',
    chYogas: 'अध्याय: विशिष्ट योग, दोष एवं शास्त्रीय उपाय',
    chNakshatra: 'अध्याय: नक्षत्र एवं पद फल विचार',
    chDasha: 'अध्याय: संपूर्ण विंशोत्तरी दशा एवं अंतर्दशा पंचांग',
    chAsk: 'अध्याय: जीवन के प्रमुख विषयों का विस्तृत विश्लेषण (वैदिक)',
    chKp: 'अध्याय: कृष्णमूर्ति पद्धति (KP) भाव-चलित, गोचर चार्ट, कस्प एवं कारक',
    chNum: 'अध्याय: अंकज्योतिष, लो-शू ग्रिड एवं नाम विचार',
    chTransit: 'अध्याय: वर्तमान गोचर एवं साढ़ेसाती विश्लेषण',
    natalChart: 'जन्म कुंडली (लग्न चक्र)',
    transitChart: 'वर्तमान गोचर चक्र',
    moonChart: 'चंद्र कुंडली',
    vargaChartsTitle: 'षोडशवर्ग (16 वर्ग कुंडलियां एवं विवरण)',
    kpBhavaChart: 'KP भाव-चलित चार्ट',
    kpTransitChart: 'KP वर्तमान गोचर चार्ट',
    loshuGrid: 'लो-शू ग्रिड (Lo Shu Grid)',
    lifeSummary: 'जीवन सारांश',
    planetsPos: 'ग्रह स्थिति एवं विस्तृत फल',
    planet: 'ग्रह',
    rashi: 'राशि',
    degree: 'अंश',
    house: 'भाव',
    result: 'फल',
    houses12: '12 भावों का विस्तृत विवरण',
    lord: 'स्वामी',
    strength: 'बल',
    occupants: 'स्थित ग्रह',
    aspects: 'दृष्टि',
    remedies: 'उपाय एवं सुझाव',
    mahadasha: 'महादशा',
    antardasha: 'अंतर्दशा',
    from: 'आरंभ',
    to: 'समाप्ति',
    cusp: 'कस्प',
    starLord: 'नक्षत्र स्वामी',
    subLord: 'सब-लॉर्ड',
    subSubLord: 'सब-सब',
    mulank: 'मूलांक',
    bhagyank: 'भाग्यांक',
    kua: 'कुआ अंक',
    chaldean: 'कैल्डियन नामांक',
    pythagorean: 'पाइथागोरियन नामांक',
    transitDate: 'गोचर तिथि',
    transitRashi: 'गोचर राशि',
    houseFromLagna: 'लग्न से भाव',
    favorable: 'अनुकूल',
    mixed: 'मिश्रित',
    closingTitle: 'प्रस्तुतकर्ता एवं ज्योतिषी परिचय',
    goodLabel: 'शुभ फल',
    modLabel: 'मध्यम फल',
    badLabel: 'सावधानी',
  },
  en: {
    om: 'Om Shri Ganeshaya Namah',
    shubham: '|| Shubhamastu ||',
    completeEdition: 'Complete Astrological Edition',
    nativeName: 'Native Name',
    birthDT: 'Birth Date & Time',
    birthLocal: 'Birth (Local Time)',
    birthPlace: 'Birth Place',
    lagnaRashi: 'Ascendant / Moon Sign',
    lagna: 'Ascendant',
    moonRashi: 'Moon Sign',
    nakshatra: 'Birth Nakshatra',
    pada: 'Pada',
    ayanamsha: 'Ayanamsha',
    introToc: 'Introduction & Table of Contents',
    toc: 'Table of Contents',
    chProfile: 'Chapter: Birth Profile & Life Summary',
    chCharts: 'Chapter: Vedic Lagna, Transit, Moon & 16 Shodashavarga Charts',
    chHouses: 'Chapter: Detailed 12 Houses & 9 Planets Analysis',
    chYogas: 'Chapter: Yogas, Doshas & Classical Remedies',
    chNakshatra: 'Chapter: Nakshatra & Pada Predictions',
    chDasha: 'Chapter: Complete Vimshottari Dasha & Antardasha Almanac',
    chAsk: 'Chapter: Detailed Life-Topic Predictions (Vedic)',
    chKp: 'Chapter: Krishnamurti Paddhati (KP) Charts, Cusps & Significators',
    chNum: 'Chapter: Numerology, Lo Shu Grid & Name Analysis',
    chTransit: 'Chapter: Current Transit & Sade Sati Analysis',
    natalChart: 'Birth Chart (Lagna D1)',
    transitChart: 'Current Transit Chart',
    moonChart: 'Moon Chart (Chandra Kundali)',
    vargaChartsTitle: 'Shodashavarga (All 16 Divisional Charts & Descriptions)',
    kpBhavaChart: 'KP Bhava-Chalit Chart',
    kpTransitChart: 'KP Current Transit Chart',
    loshuGrid: 'Lo Shu Grid',
    lifeSummary: 'Life Summary',
    planetsPos: 'Planetary Positions & Detailed Effects',
    planet: 'Planet',
    rashi: 'Rashi',
    degree: 'Degree',
    house: 'House',
    result: 'Result',
    houses12: 'Detailed Description of All 12 Houses',
    lord: 'Lord',
    strength: 'Strength',
    occupants: 'Occupants',
    aspects: 'Aspects',
    remedies: 'Remedies & Guidance',
    mahadasha: 'Mahadasha',
    antardasha: 'Antardasha',
    from: 'From',
    to: 'To',
    cusp: 'Cusp',
    starLord: 'Star Lord',
    subLord: 'Sub-Lord',
    subSubLord: 'Sub-Sub',
    mulank: 'Psychic Number (Mulank)',
    bhagyank: 'Destiny Number (Bhagyank)',
    kua: 'Kua Number',
    chaldean: 'Chaldean Name Number',
    pythagorean: 'Pythagorean Name Number',
    transitDate: 'Transit Date',
    transitRashi: 'Transit Sign',
    houseFromLagna: 'House from Lagna',
    favorable: 'Favorable',
    mixed: 'Mixed',
    closingTitle: 'Prepared & Certified By (Astrologer)',
    goodLabel: 'Favorable',
    modLabel: 'Moderate',
    badLabel: 'Caution',
  },
};

const DEFAULT_SECTIONS = {
  introCover: true,
  toc: true,
  profile: true,
  charts: true,
  housesPlanets: true,
  yogasRemedies: true,
  nakshatra: true,
  dasha: true,
  askTopics: true,
  kp: true,
  numerology: true,
  transit: true,
  closingContact: true,
};

const DEFAULT_BRANDING = {
  astrologerName: 'শিবাজী দেবনাথ',
  phone: '+91 98300 00000',
  email: 'imshibaji@gmail.com',
  website: 'https://shibajidebnath.com',
  address: 'কলকাতা, পশ্চিমবঙ্গ, ভারত',
  bookTitle: 'বৃহৎ জন্ম-কুণ্ডলী ও জীবনপঞ্জিকা',
  bookSubtitle: 'বৈদিক পরাশরী, কৃষ্ণমূর্তি (KP) ও সংখ্যাতত্ত্বের প্রামাণ্য গ্রন্থ',
  introNote:
    'জ্যোতিষশাস্ত্র হলো জীবনের পথচলার এক আলোকবর্তিকা। এই গ্রন্থে জাতকের জন্মমুহূর্তের গ্রহাবস্থান, ভাব, নক্ষত্র, যোগ-দোষ, বিংশোত্তরী দশা এবং KP ও সংখ্যাতত্ত্বের সমন্বিত বিচার লিপিবদ্ধ করা হয়েছে।',
  astrologerNameI18n: {
    bn: 'আচার্য শিবাজী দেবনাথ',
    en: 'Acharya Shibaji Debnath',
    hi: 'आचार्य शिवाजी देबनाथ',
  },
  specialtyI18n: {
    bn: 'বৈদিক জ্যোতিষ, কেপি (KP) পদ্ধতি, সংখ্যাতত্ত্ব ও বাস্তু পরামর্শদাতা',
    en: 'Vedic Astrology, KP System, Numerology & Vastu Consultant',
    hi: 'वैदिक ज्योतिष, KP पद्धति, अंकज्योतिष एवं वास्तु परामर्शदाता',
  },
  addressI18n: {
    bn: 'কলকাতা, পশ্চিমবঙ্গ, ভারত',
    en: 'Kolkata, West Bengal, India',
    hi: 'कोलकाता, पश्चिम बंगाल, भारत',
  },
  bookTitleI18n: {
    bn: 'বৃহৎ জন্ম-কুণ্ডলী ও জীবনপঞ্জিকা',
    en: 'Brihat Janma Kundali & Life Almanac',
    hi: 'बृहत् जन्म-कुंडली एवं जीवन पंजिका',
  },
  bookSubtitleI18n: {
    bn: 'বৈদিক পরাশরী, কৃষ্ণমূর্তি (KP) ও সংখ্যাতত্ত্বের প্রামাণ্য গ্রন্থ',
    en: 'Authentic Compendium of Vedic Parashari, KP System & Numerology',
    hi: 'वैदिक पाराशरी, कृष्णमूर्ति (KP) एवं अंकज्योतिष का प्रामाणिक ग्रंथ',
  },
  introNoteI18n: {
    bn: 'জ্যোতিষশাস্ত্র হলো জীবনের পথচলার এক আলোকবর্তিকা। এই গ্রন্থে জাতকের জন্মমুহূর্তের গ্রহাবস্থান, ভাব, নক্ষত্র, যোগ-দোষ, বিংশোত্তরী দশা এবং KP ও সংখ্যাতত্ত্বের সমন্বিত বিচার লিপিবদ্ধ করা হয়েছে।',
    en: 'Astrology is a guiding lamp along life’s journey. This compendium records the native’s planetary positions, houses, nakshatras, yogas, Vimshottari Dasha, KP analysis, and Numerology.',
    hi: 'ज्योतिषशास्त्र जीवन की राह दिखाने वाला एक प्रकाश स्तंभ है। इस ग्रंथ में जातक के जन्म समय के ग्रह, भाव, नक्षत्र, योग-दोष, विंशोत्तरी दशा, KP एवं अंकज्योतिष का समन्वित विश्लेषण प्रस्तुत है।',
  },
};

function pickBrand(branding, i18nKey, legacyKey, targetLang) {
  const obj = branding && branding[i18nKey];
  if (obj && typeof obj === 'object') {
    const v = obj[targetLang] || obj.en || obj.bn || obj.hi;
    if (v && String(v).trim()) return String(v).trim();
  }
  return (branding && branding[legacyKey]) || '';
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getRuleVal(rule, field, targetLang) {
  if (!rule || !rule.data) return '';
  if (targetLang !== 'en' && rule.data.i18n && rule.data.i18n[targetLang] && rule.data.i18n[targetLang][field] != null) {
    const v = rule.data.i18n[targetLang][field];
    return Array.isArray(v) ? v.join(' · ') : v;
  }
  const v = rule.data[field];
  return Array.isArray(v) ? v.join(' · ') : (v || '');
}


async function fetchApiLang(path, paramsOrBody = {}, method = 'GET', targetLang = 'bn') {
  const cleaned = cleanParams(paramsOrBody);
  if (method === 'POST') {
    const res = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-lang': targetLang },
      body: JSON.stringify(cleaned),
    });
    return res.json();
  }
  const qs = new URLSearchParams(cleaned).toString();
  const url = qs ? `/api/${path}?${qs}` : `/api/${path}`;
  const res = await fetch(url, { headers: { 'x-lang': targetLang } });
  return res.json();
}

// Inline North Indian SVG renderer for print-ready PDF books
function renderNorthChartSvg({ lagnaRashi = 1, houseSigns = null, planets = [], targetLang = 'bn' }) {
  const M = 8;
  const W = 384;
  const P = (fx, fy) => [M + fx * W, M + fy * W];
  const A = P(0, 0), B = P(1, 0), C = P(1, 1), D = P(0, 1);
  const Mt = P(0.5, 0), Mr = P(1, 0.5), Mb = P(0.5, 1), Ml = P(0, 0.5), O = P(0.5, 0.5);
  const P1 = P(0.25, 0.25), P2 = P(0.75, 0.25), P3 = P(0.75, 0.75), P4 = P(0.25, 0.75);
  const HOUSES = {
    1: [[Mt, P2, O, P1], O],
    2: [[A, Mt, P1], P1],
    3: [[A, P1, Ml], P1],
    4: [[Ml, P1, O, P4], O],
    5: [[Ml, P4, D], P4],
    6: [[D, P4, Mb], P4],
    7: [[Mb, P4, O, P3], O],
    8: [[Mb, P3, C], P3],
    9: [[C, P3, Mr], P3],
    10: [[Mr, P3, O, P2], O],
    11: [[Mr, P2, B], P2],
    12: [[B, P2, Mt], P2],
  };
  const centroid = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const fmt = (n) => Number(n.toFixed(1));
  const diamondPts = [Mt, Mr, Mb, Ml].map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ');
  const abbr = PLANET_ABBR[targetLang] || PLANET_ABBR.bn;
  const retroLbl = targetLang === 'bn' ? '(ব)' : targetLang === 'hi' ? '(व)' : '(R)';

  const byHouse = {};
  for (let h = 1; h <= 12; h++) byHouse[h] = [];
  for (const p of planets || []) {
    if (byHouse[p.house]) byHouse[p.house].push(p);
  }

  let polys = '';
  let texts = '';
  for (let h = 1; h <= 12; h++) {
    const [pts, innerCorner] = HOUSES[h];
    const rashi = houseSigns ? houseSigns[h] : ((lagnaRashi - 1 + h - 1) % 12) + 1;
    const ctr = centroid(pts);
    const numPos = lerp(ctr, innerCorner, 0.56);
    const polyPts = pts.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ');
    polys += `<polygon points="${polyPts}" fill="${h === 1 ? '#fef9e7' : '#fffdf7'}" stroke="#c48814" stroke-width="0.9"/>`;
    texts += `<text x="${fmt(numPos[0])}" y="${fmt(numPos[1])}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#855706">${rashi}</text>`;

    const list = byHouse[h];
    if (list.length) {
      const cols = list.length >= 4 ? 2 : 1;
      const rows = Math.ceil(list.length / cols);
      const rowH = list.length >= 4 ? 14 : 15;
      const baseY = ctr[1] - ((rows - 1) * rowH) / 2;
      const fs = list.length >= 5 ? 10.5 : 12;
      list.forEach((p, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const dx = cols === 2 ? (col === 0 ? -24 : 24) : 0;
        const color = p.name === 'Lagna' ? '#b45309' : BENEFIC.includes(p.name) ? '#047857' : '#be123c';
        const deg = p.degree != null ? ` ${Math.floor(p.degree)}°` : '';
        const lbl = `${abbr[p.name] || p.name.slice(0, 2)}${p.retro && p.name !== 'Rahu' && p.name !== 'Ketu' ? retroLbl : ''}${deg}`;
        texts += `<text x="${fmt(ctr[0] + dx)}" y="${fmt(baseY + row * rowH)}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="${color}">${esc(lbl)}</text>`;
      });
    }
  }

  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">
    ${polys}
    <rect x="${M}" y="${M}" width="${W}" height="${W}" rx="6" fill="none" stroke="#855706" stroke-width="2.2"/>
    <line x1="${M}" y1="${M}" x2="${M + W}" y2="${M + W}" stroke="#a66f09" stroke-width="1.4"/>
    <line x1="${M + W}" y1="${M}" x2="${M}" y2="${M + W}" stroke="#a66f09" stroke-width="1.4"/>
    <polygon points="${diamondPts}" fill="none" stroke="#a66f09" stroke-width="1.4"/>
    ${texts}
  </svg>`;
}

export default function PdfBookMaker({ adminToken, onOpenPredictions }) {
  const { tr, bn, pick, lang } = useI18n();
  const { life, pred, ask, kp, numero, params, profileSnapshot, kpSettings, maskName, profiles, compute } = useApp();

  const [bookLang, setBookLang] = useState(lang || 'bn');
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [branding, setBranding] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved ? { ...DEFAULT_BRANDING, ...saved } : DEFAULT_BRANDING;
    } catch {
      return DEFAULT_BRANDING;
    }
  });
  const [savingBrand, setSavingBrand] = useState(false);
  const [notice, setNotice] = useState('');
  const [busyPdf, setBusyPdf] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [liveRules, setLiveRules] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [profileQuery, setProfileQuery] = useState('');
  const [quickBirth, setQuickBirth] = useState({ name: '', date: '1995-03-14', time: '06:30:00', place: 'Kolkata', gender: 'male' });

  useEffect(() => {
    fetch('/api/prediction-rules')
      .then((r) => r.json())
      .then((j) => {
        if (j && j.success && Array.isArray(j.rules)) setLiveRules(j.rules);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    fetch('/api/admin/pdf-settings', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.success && d.settings) {
          setBranding((prev) => {
            const merged = { ...prev, ...d.settings };
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
      })
      .catch(() => {});
  }, [adminToken]);

  const handleSaveBranding = async (e) => {
    e?.preventDefault();
    setSavingBrand(true);
    setNotice('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(branding));
      const res = await fetch('/api/admin/pdf-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify(branding),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || 'Save failed');
      setNotice(tr('জ্যোতিষীর PDF সেটিংস সংরক্ষিত হয়েছে ✓'));
    } catch (err) {
      setNotice(err.message || tr('সেভ করা যায়নি'));
    } finally {
      setSavingBrand(false);
    }
  };

  const toggleSec = (k) => setSections((prev) => ({ ...prev, [k]: !prev[k] }));

  const setBrandI18n = (key, langKey, val) => {
    setBranding((b) => ({
      ...b,
      [key]: { ...(b[key] || { bn: '', en: '', hi: '' }), [langKey]: val },
    }));
  };

  const syncFromAppSettings = async () => {
    try {
      const res = await fetch('/api/contact-info', { cache: 'no-store' });
      const d = await res.json();
      if (d && d.success && d.info) {
        const info = d.info;
        setBranding((b) => ({
          ...b,
          phone: info.phone || b.phone,
          email: info.email || b.email,
          astrologerNameI18n: typeof info.astrologerName === 'object' ? { ...b.astrologerNameI18n, ...info.astrologerName } : b.astrologerNameI18n,
          specialtyI18n: typeof info.specialty === 'object' ? { ...b.specialtyI18n, ...info.specialty } : b.specialtyI18n,
          addressI18n: typeof info.address === 'object' ? { ...b.addressI18n, ...info.address } : b.addressI18n,
        }));
        setNotice(tr('অ্যাপ সেটিংস থেকে জ্যোতিষীর তথ্য আনা হয়েছে ✓'));
      }
    } catch {}
  };

  const composeBookChapters = (lifeData, predData, askData, kpData, numData, rulesList, targetLang) => {
    if (!lifeData) return [];
    const L = BOOK_TEXT[targetLang] || BOOK_TEXT.bn;
    const tx = (s) => {
      if (s === null || s === undefined || s === '') return '';
      const str = String(s);
      if (targetLang === 'en') return str;
      const srv = typeof window !== 'undefined' ? window.I18N_SERVER : null;
      return translateText(localizeName(str, targetLang), targetLang, srv);
    };
    const m = lifeData.meta || {};
    const loc = m.location || {};
    const nativeName = maskName(profileSnapshot?.name, targetLang === 'en' ? 'Native' : targetLang === 'hi' ? 'जातक' : 'জাতক');
    const ruleByKey = (cat, key) => rulesList.find((r) => r.category === cat && String(r.ruleKey) === String(key));
    const chapters = [];

    if (sections.profile) {
      const moon = (lifeData.planets || []).find((p) => p.planet === 'Chandra');
      chapters.push({
        title: L.chProfile,
        html: `
          <table class="book-table">
            <tbody>
              <tr><th>${esc(L.nativeName)}</th><td>${esc(nativeName)}</td></tr>
              <tr><th>${esc(L.birthLocal)}</th><td>${esc(m.birthLocal || '—')}</td></tr>
              <tr><th>${esc(L.birthPlace)}</th><td>${esc(tx([loc.name, loc.state, loc.country].filter(Boolean).join(', ')) || '—')}</td></tr>
              <tr><th>${esc(L.lagna)}</th><td>${esc(tx(m.lagna || ''))}</td></tr>
              <tr><th>${esc(L.moonRashi)}</th><td>${esc(tx(m.moonRashi || ''))}</td></tr>
              ${moon ? `<tr><th>${esc(L.nakshatra)}</th><td>${esc(tx(moon.nakshatra))} (${esc(L.pada)} ${moon.pada})</td></tr>` : ''}
              <tr><th>${esc(L.ayanamsha)}</th><td>${esc(m.ayanamshaUsed || '')}°</td></tr>
            </tbody>
          </table>
          ${Array.isArray(lifeData.summary) && lifeData.summary.length ? `<h4>${esc(L.lifeSummary)}</h4><ul>${lifeData.summary.map((s) => `<li>${esc(tx(s))}</li>`).join('')}</ul>` : ''}
        `,
      });
    }

    if (sections.charts) {
      const lagnaRashiIdx = Math.max(1, RASHI_EN.indexOf(m.lagna) + 1 || 1);
      const natalPlanets = (lifeData.planets || []).map((p) => ({
        name: p.planet,
        house: p.house,
        degree: (p.fullDegree ?? 0) % 30,
        retro: p.motion === 'Retrograde',
      }));
      const transitPlanets = Object.entries(lifeData.transits?.positions || {}).map(([name, p]) => ({
        name,
        house: p.houseFromLagna,
        degree: (p.fullDegree ?? 0) % 30,
        retro: p.motion === 'Retrograde',
      }));
      const moonRashiIdx = Math.max(1, RASHI_EN.indexOf(m.moonRashi) + 1 || 1);
      const moonPlanets = (lifeData.planets || []).map((p) => {
        const pSign = Math.max(1, RASHI_EN.indexOf(p.rashi) + 1 || 1);
        const hFromMoon = ((pSign - moonRashiIdx + 12) % 12) + 1;
        return { name: p.planet, house: hFromMoon, degree: (p.fullDegree ?? 0) % 30, retro: p.motion === 'Retrograde' };
      });
      const vargaItems = VARGAS.map((v) => ({
        info: v,
        data: buildVargaData(lifeData, v.id, (x) => x, (x) => x, pick),
      }));

      chapters.push({
        title: L.chCharts,
        html: `
          <div class="chart-grid-2">
            <div class="chart-card">
              <div class="chart-title">${esc(L.natalChart)}</div>
              ${renderNorthChartSvg({ lagnaRashi: lagnaRashiIdx, planets: natalPlanets, targetLang })}
            </div>
            <div class="chart-card">
              <div class="chart-title">${esc(L.transitChart)} (${esc(lifeData.transits?.asOf || '')})</div>
              ${renderNorthChartSvg({ lagnaRashi: lagnaRashiIdx, planets: transitPlanets, targetLang })}
            </div>
          </div>
          <div class="chart-grid-2" style="margin-top:12px;">
            <div class="chart-card">
              <div class="chart-title">${esc(L.moonChart)}</div>
              ${renderNorthChartSvg({ lagnaRashi: moonRashiIdx, planets: moonPlanets, targetLang })}
            </div>
          </div>
          <h4 style="margin-top:18px;">${esc(L.vargaChartsTitle)}</h4>
          <div class="chart-grid-2">
            ${vargaItems.map(({ info, data }) => data ? `
              <div class="chart-card">
                <div class="chart-title">${esc(info.id)} — ${esc(tx(info.name))}</div>
                ${renderNorthChartSvg({ lagnaRashi: data.lagnaRashi, planets: data.planets, targetLang })}
                <p class="chart-desc">${esc(tx(info.desc || ''))}</p>
              </div>
            ` : '').join('')}
          </div>
        `,
      });
    }

    if (sections.housesPlanets) {
      chapters.push({
        title: L.chHouses,
        html: `
          <h4>${esc(L.planetsPos)}</h4>
          <table class="book-table">
            <thead><tr><th>${esc(L.planet)}</th><th>${esc(L.rashi)}</th><th>${esc(L.degree)}</th><th>${esc(L.nakshatra)}</th><th>${esc(L.house)}</th><th>${esc(L.result)}</th></tr></thead>
            <tbody>
              ${(lifeData.planets || []).map((p) => `<tr><td><strong>${esc(tx(p.planet))}</strong></td><td>${esc(tx(p.rashi))}</td><td>${esc(p.degree)}</td><td>${esc(tx(p.nakshatra))} (${p.pada})</td><td>${p.house}</td><td>${esc(tx(p.rating || ''))}</td></tr>`).join('')}
            </tbody>
          </table>
          ${(lifeData.planets || []).map((p) => {
            const pRule = ruleByKey('planet', p.planet);
            const pNature = getRuleVal(pRule, 'nature', targetLang);
            const pGood = getRuleVal(pRule, 'good', targetLang);
            const pMod = getRuleVal(pRule, 'moderate', targetLang);
            const pBad = getRuleVal(pRule, 'bad', targetLang);
            const pLines = Array.isArray(p.points) ? p.points : [];
            return `<div class="sub-card">
              <strong>${esc(tx(p.planet))} — ${esc(tx(p.rashi))} (${esc(L.house)} ${p.house}${p.rating ? `, ${esc(tx(p.rating))}` : ''})</strong>
              ${pNature ? `<p style="font-size:11.5px; color:#5c400d;">${esc(tx(pNature))}</p>` : ''}
              ${p.summary ? `<p>${esc(tx(p.summary))}</p>` : ''}
              ${pLines.length ? `<ul>${pLines.map((pt) => `<li>${esc(tx(pt))}</li>`).join('')}</ul>` : ''}
              ${pGood ? `<p><strong>${esc(L.goodLabel)}:</strong> ${esc(tx(pGood))}</p>` : ''}
              ${pMod ? `<p><strong>${esc(L.modLabel)}:</strong> ${esc(tx(pMod))}</p>` : ''}
              ${pBad ? `<p><strong>${esc(L.badLabel)}:</strong> ${esc(tx(pBad))}</p>` : ''}
            </div>`;
          }).join('')}
          <h4>${esc(L.houses12)}</h4>
          ${(lifeData.houses || []).map((h) => {
            const hRule = ruleByKey('house', h.house);
            const gTxt = getRuleVal(hRule, 'good', targetLang);
            const mTxt = getRuleVal(hRule, 'moderate', targetLang);
            const bTxt = getRuleVal(hRule, 'bad', targetLang);
            const occ = Array.isArray(h.occupants) && h.occupants.length ? h.occupants.map((x) => tx(x)).join(', ') : '—';
            const asp = Array.isArray(h.aspectsFrom) && h.aspectsFrom.length ? h.aspectsFrom.map((x) => tx(x)).join(', ') : '—';
            return `<div class="sub-card">
              <strong>${h.house} — ${esc(tx(h.theme))} (${esc(tx(h.sign))}, ${esc(L.lord)}: ${esc(tx(h.lord))}${h.strength ? `, ${esc(L.strength)}: ${esc(tx(h.strength))}` : ''})</strong>
              <p style="font-size:11.5px; color:#5c400d;"><strong>${esc(L.occupants)}:</strong> ${esc(occ)} · <strong>${esc(L.aspects)}:</strong> ${esc(asp)}</p>
              ${h.summary || h.meaning ? `<p>${esc(tx(h.summary || h.meaning))}</p>` : ''}
              ${Array.isArray(h.details) && h.details.length ? `<ul>${h.details.map((dt) => `<li>${esc(tx(dt))}</li>`).join('')}</ul>` : ''}
              ${gTxt ? `<p><strong>${esc(L.goodLabel)}:</strong> ${esc(tx(gTxt))}</p>` : ''}
              ${mTxt ? `<p><strong>${esc(L.modLabel)}:</strong> ${esc(tx(mTxt))}</p>` : ''}
              ${bTxt ? `<p><strong>${esc(L.badLabel)}:</strong> ${esc(tx(bTxt))}</p>` : ''}
            </div>`;
          }).join('')}
        `,
      });
    }

    if (sections.yogasRemedies && lifeData.yogas) {
      const yogaCards = (lifeData.yogas || []).length
        ? (lifeData.yogas || []).map((y) => {
            const yName = tx(y.name || '');
            const yType = tx(y.type || y.strength || '');
            const yDesc = tx(y.meaning || y.description || y.effect || '');
            return `<div class="sub-card">
              <strong>${esc(yName)}</strong>${yType ? ` <span style="font-size:11px;color:#7c5003;font-weight:700;">(${esc(yType)})</span>` : ''}
              ${yDesc ? `<p>${esc(yDesc)}</p>` : ''}
            </div>`;
          }).join('')
        : `<p>${esc(tx('এই চার্টে বিশেষ কোনো যোগ শনাক্ত হয়নি।'))}</p>`;

      const planetRemedies = (lifeData.planets || []).map((p) => {
        const pr = ruleByKey('planet', p.planet);
        const mantra = getRuleVal(pr, 'mantra', targetLang);
        const daan = getRuleVal(pr, 'daan', targetLang);
        const habit = getRuleVal(pr, 'habit', targetLang);
        if (!mantra && !daan && !habit) return '';
        return `<div class="sub-card">
          <strong>${esc(tx(p.planet))}</strong>
          ${mantra ? `<p><strong>Mantra:</strong> ${esc(tx(mantra))}</p>` : ''}
          ${daan ? `<p><strong>Daan:</strong> ${esc(tx(daan))}</p>` : ''}
          ${habit ? `<p><strong>Practice:</strong> ${esc(tx(habit))}</p>` : ''}
        </div>`;
      }).filter(Boolean).join('');

      const askRemList = [];
      if (Array.isArray(askData?.remedies)) {
        askRemList.push(...askData.remedies);
      }
      if (Array.isArray(askData?.answers)) {
        for (const ans of askData.answers) {
          if (ans.remedies && Array.isArray(ans.remedies.mantras)) {
            askRemList.push(...ans.remedies.mantras);
          }
        }
      }

      chapters.push({
        title: L.chYogas,
        html: `
          ${yogaCards}
          <h4>${esc(L.remedies)}</h4>
          ${askRemList.length ? `<ul>${askRemList.slice(0, 12).map((r) => `<li>${esc(tx(typeof r === 'string' ? r : `${r.planet ? tx(r.planet) + ': ' : ''}${r.mantra || r.text || ''}`))}</li>`).join('')}</ul>` : ''}
          ${planetRemedies}
        `,
      });
    }

    if (sections.nakshatra) {
      chapters.push({
        title: L.chNakshatra,
        html: `
          ${(lifeData.planets || []).map((p) => {
            const nr = ruleByKey('nakshatra', p.nakshatra);
            const pdData = nr?.data?.padas?.[String(p.pada)] || null;
            const pdI18n = pdData?.i18n?.[targetLang] || {};
            const deity = getRuleVal(nr, 'deity', targetLang);
            const symbol = getRuleVal(nr, 'symbol', targetLang);
            const gana = getRuleVal(nr, 'gana', targetLang);
            const nature = getRuleVal(nr, 'nature', targetLang);
            const gTxt = (targetLang !== 'en' && pdI18n.good) || pdData?.good || getRuleVal(nr, 'good', targetLang) || p.nakshatraDetail?.good || '';
            const mTxt = (targetLang !== 'en' && pdI18n.moderate) || pdData?.moderate || getRuleVal(nr, 'moderate', targetLang) || '';
            const bTxt = (targetLang !== 'en' && pdI18n.bad) || pdData?.bad || getRuleVal(nr, 'bad', targetLang) || '';
            return `<div class="sub-card">
              <strong>${esc(tx(p.planet))} — ${esc(tx(p.nakshatra))} (${esc(L.pada)} ${p.pada})</strong>
              ${(deity || symbol || gana) ? `<p style="font-size:11px;color:#5c400d;">${[deity ? tx(deity) : '', symbol ? tx(symbol) : '', gana ? tx(gana) : ''].filter(Boolean).join(' · ')}</p>` : ''}
              ${nature ? `<p>${esc(tx(nature))}</p>` : ''}
              ${gTxt ? `<p><strong>${esc(L.goodLabel)}:</strong> ${esc(tx(gTxt))}</p>` : ''}
              ${mTxt ? `<p><strong>${esc(L.modLabel)}:</strong> ${esc(tx(mTxt))}</p>` : ''}
              ${bTxt ? `<p><strong>${esc(L.badLabel)}:</strong> ${esc(tx(bTxt))}</p>` : ''}
            </div>`;
          }).join('')}
        `,
      });
    }

    if (sections.dasha && lifeData.dashaTimeline?.periods) {
      const allPeriods = lifeData.dashaTimeline.periods || [];
      chapters.push({
        title: L.chDasha,
        html: `
          <table class="book-table">
            <thead><tr><th>${esc(L.mahadasha)}</th><th>${esc(L.antardasha)}</th><th>${esc(L.from)}</th><th>${esc(L.to)}</th></tr></thead>
            <tbody>
              ${allPeriods.map((d) => `<tr><td>${esc(tx(d.maha))}</td><td>${esc(tx(d.antar))}</td><td>${esc(d.from || '')}</td><td>${esc(d.to || '')}</td></tr>`).join('')}
            </tbody>
          </table>
        `,
      });
    }

    if (sections.askTopics && askData && Array.isArray(askData.answers)) {
      chapters.push({
        title: L.chAsk,
        html: `
          ${askData.answers.map((ans) => `<div class="sub-card">
            <strong>${esc(tx(ans.title || ans.topic || ''))}${ans.verdict ? ` — ${esc(tx(ans.verdict))}` : ''}</strong>
            ${ans.indication ? `<p>${esc(tx(ans.indication))}</p>` : ''}
            ${Array.isArray(ans.reasons) && ans.reasons.length ? `<ul>${ans.reasons.map((r) => `<li>${esc(tx(r))}</li>`).join('')}</ul>` : ''}
            ${Array.isArray(ans.practical) && ans.practical.length ? `<ul>${ans.practical.map((p) => `<li>${esc(tx(p))}</li>`).join('')}</ul>` : ''}
          </div>`).join('')}
        `,
      });
    }

    if (sections.kp && kpData) {
      const kpTransitPlanets = Array.isArray(kpData.transit)
        ? kpData.transit.map((p) => ({
            name: p.planet,
            house: p.houseInBirthChart,
            degree: (p.fullDegree ?? 0) % 30,
            retro: p.motion === 'Retrograde',
          }))
        : [];
      chapters.push({
        title: L.chKp,
        html: `
          <div class="chart-grid-2">
            <div class="chart-card">
              <div class="chart-title">${esc(L.kpBhavaChart)}</div>
              ${renderNorthChartSvg({ lagnaRashi: kpData.bhava?.houseSigns?.[1], houseSigns: kpData.bhava?.houseSigns, planets: kpData.bhava?.planets || [], targetLang })}
            </div>
            <div class="chart-card">
              <div class="chart-title">${esc(L.kpTransitChart)}</div>
              ${renderNorthChartSvg({ lagnaRashi: kpData.bhava?.houseSigns?.[1], houseSigns: kpData.bhava?.houseSigns, planets: kpTransitPlanets, targetLang })}
            </div>
          </div>
          <h4 style="margin-top:14px;">${esc(L.cusp)} (1–12)</h4>
          <table class="book-table">
            <thead><tr><th>${esc(L.cusp)}</th><th>${esc(L.rashi)}</th><th>${esc(L.degree)}</th><th>${esc(L.starLord)}</th><th>${esc(L.subLord)}</th><th>${esc(L.subSubLord)}</th></tr></thead>
            <tbody>
              ${(kpData.cusps || []).map((c) => `<tr><td>${c.house}</td><td>${esc(tx(c.rashi))}</td><td>${esc(c.degree)}</td><td>${esc(tx(c.starLord))}</td><td><strong>${esc(tx(c.subLord))}</strong></td><td>${esc(tx(c.subSubLord || ''))}</td></tr>`).join('')}
            </tbody>
          </table>
          ${(kpData.promise || []).map((pr) => `<div class="sub-card"><strong>${esc(tx(pr.label))} — ${esc(tx(pr.verdict))}</strong><p>${esc(tx((pr.reasons || []).join(' ')))}</p></div>`).join('')}
        `,
      });
    }

    if (sections.numerology && numData) {
      const gridCounts = numData.loshu?.counts || {};
      const loshuRows = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
      const numRule = ruleByKey('numerology', numData.mulank);
      const traitTxt = getRuleVal(numRule, 'trait', targetLang);
      const careerTxt = getRuleVal(numRule, 'career', targetLang);
      const healthTxt = getRuleVal(numRule, 'health', targetLang);
      chapters.push({
        title: L.chNum,
        html: `
          <div class="chart-grid-2">
            <div>
              <table class="book-table">
                <tbody>
                  <tr><th>${esc(L.mulank)}</th><td>${esc(numData.mulank)}</td></tr>
                  <tr><th>${esc(L.bhagyank)}</th><td>${esc(numData.bhagyank)}</td></tr>
                  <tr><th>${esc(L.kua)}</th><td>${esc(numData.kuaNumber || '—')}</td></tr>
                  ${numData.nameAnalysis?.chaldean ? `<tr><th>${esc(L.chaldean)}</th><td>${esc(numData.nameAnalysis.chaldean.root)} (${esc(numData.nameAnalysis.chaldean.total)})</td></tr>` : ''}
                  ${numData.nameAnalysis?.pythagorean ? `<tr><th>${esc(L.pythagorean)}</th><td>${esc(numData.nameAnalysis.pythagorean.root)} (${esc(numData.nameAnalysis.pythagorean.total)})</td></tr>` : ''}
                </tbody>
              </table>
            </div>
            <div class="chart-card">
              <div class="chart-title">${esc(L.loshuGrid)}</div>
              <table class="loshu-table">
                <tbody>
                  ${loshuRows.map((row) => `<tr>${row.map((n) => {
                    const cnt = gridCounts[n] || 0;
                    return `<td class="${cnt > 0 ? 'loshu-active' : 'loshu-miss'}">${cnt > 0 ? String(n).repeat(cnt) : `<span style="opacity:.35">${n}</span>`}</td>`;
                  }).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
          ${traitTxt || careerTxt || healthTxt ? `<div class="sub-card" style="margin-top:10px;">${traitTxt ? `<p>${esc(tx(traitTxt))}</p>` : ''}${careerTxt ? `<p>${esc(tx(careerTxt))}</p>` : ''}${healthTxt ? `<p>${esc(tx(healthTxt))}</p>` : ''}</div>` : ''}
        `,
      });
    }

    if (sections.transit && lifeData.transits) {
      chapters.push({
        title: L.chTransit,
        html: `
          <p><strong>${esc(L.transitDate)}:</strong> ${esc(lifeData.transits.asOf || '')}${predData?.transitSummary?.overall ? ` — ${esc(tx(predData.transitSummary.overall))}` : ''}</p>
          ${Array.isArray(predData?.transitSummary?.alerts) && predData.transitSummary.alerts.length ? `<ul>${predData.transitSummary.alerts.map((a) => `<li>${esc(tx(a))}</li>`).join('')}</ul>` : ''}
          <table class="book-table">
            <thead><tr><th>${esc(L.planet)}</th><th>${esc(L.transitRashi)}</th><th>${esc(L.houseFromLagna)}</th><th>${esc(L.result)}</th></tr></thead>
            <tbody>
              ${Object.entries(lifeData.transits.positions || {}).map(([name, t]) => `<tr><td>${esc(tx(name))}</td><td>${esc(tx(t.rashi))}</td><td>${t.houseFromLagna}</td><td>${esc(t.favorable ? L.favorable : L.mixed)}</td></tr>`).join('')}
            </tbody>
          </table>
          ${Array.isArray(predData?.transitSummary?.details) ? predData.transitSummary.details.map((dt) => `<div class="sub-card"><strong>${esc(tx(dt.planet))}</strong><p>${esc(tx(dt.meaning || ''))}</p></div>`).join('') : ''}
        `,
      });
    }

    return chapters;
  };

  const buildBookHtml = (lifeData, predData, askData, kpData, numData, rulesList, targetLang) => {
    const tx = (s) => {
      if (s === null || s === undefined || s === '') return '';
      const str = String(s);
      if (targetLang === 'en') return str;
      const srv = typeof window !== 'undefined' ? window.I18N_SERVER : null;
      return translateText(localizeName(str, targetLang), targetLang, srv);
    };
    const L = BOOK_TEXT[targetLang] || BOOK_TEXT.bn;
    const m = lifeData?.meta || {};
    const bTitle = pickBrand(branding, 'bookTitleI18n', 'bookTitle', targetLang);
    const bSub = pickBrand(branding, 'bookSubtitleI18n', 'bookSubtitle', targetLang);
    const bAstro = pickBrand(branding, 'astrologerNameI18n', 'astrologerName', targetLang);
    const bSpec = pickBrand(branding, 'specialtyI18n', 'specialty', targetLang);
    const bAddr = pickBrand(branding, 'addressI18n', 'address', targetLang);
    const bIntro = pickBrand(branding, 'introNoteI18n', 'introNote', targetLang);
    const nativeName = maskName(profileSnapshot?.name, targetLang === 'en' ? 'Native' : targetLang === 'hi' ? 'जातक' : 'জাতক');
    const chapters = composeBookChapters(lifeData, predData, askData, kpData, numData, rulesList, targetLang);

    return `<!doctype html>
<html lang="${esc(targetLang)}">
<head>
<meta charset="utf-8" />
<title>${esc(bTitle)} - ${esc(nativeName)}</title>
<style>
  @page { size: A4; margin: 15mm 14mm 16mm 14mm; }
  body { font-family: "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif; color: #2b1c04; background: #fff; margin: 0; padding: 0; line-height: 1.5; }
  .cover-page { border: 4px double #b87e0c; padding: 36px 28px; min-height: 250mm; display: flex; flex-direction: column; justify-content: space-between; text-align: center; page-break-after: always; background: linear-gradient(180deg, #fffdf6 0%, #f9efd6 100%); }
  .om { font-size: 22px; color: #946104; font-weight: 700; letter-spacing: 1px; }
  .book-title { font-size: 30px; font-weight: 800; color: #422006; margin: 18px 0 8px; }
  .book-sub { font-size: 14px; color: #6b4508; margin-bottom: 24px; }
  .edition-badge { display: inline-block; padding: 6px 18px; border: 1.5px solid #b87e0c; border-radius: 999px; font-size: 13px; font-weight: 700; color: #7c5003; background: #fff8e6; }
  .native-box { margin: 28px auto; padding: 18px 24px; border: 1.5px solid #cfa954; border-radius: 14px; background: #fff; max-width: 420px; text-align: left; }
  .native-box div { margin: 4px 0; font-size: 14px; }
  .astro-footer { border-top: 1px solid #cfa954; padding-top: 14px; font-size: 13px; color: #422006; }
  .intro-page { page-break-after: always; padding: 14px 4px; }
  .chapter { page-break-before: always; padding-top: 6px; }
  h2 { font-size: 18px; color: #7c5003; border-bottom: 2px solid #cfa954; padding-bottom: 6px; margin-bottom: 12px; }
  h4 { font-size: 14px; color: #422006; margin: 12px 0 6px; }
  .book-table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 11.5px; }
  .book-table th, .book-table td { border: 1px solid #dfc589; padding: 5px 7px; text-align: left; }
  .book-table th { background: #fbf2da; color: #422006; font-weight: 700; }
  .sub-card { border: 1px solid #e6d19e; border-radius: 8px; padding: 8px 12px; margin-bottom: 8px; background: #fffdf8; page-break-inside: avoid; }
  .sub-card p { margin: 4px 0 0; font-size: 12px; }
  .sub-card ul { margin: 4px 0 0; padding-left: 18px; font-size: 11.5px; }
  .chart-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .chart-card { border: 1px solid #dfc589; border-radius: 10px; padding: 10px; background: #fffdf8; page-break-inside: avoid; text-align: center; }
  .chart-title { font-size: 12.5px; font-weight: 700; color: #422006; margin-bottom: 6px; }
  .chart-desc { font-size: 11px; color: #5c400d; margin: 6px 0 0; text-align: left; }
  .loshu-table { width: 100%; border-collapse: collapse; margin-top: 4px; }
  .loshu-table td { width: 33.3%; height: 48px; border: 1.5px solid #b87e0c; text-align: center; font-size: 16px; font-weight: 800; }
  .loshu-active { background: #fef3c7; color: #7c2d12; }
  .loshu-miss { background: #fffdf8; color: #9ca3af; }
  .closing-page { page-break-before: always; border: 3px double #b87e0c; padding: 36px 28px; min-height: 240mm; display: flex; flex-direction: column; justify-content: center; text-align: center; background: #fffdf6; }
  .toc-list { list-style: none; padding: 0; margin: 16px 0; }
  .toc-list li { padding: 7px 0; border-bottom: 1px dashed #d9bd78; font-size: 13.5px; display: flex; justify-content: space-between; }
</style>
</head>
<body>
${sections.introCover ? `
<section class="cover-page">
  <div>
    <div class="om">${esc(L.om)}</div>
    <h1 class="book-title">${esc(bTitle)}</h1>
    <div class="book-sub">${esc(bSub)}</div>
    <div class="edition-badge">${esc(L.completeEdition)} (${esc(targetLang.toUpperCase())})</div>
  </div>
  <div class="native-box">
    <div><strong>${esc(L.nativeName)}:</strong> ${esc(nativeName)}</div>
    <div><strong>${esc(L.birthDT)}:</strong> ${esc(m.birthLocal || '—')}</div>
    <div><strong>${esc(L.lagnaRashi)}:</strong> ${esc(tx(m.lagna || ''))} / ${esc(tx(m.moonRashi || ''))}</div>
  </div>
  <div class="astro-footer">
    <strong>${esc(bAstro)}</strong>${bSpec ? `<br/><span style="font-size:11.5px;color:#6b4508;">${esc(bSpec)}</span>` : ''}<br/>
    ${esc(branding.phone)} · ${esc(branding.email)}<br/>
    ${esc(branding.website)}
  </div>
</section>` : ''}

${sections.introCover || sections.toc ? `
<section class="intro-page">
  <h2>${esc(L.introToc)}</h2>
  <p style="font-size:13.5px; margin-bottom:18px;">${esc(bIntro)}</p>
  ${sections.toc ? `
  <h4>${esc(L.toc)}</h4>
  <ul class="toc-list">
    ${chapters.map((c, idx) => `<li><span>${esc(c.title)}</span><span>${idx + 1}</span></li>`).join('')}
  </ul>` : ''}
</section>` : ''}

${chapters.map((c) => `<section class="chapter"><h2>${esc(c.title)}</h2>${c.html}</section>`).join('')}

${sections.closingContact ? `
<section class="closing-page">
  <div class="om" style="margin-bottom:16px;">${esc(L.shubham)}</div>
  <h2 style="border:none; text-align:center;">${esc(L.closingTitle)}</h2>
  <div style="font-size:18px; font-weight:800; margin:8px 0;">${esc(bAstro)}</div>${bSpec ? `<div style="font-size:12.5px;color:#6b4508;margin-bottom:6px;">${esc(bSpec)}</div>` : ''}
  <div style="font-size:14px; margin:4px 0;">📞 ${esc(branding.phone)}</div>
  <div style="font-size:14px; margin:4px 0;">✉ ${esc(branding.email)}</div>
  <div style="font-size:14px; margin:4px 0;">🌐 ${esc(branding.website)}</div>
  <div style="font-size:13px; color:#5c400d; margin-top:8px;">📍 ${esc(bAddr)}</div>
</section>` : ''}
</body>
</html>`;
  };

  const handleDownloadBookPdf = async () => {
    if (!life || !params) {
      const target = (profiles && (profiles.find((p) => p.id === selectedProfileId) || profiles[0])) || null;
      if (target) {
        setBusyPdf(true);
        setNotice(tr('সংরক্ষিত চার্ট লোড হচ্ছে…'));
        await compute(target);
        setNotice(tr('চার্ট লোড হয়েছে — পুনরায় ডাউনলোড বাটনে ক্লিক করুন বা প্রিভিউ দেখুন।'));
        setBusyPdf(false);
        return;
      }
      setNotice(tr('নিচে থেকে সংরক্ষিত চার্ট বা জন্ম তারিখ-সময়-স্থান দিয়ে "চার্ট লোড করুন" চাপুন।'));
      return;
    }
    setBusyPdf(true);
    setNotice('');
    try {
      const [rulesRes, lifeRes, predRes, askRes, kpRes, numRes] = await Promise.all([
        fetch('/api/prediction-rules', { cache: 'no-store' }).then((r) => r.json()).catch(() => null),
        fetchApiLang('life-report', { ...params, lang: bookLang }, 'GET', bookLang).catch(() => life),
        fetchApiLang('prediction', { ...params, lang: bookLang }, 'GET', bookLang).catch(() => pred),
        fetchApiLang('ask', { ...params, topics: 'all', status: profileSnapshot?.status, marriageDate: profileSnapshot?.marriageDate, lang: bookLang }, 'POST', bookLang).catch(() => ask),
        sections.kp
          ? fetchApiLang('kp', { ...params, ...kpSettings, topics: 'all', status: profileSnapshot?.status, marriageDate: profileSnapshot?.marriageDate, lang: bookLang }, 'GET', bookLang).catch(() => kp)
          : Promise.resolve(kp),
        sections.numerology
          ? fetchApiLang('numerology', { date: profileSnapshot?.date, gender: profileSnapshot?.gender, name: profileSnapshot?.name, lang: bookLang }, 'GET', bookLang).catch(() => numero)
          : Promise.resolve(numero),
      ]);

      const rulesList = (rulesRes && rulesRes.success && Array.isArray(rulesRes.rules)) ? rulesRes.rules : liveRules;
      if (rulesList.length) setLiveRules(rulesList);

      const html = buildBookHtml(lifeRes || life, predRes || pred, askRes || ask, kpRes || kp, numRes || numero, rulesList, bookLang);
      const w = window.open('', '_blank', 'width=960,height=1050');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => {
          w.print();
        }, 500);
        trackUsage({
          eventType: 'pdf_generated',
          feature: 'pdf_book',
          viewType: 'pdf_book',
          tabId: bookLang,
          profileName: maskName(profileSnapshot?.name, 'Native'),
          birthDate: profileSnapshot?.date || '',
          birthTime: profileSnapshot?.time || '',
          birthPlace: profileSnapshot?.place || '',
          details: {
            nativeName: maskName(profileSnapshot?.name, 'Native'),
            bookLang,
            bookTitle: pickBrand(branding, 'bookTitleI18n', 'bookTitle', bookLang),
          },
        });
        setNotice(`${tr('সম্পূর্ণ PDF বুক তৈরি হয়েছে')} (${bookLang.toUpperCase()}) ✓`);
      } else {
        setNotice(tr('পপ-আপ ব্লকার বন্ধ করে পুনরায় চেষ্টা করুন।'));
      }
    } finally {
      setBusyPdf(false);
    }
  };

  const previewChapters = useMemo(
    () => (showPreview && life ? composeBookChapters(life, pred, ask, kp, numero, liveRules, bookLang) : []),
    [showPreview, life, pred, ask, kp, numero, liveRules, bookLang, sections, branding]
  );

  return (
    <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl border border-[#d9bd78] bg-[#fbf5e6]/80 p-4 shadow-sm backdrop-blur-xl sm:p-6 dark:border-amber-700/45 dark:bg-[#211907]/85">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9bd78]/70 pb-3 dark:border-amber-800/50">
        <div>
          <h2 className="text-lg font-bold text-[#2b1c04] dark:text-amber-100">
            📖 {tr('PDF বুক মেকার (অ্যাডমিন)')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('নির্বাচিত মডিউলগুলোর সমস্ত চার্ট (লগ্ন, গোচর, চন্দ্র, ১৬ বর্গ, KP ও লু-শু গ্রিড) এবং প্রতিটি ঘরের বিস্তারিত বর্ণনাসহ বাংলা, হিন্দি বা ইংরেজিতে PDF বুক ডাউনলোড করুন।')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenPredictions && (
            <button
              type="button"
              onClick={onOpenPredictions}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              ✎ {tr('প্রেডিকশন ডেটা আপডেট করুন')}
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              if (!life && profiles && profiles.length > 0) {
                const target = profiles.find((p) => p.id === selectedProfileId) || profiles[0];
                await compute(target);
              }
              setShowPreview((v) => !v);
            }}
            disabled={busyPdf}
            className="btn-ghost px-3 py-1.5 text-xs"
          >
            {showPreview ? tr('প্রিভিউ বন্ধ করুন') : `👁 ${tr('বুক প্রিভিউ')}`}
          </button>
          <button
            type="button"
            onClick={handleDownloadBookPdf}
            disabled={busyPdf}
            className="btn-primary px-4 py-1.5 text-xs"
          >
            {busyPdf ? tr('তৈরি হচ্ছে…') : `⬇ ${tr('PDF বুক ডাউনলোড করুন')} (${bookLang.toUpperCase()})`}
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-[#cfa954] bg-white/70 p-3 text-xs dark:border-amber-700/60 dark:bg-[#2a200a]/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-[#2b1c04] dark:text-amber-100">
            {life
              ? `✓ ${tr('সক্রিয় কুণ্ডলী')}: ${maskName(profileSnapshot?.name, tr('জাতক'))} (${life.meta?.birthLocal || ''})`
              : `⚠ ${tr('PDF বুকের জন্য কুণ্ডলী নির্বাচন বা তৈরি করুন')}`}
          </div>
          {profiles && profiles.length > 0 && (() => {
            const pq = profileQuery.trim().toLowerCase();
            const filteredProfiles = pq
              ? profiles.filter((p) =>
                  `${p.name || ''} ${p.label || ''} ${p.date || ''} ${p.place || ''}`
                    .toLowerCase()
                    .includes(pq)
                )
              : profiles;
            const activeId = filteredProfiles.some((p) => p.id === selectedProfileId)
              ? selectedProfileId
              : filteredProfiles[0]?.id || '';
            return (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  className="input w-48 py-1 text-xs"
                  placeholder={tr('নাম, তারিখ বা স্থান দিয়ে চার্ট খুঁজুন…')}
                  value={profileQuery}
                  onChange={(e) => setProfileQuery(e.target.value)}
                />
                <select
                  className="input w-auto py-1 text-xs"
                  value={activeId}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                >
                  {filteredProfiles.length === 0 ? (
                    <option value="">{tr('কোনো মিল পাওয়া যায়নি')}</option>
                  ) : (
                    filteredProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {maskName(p.name || p.label, tr('জাতক'))} ({p.date}{p.place ? ` · ${p.place}` : ''})
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  disabled={!activeId}
                  onClick={async () => {
                    const target = filteredProfiles.find((p) => p.id === activeId) || filteredProfiles[0];
                    if (target) await compute(target);
                  }}
                  className="btn-primary px-3 py-1 text-xs disabled:opacity-45"
                >
                  {tr('চার্ট লোড করুন')}
                </button>
              </div>
            );
          })()}
        </div>
        {!life && (!profiles || profiles.length === 0) && (
          <div className="mt-2 grid gap-2 sm:grid-cols-5">
            <input className="input py-1 text-xs" placeholder={tr('নাম')} value={quickBirth.name} onChange={(e) => setQuickBirth((q) => ({ ...q, name: e.target.value }))} />
            <input type="date" className="input py-1 text-xs" value={quickBirth.date} onChange={(e) => setQuickBirth((q) => ({ ...q, date: e.target.value }))} />
            <input type="time" className="input py-1 text-xs" value={quickBirth.time.slice(0, 5)} onChange={(e) => setQuickBirth((q) => ({ ...q, time: `${e.target.value}:00` }))} />
            <input className="input py-1 text-xs" placeholder={tr('জন্মস্থান')} value={quickBirth.place} onChange={(e) => setQuickBirth((q) => ({ ...q, place: e.target.value }))} />
            <button type="button" onClick={() => compute(quickBirth)} className="btn-primary py-1 text-xs">
              {tr('চার্ট লোড করুন')}
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* 1. BOOK LANGUAGE SELECTOR */}
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
          ১. {tr('PDF বইয়ের ভাষা নির্বাচন করুন (বাংলা / হিন্দি / ইংরেজি)')}
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            ['bn', 'বাংলা (Bengali)'],
            ['hi', 'हिन्दी (Hindi)'],
            ['en', 'English (EN)'],
          ].map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setBookLang(code)}
              className={`tab px-4 py-1.5 text-xs font-bold ${bookLang === code ? 'tab-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* 2. MODULES / SECTIONS TO INCLUDE (ALL CHARTS & FULL DETAILS) */}
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
          ২. {tr('PDF বইয়ে কী কী মডিউল ও চার্ট থাকবে নির্বাচন করুন (চেকমার্ক করা সমস্ত ডেটা ও চার্ট সম্পূর্ণ থাকবে)')}
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['introCover', 'কভার ও ইন্ট্রো পেজ'],
            ['toc', 'সূচিপত্র (Table of Contents)'],
            ['profile', 'জন্মপরিচয় ও সারাংশ'],
            ['charts', 'সমস্ত চার্ট (লগ্ন, গোচর, চন্দ্র ও ১৬ বর্গ)'],
            ['housesPlanets', '১২ ঘরের বিস্তারিত বর্ণনা ও ৯ গ্রহের ফল'],
            ['yogasRemedies', 'যোগ, দোষ ও শাস্ত্রীয় প্রতিকার'],
            ['nakshatra', 'নক্ষত্র ও পাদ ফল বিচার'],
            ['dasha', 'সম্পূর্ণ ১২০ বছরের বিংশোত্তরী দশা'],
            ['askTopics', 'জীবনের প্রধান প্রশ্নোত্তর (বৈদিক)'],
            ['kp', 'KP ভাব-চলিত ও গোচর চার্ট, কাস্প ও সূচক'],
            ['numerology', 'সংখ্যাতত্ত্ব, লু-শু গ্রিড ও নাম বিচার'],
            ['transit', 'বর্তমান গোচর ও সাড়ে সাতি বিশ্লেষণ'],
            ['closingContact', 'জ্যোতিষীর সমাপ্তি ও যোগাযোগ পেজ'],
          ].map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#d9bd78]/60 bg-white/60 px-3 py-2 text-xs font-medium dark:border-amber-800/50 dark:bg-[#2a200a]/60"
            >
              <input
                type="checkbox"
                checked={Boolean(sections[key])}
                onChange={() => toggleSec(key)}
              />
              <span>{tr(label)}</span>
            </label>
          ))}
        </div>
      </section>

      {/* 3. TRILINGUAL BOOK & ASTROLOGER BRANDING SETTINGS */}
      <form onSubmit={handleSaveBranding} className="space-y-3 rounded-2xl border border-[#d9bd78] bg-white/60 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
              ৩. {tr('বইয়ের শিরোনাম ও জ্যোতিষীর নিজস্ব ব্র্যান্ডিং (English · বাংলা · हिन्दी)')}
            </h3>
            <p className={`text-[11px] ${MUTED}`}>
              {tr('তিন ভাষাতেই বইয়ের টাইটেল, উপশিরোনাম, ভূমিকা এবং জ্যোতিষীর নিজস্ব বিবরণ সেট করুন; নির্বাচিত বইয়ের ভাষা অনুযায়ী PDF-এ যুক্ত হবে।')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={syncFromAppSettings} className="btn-ghost px-3 py-1.5 text-xs">
              ↺ {tr('অ্যাপ সেটিংস থেকে কন্টাক্ট আনুন')}
            </button>
            <button type="submit" disabled={savingBrand} className="btn-primary px-3 py-1.5 text-xs">
              {savingBrand ? tr('সেভ হচ্ছে…') : tr('সেটিংস সেভ করুন')}
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label">{tr('ফোন নম্বর')}</label>
            <input className="input text-xs" value={branding.phone} onChange={(e) => setBranding((b) => ({ ...b, phone: e.target.value }))} />
          </div>
          <div>
            <label className="label">{tr('ইমেইল আইডি')}</label>
            <input className="input text-xs" value={branding.email} onChange={(e) => setBranding((b) => ({ ...b, email: e.target.value }))} />
          </div>
          <div>
            <label className="label">{tr('ওয়েবসাইট অ্যাড্রেস')}</label>
            <input className="input text-xs" value={branding.website} onChange={(e) => setBranding((b) => ({ ...b, website: e.target.value }))} />
          </div>
        </div>

        {[
          [tr('বইয়ের শিরোনাম (Book Title)'), 'bookTitleI18n', false],
          [tr('বইয়ের উপশিরোনাম (Book Subtitle)'), 'bookSubtitleI18n', false],
          [tr('জ্যোতিষী / প্রতিষ্ঠানের নাম'), 'astrologerNameI18n', false],
          [tr('জ্যোতিষীর পরিচিতি / বিশেষজ্ঞতা'), 'specialtyI18n', false],
          [tr('ঠিকানা / চেম্বার'), 'addressI18n', false],
          [tr('ইন্ট্রো পেজ ভূমিকা / আশীর্বচন'), 'introNoteI18n', true],
        ].map(([lbl, key, isArea]) => (
          <div key={key} className="space-y-1.5 rounded-xl border border-[#d9bd78]/50 bg-white/60 p-3 dark:border-amber-800/40 dark:bg-[#211907]/55">
            <div className="text-xs font-bold text-[#2b1c04] dark:text-amber-100">{lbl}</div>
            <div className="grid gap-2 sm:grid-cols-3">
              {[['en', 'English'], ['bn', 'বাংলা'], ['hi', 'हिन्दी']].map(([lk, ln]) => (
                <div key={lk}>
                  <label className={`text-[10px] font-semibold ${MUTED}`}>{ln}</label>
                  {isArea ? (
                    <textarea
                      rows={2}
                      className="input text-xs"
                      value={(branding[key] && branding[key][lk]) || ''}
                      onChange={(e) => setBrandI18n(key, lk, e.target.value)}
                    />
                  ) : (
                    <input
                      className="input text-xs"
                      value={(branding[key] && branding[key][lk]) || ''}
                      onChange={(e) => setBrandI18n(key, lk, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </form>

      {/* LIVE BOOK PREVIEW */}
      {showPreview && life && (
        <section className="space-y-3 rounded-2xl border-2 border-[#b87e0c]/60 bg-white p-5 text-[#2b1c04] shadow-inner">
          <div className="border-b border-[#d9bd78] pb-3 text-center">
            <div className="text-sm font-bold text-[#946104]">{(BOOK_TEXT[bookLang] || BOOK_TEXT.bn).om}</div>
            <h3 className="mt-1 text-xl font-extrabold">{pickBrand(branding, 'bookTitleI18n', 'bookTitle', bookLang)}</h3>
            <p className="text-xs text-[#6b4508]">{pickBrand(branding, 'bookSubtitleI18n', 'bookSubtitle', bookLang)} · ({bookLang.toUpperCase()})</p>
            <p className="mt-1 text-xs font-semibold">
              {maskName(profileSnapshot?.name, tr('জাতক'))} · {life.meta?.birthLocal}
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <p><strong>{tr('ভূমিকা')}:</strong> {pickBrand(branding, 'introNoteI18n', 'introNote', bookLang)}</p>
            <p><strong>{tr('অন্তর্ভুক্ত অধ্যায়')} ({previewChapters.length}):</strong> {previewChapters.map((c) => c.title).join(' | ')}</p>
          </div>
          <div className="border-t border-[#d9bd78] pt-2 text-center text-xs text-[#5c400d]">
            <strong>{pickBrand(branding, 'astrologerNameI18n', 'astrologerName', bookLang)}</strong>
            {pickBrand(branding, 'specialtyI18n', 'specialty', bookLang) ? ` · ${pickBrand(branding, 'specialtyI18n', 'specialty', bookLang)}` : ''}
            {' · '}{branding.phone} · {branding.email} · {branding.website}
          </div>
        </section>
      )}
    </main>
  );
}
