export const RASHI_EN = [
  'Mesh', 'Vrish', 'Mithun', 'Kark', 'Simh', 'Kanya',
  'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen',
];

export const RASHI_BN = [
  'মেষ', 'বৃষ', 'মিথুন', 'কর্কট', 'সিংহ', 'কন্যা',
  'তুলা', 'বৃশ্চিক', 'ধনু', 'মকর', 'কুম্ভ', 'মীন',
];

export const RASHI_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन',
];

export const TONE = {
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  lime: 'bg-lime-100 text-lime-800 dark:bg-lime-900/40 dark:text-lime-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  red: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  slate: 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-200',
  sky: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
};

export const RATING_TONE = {
  auspicious: 'green', fair: 'lime', mixed: 'amber', difficult: 'orange', challenging: 'red',
  'শুভ': 'green', 'মোটামুটি শুভ': 'lime', 'মিশ্র': 'amber', 'কিছুটা কঠিন': 'orange', 'চ্যালেঞ্জিং': 'red',
};

export const STRENGTH_TONE = {
  strong: 'green', moderate_good: 'lime', mixed: 'amber', weak: 'red', moderate: 'amber',
  'প্রবল': 'green', 'ভালো': 'lime', 'শক্তিশালী': 'green', 'মাঝারি-শুভ': 'lime', 'মাঝারি': 'amber', 'মিশ্র': 'amber', 'দুর্বল': 'red',
};

export const YOGA_TONE = {
  auspicious: 'green', inauspicious: 'red', mixed: 'amber',
  'শুভ': 'green', 'অশুভ': 'red', 'মিশ্র': 'amber',
};

export const STATUS_TONE = {
  past: 'slate', ongoing: 'indigo', future: 'sky',
  'অতীত': 'slate', 'চলমান': 'indigo', 'ভবিষ্যৎ': 'sky',
};

export const OUTLOOK_TONE = {
  favorable: 'green', mixed: 'amber', challenging: 'red',
  'অনুকূল': 'green', 'মিশ্র': 'amber', 'ধৈর্যের সময়': 'red',
};

export const VERDICT_TONE = { strong: 'green', yes: 'lime', mixed: 'amber', no: 'red' };

export const MUTED = 'text-stone-500 dark:text-slate-400';

export const TOPIC_TITLE = {
  marriage: 'বিবাহ',
  spouse: 'জীবনসঙ্গী',
  children: 'সন্তান',
  career: 'কর্ম ও জীবিকা',
  education: 'শিক্ষা ও পড়াশোনার বিষয়',
  health: 'স্বাস্থ্য',
  father: 'বাবা',
  mother: 'মা',
  friends: 'বন্ধু',
  siblings: 'ভাইবোন',
  relatives: 'আত্মীয়স্বজন',
  foreign: 'বিদেশযোগ',
};

export const TABS = [
  ['primary-timeline', 'প্রাথমিক টাইমলাইন', 'primary'],
  ['chart', 'কুণ্ডলী', 'classic'],
  ['varga', 'বর্গ কুণ্ডলী', 'classic'],
  ['vedic-extra', 'চন্দ্র, চলিত ও পঞ্জিকা', 'classic'],
  ['ashtakavarga', 'অষ্টবর্গ, শডবল ও মৈত্রী', 'classic'],
  ['houses', '১২ ভাব', 'classic'],
  ['planets', 'গ্রহ ও যোগ', 'classic'],
  ['dasha', 'দশা', 'classic'],
  ['transit', 'গোচর', 'classic'],
  ['predict', 'সম্পূর্ণ ভবিষ্যৎফল', 'classic'],
  ['ask', 'প্রশ্ন করুন', 'classic'],
  ['kp-chart', 'KP চার্ট ও টেবিল', 'kp'],
  ['kp-sig', 'সিগনিফিকেটর', 'kp'],
  ['kp-predict', 'KP ভবিষ্যৎফল ও প্রশ্ন', 'kp'],
  ['kp-dasha', 'KP দশা', 'kp'],
  ['kp-horary', 'হোরারি', 'kp'],
  ['numero-main', 'লু-শু গ্রিড ও বৈদিক সংখ্যাতত্ত্ব', 'numero'],
  ['numero-name', 'নাম সংখ্যাতত্ত্ব ও সামঞ্জস্য', 'numero'],
  ['numero-match', 'ব্যবসা ও নম্বর মিলান', 'numero'],
  ['match-main', 'বৈদিক, KP ও সংখ্যাতত্ত্ব মিলন', 'match'],
];

export const TITHI_BN = [
  'শুক্ল প্রতিপদ', 'শুক্ল দ্বিতীয়া', 'শুক্ল তৃতীয়া', 'শুক্ল চতুর্থী', 'শুক্ল পঞ্চমী',
  'শুক্ল ষষ্ঠী', 'শুক্ল সপ্তমী', 'শুক্ল অষ্টমী', 'শুক্ল নবমী', 'শুক্ল দশমী',
  'শুক্ল একাদশী', 'শুক্ল দ্বাদশী', 'শুক্ল ত্রয়োদশী', 'শুক্ল চতুর্দশী', 'পূর্ণিমা',
  'কৃষ্ণ প্রতিপদ', 'কৃষ্ণ দ্বিতীয়া', 'কৃষ্ণ তৃতীয়া', 'কৃষ্ণ চতুর্থী', 'কৃষ্ণ পঞ্চমী',
  'কৃষ্ণ ষষ্ঠী', 'কৃষ্ণ সপ্তমী', 'কৃষ্ণ অষ্টমী', 'কৃষ্ণ নবমী', 'কৃষ্ণ দশমী',
  'কৃষ্ণ একাদশী', 'কৃষ্ণ দ্বাদশী', 'কৃষ্ণ ত্রয়োদশী', 'কৃষ্ণ চতুর্দশী', 'অমাবস্যা',
];

export const YOGA_BN = [
  'বিষ্কুম্ভ', 'প্রীতি', 'আয়ুষ্মান', 'সৌভাগ্য', 'শোভন', 'অতিগণ্ড', 'সুকর্মা', 'ধৃতি', 'শূল',
  'গণ্ড', 'বৃদ্ধি', 'ধ্রুব', 'ব্যাঘাত', 'হর্ষণ', 'বজ্র', 'সিদ্ধি', 'ব্যতীপাত', 'বরীয়ান',
  'পরিঘ', 'শিব', 'সিদ্ধ', 'সাধ্য', 'শুভ', 'শুক্ল', 'ব্রহ্ম', 'ইন্দ্র', 'বৈধৃতি',
];

export const KARANA_BN = ['বব', 'বালব', 'কৌলব', 'তৈতিল', 'গর', 'বণিজ', 'বিষ্টি', 'শকুনি', 'চতুষ্পাদ', 'নাগ', 'কিংস্তুঘ্ন'];

export const VARA_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export const GHATAK_BY_MOON = [
  { rashi: 'মেষ', vara: 'রবিবার', tithi: 'প্রতিপদ, ষষ্ঠী, একাদশী', nak: 'মঘা' },
  { rashi: 'কন্যা', vara: 'শনিবার', tithi: 'পঞ্চমী, দশমী, পূর্ণিমা', nak: 'হস্তা' },
  { rashi: 'সিংহ', vara: 'সোমবার', tithi: 'দ্বিতীয়া, সপ্তমী, দ্বাদশী', nak: 'স্বাতী' },
  { rashi: 'বৃষ', vara: 'বুধবার', tithi: 'দ্বিতীয়া, সপ্তমী, দ্বাদশী', nak: 'অনুরাধা' },
  { rashi: 'মকর', vara: 'শনিবার', tithi: 'তৃতীয়া, অষ্টমী, ত্রয়োদশী', nak: 'মূল' },
  { rashi: 'বৃষ', vara: 'শনিবার', tithi: 'পঞ্চমী, দশমী, পূর্ণিমা', nak: 'শ্রবণা' },
  { rashi: 'মীন', vara: 'বৃহস্পতিবার', tithi: 'চতুর্থী, নবমী, চতুর্দশী', nak: 'শতভিষা' },
  { rashi: 'বৃষ', vara: 'শুক্রবার', tithi: 'দ্বিতীয়া, সপ্তমী, দ্বাদশী', nak: 'রেবতী' },
  { rashi: 'তুলা', vara: 'শুক্রবার', tithi: 'তৃতীয়া, অষ্টমী, ত্রয়োদশী', nak: 'অশ্বিনী' },
  { rashi: 'সিংহ', vara: 'মঙ্গলবার', tithi: 'চতুর্থী, নবমী, চতুর্দশী', nak: 'রোহিণী' },
  { rashi: 'ধনু', vara: 'বৃহস্পতিবার', tithi: 'তৃতীয়া, অষ্টমী, ত্রয়োদশী', nak: 'আর্দ্রা' },
  { rashi: 'ধনু', vara: 'শুক্রবার', tithi: 'পঞ্চমী, দশমী, পূর্ণিমা', nak: 'অশ্লেষা' },
];

export const NAT_FRIEND = {
  Surya: ['Chandra', 'Mangal', 'Guru'],
  Chandra: ['Surya', 'Budha'],
  Mangal: ['Surya', 'Chandra', 'Guru'],
  Budha: ['Surya', 'Shukra'],
  Guru: ['Surya', 'Chandra', 'Mangal'],
  Shukra: ['Budha', 'Shani'],
  Shani: ['Budha', 'Shukra'],
};

export const NAT_ENEMY = {
  Surya: ['Shukra', 'Shani'],
  Chandra: [],
  Mangal: ['Budha'],
  Budha: ['Chandra'],
  Guru: ['Budha', 'Shukra'],
  Shukra: ['Surya', 'Chandra'],
  Shani: ['Surya', 'Chandra', 'Mangal'],
};

export function planetAspects(planet, fromHouse) {
  const res = [((fromHouse + 6 - 1) % 12) + 1];
  if (planet === 'Mangal') res.push(((fromHouse + 3 - 1) % 12) + 1, ((fromHouse + 7 - 1) % 12) + 1);
  if (planet === 'Guru') res.push(((fromHouse + 4 - 1) % 12) + 1, ((fromHouse + 8 - 1) % 12) + 1);
  if (planet === 'Shani') res.push(((fromHouse + 2 - 1) % 12) + 1, ((fromHouse + 9 - 1) % 12) + 1);
  if (planet === 'Rahu' || planet === 'Ketu') res.push(((fromHouse + 4 - 1) % 12) + 1, ((fromHouse + 8 - 1) % 12) + 1);
  return [...new Set(res)].sort((a, b) => a - b);
}

export function profileGenderLabel(g) {
  if (g === 'male') return 'পুরুষ';
  if (g === 'female') return 'মহিলা';
  return 'উল্লেখ নেই';
}

export function profileStatusLabel(s) {
  if (s === 'unmarried') return 'অবিবাহিত';
  if (s === 'married') return 'বিবাহিত';
  return 'উল্লেখ নেই';
}

export const NAKSHATRAS_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula',
  'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const GANA_BY_NAK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
const GANA_BN = ['দেব গণ', 'নর গণ', 'রাক্ষস গণ'];

export function getNakshatraGana(nakName) {
  const idx = NAKSHATRAS_EN.indexOf(nakName);
  if (idx === -1) return '';
  return GANA_BN[GANA_BY_NAK[idx]] || '';
}

export const PLANETS_EN = ['Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu'];

export const NAKSHATRA_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];
