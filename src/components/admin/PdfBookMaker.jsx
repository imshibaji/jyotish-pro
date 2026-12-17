import { parseBirthDate, computeAgeInfo, buildAgePromptContext, buildAgeTimelineHtml } from '../../utils/ageTimeline';
import AiThinkingPanel from '../ai/AiThinkingPanel';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cleanParams } from '../../api/client';
import { translateText, localizeName } from '../../utils/i18n';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../context/I18nContext';
import { MUTED, RASHI_EN, RASHI_BN } from '../../utils/constants';
import { VARGAS, buildVargaData } from '../../utils/varga';
import { trackUsage } from '../../utils/deviceTracker';
import { loadAiConfig, sendAiChatRequest } from '../../utils/aiProviders';
import {
  clearGeneratedPdfBook,
  finishPdfJob,
  getPdfJobSignal,
  getPdfJobState,
  isPdfJobCancelled,
  pausePdfJob,
  resumePdfJob,
  startPdfJobSession,
  stopPdfJob,
  subscribePdfJob,
  updatePdfJob,
  waitIfPdfJobPausedOrStopped,
} from '../../utils/pdfJobStore';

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
    mantraLabel: 'মন্ত্র',
    daanLabel: 'দান',
    practiceLabel: 'অনুশীলন',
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
    mantraLabel: 'मंत्र',
    daanLabel: 'दान',
    practiceLabel: 'अभ्यास',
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
    mantraLabel: 'Mantra',
    daanLabel: 'Daan',
    practiceLabel: 'Practice',
  },
};

const PDF_AI_CACHE_KEY = 'jyotish.pdfAiCache.v1';
const PDF_AI_SELECTION_KEY = 'jyotish.pdfAiSelection.v1';
const PDF_HISTORY_KEY = 'jyotish.pdfBookHistory.v1';

const DEFAULT_SECTIONS = {
  introCover: true,
  toc: true,
  profile: true,
  charts: true,
  rashis12: true,
  housesPlanets: true,
  planetsInHouses: true,
  yogasRemedies: true,
  nakshatra: true,
  nakshatraPada: true,
  dasha: true,
  askTopics: true,
  kp: true,
  numerology: true,
  transit: true,
  closingContact: true,
};

const BOOK_TEMPLATES = [
  {
    id: 'full_life',
    icon: '📖',
    title: {
      bn: 'সম্পূর্ণ জীবন ও কুণ্ডলী মহাগ্রন্থ',
      hi: 'संपूर्ण जीवन एवं कुंडली महाग्रंथ',
      en: 'Complete Life & Kundali Encyclopedia',
    },
    desc: {
      bn: 'সকল মডিউলসহ জন্ম থেকে ভবিষ্যৎ পূর্ণাঙ্গ জীবন বিচার।',
      hi: 'सभी मॉड्यूल के साथ जन्म से भविष्य तक संपूर्ण विश्लेषण।',
      en: 'All modules included for full life analysis.',
    },
    focusPrompt: 'Cover the complete life journey across personality, family, education, career, wealth, marriage, health, timing windows, and remedies.',
    sections: { ...DEFAULT_SECTIONS },
  },
  {
    id: 'business',
    icon: '💼',
    title: {
      bn: 'ব্যবসা, ক্যারিয়ার ও ধনযোগ গাইড',
      hi: 'व्यापार, करियर एवं धनयोग गाइड',
      en: 'Business, Career & Wealth Guide',
    },
    desc: {
      bn: 'ব্যবসার ধরন, অংশীদারিত্ব, লাভ-ক্ষতির সময় ও অর্থনৈতিক উন্নতি।',
      hi: 'व्यापार का प्रकार, साझेदारी, लाभ-हानि का समय और आर्थिक उन्नति।',
      en: 'Business niches, partnerships, profit/loss timing & financial growth.',
    },
    focusPrompt: 'Focus deeply on business suitability, job vs entrepreneurship, partnerships, cash flow, investment risk, career peaks, financial setbacks, and practical business/wealth remedies.',
    sections: {
      introCover: true, toc: true, profile: true, charts: true,
      rashis12: false, housesPlanets: true, planetsInHouses: true, yogasRemedies: true,
      nakshatra: false, nakshatraPada: false, dasha: true, askTopics: true,
      kp: true, numerology: true, transit: true, closingContact: true,
    },
  },
  {
    id: 'marriage',
    icon: '💍',
    title: {
      bn: 'বিবাহ, সম্পর্ক ও ম্যাচমেকিং গাইড',
      hi: 'विवाह, संबंध एवं मैचमेकिंग गाइड',
      en: 'Marriage, Love & Compatibility Guide',
    },
    desc: {
      bn: 'বিবাহের সময়, জীবনসঙ্গীর প্রকৃতি, দাম্পত্য শান্তি ও প্রতিকার।',
      hi: 'विवाह का समय, जीवनसाथी का स्वभाव, दांपत्य सुख एवं उपाय।',
      en: 'Marriage timing, spouse traits, relationship harmony & remedies.',
    },
    focusPrompt: 'Focus deeply on marriage timing, arranged vs love marriage, spouse nature, 7th house/Venus/Jupiter/KP significators, emotional compatibility, family harmony, and relationship remedies.',
    sections: {
      introCover: true, toc: true, profile: true, charts: true,
      rashis12: true, housesPlanets: false, planetsInHouses: true, yogasRemedies: true,
      nakshatra: true, nakshatraPada: true, dasha: true, askTopics: true,
      kp: true, numerology: false, transit: true, closingContact: true,
    },
  },
  {
    id: 'yearly',
    icon: '📅',
    title: {
      bn: '১ বছরের বিস্তারিত ভবিষ্যৎবাণী',
      hi: '1 वर्ष का विस्तृत वार्षिक भविष्यफल',
      en: '1-Year Detailed Annual Forecast',
    },
    desc: {
      bn: 'আগামী ১২ মাসের মাসভিত্তিক ভালো-মন্দ সময়, গোচর ও সতর্কতা।',
      hi: 'आगामी 12 महीनों का माह-वार शुभ-अशुभ समय, गोचर और सावधानी।',
      en: 'Month-by-month 12-month forecast, transits, dasha & cautions.',
    },
    focusPrompt: 'Focus strictly on the upcoming 12-month period with month-by-month opportunities, caution windows, major planetary transits, dasha shifts, finances, relationships, and timely action steps.',
    sections: {
      introCover: true, toc: true, profile: true, charts: true,
      rashis12: false, housesPlanets: false, planetsInHouses: false, yogasRemedies: true,
      nakshatra: false, nakshatraPada: false, dasha: true, askTopics: true,
      kp: false, numerology: true, transit: true, closingContact: true,
    },
  },
  {
    id: 'education',
    icon: '🎓',
    title: {
      bn: 'শিক্ষা, উচ্চশিক্ষা ও বিদ্যাযোগ গাইড',
      hi: 'शिक्षा, उच्च शिक्षा एवं विद्यायोग गाइड',
      en: 'Education, Exams & Skill Path Guide',
    },
    desc: {
      bn: 'পড়াশোনার বিষয় নির্বাচন, প্রতিযোগিতামূলক পরীক্ষা ও বিদেশ যাত্রা।',
      hi: 'विषय चयन, प्रतियोगी परीक्षाएं एवं विदेश अध्ययन योग।',
      en: 'Best academic streams, competitive exams, focus & foreign study.',
    },
    focusPrompt: 'Focus deeply on academic strengths, suitable subjects/degrees, concentration habits, competitive exam timing, higher education/foreign study prospects, and student-friendly remedies.',
    sections: {
      introCover: true, toc: true, profile: true, charts: true,
      rashis12: false, housesPlanets: true, planetsInHouses: true, yogasRemedies: true,
      nakshatra: true, nakshatraPada: true, dasha: true, askTopics: false,
      kp: false, numerology: true, transit: false, closingContact: true,
    },
  },
  {
    id: 'health_remedy',
    icon: '🩺',
    title: {
      bn: 'স্বাস্থ্য, মানসিক শান্তি ও প্রতিকার গাইড',
      hi: 'स्वास्थ्य, मानसिक शांति एवं उपाय गाइड',
      en: 'Health, Wellbeing & Remedies Guide',
    },
    desc: {
      bn: 'শারীরিক প্রবণতা, মানসিক চাপ নিয়ন্ত্রণ, সতর্ক সময় ও শাস্ত্রীয় প্রতিকার।',
      hi: 'शारीरिक प्रवृत्ति, मानसिक संतुलन, सावधानी का समय एवं उपाय।',
      en: 'Health tendencies, stress management, caution periods & remedies.',
    },
    focusPrompt: 'Focus on constitutional vitality, stress/mental peace, preventive wellness routines, sensitive dasha/transit phases, and safe classical remedies without making medical diagnoses.',
    sections: {
      introCover: true, toc: true, profile: true, charts: true,
      rashis12: true, housesPlanets: false, planetsInHouses: true, yogasRemedies: true,
      nakshatra: true, nakshatraPada: false, dasha: true, askTopics: false,
      kp: false, numerology: false, transit: true, closingContact: true,
    },
  },
  {
    id: 'custom',
    icon: '⚙️',
    title: {
      bn: 'কাস্টম বুক (নিজে নির্বাচন)',
      hi: 'कस्टम बुक (स्वयं चुनें)',
      en: 'Custom Book (Manual Selection)',
    },
    desc: {
      bn: 'নিচের চেকবক্স থেকে নিজের মতো মডিউল বেছে নিন।',
      hi: 'नीचे दिए गए चेकबॉक्स से अपने अनुसार मॉड्यूल चुनें।',
      en: 'Pick any combination of modules below.',
    },
    focusPrompt: 'Adapt naturally to whichever astrology modules and chapters are selected for this customized book edition.',
    sections: null,
  },
];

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
  const [bookType, setBookType] = useState('full_life');
  const [tokenOptEnabled, setTokenOptEnabled] = useState(true);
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
  const initialJob = getPdfJobState();
  const [busyPdf, setBusyPdf] = useState(initialJob.status === 'running' || initialJob.status === 'paused');
  const [pausedPdf, setPausedPdf] = useState(initialJob.status === 'paused');
  const [generatedBook, setGeneratedBook] = useState(initialJob.generatedBook || null);
  const pdfCancelRef = useRef(false);
  const pdfAbortRef = useRef(null);
  const [showPreview, setShowPreview] = useState(false);
  const [activeView, setActiveView] = useState('builder'); // 'builder' | 'library'
  const [librarySearch, setLibrarySearch] = useState('');
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [previewBookModal, setPreviewBookModal] = useState(null); // { book, html }
  const [loadingBookId, setLoadingBookId] = useState('');
  const [liveRules, setLiveRules] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [profileQuery, setProfileQuery] = useState('');
  const [quickBirth, setQuickBirth] = useState({ name: '', date: '1995-03-14', time: '06:30:00', place: 'Kolkata', gender: 'male' });
  const [aiRewriteEnabled, setAiRewriteEnabled] = useState(true);
  const [aiCfgSnapshot, setAiCfgSnapshot] = useState(() => loadAiConfig());
  const [selectedAiProviderId, setSelectedAiProviderId] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PDF_AI_SELECTION_KEY) || '{}');
      const cfg0 = loadAiConfig();
      if (saved.providerId && cfg0.providers.some((p) => p.id === saved.providerId)) {
        return saved.providerId;
      }
      return cfg0.activeProviderId || cfg0.providers[0]?.id || '';
    } catch {
      const cfg0 = loadAiConfig();
      return cfg0.activeProviderId || cfg0.providers[0]?.id || '';
    }
  });
  const [selectedAiModel, setSelectedAiModel] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PDF_AI_SELECTION_KEY) || '{}');
      const cfg0 = loadAiConfig();
      const targetProv =
        cfg0.providers.find((p) => p.id === (saved.providerId || cfg0.activeProviderId)) ||
        cfg0.providers[0];
      return saved.model || targetProv?.model || '';
    } catch {
      const cfg0 = loadAiConfig();
      const targetProv = cfg0.providers.find((p) => p.id === cfg0.activeProviderId) || cfg0.providers[0];
      return targetProv?.model || '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        PDF_AI_SELECTION_KEY,
        JSON.stringify({ providerId: selectedAiProviderId, model: selectedAiModel })
      );
    } catch {}
  }, [selectedAiProviderId, selectedAiModel]);
  const [aiDepth, setAiDepth] = useState('detailed'); // 'standard' | 'detailed' | 'encyclopedia'
  const [aiProgress, setAiProgress] = useState('');
  const [aiProgressPct, setAiProgressPct] = useState(initialJob.progressPct || 0);

  useEffect(() => {
    return subscribePdfJob((job) => {
      setBusyPdf(job.status === 'running' || job.status === 'paused');
      setPausedPdf(job.status === 'paused');
      if (job.progressText !== undefined) setAiProgress(job.progressText);
      if (typeof job.progressPct === 'number') setAiProgressPct(job.progressPct);
      if (job.streamText !== undefined) setAiStreamText(job.streamText);
      if (job.cacheStats) setAiCacheStats(job.cacheStats);
      if (Array.isArray(job.thinkingSteps) && job.thinkingSteps.length) setPdfThinkingSteps(job.thinkingSteps);
      if (job.thinkingStart) setPdfThinkingStart(job.thinkingStart);
      if (job.generatedBook !== undefined) setGeneratedBook(job.generatedBook);
      if (job.notice) setNotice(job.notice);
    });
  }, []);
  const [aiStreamText, setAiStreamText] = useState('');
  const [pdfThinkingSteps, setPdfThinkingSteps] = useState([]);
  const [pdfThinkingStart, setPdfThinkingStart] = useState(null);
  const [aiCacheStats, setAiCacheStats] = useState({ hits: 0, generated: 0, savedTokens: 0 });
  const [aiChaptersCache, setAiChaptersCache] = useState(null);

  const readPdfAiCache = () => {
    try {
      return JSON.parse(localStorage.getItem(PDF_AI_CACHE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  };
  const writePdfAiCache = (cacheObj) => {
    try {
      const keys = Object.keys(cacheObj);
      if (keys.length > 250) {
        keys
          .sort((a, b) => (cacheObj[a]?.ts || 0) - (cacheObj[b]?.ts || 0))
          .slice(0, keys.length - 250)
          .forEach((k) => delete cacheObj[k]);
      }
      localStorage.setItem(PDF_AI_CACHE_KEY, JSON.stringify(cacheObj));
    } catch {}
  };
  const clearPdfAiCache = () => {
    try { localStorage.removeItem(PDF_AI_CACHE_KEY); } catch {}
    setAiCacheStats({ hits: 0, generated: 0, savedTokens: 0 });
    setAiStreamText('');
    setNotice(tr('PDF AI ক্যাশ পরিষ্কার করা হয়েছে ✓'));
  };

  const [pdfHistory, setPdfHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PDF_HISTORY_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const loadLibraryFromDb = async () => {
    if (!adminToken) return;
    setLoadingLibrary(true);
    try {
      const res = await fetch('/api/admin/pdf-books', {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const j = await res.json();
        if (j && j.success && Array.isArray(j.books)) {
          setPdfHistory((prev) => {
            const dbIds = new Set(j.books.map((b) => b.id));
            const localOnly = (Array.isArray(prev) ? prev : []).filter((b) => !dbIds.has(b.id) && b.html);
            const merged = [...j.books, ...localOnly];
            try {
              const pruned = merged.map((item, idx) => (idx < 3 ? item : { ...item, html: '' }));
              localStorage.setItem(PDF_HISTORY_KEY, JSON.stringify(pruned));
            } catch {}
            return merged;
          });
        }
      }
    } catch {} finally {
      setLoadingLibrary(false);
    }
  };

  useEffect(() => {
    loadLibraryFromDb();
  }, [adminToken]);

  const resolveBookHtml = async (item) => {
    if (item?.html) return item.html;
    if (!adminToken || !item?.id) return '';
    setLoadingBookId(item.id);
    try {
      const res = await fetch(`/api/admin/pdf-books/${encodeURIComponent(item.id)}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const j = await res.json();
        if (j && j.success && j.book?.html) {
          return j.book.html;
        }
      }
    } catch {} finally {
      setLoadingBookId('');
    }
    return '';
  };

  const savePdfToHistory = (entry) => {
    if (adminToken) {
      fetch('/api/admin/pdf-books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(entry),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j && j.success && j.book) {
            setPdfHistory((prev) => {
              const list = Array.isArray(prev) ? prev : [];
              const rest = list.filter((x) => x.id !== j.book.id);
              return [{ ...j.book, html: entry.html }, ...rest];
            });
          }
        })
        .catch(() => {});
    }
    try {
      setPdfHistory((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const next = [{ ...entry, hasHtml: Boolean(entry.html), sizeBytes: entry.html ? entry.html.length : 0 }, ...list.filter((x) => x.id !== entry.id)];
        try {
          const pruned = next.slice(0, 40).map((item, idx) => (idx < 3 ? item : { ...item, html: '' }));
          localStorage.setItem(PDF_HISTORY_KEY, JSON.stringify(pruned));
        } catch {}
        return next;
      });
    } catch {}
  };

  const previewHistoryPdf = async (item) => {
    const html = await resolveBookHtml(item);
    if (!html) {
      setNotice(tr('এই পুরোনো বইটির সম্পূর্ণ ফাইল খুঁজে পাওয়া যায়নি — অনুগ্রহ করে পুনরায় তৈরি করুন।'));
      return;
    }
    setPreviewBookModal({ book: item, html });
  };

  const openHistoryPdf = async (item) => {
    const html = await resolveBookHtml(item);
    if (!html) {
      setNotice(tr('এই পুরোনো বইটির সম্পূর্ণ ফাইল খুঁজে পাওয়া যায়নি — অনুগ্রহ করে পুনরায় তৈরি করুন।'));
      return;
    }
    const baseName = `${(item.nativeName || 'kundali').replace(/[^a-z0-9-_\u0980-\u09FF\u0900-\u097F]/gi, '_')}-${item.bookLang || 'bn'}`;
    if (typeof window !== 'undefined' && window.desktop?.saveHtmlAsPdf) {
      setNotice(tr('PDF ফাইল তৈরি ও সংরক্ষণ করা হচ্ছে…'));
      const res = await window.desktop.saveHtmlAsPdf(html, `${baseName}.pdf`);
      if (res?.saved) {
        setNotice(`✅ ${tr('PDF সফলভাবে সংরক্ষিত হয়েছে')}: ${res.filePath || baseName + '.pdf'}`);
      } else if (res?.canceled) {
        setNotice(tr('PDF সংরক্ষণ বাতিল করা হয়েছে।'));
      } else {
        setNotice(tr('PDF সংরক্ষণ করতে সমস্যা হয়েছে — অনুগ্রহ করে আবার চেষ্টা করুন।'));
      }
      return;
    }
    const w = window.open('', '_blank', 'width=960,height=1050');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 400);
    } else {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const downloadHistoryHtmlFile = async (item) => {
    const html = await resolveBookHtml(item);
    if (!html) {
      setNotice(tr('এই পুরোনো বইটির সম্পূর্ণ ফাইল খুঁজে পাওয়া যায়নি — অনুগ্রহ করে পুনরায় তৈরি করুন।'));
      return;
    }
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(item.nativeName || 'kundali').replace(/[^a-z0-9-_\u0980-\u09FF\u0900-\u097F]/gi, '_')}-${item.bookLang || 'bn'}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const shareHistoryPdf = async (item) => {
    const summary = `${item.bookTitle} — ${item.nativeName} (${String(item.bookLang || 'bn').toUpperCase()}, ~${item.estimatedPages} ${tr('পেজ')}) · ${new Date(item.createdAt).toLocaleString()}`;
    try {
      const html = await resolveBookHtml(item);
      if (html && navigator.canShare) {
        const file = new File([html], `${(item.nativeName || 'kundali').replace(/\s+/g, '_')}-${item.bookLang}.html`, { type: 'text/html' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: item.bookTitle, text: summary, files: [file] });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: item.bookTitle, text: summary, url: window.location.href });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(`${summary}\n${window.location.href}`);
      setNotice(tr('বইয়ের বিবরণ ও লিংক কপি হয়েছে ✓'));
    } catch {
      setNotice(summary);
    }
  };

  const deleteHistoryPdf = async (id) => {
    if (adminToken) {
      try {
        await fetch(`/api/admin/pdf-books/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {}
    }
    setPdfHistory((prev) => {
      const next = (Array.isArray(prev) ? prev : []).filter((x) => x.id !== id);
      try { localStorage.setItem(PDF_HISTORY_KEY, JSON.stringify(next.map((item, idx) => (idx < 3 ? item : { ...item, html: '' })))); } catch {}
      return next;
    });
  };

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
      const out = translateText(localizeName(str, targetLang), targetLang, srv);
      return targetLang === 'bn' ? cleanBengaliRuleText(out) : out;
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
              ${(() => { const ai = computeAgeInfo(parseBirthDate(lifeData, profileSnapshot)); if (!ai) return ''; const lbl = targetLang === 'hi' ? 'वर्तमान आयु' : targetLang === 'en' ? 'Current Age' : 'বর্তমান বয়স'; const uY = targetLang === 'hi' ? 'वर्ष' : targetLang === 'en' ? 'yrs' : 'বছর'; const uM = targetLang === 'hi' ? 'माह' : targetLang === 'en' ? 'mos' : 'মাস'; return `<tr><th>${lbl}</th><td><strong>${ai.currentAge} ${uY} ${ai.months} ${uM}</strong> (${esc(ai.asOfDate)})</td></tr>`; })()}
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
          ${mantra ? `<p><strong>${esc(L.mantraLabel)}:</strong> ${esc(tx(mantra))}</p>` : ''}
          ${daan ? `<p><strong>${esc(L.daanLabel)}:</strong> ${esc(tx(daan))}</p>` : ''}
          ${habit ? `<p><strong>${esc(L.practiceLabel)}:</strong> ${esc(tx(habit))}</p>` : ''}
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
          ${buildAgeTimelineHtml(lifeData, profileSnapshot, targetLang, tx, esc)}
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

    if (sections.rashis12 && Array.isArray(lifeData.planets)) {
      const rashiRows = (RASHI_EN || []).map((rEn, idx) => {
        const rBn = (RASHI_BN && RASHI_BN[idx]) || rEn;
        const occ = (lifeData.planets || []).filter((p) => String(p.rashi || '').toLowerCase() === rEn.toLowerCase());
        const rRule = (rulesList || []).find((r) => r.category === 'rashi' && String(r.ruleKey || '').toLowerCase().includes(rEn.toLowerCase()));
        const rText = rRule ? getRuleVal(rRule, 'good', targetLang) || getRuleVal(rRule, 'moderate', targetLang) || getRuleVal(rRule, 'summary', targetLang) : '';
        return `<div class="sub-card"><strong>${idx + 1}. ${esc(tx(targetLang === 'en' ? rEn : rBn))}</strong>${occ.length ? ` <span style="font-size:10.5px;color:#7c5003;">(${esc(occ.map((p) => tx(p.planet)).join(', '))})</span>` : ''}${rText ? `<p>${esc(rText)}</p>` : `<p>${occ.length ? esc(occ.map((p) => `${tx(p.planet)} (H${p.house})`).join(' · ')) : esc(targetLang === 'bn' ? 'কোনো গ্রহ নেই (রাশি অধিপতির দ্বারা প্রভাবিত)' : targetLang === 'hi' ? 'कोई ग्रह स्थित नहीं (राशि स्वामी द्वारा प्रभावित)' : 'Unoccupied (governed by sign lord)')}</p>`}</div>`;
      }).join('');
      const rTitle = targetLang === 'bn' ? 'অধ্যায়: ১২টি রাশির অবস্থান ও ফলাফল' : targetLang === 'hi' ? 'अध्याय: 12 राशियों की स्थिति एवं फल' : 'Chapter: 12 Rashis (Zodiac Signs) Analysis';
      chapters.push({ title: rTitle, html: rashiRows });
    }

    if (sections.planetsInHouses && Array.isArray(lifeData.planets)) {
      const pTitle = targetLang === 'bn' ? 'অধ্যায়: ৯ গ্রহের ১২ ঘরের প্লেসমেন্ট ও বিস্তারিত বিচার' : targetLang === 'hi' ? 'अध्याय: 9 ग्रहों का 12 भावों में प्रभाव एवं विश्लेषण' : 'Chapter: 9 Planets Placed in 12 Houses';
      const pHtml = lifeData.planets
        .filter((p) => p.planet && p.planet !== 'Lagna')
        .map((p) => {
          const pRule = (rulesList || []).find((r) => r.category === 'planet_house' && String(r.ruleKey || '').toLowerCase().includes(String(p.planet).toLowerCase()) && String(r.ruleKey || '').includes(String(p.house)));
          const good = pRule ? getRuleVal(pRule, 'good', targetLang) : '';
          const bad = pRule ? getRuleVal(pRule, 'bad', targetLang) : '';
          return `<div class="sub-card"><strong>${esc(tx(p.planet))} → ${esc(L.house)} ${p.house} (${esc(tx(p.rashi))}${p.nakshatra ? ` · ${esc(tx(p.nakshatra))}${p.pada ? ` P${p.pada}` : ''}` : ''})</strong>${good ? `<p><b>${esc(L.goodLabel)}:</b> ${esc(good)}</p>` : ''}${bad ? `<p><b>${esc(L.badLabel)}:</b> ${esc(bad)}</p>` : ''}</div>`;
        }).join('');
      if (pHtml) chapters.push({ title: pTitle, html: pHtml });
    }

    if (sections.nakshatraPada && Array.isArray(lifeData.planets)) {
      const npTitle = targetLang === 'bn' ? 'অধ্যায়: নক্ষত্রের ৪ পাদ (Pada 1–4) বিস্তারিত ফল' : targetLang === 'hi' ? 'अध्याय: नक्षत्र के 4 पद (Pada 1–4) विस्तृत फल' : 'Chapter: Nakshatra 4-Pada (Quarter) Analysis';
      const npHtml = lifeData.planets
        .filter((p) => p.nakshatra)
        .map((p) => {
          const nRule = (rulesList || []).find((r) => r.category === 'nakshatra' && String(r.ruleKey || '').toLowerCase().includes(String(p.nakshatra).toLowerCase()));
          const pKey = String(p.pada || '1');
          const pd = nRule?.data?.padas?.[pKey] || null;
          const pGood = pd ? ((targetLang !== 'en' && pd.i18n?.[targetLang]?.good) || pd.good || '') : '';
          const pMod = pd ? ((targetLang !== 'en' && pd.i18n?.[targetLang]?.moderate) || pd.moderate || '') : '';
          const pBad = pd ? ((targetLang !== 'en' && pd.i18n?.[targetLang]?.bad) || pd.bad || '') : '';
          return `<div class="sub-card"><strong>${esc(tx(p.planet))} · ${esc(tx(p.nakshatra))} (${esc(L.pada)} ${pKey})</strong>${pd?.navamsha ? ` <span style="font-size:10.5px;color:#7c5003;">[${esc(tx(pd.navamsha))} · ${esc(pd.syllable ? tx(pd.syllable) : '')} · ${esc(tx(pd.purushartha || ''))}]</span>` : ''}${pGood ? `<p><b>${esc(L.goodLabel)}:</b> ${esc(pGood)}</p>` : ''}${pMod ? `<p><b>${esc(L.modLabel)}:</b> ${esc(pMod)}</p>` : ''}${pBad ? `<p><b>${esc(L.badLabel)}:</b> ${esc(pBad)}</p>` : ''}</div>`;
        }).join('');
      if (npHtml) chapters.push({ title: npTitle, html: npHtml });
    }

    return chapters;
  };


  const stripHtmlToText = (html) =>
    String(html || '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' [Chart/Diagram] ')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3500);

  const cleanBengaliRuleText = (input) => {
    let s = String(input || '');
    if (!s) return s;

    // 1. Exact full-sentence & multi-word rule-card translations
    const phraseMap = [
      [/With the (?:Ascendant|লগ্ন) lord in a dusthana house, regular health care and lifestyle discipline are especially important\.?/gi, 'লগ্নপতি দুঃস্থান ভাবে থাকায় নিয়মিত স্বাস্থ্য-যত্ন ও জীবনযাপনে শৃঙ্খলা বিশেষভাবে জরুরি।'],
      [/(\S+) is in own or exalted sign, softening the dosha; patience in relationships is still wise\.?/gi, '$1 স্বক্ষেত্র বা উচ্চস্থ হওয়ায় দোষের তীব্রতা কমেছে; তবুও সম্পর্কে ধৈর্য রাখা ভালো।'],
      [/(\d+(?:ম|য়|য়|র্থ|ষ্ঠ|শ|th|st|nd|rd))\s+lord\s+([^\s]+)\s+is well-placed\s*\(([^)]+)\)\.?/gi, (_, h, lord, placed) => `${h} পতি ${lord} শুভ অবস্থানে (${placed.replace(/জমি|house/gi, 'ভাব')})।`],
      [/ভালো\s+শরীর,\s*personality,\s*and\s+renown/gi, 'ভালো স্বাস্থ্য, ব্যক্তিত্ব ও খ্যাতি'],
      [/Good health,\s*personality,\s*and\s+renown/gi, 'ভালো স্বাস্থ্য, ব্যক্তিত্ব ও খ্যাতি'],
      [/Moderately\s+ভালো/gi, 'মাঝারি-শুভ'],
      [/Moderately\s+Good/gi, 'মাঝারি-শুভ'],
      [/Fairly\s+Auspicious/gi, 'মোটামুটি শুভ'],
      [/Birth\s*(?:নক্ষত্র|Nakshatra)/gi, 'জন্মনক্ষত্র'],
      [/Moon\s*sign/gi, 'চন্দ্ররাশি'],
      [/চন্দ্র\s*sign/gi, 'চন্দ্ররাশি'],
      [/Ascendant\s*lord/gi, 'লগ্নপতি'],
      [/Strong\s*houses\s*:/gi, 'প্রবল ভাব:'],
      [/প্রবল\s*houses\s*:/gi, 'প্রবল ভাব:'],
      [/Houses\s*needing\s*extra\s*care\s*:/gi, 'বাড়তি যত্ন প্রয়োজন এমন ভাব:'],
      [/Auspicious\s*yogas\s*:/gi, 'শুভ যোগ:'],
      [/Cautionary\s*yogas\s*:/gi, 'সতর্কতার যোগ:'],
      [/(\d+(?:ম|য়|য়|র্থ|ষ্ঠ|শ))\s+জমি/g, '$1 ভাব'],
      [/\bMantra\s*:/gi, 'মন্ত্র:'],
      [/\bDaan\s*:/gi, 'দান:'],
      [/\bPractice\s*:/gi, 'অনুশীলন:'],
      [/\bModerately\b/gi, 'মাঝারিভাবে'],
      [/\bpersonality\b/gi, 'ব্যক্তিত্ব'],
      [/\brenown\b/gi, 'খ্যাতি'],
      [/\bdusthana\b/gi, 'দুঃস্থান'],
      [/\bwell-placed\b/gi, 'শুভ অবস্থানে'],
      [/\bown or exalted sign\b/gi, 'স্বক্ষেত্র বা উচ্চ রাশি'],
      [/\bsoftening the dosha\b/gi, 'দোষের তীব্রতা কমেছে'],
      [/\bpatience in relationships\b/gi, 'সম্পর্কে ধৈর্য'],
      [/\bfather\b/gi, 'বাবা'],
      [/\bmother\b/gi, 'মা'],
      [/\bfriends\b/gi, 'বন্ধু'],
      [/\bsiblings\b/gi, 'ভাইবোন'],
      [/\brelatives\b/gi, 'আত্মীয়স্বজন'],
      [/\bspouse\b/gi, 'জীবনসঙ্গী'],
      [/\bDharma\b/g, 'ধর্ম'],
      [/\bArtha\b/g, 'অর্থ'],
      [/\bKama\b/g, 'কাম'],
      [/\bMoksha\b/g, 'মোক্ষ'],
      [/\bsign\b/gi, 'রাশি'],
      [/\bhouses\b/gi, 'ভাব'],
      [/\bhouse\b/gi, 'ভাব'],
      [/\blord\b/gi, 'অধিপতি'],
    ];
    for (const [re, rep] of phraseMap) s = s.replace(re, rep);

    // 2. Standalone Rashi & Planet names (only exact word boundaries so English inside URLs/emails stays intact)
    const tokenMap = [
      ['Vrishchik', 'বৃশ্চিক'], ['Mithun', 'মিথুন'], ['Vrish', 'বৃষ'], ['Kanya', 'কন্যা'],
      ['Kumbh', 'কুম্ভ'], ['Makar', 'মকর'], ['Dhanu', 'ধনু'], ['Mesh', 'মেষ'],
      ['Kark', 'কর্কট'], ['Simh', 'সিংহ'], ['Tula', 'তুলা'], ['Meen', 'মীন'],
      ['Chandra', 'চন্দ্র'], ['Mangal', 'মঙ্গল'], ['Shukra', 'শুক্র'], ['Budha', 'বুধ'],
      ['Surya', 'সূর্য'], ['Shani', 'শনি'], ['Guru', 'বৃহস্পতি'], ['Rahu', 'রাহু'], ['Ketu', 'কেতু'],
    ];
    for (const [enW, bnW] of tokenMap) {
      s = s.replace(new RegExp(`\\b${enW}\\b`, 'g'), bnW);
    }

    // 3. Common short Romanized Bengali syllables inside bracket badges (e.g. [বৃষ · Tu · অর্থ])
    const sylMap = {
      Chu: 'চু', Che: 'চে', Cho: 'চো', La: 'লা', Li: 'লি', Lu: 'লু', Le: 'লে', Lo: 'লো',
      Aa: 'আ', Ee: 'ই', Oo: 'উ', Ae: 'এ', Ve: 'ভে', Vo: 'ভো', Ka: 'কা', Ki: 'কি',
      Ku: 'কু', Gh: 'ঘ', Na: 'না', Da: 'দা', Di: 'দি', Du: 'দু', De: 'দে', Do: 'দো',
      Ta: 'তা', Ti: 'তি', Tu: 'তু', Te: 'তে', To: 'তো', Pa: 'পা', Pi: 'পি', Pu: 'পু',
      Pe: 'পে', Po: 'পো', Ma: 'মা', Mi: 'মি', Mu: 'মু', Me: 'মে', Mo: 'মো', Ra: 'রা',
      Ri: 'রি', Ru: 'রু', Re: 'রে', Ro: 'রো', Sa: 'সা', Si: 'সি', Su: 'সু', Se: 'সে', So: 'সো',
    };
    if (/^[A-Za-z]{2,3}$/.test(s.trim()) && sylMap[s.trim()]) {
      s = sylMap[s.trim()];
    }

    return s;
  };

    const sanitizeAiProse = (raw, targetLang = 'bn') => {
    let s = String(raw || '').replace(/\r\n?/g, '\n');
    // Strip explicit thinking/reasoning XML tags emitted by reasoning models
    s = s.replace(/<(think|thinking|reasoning|thought)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    s = s.replace(/<(think|thinking|reasoning|thought)\b[^>]*>[\s\S]*$/gi, '');
    // Remove accidental AI/provider labels if leaked
    s = s.replace(/\bCUSTOM\s+OPENAI[- ]COMPATIBLE\b/gi, '').replace(/\(Cached\)/gi, '');
    // Strip leaked English chain-of-thought / planning scratchpad before the real draft
    if (targetLang === 'bn') {
      const draftMarkers = [
        /(?:^|\n)\s*(?:Let me (?:now )?(?:draft|write)(?: the (?:full |complete |final )?(?:content|text|section|chapter|bengali (?:draft|text|version)))?|Now let me (?:draft|write)|Final (?:Bengali )?draft|Here is the (?:full |complete |final )?(?:Bengali )?(?:draft|content|text|section))\s*:\s*/gi,
      ];
      let lastAfterMarker = null;
      for (const re of draftMarkers) {
        let m;
        while ((m = re.exec(s)) !== null) {
          const tail = s.slice(m.index + m[0].length).trim();
          const bnCount = (tail.match(/[\u0980-\u09FF]/g) || []).length;
          if (bnCount >= 60) lastAfterMarker = tail;
        }
      }
      if (lastAfterMarker) s = lastAfterMarker;

      // Drop paragraphs that are clearly English LLM reasoning/planning chatter
      const reasoningCueRe = /\b(the user wants me to|let me carefully analyze|let me recount|let me recheck|let me double[- ]?check|wait,\s|hmm,\s|actually,\s+let me|that's not right|i should (?:write|make sure|ensure|avoid)|requirements:|my plan:|checking the astrological|check the lordship|let's verify)\b/i;
      const keptParas = [];
      for (const para of s.split(/\n{2,}/)) {
        const pt = para.trim();
        if (!pt) continue;
        const bnChars = (pt.match(/[\u0980-\u09FF]/g) || []).length;
        const enChars = (pt.match(/[A-Za-z]/g) || []).length;
        if (reasoningCueRe.test(pt) && enChars > bnChars * 0.4) continue;
        if (enChars >= 45 && bnChars < 8 && !/^\|/.test(pt)) continue;
        keptParas.push(para);
      }
      s = keptParas.join('\n\n');

      // Strip stray foreign-script characters accidentally leaked into Bengali text
      s = s.replace(/[\u0400-\u04FF\u0900-\u097F\u0B80-\u0BFF\u10A0-\u10FF\u0600-\u06FF\u4E00-\u9FFF]+/g, '');
    }
    // Normalize common corrupt mixed-script tokens seen in LLM output
    if (targetLang === 'bn') {
      const tokenFixes = [
        [/মEDITAশন/gi, 'মেডিটেশন'],
        [/মeditation/gi, 'মেডিটেশন'],
        [/হesitate/gi, 'দ্বিধা'],
        [/গuru/gi, 'গুরু'],
        [/জupiter/gi, 'বৃহস্পতি'],
        [/চitra/gi, 'চিত্রা'],
        [/চilies/gi, 'মরিচ'],
        [/মell(?:us|ow)/gi, 'মৃদু'],
        [/\u09a3/g, 'ণ'],
        [/\u0dc3|\u0dab/g, 'ণ'],
        [/সাধা+রণ/g, 'সাধারণ'],
        [/([\u09be-\u09cc])\1+/g, '$1'],
      ];
      for (const [re, rep] of tokenFixes) s = s.replace(re, rep);
    }
    // Strip LLM self-correction / thinking chatter
    s = s
      .replace(/^\s*(?:\*\s*)?(?:সংশোধন|পুনর্বিবেচনা|নোট|Correction|Wait|Let me correct)\s*:[^\n]*$/gim, '')
      .replace(/\s*\*?সংশোধন\s*:[^\n।]*[।.]?/g, '')
      .replace(/অপেক্ষা করুন\s*[,।:]?/g, '')
      .replace(/দুঃছ/g, 'দুঃখ');

    // Ensure inline markdown headings start on their own line (e.g., "অধ্যায়: ... #### বিভাগ ১/৪: ...")
    s = s.replace(/([^\n#])\s+(#{2,6}\s+)/g, '$1\n\n$2');
    s = s.replace(/^(#{1,6}\s+[^\n#]+?)\s+(#{2,6}\s+)/gm, '$1\n\n$2');

    // Deduplicate repetition loops and identical consecutive sentences line by line (preserving table separator rows)
    const isSepRow = (ln) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(ln.trim());
    const cleanLines = [];
    const seenRecentBullets = new Set();
    for (const rawLine of s.split('\n')) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        seenRecentBullets.clear();
        cleanLines.push('');
        continue;
      }
      if (isSepRow(trimmed)) {
        seenRecentBullets.clear();
        cleanLines.push(trimmed);
        continue;
      }
      // Collapse degenerate quoted-word or bare-word repetition loops (3+ consecutive repeats -> 1)
      let line = trimmed.replace(/(['"“”‘’]?[^\s'"“”‘’,;।.!?|]{2,24}['"“”‘’]?)(?:[\s,;]+\1){2,}/gu, '$1');
      // Collapse short 2-4 word phrase repetition loops (3+ repeats -> 1)
      line = line.replace(/((?:[^\s।.!?|\n]+[\s]+){1,3}[^\s।.!?|\n]+)(?:[\s,;]+\1){2,}/gu, '$1');
      // Deduplicate identical bullet lines in the same block
      if (/^[-*+•]\s+/.test(line)) {
        const key = line.replace(/^[-*+•]\s+/, '').replace(/\s+/g, ' ').toLowerCase();
        if (seenRecentBullets.has(key)) continue;
        seenRecentBullets.add(key);
        cleanLines.push(line);
        continue;
      }
      seenRecentBullets.clear();
      // Deduplicate identical consecutive sentences within a paragraph
      const parts = line.split(/(?<=[।?!.])\s+/);
      const deduped = [];
      let prevNorm = '';
      for (const part of parts) {
        const norm = part.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!norm) continue;
        if (norm === prevNorm) continue;
        prevNorm = norm;
        deduped.push(part.trim());
      }
      cleanLines.push(deduped.join(' '));
    }

    return cleanLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };

  const highlightAstroTerms = (html, targetLang = 'bn') => {
    let out = html;
    // Highlight label prefixes inside paragraphs/list items (skip existing tags)
    const labelMap = targetLang === 'bn'
      ? [
          ['lbl-warn', /(^|>|\s)(সতর্কতা|প্রতিকূল|ঝুঁকি|বাধা|নেতিবাচক)\s*:/g],
          ['lbl-good', /(^|>|\s)(শুভ\s*সময়|শুভ\s*সময়|শুভ|ইতিবাচক|অনুকূল|সুযোগ)\s*:/g],
          ['lbl-action', /(^|>|\s)(করণীয়|করণীয়|প্রতিকার|উপায়|উপায়|পরামর্শ|নির্দেশনা)\s*:/g],
        ]
      : targetLang === 'hi'
      ? [
          ['lbl-warn', /(^|>|\s)(सावधानी|प्रतिकूल|जोखिम|बाधा)\s*:/g],
          ['lbl-good', /(^|>|\s)(शुभ\s*समय|शुभ|सकारात्मक|अनुकूल|अवसर)\s*:/g],
          ['lbl-action', /(^|>|\s)(उपाय|कर्तव्य|सलाह|निर्देश|सुझाव)\s*:/g],
        ]
      : [
          ['lbl-warn', /(^|>|\s)(Caution|Warning|Risks?|Challenges?)\s*:/gi],
          ['lbl-good', /(^|>|\s)(Favorable|Positive|Opportunities|Good\s*Period)\s*:/gi],
          ['lbl-action', /(^|>|\s)(Remedy|Remedies|Action\s*Plan|Guidance|Advice)\s*:/gi],
        ];
    for (const [cls, re] of labelMap) {
      out = out.replace(re, `$1<span class="${cls}">$2:</span>`);
    }
    // Highlight key Yoga / Rajyoga / Dasha phrases gently outside HTML tags
    const parts = out.split(/(<[^>]+>)/g);
    const yogaRe = targetLang === 'bn'
      ? /((?:নীচভঙ্গ\s+রাজযোগ|বিপরীত\s+রাজযোগ|গজকেশরী\s+যোগ|পঞ্চ\s+মহাপুরুষ\s+যোগ|কালসর্প\s+যোগ|ধন\s+যোগ|রাজযোগ|বুধাদিত্য\s+যোগ|লক্ষ্মী\s+যোগ|অনফা\s+যোগ|সুনফা\s+যোগ|হংস\s+যোগ|রুচক\s+যোগ|ভদ্র\s+যোগ|মালব্য\s+যোগ|শশ\s+যোগ)(?:ের|ে|র|ও|তে|টি|টা|গুলি|গুলো)?)/g
      : targetLang === 'hi'
      ? /(नीचभंग\s+राजयोग|विपरीत\s+राजयोग|गजकेसरी\s+योग|पंच\s+महापुरुष\s+योग|कालसर्प\s+योग|धन\s+योग|राजयोग|बुधादित्य\s+योग|लक्ष्मी\s+योग)/g
      : /\b(Neecha\s+Bhanga\s+Rajyoga|Vipareeta\s+Rajyoga|Gajakesari\s+Yoga|Panch\s+Mahapurusha\s+Yoga|Kaal\s+Sarp\s+Yoga|Dhana\s+Yoga|Rajyoga|Budhaditya\s+Yoga|Lakshmi\s+Yoga)\b/gi;
    const dashaRe = targetLang === 'bn'
      ? /((?:মহাদশা|অন্তর্দশা|প্রত্যন্তরদশা|সাড়ে\s*সাতি|সাড়ে\s*সাতি|ধাইয়া|ধাইয়া|শনি\s*গোচর)(?:ের|ে|র|ও|তে|য়|য়|টি|টা|কালীন)?)/g
      : targetLang === 'hi'
      ? /(महादशा|अंतर्दशा|प्रत्यंतरदशा|साढ़े\s*साती|ढैया|शनि\s*गोचर)/g
      : /\b(Mahadasha|Antardasha|Pratyantardasha|Sade\s+Sati|Dhaiya)\b/gi;
    return parts
      .map((seg, idx) => {
        if (idx % 2 === 1) return seg;
        return seg
          .replace(yogaRe, '<mark class="hl-yoga">$1</mark>')
          .replace(dashaRe, '<mark class="hl-dasha">$1</mark>');
      })
      .join('');
  };

  const formatInlineMd = (text, targetLang = 'bn') => {
    let h = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Inline code first so markers inside backticks stay literal
    const codeSlots = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => {
      const idx = codeSlots.push(`<code class="md-code">${c}</code>`) - 1;
      return `\u0000CODE${idx}\u0000`;
    });
    // Safe Markdown links [label](https://...)
    h = h.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="md-link">$1</a>');
    // Bold + Italic (***text***)
    h = h.replace(/\*\*\*([\s\S]+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    // Bold (**text** and __text__) — allow multiline spans inside a paragraph
    h = h.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/__([\s\S]+?)__/g, '<strong>$1</strong>');
    // Strikethrough (~~text~~)
    h = h.replace(/~~([\s\S]+?)~~/g, '<del>$1</del>');
    // Italic (*text* and _text_)
    h = h.replace(/(?<!\*)\*([^\s*](?:[\s\S]*?[^\s*])?)\*(?!\*)/g, '<em>$1</em>');
    h = h.replace(/(?<!\w)_([^\s_](?:[^\n_]*?[^\s_])?)_(?!\w)/g, '<em>$1</em>');
    // Remove leftover stray unpaired markdown markers
    h = h.replace(/\*\*/g, '').replace(/~~/g, '').replace(/^#+\s*/, '');
    h = highlightAstroTerms(h, targetLang);
    h = h.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeSlots[Number(i)] || '');
    return h;
  };

  const aiTextToHtml = (raw, targetLang = 'bn') => {
    const cleaned = sanitizeAiProse(raw, targetLang);
    if (!cleaned) return '';
    const lines = cleaned.split('\n');
    const out = [];
    let i = 0;

    const isTableSep = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
    const parseTableRow = (line) =>
      line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (!trimmed) { i += 1; continue; }

      // Horizontal rule
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        out.push('<hr class="book-hr" />');
        i += 1;
        continue;
      }

      // Fenced code block (``` ... ```)
      if (/^```/.test(trimmed)) {
        const codeLines = [];
        i += 1;
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          codeLines.push(lines[i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
          i += 1;
        }
        if (i < lines.length) i += 1;
        out.push(`<pre class="md-pre"><code>${codeLines.join('\n')}</code></pre>`);
        continue;
      }

      // Headings (# through ######, including accidentally bold-wrapped **#### Title**)
      const hCandidate = trimmed.replace(/^\*\*(#{1,6}\s+.+?)\*\*$/, '$1');
      const hMatch = hCandidate.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const lvl = hMatch[1].length;
        const hText = formatInlineMd(hMatch[2].replace(/\s*#+$/, ''), targetLang);
        if (lvl <= 2) out.push(`<h3>${hText}</h3>`);
        else if (lvl === 3) out.push(`<h4>${hText}</h4>`);
        else out.push(`<h5 class="sub-h">${hText}</h5>`);
        i += 1;
        continue;
      }

      // Markdown table
      if (trimmed.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const headers = parseTableRow(trimmed);
        i += 2;
        const bodyRows = [];
        while (i < lines.length && lines[i].trim().includes('|') && !/^\s*$/.test(lines[i])) {
          bodyRows.push(parseTableRow(lines[i]));
          i += 1;
        }
        out.push(
          `<table class="book-table"><thead><tr>${headers.map((c) => `<th>${formatInlineMd(c, targetLang)}</th>`).join('')}</tr></thead><tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${formatInlineMd(c, targetLang)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
        );
        continue;
      }

      // Blockquote
      if (/^>\s+/.test(trimmed)) {
        const qLines = [];
        while (i < lines.length && /^>\s+/.test(lines[i].trim())) {
          qLines.push(formatInlineMd(lines[i].trim().replace(/^>\s+/, ''), targetLang));
          i += 1;
        }
        out.push(`<blockquote class="book-quote">${qLines.join('<br/>')}</blockquote>`);
        continue;
      }

      // Unordered list
      if (/^[-*+•]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*+•]\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInlineMd(lines[i].trim().replace(/^[-*+•]\s+/, ''), targetLang)}</li>`);
          i += 1;
        }
        out.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered list (English or Bengali digits)
      if (/^(?:\d+|[০-৯]+)[.)]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^(?:\d+|[০-৯]+)[.)]\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInlineMd(lines[i].trim().replace(/^(?:\d+|[০-৯]+)[.)]\s+/, ''), targetLang)}</li>`);
          i += 1;
        }
        out.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Paragraph (accumulate consecutive plain lines, then format inline so multiline **bold**/*italic* work)
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(```|#{1,6}\s+|\*\*#{1,6}\s+|[-*+•]\s+|(?:\d+|[০-৯]+)[.)]\s+|>\s+|([-*_])\1{2,}$)/.test(lines[i].trim()) &&
        !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]))
      ) {
        pLines.push(lines[i].trim());
        i += 1;
      }
      if (pLines.length) {
        const joined = formatInlineMd(pLines.join('\n'), targetLang).replace(/\n/g, '<br/>');
        out.push(`<p>${joined}</p>`);
      }
    }

    return out.join('\n');
  };

  const getDepthPartPlan = (depth, targetLang) => {
    const pick = (bn, hi, en) => (targetLang === 'bn' ? bn : targetLang === 'hi' ? hi : en);
    if (depth === 'encyclopedia') {
      return {
        targetRange: pick('২০০–৫০০ পেজ', '200–500 पेज', '200–500 pages'),
        wordTarget: '950-1350 words',
        parts: [
          {
            key: 'p1',
            title: pick('তাত্ত্বিক ভিত্তি ও মূল জ্যোতিষ ব্যাখ্যা', 'सैद्धांतिक आधार एवं मूल ज्योतिष व्याख्या', 'Foundational Principles & Core Chart Interpretation'),
            focus: 'Write an in-depth classical Vedic, KP, and Numerology explanation of the core placements, strengths, weaknesses, and fundamental life themes for this chapter.',
          },
          {
            key: 'p2',
            title: pick('গ্রহ, রাশি, ভাব ও নক্ষত্র পদের সূক্ষ্ম বিচার', 'ग्रह, राशि, भाव एवं नक्षत्र पद का सूक्ष्म विश्लेषण', 'Deep Planet, Sign, House & Nakshatra Pada Analysis'),
            focus: 'Examine every relevant planet, zodiac sign, house lordship, aspect, conjunction, and Nakshatra Pada nuance connected to this chapter with clear examples.',
          },
          {
            key: 'p3',
            title: pick('শুভ সময়, সুযোগ ও বিকাশের কালখণ্ড', 'शुभ समय, अवसर एवं उन्नति के कालखंड', 'Favorable Windows, Breakthroughs & Growth Periods'),
            focus: 'Detail all golden/favorable timing windows, dasha-antardasha influences, transit triggers, and concrete steps to maximize upcoming opportunities.',
          },
          {
            key: 'p4',
            title: pick('সতর্কতা, বাধা ও প্রতিকূল সময়ের বিশ্লেষণ', 'सावधानी, चुनौतियाँ एवं प्रतिकूल समय का विश्लेषण', 'Challenging Phases, Risks & Caution Periods'),
            focus: 'Honesty and empathy: analyze difficult periods, potential setbacks, delays, emotional pressures, and how to navigate them wisely without fear.',
          },
          {
            key: 'p5',
            title: pick('কর্ম, অর্থ, পরিবার ও স্বাস্থ্যে বাস্তব প্রভাব', 'करियर, धन, परिवार एवं स्वास्थ्य पर व्यावहारिक प्रभाव', 'Real-World Impact on Career, Wealth, Family & Health'),
            focus: 'Translate the astrological indications into practical real-life scenarios covering profession, finances, relationships, domestic harmony, and physical/mental wellbeing.',
          },
          {
            key: 'p6',
            title: pick('ব্যক্তিত্ব, মানসিক গঠন ও দীর্ঘমেয়াদী জীবনপথ', 'व्यक्तित्व, मानसिक संरचना एवं दीर्घकालिक जीवन पथ', 'Mindset, Character Evolution & Long-Term Life Trajectory'),
            focus: 'Discuss deeper psychological tendencies, decision-making habits, karmic lessons, and how this chapter shapes the next 10 to 20 years of life.',
          },
          {
            key: 'p7',
            title: pick('শাস্ত্রীয় প্রতিকার, করণীয় ও দৈনন্দিন নির্দেশিকা', 'शास्त्रीय उपाय, कर्तव्य एवं दैनिक मार्गदर्शन', 'Classical Remedies, Action Plan & Daily Guidance'),
            focus: 'Provide structured practical remedies, behavioral disciplines, charity/mantra guidance, auspicious routines, and a concise actionable checklist.',
          },
        ],
      };
    }
    if (depth === 'detailed') {
      return {
        targetRange: pick('৮০–২০০ পেজ', '80–200 पेज', '80–200 pages'),
        wordTarget: '850-1200 words',
        parts: [
          {
            key: 'p1',
            title: pick('মূল জ্যোতিষ ভিত্তি ও বিস্তারিত ব্যাখ্যা', 'मूल ज्योतिष आधार एवं विस्तृत व्याख्या', 'Core Foundations & Detailed Interpretation'),
            focus: 'Provide a rich, thorough Vedic, KP, and Numerology interpretation of this chapter, explaining the relevant planets, houses, signs, and Nakshatra Padas.',
          },
          {
            key: 'p2',
            title: pick('শুভ ও প্রতিকূল সময়কাল এবং দশা-গোচর বিচার', 'शुभ-अशुभ समय एवं दशा-गोचर विश्लेषण', 'Good & Caution Periods with Dasha-Transit Timing'),
            focus: 'Break down favorable growth windows versus challenging/caution periods based on active dasha and transits, with clear practical timing advice.',
          },
          {
            key: 'p3',
            title: pick('কর্ম, অর্থ, সম্পর্ক ও স্বাস্থ্যে বাস্তব প্রভাব', 'करियर, धन, संबंध एवं स्वास्थ्य पर व्यावहारिक प्रभाव', 'Practical Impact on Career, Wealth, Relationships & Health'),
            focus: 'Connect this chapter directly to real-world decisions across career, financial growth, family harmony, education, and wellbeing.',
          },
          {
            key: 'p4',
            title: pick('করণীয়, সতর্কতা ও শাস্ত্রীয় প্রতিকার', 'कर्तव्य, सावधानी एवं शास्त्रीय उपाय', 'Actionable Guidance, Precautions & Classical Remedies'),
            focus: 'Conclude with clear dos and don’ts, mindset guidance, and authentic traditional remedies suitable for this chapter.',
          },
        ],
      };
    }
    return {
      targetRange: pick('৩০–৬০ পেজ', '30–60 पेज', '30–60 pages'),
      wordTarget: '750-1000 words',
      parts: [
        {
          key: 'p1',
          title: pick('সম্পূর্ণ বিশ্লেষণ ও জীবন নির্দেশিকা', 'संपूर्ण विश्लेषण एवं जीवन मार्गदर्शन', 'Complete Interpretation & Life Guidance'),
          focus: 'Write a cohesive, readable chapter covering core planetary indications, favorable periods, caution periods, practical life impact, and remedies.',
        },
      ],
    };
  };

  const enrichChaptersWithAi = async (chapters, lifeData, predData, kpData, numData, targetLang, depth, traceRef = null, cancelRef = null, abortSignal = null) => {
    const cfg = loadAiConfig();
    const baseProv =
      cfg.providers.find((p) => p.id === selectedAiProviderId) ||
      cfg.providers.find((p) => p.id === cfg.activeProviderId) ||
      cfg.providers[0];
    const prov = baseProv ? { ...baseProv, model: (selectedAiModel || baseProv.model || '').trim() } : null;
    const hasAi = Boolean(prov && prov.baseUrl && (prov.preset === 'ollama' || prov.apiKey));
    if (!hasAi) return { chapters, usedAi: false, reason: 'no_ai_key' };

    const langLabel = targetLang === 'bn' ? 'Bengali (বাংলা)' : targetLang === 'hi' ? 'Hindi (हिन्दी)' : 'English';
    const sectionHeaderLabel =
      targetLang === 'bn'
        ? 'গভীর বিশ্লেষণ ও পূর্ণাঙ্গ বিবরণ'
        : targetLang === 'hi'
        ? 'गहन विश्लेषण एवं विस्तृत व्याख्या'
        : 'Deep Analysis & Complete Interpretation';

    const plan = getDepthPartPlan(depth, targetLang);
    const totalTasks = chapters.length * plan.parts.length;
    let completedTasks = 0;
    let totalWrittenWords = 0;

    const m = lifeData?.meta || {};
    const chartBrief = {
      native: maskName(profileSnapshot?.name, 'Native'),
      birth: m.birthLocal || profileSnapshot?.date || '',
      lagna: m.lagna || '',
      moonRashi: m.moonRashi || '',
      currentDasha: lifeData?.currentDasha
        ? `${lifeData.currentDasha.mahadasha?.lord || ''} / ${lifeData.currentDasha.antardasha?.lord || ''}`
        : '',
      ageTimeline: buildAgePromptContext(lifeData, profileSnapshot, targetLang),
      planets: (lifeData?.planets || []).slice(0, 9).map((p) => `${p.planet} in ${p.rashi} (H${p.house}, ${p.nakshatra || ''}${p.pada ? ` P${p.pada}` : ''})`),
    };

    const cache = readPdfAiCache();
    const chartSig = `${maskName(profileSnapshot?.name, 'native')}_${profileSnapshot?.date || ''}_${profileSnapshot?.time || ''}_${m.lagna || ''}`;
    let hits = 0;
    let generated = 0;
    let savedTokens = 0;
    const enriched = [];

    setAiProgressPct(2);
    setAiCacheStats({ hits: 0, generated: 0, savedTokens: 0 });
    setAiStreamText('');
    const pushTrace = (step) => {
      if (!traceRef) return;
      const idx = traceRef.findIndex((s) => s.id === step.id);
      if (idx !== -1) traceRef[idx] = { ...traceRef[idx], ...step };
      else traceRef.push(step);
      const snap = traceRef.map((s) => ({ ...s }));
      setPdfThinkingSteps(snap);
      updatePdfJob({ thinkingSteps: snap });
    };

    for (let i = 0; i < chapters.length; i += 1) {
      const keepGoingCh = await waitIfPdfJobPausedOrStopped();
      if (!keepGoingCh || isPdfJobCancelled() || cancelRef?.current) {
        return { chapters: enriched, usedAi: true, cancelled: true, provider: prov.name, hits, generated, savedTokens, totalParts: totalTasks, totalWords: totalWrittenWords };
      }
      const ch = chapters[i];
      const activeTpl = BOOK_TEMPLATES.find((t) => t.id === bookType) || BOOK_TEMPLATES[0];
      const tplFocus = activeTpl?.focusPrompt || '';
      const rawChText = stripHtmlToText(ch.html);
      const chapterDataText = tokenOptEnabled ? rawChText.slice(0, 1400) : rawChText;
      const donePartTitles = [];
      const partHtmlBlocks = [];
      let chapterTokens = 0;
      let chapterCachedCount = 0;
      let chapterLiveCount = 0;
      let chapterErrors = 0;

      for (let pIdx = 0; pIdx < plan.parts.length; pIdx += 1) {
        const keepGoingPt = await waitIfPdfJobPausedOrStopped();
        if (!keepGoingPt || isPdfJobCancelled() || cancelRef?.current) {
          return { chapters: enriched, usedAi: true, cancelled: true, provider: prov.name, hits, generated, savedTokens, totalParts: totalTasks, totalWords: totalWrittenWords };
        }
        const part = plan.parts[pIdx];
        const partCacheKey = `${chartSig}__${bookType}__${targetLang}__${depth}__${prov.model || 'default'}__${ch.title}__${part.key}`;
        const cached = cache[partCacheKey];
        const estPagesNow = Math.max(i + 2, Math.round(totalWrittenWords / 340) + Math.ceil((i + 1) * 1.1));

        if (cached && cached.content) {
          hits += 1;
          chapterCachedCount += 1;
          const cTok = Number(cached.tokens || 0);
          savedTokens += cTok;
          chapterTokens += cTok;
          totalWrittenWords += String(cached.content).split(/\s+/).filter(Boolean).length;
          completedTasks += 1;
          const pct = Math.round((completedTasks / totalTasks) * 100);
          const cStats = { hits, generated, savedTokens };
          const cProgText = `⚡ ${tr('ক্যাশ থেকে নেওয়া হয়েছে')} (${i + 1}/${chapters.length} · ${tr('পর্ব')} ${pIdx + 1}/${plan.parts.length} · ~${estPagesNow} ${tr('পেজ')}): ${ch.title}`;
          setAiCacheStats(cStats);
          setAiProgress(cProgText);
          setAiProgressPct(pct);
          updatePdfJob({ cacheStats: cStats, progressText: cProgText, progressPct: pct });
          setAiStreamText(`[CACHE HIT · 0 tok · ~${estPagesNow} pages]\n${ch.title} — ${part.title}\n\n${String(cached.content).slice(0, 550)}…`);
          pushTrace({
            id: `ch-${i}`,
            title: `${i + 1}/${chapters.length} · ${ch.title}`,
            detail: `${tr('পর্ব')} ${pIdx + 1}/${plan.parts.length}: ${part.title} · ~${estPagesNow} ${tr('পেজ')}`,
            module: 'AI Cache',
            status: 'active',
            meta: `${completedTasks}/${totalTasks} parts`,
          });
          donePartTitles.push(part.title);
          partHtmlBlocks.push(
            `<div class="book-part"><div class="book-part-title">${esc(part.title)}</div>${aiTextToHtml(cached.content, targetLang)}</div>`
          );
          continue;
        }

        const lProgText = `✍️ ${tr('বিস্তারিত অধ্যায় লেখা হচ্ছে')} (${i + 1}/${chapters.length} · ${tr('পর্ব')} ${pIdx + 1}/${plan.parts.length} · ~${estPagesNow} ${tr('পেজ')}): ${ch.title}`;
        const lPct = Math.max(4, Math.round((completedTasks / totalTasks) * 100));
        setAiProgress(lProgText);
        setAiProgressPct(lPct);
        updatePdfJob({ progressText: lProgText, progressPct: lPct });
        pushTrace({
          id: `ch-${i}`,
          title: `${i + 1}/${chapters.length} · ${ch.title}`,
          detail: `${tr('পর্ব')} ${pIdx + 1}/${plan.parts.length}: ${part.title} (${plan.wordTarget})`,
          module: prov.model || prov.name || 'Engine',
          status: 'active',
          meta: `${completedTasks}/${totalTasks} parts`,
        });

        const compactChart = tokenOptEnabled
          ? `Lagna:${chartBrief.lagna}|Moon:${chartBrief.moonRashi}|Dasha:${chartBrief.currentDasha}|P:${chartBrief.planets.join(';')}`
          : JSON.stringify(chartBrief);
        const sysPrompt = `Author a published A4 printed astrology book (${plan.targetRange}) strictly in pure ${langLabel}. Book theme: ${activeTpl.title.en}. Focus: ${tplFocus} Use flawless ${langLabel} grammar, exact spelling, proper matra/conjuncts (never mix Latin/other-script letters inside ${langLabel} words, never invent broken spellings). Put every Markdown heading (### or ####) on its own line with blank lines before and after; never glue # symbols onto sentences. Use clean bullet points (-) and numbered lists (1.) for actions/remedies, and proper Markdown tables when comparing periods (${plan.wordTarget}). STRICT RULES: Never repeat any word, phrase, or sentence consecutively. Never include self-correction notes ("সংশোধন:", "অপেক্ষা করুন", "Wait"). Never mention AI, models, prompts, APIs, or caches.`;
        const userPrompt = `Ch: ${ch.title} | Sec ${pIdx + 1}/${plan.parts.length}: ${part.title}
Task: ${part.focus}${donePartTitles.length ? ` | Already covered (do not repeat): ${donePartTitles.join(', ')}` : ''}
Chart: ${compactChart}
Data: ${chapterDataText}`;

        try {
          const res = await sendAiChatRequest(prov, [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userPrompt },
          ], { feature: 'pdf-book',
            targetLang,
            minScriptRatio: 0.92, label: `${ch.title} (${part.key})`, signal: getPdfJobSignal() || abortSignal });
          if (isPdfJobCancelled() || cancelRef?.current || res?.aborted) {
            return { chapters: enriched, usedAi: true, cancelled: true, provider: prov.name, hits, generated, savedTokens, totalParts: totalTasks, totalWords: totalWrittenWords };
          }

          if (res && res.ok && res.content) {
            generated += 1;
            chapterLiveCount += 1;
            const cleanContent = sanitizeAiProse(res.content, targetLang);
            const usedTok = Number(res.usageSummary?.totalTokens || Math.ceil(cleanContent.length / 3));
            chapterTokens += usedTok;
            totalWrittenWords += cleanContent.split(/\s+/).filter(Boolean).length;
            cache[partCacheKey] = { content: cleanContent, tokens: usedTok, ts: Date.now() };
            writePdfAiCache(cache);
            const dStats = { hits, generated, savedTokens };
            const nextEstPages = Math.max(i + 2, Math.round(totalWrittenWords / 340) + Math.ceil((i + 1) * 1.1));
            const dStream = `[PART ${pIdx + 1}/${plan.parts.length} · ${usedTok} tok · ~${nextEstPages} pages]\n${ch.title} — ${part.title}\n\n${cleanContent.slice(0, 600)}…`;
            setAiCacheStats(dStats);
            setAiStreamText(dStream);
            updatePdfJob({ cacheStats: dStats, streamText: dStream });
            donePartTitles.push(part.title);
            partHtmlBlocks.push(
              `<div class="book-part"><div class="book-part-title">${esc(part.title)}</div>${aiTextToHtml(cleanContent, targetLang)}</div>`
            );
          } else {
            chapterErrors += 1;
          }
        } catch {
          chapterErrors += 1;
        }
        completedTasks += 1;
        setAiProgressPct(Math.round((completedTasks / totalTasks) * 100));
      }

      if (partHtmlBlocks.length > 0) {
        const finalStatus = chapterLiveCount === 0 && chapterCachedCount > 0 ? 'cached' : 'done';
        pushTrace({
          id: `ch-${i}`,
          title: `${i + 1}/${chapters.length} · ${ch.title}`,
          detail: `${partHtmlBlocks.length}/${plan.parts.length} ${tr('টি পর্ব সম্পন্ন')} · ${tr('পূর্ণাঙ্গ অধ্যায় প্রস্তুত')}`,
          module: finalStatus === 'cached' ? 'AI Cache' : (prov.model || 'Engine'),
          status: finalStatus,
          meta: `${chapterTokens} tok`,
        });
        enriched.push({
          ...ch,
          html: `<div class="ai-narrative-box"><div class="ai-badge">${esc(sectionHeaderLabel)}</div>${partHtmlBlocks.join('\n')}</div>\n${ch.html}`,
        });
      } else {
        pushTrace({
          id: `ch-${i}`,
          title: `${i + 1}/${chapters.length} · ${ch.title}`,
          detail: chapterErrors > 0 ? tr('সংযোগ ত্রুটি, স্ট্যান্ডার্ড রুল টেক্সট রাখা হয়েছে') : tr('স্ট্যান্ডার্ড রুল টেক্সট রাখা হয়েছে'),
          module: 'Fallback',
          status: 'error',
        });
        enriched.push(ch);
      }
    }
    return { chapters: enriched, usedAi: true, provider: prov.name, hits, generated, savedTokens, totalParts: totalTasks, totalWords: totalWrittenWords };
  };

  const buildBookHtml = (lifeData, predData, askData, kpData, numData, rulesList, targetLang, overrideChapters = null) => {
    const tx = (s) => {
      if (s === null || s === undefined || s === '') return '';
      const str = String(s);
      if (targetLang === 'en') return str;
      const srv = typeof window !== 'undefined' ? window.I18N_SERVER : null;
      const out = translateText(localizeName(str, targetLang), targetLang, srv);
      return targetLang === 'bn' ? cleanBengaliRuleText(out) : out;
    };
    const L = BOOK_TEXT[targetLang] || BOOK_TEXT.bn;
    const m = lifeData?.meta || {};
    const activeTpl = BOOK_TEMPLATES.find((t) => t.id === bookType) || BOOK_TEMPLATES[0];
    const bTitle = bookType === 'full_life' || bookType === 'custom'
      ? pickBrand(branding, 'bookTitleI18n', 'bookTitle', targetLang)
      : (activeTpl.title[targetLang] || activeTpl.title.bn);
    const bSub = pickBrand(branding, 'bookSubtitleI18n', 'bookSubtitle', targetLang);
    const bAstro = pickBrand(branding, 'astrologerNameI18n', 'astrologerName', targetLang);
    const bSpec = pickBrand(branding, 'specialtyI18n', 'specialty', targetLang);
    const bAddr = pickBrand(branding, 'addressI18n', 'address', targetLang);
    const bIntro = pickBrand(branding, 'introNoteI18n', 'introNote', targetLang);
    const nativeName = maskName(profileSnapshot?.name, targetLang === 'en' ? 'Native' : targetLang === 'hi' ? 'जातक' : 'জাতক');
    const chapters = overrideChapters || composeBookChapters(lifeData, predData, askData, kpData, numData, rulesList, targetLang);

    return `<!doctype html>
<html lang="${esc(targetLang)}">
<head>
<meta charset="utf-8" />
<title>${esc(bTitle)} - ${esc(nativeName)}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 20mm 18mm 22mm 18mm;
    @bottom-center {
      content: "Page " counter(page) " / " counter(pages);
      font-size: 9pt;
      color: #7c5003;
    }
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: "Noto Sans Bengali", "Noto Serif Bengali", "Noto Sans Devanagari", Georgia, system-ui, sans-serif; color: #2b1c04; background: #fff; margin: 0; padding: 0; line-height: 1.72; font-size: 11pt; }
  .ai-narrative-box { border: 1px solid #e2ca8f; border-left: 4px solid #b87e0c; border-radius: 8px; padding: 16px 20px; margin: 12px 0 20px; background: #fffdf7; page-break-inside: auto; }
  .ai-badge { font-size: 12.5pt; font-weight: 800; color: #7c5003; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1.5px solid #d9bd78; letter-spacing: 0; text-transform: none; }
  .book-part { margin: 14px 0 18px; page-break-inside: auto; }
  .book-part-title { font-size: 12pt; font-weight: 700; color: #6b4508; background: #fbf3de; border-left: 3px solid #b87e0c; padding: 5px 10px; border-radius: 4px; margin: 14px 0 8px; page-break-after: avoid; }
  .ai-narrative-box h3 { font-size: 12pt; color: #7c5003; margin: 14px 0 6px; page-break-after: avoid; }
  .ai-narrative-box h4 { font-size: 11pt; color: #422006; margin: 10px 0 4px; page-break-after: avoid; }
  .ai-narrative-box p { margin: 8px 0; font-size: 11pt; line-height: 1.74; text-align: justify; }
  .ai-narrative-box h5.sub-h { font-size: 10.8pt; font-weight: 700; color: #5c3706; margin: 10px 0 4px; padding-left: 8px; border-left: 2.5px solid #d4a640; page-break-after: avoid; }
  .ai-narrative-box ul, .ai-narrative-box ol { margin: 8px 0 10px; padding-left: 22px; font-size: 10.8pt; line-height: 1.68; }
  .ai-narrative-box li { margin: 5px 0; }
  .ai-narrative-box strong { color: #3d2204; font-weight: 700; }
  .ai-narrative-box em { color: #5a3c12; font-style: italic; }
  .ai-narrative-box .book-quote { margin: 10px 0; padding: 8px 14px; border-left: 3px solid #c99a2e; background: #fcf6e6; color: #4a3108; font-size: 10.6pt; border-radius: 0 6px 6px 0; }
  .ai-narrative-box .book-hr { border: none; border-top: 1px dashed #d9bd78; margin: 14px 0; }
  .md-code { background: #f6eed9; color: #4a2a04; padding: 1px 5px; border-radius: 3px; font-size: 9.8pt; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .md-pre { background: #fcf6e6; border: 1px solid #e2ca8f; border-radius: 6px; padding: 10px 12px; overflow-x: auto; font-size: 9.5pt; line-height: 1.5; margin: 10px 0; white-space: pre-wrap; }
  .md-link { color: #92400e; text-decoration: underline; }
  .ai-narrative-box del { color: #7f1d1d; text-decoration: line-through; }
  mark.hl-yoga { background: #fef3c7; color: #5b3102; padding: 1px 5px; border-radius: 3px; border-bottom: 1.5px solid #d97706; font-weight: 600; }
  mark.hl-dasha { background: #e0f2fe; color: #0c4a6e; padding: 1px 5px; border-radius: 3px; border-bottom: 1.5px solid #0284c7; font-weight: 600; }
  .lbl-warn { display: inline-block; background: #fee2e2; color: #991b1b; padding: 1px 6px; border-radius: 4px; font-weight: 700; font-size: 10.2pt; margin-right: 3px; }
  .lbl-good { display: inline-block; background: #dcfce7; color: #166534; padding: 1px 6px; border-radius: 4px; font-weight: 700; font-size: 10.2pt; margin-right: 3px; }
  .lbl-action { display: inline-block; background: #fef3c7; color: #92400e; padding: 1px 6px; border-radius: 4px; font-weight: 700; font-size: 10.2pt; margin-right: 3px; }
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

  const handleStopPdf = () => {
    pdfCancelRef.current = true;
    stopPdfJob(`⏹ ${tr('PDF বুক তৈরির প্রসেস থামানো হয়েছে। সম্পন্ন পর্বগুলো ক্যাশে সেভ আছে—সেটিংস বদলে আবার জেনারেট করতে পারেন।')}`);
  };

  const handlePausePdf = () => pausePdfJob();
  const handleResumePdf = () => resumePdfJob();

  const openBookPrintWindow = async (html, suggestedName = '') => {
    const safeBase = (suggestedName || generatedBook?.nativeName || 'kundali-book')
      .replace(/[^a-z0-9-_\u0980-\u09FF\u0900-\u097F ]/gi, '_')
      .trim();
    if (typeof window !== 'undefined' && window.desktop?.saveHtmlAsPdf) {
      setNotice(tr('PDF ফাইল তৈরি ও সংরক্ষণ করা হচ্ছে…'));
      const res = await window.desktop.saveHtmlAsPdf(html, `${safeBase}.pdf`);
      if (res?.saved) {
        setNotice(`✅ ${tr('PDF সফলভাবে সংরক্ষিত হয়েছে')}: ${res.filePath || safeBase + '.pdf'}`);
        return true;
      }
      if (res?.canceled) {
        setNotice(tr('PDF সংরক্ষণ বাতিল করা হয়েছে।'));
        return false;
      }
      setNotice(tr('PDF সরাসরি সংরক্ষণ করা যায়নি, প্রিন্ট উইন্ডো খোলা হচ্ছে…'));
    }
    const w = window.open('', '_blank', 'width=960,height=1050');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(() => {
        w.print();
      }, 500);
      return true;
    }
    setNotice(tr('পপ-আপ ব্লকার বন্ধ করে পুনরায় চেষ্টা করুন।'));
    return false;
  };

  const handleDownloadBookPdf = async (autoDownload = true) => {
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
    pdfCancelRef.current = false;
    const jobSignal = startPdfJobSession({
      bookTitle: pickBrand(branding, 'bookTitleI18n', 'bookTitle', bookLang),
      nativeName: maskName(profileSnapshot?.name, 'Native'),
    });
    pdfAbortRef.current = jobSignal ? { abort: () => stopPdfJob(), signal: jobSignal } : null;
    setBusyPdf(true);
    setPausedPdf(false);
    setNotice('');
    setPdfThinkingStart(Date.now());
    const pdfTrace = [
      {
        id: 'fetch-data',
        title: tr('চার্ট, প্রেডিকশন রুলস, KP ও নিউমেরোলজি ডেটা লোড'),
        detail: tr('সকল সক্রিয় মডিউল থেকে জ্যোতিষ তথ্য সংগ্রহ করা হচ্ছে…'),
        module: 'Data Engine',
        status: 'active',
      },
    ];
    setPdfThinkingSteps(pdfTrace.map((s) => ({ ...s })));
    const updatePdfStep = (step) => {
      const idx = pdfTrace.findIndex((s) => s.id === step.id);
      if (idx !== -1) pdfTrace[idx] = { ...pdfTrace[idx], ...step };
      else pdfTrace.push(step);
      setPdfThinkingSteps(pdfTrace.map((s) => ({ ...s })));
    };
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

      updatePdfStep({
        id: 'fetch-data',
        status: 'done',
        detail: `${rulesList.length} ${tr('টি রুলস')} · ${Array.isArray((lifeRes || life)?.planets) ? (lifeRes || life).planets.length : 0} ${tr('টি গ্রহ')} ${tr('লোড সম্পন্ন')}`,
      });
      updatePdfStep({
        id: 'blueprint',
        title: tr('বইয়ের অধ্যায় ব্লুপ্রিন্ট ও SVG চার্ট তৈরি'),
        detail: tr('সক্রিয় চেকবক্স অনুযায়ী প্রতিটি অধ্যায় সাজানো হচ্ছে…'),
        module: 'Blueprint',
        status: 'active',
      });
      let finalChapters = composeBookChapters(lifeRes || life, predRes || pred, askRes || ask, kpRes || kp, numRes || numero, rulesList, bookLang);
      updatePdfStep({
        id: 'blueprint',
        status: 'done',
        meta: `${finalChapters.length} ch`,
        detail: `${finalChapters.length}${tr('টি অধ্যায় প্রস্তুত')}`,
      });
      let aiMetaNote = '';
      if (aiRewriteEnabled) {
        const aiRes = await enrichChaptersWithAi(finalChapters, lifeRes || life, predRes || pred, kpRes || kp, numRes || numero, bookLang, aiDepth, pdfTrace, pdfCancelRef, pdfAbortRef.current?.signal);
        if (aiRes?.cancelled || pdfCancelRef.current) {
          return;
        }
        finalChapters = aiRes.chapters;
        setAiChaptersCache(aiRes.usedAi ? aiRes.chapters : null);
        aiMetaNote = aiRes.usedAi ? ` · AI: ${aiRes.provider}` : ` · ${tr('AI API কী সেট না থাকায় স্ট্যান্ডার্ড টেক্সট ব্যবহৃত হয়েছে')}`;
      }
      setAiProgress('');
      updatePdfStep({
        id: 'layout',
        title: tr('A4 প্রিন্ট লেআউট ও PDF লাইব্রেরিতে সংরক্ষণ'),
        detail: tr('সূচিপত্র, মার্জিন ও পেজ নম্বর যুক্ত করা হচ্ছে…'),
        module: 'A4 Layout',
        status: 'active',
      });
      if (pdfCancelRef.current) return;
      const html = buildBookHtml(lifeRes || life, predRes || pred, askRes || ask, kpRes || kp, numRes || numero, rulesList, bookLang, finalChapters);
      const plainLen = stripHtmlToText(html).length;
      const plainWords = stripHtmlToText(html).split(/\s+/).filter(Boolean).length;
      const estPages = Math.max(finalChapters.length + 2, Math.round(Math.max(plainLen / 1650, plainWords / 330)) + Math.ceil(finalChapters.length * 0.9));
      const nativeLbl = maskName(profileSnapshot?.name, 'Native');
      const bookTitleLbl = pickBrand(branding, 'bookTitleI18n', 'bookTitle', bookLang);
      const bookMeta = {
        id: `pdf-${Date.now()}`,
        nativeName: nativeLbl,
        bookTitle: bookTitleLbl,
        bookLang,
        chaptersCount: finalChapters.length,
        estimatedPages: estPages,
        bookType,
        aiMode: aiRewriteEnabled ? aiDepth : 'standard-rules',
        birthDate: profileSnapshot?.date || '',
        birthTime: profileSnapshot?.time || '',
        birthPlace: profileSnapshot?.place || '',
        createdAt: new Date().toISOString(),
        html,
      };
      setGeneratedBook(bookMeta);
      savePdfToHistory(bookMeta);
      updatePdfStep({
        id: 'layout',
        status: 'done',
        detail: `${tr('PDF বুক প্রস্তুত ও হিস্ট্রিতে সংরক্ষিত')} (~${estPages} ${tr('পেজ')})`,
      });
      trackUsage({
        eventType: 'pdf_generated',
        feature: 'pdf_book',
        viewType: 'pdf_book',
        tabId: bookLang,
        profileName: nativeLbl,
        birthDate: profileSnapshot?.date || '',
        birthTime: profileSnapshot?.time || '',
        birthPlace: profileSnapshot?.place || '',
        details: {
          nativeName: nativeLbl,
          bookLang,
          bookTitle: bookTitleLbl,
          estimatedPages: estPages,
          chaptersCount: finalChapters.length,
        },
      });
      const doneMsg = autoDownload
        ? `${tr('সম্পূর্ণ PDF বুক তৈরি হয়েছে')} (~${estPages} ${tr('পেজ')} · ${bookLang.toUpperCase()}${aiMetaNote}) ✓`
        : `✅ ${tr('PDF বুক জেনারেট সম্পন্ন!')} (~${estPages} ${tr('পেজ')}) — ${tr('এখন "PDF ডাউনলোড / প্রিন্ট করুন" বাটনে ক্লিক করুন।')}`;
      finishPdfJob(bookMeta, doneMsg);
      if (autoDownload) {
        openBookPrintWindow(html, `${nativeLbl}-${bookLang}`);
      }
    } finally {
      const cur = getPdfJobState();
      if (cur.status !== 'running' && cur.status !== 'paused') {
        setBusyPdf(false);
        setPausedPdf(false);
        setAiProgress('');
        if (cur.status !== 'completed') setAiProgressPct(0);
      }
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
          {busyPdf ? (
            <div className="flex flex-wrap items-center gap-2">
              {pausedPdf ? (
                <button
                  type="button"
                  onClick={handleResumePdf}
                  className="rounded-lg border border-emerald-500 bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  ▶ {tr('চালু করুন (Resume)')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePausePdf}
                  className="rounded-lg border border-amber-500 bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600"
                >
                  ⏸ {tr('পজ করুন')}
                </button>
              )}
              <button
                type="button"
                onClick={handleStopPdf}
                className="rounded-lg border border-red-400 bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
              >
                ⏹ {tr('স্টপ করুন')}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleDownloadBookPdf(false)}
                className="rounded-lg border border-amber-500 bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-200 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-800/60"
              >
                ✨ {tr('PDF বুক জেনারেট করুন')}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadBookPdf(true)}
                className="btn-primary px-4 py-1.5 text-xs"
              >
                ⬇ {tr('জেনারেট ও ডাউনলোড')} ({bookLang.toUpperCase()})
              </button>
            </>
          )}
        </div>
      </div>

      {generatedBook && !busyPdf && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/70 bg-emerald-50/90 px-4 py-2.5 text-xs text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-100">
          <div className="font-semibold">
            ✅ {tr('সর্বশেষ জেনারেট হওয়া PDF বুক প্রস্তুত')}: <strong>{generatedBook.nativeName}</strong> · ~{generatedBook.estimatedPages} {tr('পেজ')} ({generatedBook.chaptersCount} {tr('অধ্যায়')}, {String(generatedBook.bookLang || '').toUpperCase()})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openBookPrintWindow(generatedBook.html, `${generatedBook.nativeName || 'kundali'}-${generatedBook.bookLang || 'bn'}`)}
              className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
            >
              ⬇ {tr('PDF ডাউনলোড / প্রিন্ট করুন')}
            </button>
            <button
              type="button"
              onClick={() => clearGeneratedPdfBook()}
              className="rounded-lg border border-emerald-300 px-2.5 py-1 text-[11px] hover:bg-emerald-100 dark:border-emerald-700 dark:hover:bg-emerald-900/50"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* TOP TABS: BUILDER vs SAVED BOOK LIBRARY */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#d9bd78]/60 pb-2 dark:border-amber-800/50">
        <button
          type="button"
          onClick={() => setActiveView('builder')}
          className={`tab px-4 py-1.5 text-xs font-bold ${activeView === 'builder' ? 'tab-active' : ''}`}
        >
          🛠️ {tr('PDF বুক মেকার')}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView('library');
            loadLibraryFromDb();
          }}
          className={`tab flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold ${activeView === 'library' ? 'tab-active' : ''}`}
        >
          <span>📚 {tr('তৈরি হওয়া বইয়ের তালিকা')}</span>
          <span className="rounded-full bg-saffron-600 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white dark:bg-amber-400 dark:text-stone-950">
            {pdfHistory.length}
          </span>
        </button>
      </div>

      {activeView === 'library' ? (
        <section className="space-y-3 rounded-2xl border border-[#d9bd78] bg-white/75 p-4 dark:border-amber-800/50 dark:bg-[#2a200a]/75">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
                📚 {tr('সংরক্ষিত PDF বুক লাইব্রেরি')} ({pdfHistory.length})
              </h3>
              <p className={`text-[11px] ${MUTED}`}>
                {tr('সকল তৈরি হওয়া PDF বই ডেটাবেসে সংরক্ষিত থাকে — পুনরায় রিজেনারেট না করেই এখান থেকে সরাসরি প্রিভিউ, প্রিন্ট বা ডাউনলোড করুন।')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                className="input w-48 py-1 text-xs"
                placeholder={tr('নাম বা বই খুঁজুন…')}
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
              />
              <button
                type="button"
                onClick={loadLibraryFromDb}
                disabled={loadingLibrary}
                className="btn-ghost px-3 py-1 text-xs font-bold"
              >
                {loadingLibrary ? tr('লোড হচ্ছে…') : `↻ ${tr('রিফ্রেশ')}`}
              </button>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
              {notice}
            </div>
          )}

          {(() => {
            const q = librarySearch.trim().toLowerCase();
            const filtered = pdfHistory.filter((item) => {
              if (!q) return true;
              return `${item.nativeName || ''} ${item.bookTitle || ''} ${item.bookLang || ''} ${item.bookType || ''}`.toLowerCase().includes(q);
            });
            if (filtered.length === 0) {
              return (
                <div className="rounded-xl border border-dashed border-[#d9bd78] p-8 text-center text-xs text-[#6e5525] dark:border-amber-800/50 dark:text-amber-200/75">
                  {pdfHistory.length === 0
                    ? tr('এখনো কোনো PDF বুক তৈরি করা হয়নি।')
                    : tr('খোঁজার সাথে মিল পাওয়া যায়নি।')}
                </div>
              );
            }
            return (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#d9bd78]/40 text-xs dark:divide-amber-800/40">
                  <thead>
                    <tr>
                      <th className="th">{tr('বই ও জাতকের নাম')}</th>
                      <th className="th">{tr('ভাষা / মোড')}</th>
                      <th className="th text-center">{tr('পেজ ও অধ্যায়')}</th>
                      <th className="th">{tr('তৈরির সময়')}</th>
                      <th className="th text-right">{tr('প্রিভিউ / ডাউনলোড')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9bd78]/25 dark:divide-amber-800/25">
                    {filtered.map((item) => (
                      <tr key={item.id}>
                        <td className="td">
                          <div className="font-bold text-[#2b1c04] dark:text-amber-100">{item.nativeName}</div>
                          <div className={`text-[10px] ${MUTED}`}>
                            {item.bookTitle}
                            {item.sizeBytes ? ` · ${(item.sizeBytes / 1024).toFixed(0)} KB` : ''}
                          </div>
                        </td>
                        <td className="td">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                            {item.bookLang}
                          </span>{' '}
                          <span className={`text-[10px] ${MUTED}`}>{item.aiMode}</span>
                        </td>
                        <td className="td text-center font-semibold">
                          ~{item.estimatedPages} {tr('পেজ')} ({item.chaptersCount})
                        </td>
                        <td className="td text-[11px]">
                          {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                        </td>
                        <td className="td space-x-1.5 whitespace-nowrap text-right">
                          <button
                            type="button"
                            disabled={loadingBookId === item.id}
                            onClick={() => previewHistoryPdf(item)}
                            className="btn-ghost px-2.5 py-1 text-[10.5px] font-bold"
                          >
                            {loadingBookId === item.id ? '…' : `👁 ${tr('প্রিভিউ')}`}
                          </button>
                          <button
                            type="button"
                            disabled={loadingBookId === item.id}
                            onClick={() => openHistoryPdf(item)}
                            className="btn-primary px-2.5 py-1 text-[10.5px]"
                          >
                            ⬇ {tr('প্রিন্ট / PDF')}
                          </button>
                          <button
                            type="button"
                            disabled={loadingBookId === item.id}
                            onClick={() => downloadHistoryHtmlFile(item)}
                            className="btn-ghost px-2 py-1 text-[10.5px]"
                            title={tr('HTML ফাইল ডাউনলোড')}
                          >
                            💾
                          </button>
                          <button
                            type="button"
                            onClick={() => shareHistoryPdf(item)}
                            className="btn-ghost px-2 py-1 text-[10.5px]"
                            title={tr('শেয়ার')}
                          >
                            📤
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteHistoryPdf(item.id)}
                            className="btn-ghost px-2 py-1 text-[10.5px] text-rose-600"
                            title={tr('মুছুন')}
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </section>
      ) : (
        <>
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

      {/* AI DEEP NARRATIVE REWRITE CONTROLS */}
      <section className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-50/90 to-[#fbf5e6]/90 p-3 text-xs dark:border-amber-700/60 dark:from-[#2e220b]/90 dark:to-[#211907]/90">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <label className="flex cursor-pointer items-center gap-2 font-bold text-[#2b1c04] dark:text-amber-100">
            <input
              type="checkbox"
              checked={aiRewriteEnabled}
              onChange={(e) => setAiRewriteEnabled(e.target.checked)}
            />
            <span>✨ {tr('AI API দিয়ে সম্পূর্ণ বইয়ের টেক্সট রিরাইট ও গভীর বিশ্লেষণ (BN / HI / EN)')}</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input w-auto py-1 text-xs font-semibold"
              value={aiDepth}
              disabled={!aiRewriteEnabled}
              onChange={(e) => setAiDepth(e.target.value)}
            >
              <option value="standard">{tr('স্ট্যান্ডার্ড সংস্করণ (~৩০–৬০ পেজ)')}</option>
              <option value="detailed">{tr('বিস্তারিত সংস্করণ (~৮০–২০০ পেজ)')}</option>
              <option value="encyclopedia">{tr('পূর্ণাঙ্গ মহাগ্রন্থ (~২০০–৫০০ পেজ)')}</option>
            </select>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
              A4 · {tr('প্রপার মার্জিন')}
            </span>
          </div>
        </div>
        {aiRewriteEnabled && (() => {
          const allProvs = aiCfgSnapshot?.providers || [];
          const currProv =
            allProvs.find((p) => p.id === selectedAiProviderId) ||
            allProvs.find((p) => p.id === aiCfgSnapshot?.activeProviderId) ||
            allProvs[0];
          const modelOpts = Array.from(
            new Set([
              ...(Array.isArray(currProv?.models) ? currProv.models : []),
              currProv?.model || '',
              selectedAiModel || '',
            ].filter(Boolean))
          );
          return (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-[#d9bd78]/70 bg-white/70 p-2 dark:border-amber-800/50 dark:bg-[#1a1305]/70">
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="text-[10.5px] font-bold text-[#4a3208] dark:text-amber-200">
                  {tr('AI প্রোভাইডার')}:
                </label>
                <select
                  className="input w-auto py-1 text-xs font-semibold"
                  value={selectedAiProviderId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedAiProviderId(nextId);
                    const nextProv = allProvs.find((p) => p.id === nextId);
                    if (nextProv?.model) setSelectedAiModel(nextProv.model);
                  }}
                >
                  {allProvs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.apiKey || p.preset === 'ollama' ? '' : ` (${tr('কী নেই')})`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="text-[10.5px] font-bold text-[#4a3208] dark:text-amber-200">
                  {tr('AI মডেল')}:
                </label>
                <select
                  className="input w-auto max-w-[220px] py-1 text-xs font-semibold"
                  value={selectedAiModel}
                  onChange={(e) => setSelectedAiModel(e.target.value)}
                >
                  {modelOpts.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <input
                  type="text"
                  className="input w-36 py-1 text-xs"
                  placeholder={tr('কাস্টম মডেল…')}
                  value={selectedAiModel}
                  onChange={(e) => setSelectedAiModel(e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => setAiCfgSnapshot(loadAiConfig())}
                title={tr('প্রোভাইডার তালিকা রিফ্রেশ করুন')}
                className="btn-ghost ml-auto px-2 py-1 text-[10.5px]"
              >
                ↻
              </button>
            </div>
          );
        })()}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className={MUTED}>
            💾 {tr('টোকেন ক্যাশ')}: <strong>{aiCacheStats.hits}</strong> {tr('ক্যাশ হিট')} · <strong>{aiCacheStats.generated}</strong> {tr('নতুন তৈরি')}
            {aiCacheStats.savedTokens > 0 ? ` · ${tr('সাশ্রয়')}: ~${aiCacheStats.savedTokens.toLocaleString()} tok` : ''}
          </span>
          <button type="button" onClick={clearPdfAiCache} className="btn-ghost px-2 py-0.5 text-[10px]">
            🗑 {tr('AI ক্যাশ ক্লিয়ার')}
          </button>
        </div>
        {(aiProgress || aiProgressPct > 0) && (
          <div className="mt-2 space-y-1.5 rounded-lg border border-amber-300 bg-white/85 p-2.5 text-[11px] dark:border-amber-700/50 dark:bg-[#1a1305]">
            <div className="flex items-center justify-between gap-2 font-bold text-saffron-800 dark:text-amber-300">
              <span className="flex items-center gap-2 truncate">
                <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
                <span className="truncate">{aiProgress || tr('প্রস্তুত হচ্ছে…')}</span>
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono">{aiProgressPct}%</span>
                {busyPdf && (
                  <>
                    {pausedPdf ? (
                      <button
                        type="button"
                        onClick={handleResumePdf}
                        className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                      >
                        ▶ {tr('চালু')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePausePdf}
                        className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-amber-600"
                      >
                        ⏸ {tr('পজ')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleStopPdf}
                      className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-700"
                    >
                      ⏹ {tr('স্টপ')}
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-amber-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#b87e0c] to-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(2, aiProgressPct))}%` }}
              />
            </div>
          </div>
        )}
        {(busyPdf || pdfThinkingSteps.length > 0) && (
          <AiThinkingPanel
            className="mt-2"
            active={busyPdf}
            defaultOpen={busyPdf}
            startedAt={pdfThinkingStart}
            progress={busyPdf ? (aiProgressPct > 0 ? aiProgressPct : null) : 100}
            title={busyPdf ? tr('PDF AI থিঙ্কিং ও জেনারেশন চলছে…') : tr('সর্বশেষ PDF থিঙ্কিং প্রসেস ও ব্যবহৃত মডিউল')}
            subtitle={aiProgress || tr('অধ্যায়ভিত্তিক বিশ্লেষণ, ক্যাশ ও A4 লেআউট লগ')}
            steps={pdfThinkingSteps}
          />
        )}
        {aiStreamText && (
          <div className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#d9bd78]/60 bg-white/90 p-2.5 font-mono text-[10.5px] leading-relaxed text-[#2b1c04] dark:border-amber-800/40 dark:bg-[#161104] dark:text-amber-100">
            {aiStreamText}
          </div>
        )}
      </section>

      {notice && (
        <div className="rounded-xl border border-emerald-400/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-600/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {/* 0. BOOK TYPE / TEMPLATE SELECTOR */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#2b1c04] dark:text-amber-100">
            ০. {tr('পিডিএফ বইয়ের ধরন নির্বাচন করুন (টেমপ্লেট)')}
          </h3>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/70 bg-emerald-50/80 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <input
              type="checkbox"
              checked={tokenOptEnabled}
              onChange={(e) => setTokenOptEnabled(e.target.checked)}
            />
            <span>⚡ {tr('টোকেন অপ্টিমাইজড মোড')}</span>
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BOOK_TEMPLATES.map((tpl) => {
            const active = bookType === tpl.id;
            const tTitle = tpl.title[bookLang] || tpl.title.bn;
            const tDesc = tpl.desc[bookLang] || tpl.desc.bn;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setBookType(tpl.id);
                  if (tpl.sections) setSections({ ...tpl.sections });
                }}
                className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-saffron-600 bg-saffron-100/90 shadow-sm dark:border-amber-400 dark:bg-amber-900/50'
                    : 'border-[#d9bd78]/70 bg-white/65 hover:border-saffron-400 hover:bg-[#fbf5e6] dark:border-amber-800/50 dark:bg-[#2a200a]/60 dark:hover:bg-amber-950/40'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#2b1c04] dark:text-amber-100">
                    {tpl.icon} {tTitle}
                  </span>
                  {active && (
                    <span className="shrink-0 rounded-full bg-saffron-600 px-1.5 py-0.5 text-[9px] font-bold text-white dark:bg-amber-400 dark:text-stone-950">
                      ✓
                    </span>
                  )}
                </div>
                <span className={`text-[10.5px] leading-snug ${MUTED}`}>{tDesc}</span>
              </button>
            );
          })}
        </div>
      </section>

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
            ['rashis12', '১২টি রাশির অবস্থান ও প্রভাব'],
            ['housesPlanets', '১২ ঘরের বিস্তারিত বর্ণনা'],
            ['planetsInHouses', '৯ গ্রহের ১২ ঘরের প্লেসমেন্ট'],
            ['yogasRemedies', 'যোগ, দোষ ও শাস্ত্রীয় প্রতিকার'],
            ['nakshatra', 'নক্ষত্র (২৭) বিস্তারিত বিশ্লেষণ'],
            ['nakshatraPada', 'নক্ষত্রের ৪ পাদ (Pada 1–4) ফল'],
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
        </>
      )}

      {/* IN-APP FULL A4 PDF BOOK PREVIEW MODAL */}
      {previewBookModal && (
        <div
          className="no-print fixed inset-0 z-[95] flex items-center justify-center bg-black/65 p-2 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewBookModal(null);
          }}
        >
          <div className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#cfa954] bg-[#fbf5e6] shadow-2xl dark:border-amber-600/60 dark:bg-[#1b1407]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9bd78]/70 px-4 py-2.5 dark:border-amber-800/50">
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold text-[#2b1c04] dark:text-amber-100">
                  📖 {previewBookModal.book?.bookTitle} — {previewBookModal.book?.nativeName}
                </div>
                <div className={`text-[11px] ${MUTED}`}>
                  {String(previewBookModal.book?.bookLang || 'bn').toUpperCase()} · ~{previewBookModal.book?.estimatedPages} {tr('পেজ')} · {previewBookModal.book?.chaptersCount} {tr('অধ্যায়')}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openHistoryPdf({ ...previewBookModal.book, html: previewBookModal.html })}
                  className="btn-primary px-3 py-1.5 text-xs font-bold"
                >
                  ⬇ {tr('প্রিন্ট / PDF')}
                </button>
                <button
                  type="button"
                  onClick={() => downloadHistoryHtmlFile({ ...previewBookModal.book, html: previewBookModal.html })}
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  💾 HTML
                </button>
                <button
                  type="button"
                  onClick={() => shareHistoryPdf({ ...previewBookModal.book, html: previewBookModal.html })}
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  📤 {tr('শেয়ার')}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBookModal(null)}
                  className="rounded-lg border border-[#cfa954] bg-white px-3 py-1.5 text-xs font-bold text-[#2b1c04] dark:border-amber-700/60 dark:bg-[#2a200a] dark:text-amber-100"
                >
                  ✕ {tr('বন্ধ করুন')}
                </button>
              </div>
            </div>
            <iframe
              title={previewBookModal.book?.bookTitle || 'PDF Book Preview'}
              srcDoc={previewBookModal.html}
              className="h-full w-full flex-1 border-0 bg-white"
            />
          </div>
        </div>
      )}
    </main>
  );
}
