import { RASHI_EN } from './constants';

export const SIGN_LORD = [
  'Mangal', 'Shukra', 'Budha', 'Chandra', 'Surya', 'Budha',
  'Shukra', 'Mangal', 'Guru', 'Shani', 'Shani', 'Guru',
];

export const EXALT_SIGN = {
  Surya: 0, Chandra: 1, Mangal: 9, Budha: 5, Guru: 3, Shukra: 11, Shani: 6, Rahu: 1, Ketu: 7,
};

export const DEBIL_SIGN = {
  Surya: 6, Chandra: 7, Mangal: 3, Budha: 11, Guru: 9, Shukra: 5, Shani: 0, Rahu: 7, Ketu: 1,
};

export const OWN_SIGNS = {
  Surya: [4],
  Chandra: [3],
  Mangal: [0, 7],
  Budha: [2, 5],
  Guru: [8, 11],
  Shukra: [1, 6],
  Shani: [9, 10],
  Rahu: [10],
  Ketu: [7],
};

export const VARGAS = [
  { id: 'D1', name: 'D-1 · রাশি (লগ্ন)', area: 'সামগ্রিক জীবন, শরীর ও ব্যক্তিত্ব', karaka: ['Surya', 'Chandra'], desc: 'জন্মকালীন মূল কুণ্ডলী—শরীর, স্বাস্থ্য, মানসিকতা এবং জীবনের সার্বিক ভিত্তি নির্দেশ করে।' },
  { id: 'D2', name: 'D-2 · হোরা', area: 'সম্পদ, অর্থ ও সঞ্চয়', karaka: ['Guru', 'Surya'], desc: 'আর্থিক সচ্ছলতা, সঞ্চয় ক্ষমতা এবং অর্থ উপার্জনের ধরন বিচার করা হয়।' },
  { id: 'D3', name: 'D-3 · দ্রেক্কাণ', area: 'ভাইবোন, সাহস ও পরাক্রম', karaka: ['Mangal'], desc: 'সহোদর সম্পর্ক, সাহস, উদ্যোগ এবং নিজ প্রচেষ্টায় সাফল্যের সূচক।' },
  { id: 'D4', name: 'D-4 · চতুর্থাংশ', area: 'গৃহ, ভূমি, সম্পত্তি ও সুখ', karaka: ['Chandra', 'Mangal'], desc: 'স্থাবর সম্পত্তি, জমি-বাড়ি, পারিবারিক শান্তি ও ভাগ্যোদয় নির্দেশ করে।' },
  { id: 'D6', name: 'D-6 · ষষ্ঠাংশ', area: 'রোগ, শত্রু, ঋণ ও সংগ্রাম', karaka: ['Mangal', 'Shani'], desc: 'স্বাস্থ্যগত ঝুঁকি, শত্রু বা প্রতিযোগিতা, ঋণ ও আইনি জটিলতা মোকাবিলার ক্ষমতা।' },
  { id: 'D7', name: 'D-7 · সপ্তমাংশ', area: 'সন্তান, বংশ ও সৃজনশীলতা', karaka: ['Guru'], desc: 'সন্তানসুখ, সন্তানের উন্নতি এবং সৃজনশীল কাজের ফল বিচার করা হয়।' },
  { id: 'D8', name: 'D-8 · অষ্টমাংশ', area: 'আয়ু, আকস্মিক পরিবর্তন ও গবেষণা', karaka: ['Shani', 'Rahu'], desc: 'আকস্মিক উত্থান-পতন, উত্তরাধিকার, গূঢ় বিদ্যা ও আয়ুষ্কাল নির্দেশ করে।' },
  { id: 'D9', name: 'D-9 · নবমাংশ', area: 'বিবাহ, জীবনসঙ্গী ও ভাগ্য', karaka: ['Shukra', 'Guru'], desc: 'বৈদিক জ্যোতিষের সবচেয়ে গুরুত্বপূর্ণ বর্গ—বিবাহিত জীবন, জীবনসঙ্গীর প্রকৃতি, ধর্ম ও গ্রহের প্রকৃত বল নির্দেশ করে।' },
  { id: 'D10', name: 'D-10 · দশমাংশ', area: 'কর্মজীবন, পদমর্যাদা ও খ্যাতি', karaka: ['Surya', 'Shani', 'Budha'], desc: 'পেশাগত উন্নতি, চাকরি বা ব্যবসা, সামাজিক সম্মান এবং কর্মক্ষেত্রের সাফল্য।' },
  { id: 'D12', name: 'D-12 · দ্বাদশাংশ', area: 'পিতামাতা ও বংশগতি', karaka: ['Surya', 'Chandra'], desc: 'মাতা-পিতার সাথে সম্পর্ক, তাঁদের স্বাস্থ্য ও বংশগত ধারাবাহিকতা নির্দেশ করে।' },
  { id: 'D16', name: 'D-16 · ষোড়শাংশ', area: 'যানবাহন ও বিলাসিতা', karaka: ['Shukra'], desc: 'গাড়ি, আধুনিক সুখ-সুবিধা, ভোগ-বিলাস এবং মানসিক তৃপ্তি।' },
  { id: 'D20', name: 'D-20 · বিংশাংশ', area: 'আধ্যাত্মিকতা ও সাধনা', karaka: ['Guru', 'Ketu'], desc: 'ধর্মীয় অনুরাগ, ধ্যান, পূজা-উপাসনা এবং আধ্যাত্মিক উন্নতি।' },
  { id: 'D24', name: 'D-24 · চতুর্বিংশাংশ', area: 'শিক্ষা, বিদ্যা ও জ্ঞান', karaka: ['Budha', 'Guru'], desc: 'প্রাতিষ্ঠানিক শিক্ষা, উচ্চশিক্ষা, গবেষণা ও বুদ্ধিবৃত্তিক দক্ষতা।' },
  { id: 'D27', name: 'D-27 · সপ্তবিংশাংশ (ভাম্শ)', area: 'শারীরিক ও মানসিক বল', karaka: ['Surya', 'Mangal'], desc: 'জাতকের দৈহিক শক্তি, সহনশীলতা, মানসিক দৃঢ়তা ও প্রাণশক্তি নির্দেশ করে।' },
  { id: 'D30', name: 'D-30 · ত্রিংশাংশ', area: 'বাধা, অশুভ ফল ও চরিত্র', karaka: ['Shani', 'Mangal'], desc: 'জীবনের আকস্মিক বাধা, বিপদ থেকে রক্ষা পাওয়ার শক্তি এবং চারিত্রিক দৃঢ়তা।' },
  { id: 'D40', name: 'D-40 · খবেদাংশ', area: 'মাতৃকুল ও শুভ-অশুভ সংস্কার', karaka: ['Chandra'], desc: 'মাতৃপক্ষের আশীর্বাদ, সূক্ষ্ম মানসিক প্রবণতা এবং শুভ-অশুভ কর্মফল বিচার করা হয়।' },
  { id: 'D45', name: 'D-45 · অক্ষবেদাংশ', area: 'পিতৃকুল, নৈতিকতা ও চরিত্র', karaka: ['Surya', 'Guru'], desc: 'পিতৃপক্ষের প্রভাব, নৈতিক চরিত্র, আচরণ এবং সামগ্রিক জীবনমান নির্দেশ করে।' },
  { id: 'D60', name: 'D-60 · ষষ্ট্যংশ', area: 'পূর্বজন্ম ও সূক্ষ্ম কর্মফল', karaka: ['Guru', 'Shani'], desc: 'ষোড়শবর্গের সবচেয়ে সূক্ষ্ম চার্ট—পূর্বজন্মের সঞ্চিত কর্মফল, ভাগ্যের গভীর রহস্য ও চূড়ান্ত ফলাফল নির্ণয় করে।' },
];

export function vargaSignIndex(fullDeg, id) {
  const deg = ((fullDeg % 360) + 360) % 360;
  const r = Math.floor(deg / 30);
  const d = deg % 30;
  const odd = r % 2 === 0;
  switch (id) {
    case 'D1': return r;
    case 'D2': return odd ? (d < 15 ? 4 : 3) : (d < 15 ? 3 : 4);
    case 'D3': return (r + Math.floor(d / 10) * 4) % 12;
    case 'D4': return (r + Math.floor(d / 7.5) * 3) % 12;
    case 'D6': return ((odd ? 0 : 6) + Math.floor(d / 5)) % 12;
    case 'D7': return ((odd ? r : r + 6) + Math.floor(d / (30 / 7))) % 12;
    case 'D8': return ([0, 8, 4][r % 3] + Math.floor(d / 3.75)) % 12;
    case 'D9': {
      const mod = r % 3;
      const start = mod === 0 ? r : (mod === 1 ? (r + 8) % 12 : (r + 4) % 12);
      return (start + Math.floor(d / (30 / 9))) % 12;
    }
    case 'D10': return ((odd ? r : r + 8) + Math.floor(d / 3)) % 12;
    case 'D12': return (r + Math.floor(d / 2.5)) % 12;
    case 'D16': {
      const mod = r % 3;
      const start = mod === 0 ? 0 : (mod === 1 ? 4 : 8);
      return (start + Math.floor(d / (30 / 16))) % 12;
    }
    case 'D20': {
      const mod = r % 3;
      const start = mod === 0 ? 0 : (mod === 1 ? 8 : 4);
      return (start + Math.floor(d / 1.5)) % 12;
    }
    case 'D24': return ((odd ? 4 : 3) + Math.floor(d / 1.25)) % 12;
    case 'D27': {
      const start = [0, 3, 6, 9][r % 4];
      return (start + Math.floor(d / (30 / 27))) % 12;
    }
    case 'D30': {
      if (odd) {
        if (d < 5) return 0;
        if (d < 10) return 10;
        if (d < 18) return 8;
        if (d < 25) return 2;
        return 6;
      }
      if (d < 5) return 1;
      if (d < 12) return 5;
      if (d < 20) return 11;
      if (d < 25) return 9;
      return 7;
    }
    case 'D40': return ((odd ? 0 : 6) + Math.floor(d / 0.75)) % 12;
    case 'D45': {
      const mod = r % 3;
      const start = mod === 0 ? 0 : (mod === 1 ? 4 : 8);
      return (start + Math.floor(d / (30 / 45))) % 12;
    }
    case 'D60': return (r + Math.floor(d / 0.5)) % 12;
    default: return r;
  }
}

export function buildVargaData(life, id, bnFn, trFn, pickFn) {
  const _pick = typeof pickFn === 'function' ? pickFn : (b) => b;
  const lagnaFull =
    RASHI_EN.indexOf(life.meta.lagna) * 30 +
    (life.houses[0] && life.houses[0].degree ? life.houses[0].degree % 30 : 15);
  const lagnaSign = vargaSignIndex(lagnaFull, id);
  const planets = life.planets.map((p) => {
    const s = vargaSignIndex(p.fullDegree, id);
    const house = ((s - lagnaSign + 12) % 12) + 1;
    const exalted = EXALT_SIGN[p.planet] === s;
    const debilitated = DEBIL_SIGN[p.planet] === s;
    const own = (OWN_SIGNS[p.planet] || []).includes(s);
    return {
      name: p.planet,
      signIdx: s,
      house,
      degree: p.fullDegree % 30,
      retro: p.motion === 'Retrograde',
      exalted,
      debilitated,
      own,
    };
  });

  const lagnaLord = SIGN_LORD[lagnaSign];
  const lagnaLordObj = planets.find((x) => x.name === lagnaLord);
  const strong = planets.filter((x) => x.exalted || x.own).map((x) => bnFn(x.name));
  const weak = planets.filter((x) => x.debilitated).map((x) => bnFn(x.name));
  const kendraGood = planets.filter((x) => [1, 4, 5, 7, 9, 10].includes(x.house) && !x.debilitated).length;

  let verdict = 'মধ্যম ও ভারসাম্যপূর্ণ ফল';
  let tone = 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200';
  if (
    strong.length >= 2 ||
    (lagnaLordObj && [1, 4, 5, 7, 9, 10, 11].includes(lagnaLordObj.house) && !lagnaLordObj.debilitated)
  ) {
    verdict = 'শুভ ও শক্তিশালী ফল';
    tone = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200';
  } else if (weak.length >= 2 && strong.length === 0) {
    verdict = 'সংগ্রাম ও সতর্কতা প্রয়োজন';
    tone = 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200';
  }

  const vInfo = VARGAS.find((v) => v.id === id) || VARGAS[0];
  const karakaText = vInfo.karaka
    .map((k) => {
      const kp = planets.find((x) => x.name === k);
      if (!kp) return '';
      const st = kp.exalted ? trFn('উচ্চ') : kp.own ? trFn('স্বক্ষেত্র') : kp.debilitated ? trFn('নীচ') : `${kp.house}${trFn('ম ভাবে')}`;
      return `${bnFn(k)} (${st})`;
    })
    .filter(Boolean)
    .join(', ');

  const areaTr = trFn(vInfo.area);
  const summary =
    _pick(
      `${areaTr}-এর বিচারে লগ্ন ${bnFn(RASHI_EN[lagnaSign])} (লগ্নপতি ${bnFn(lagnaLord)}${lagnaLordObj ? ` ${lagnaLordObj.house}ম ভাবে` : ''})। `,
      `${areaTr}: Ascendant ${bnFn(RASHI_EN[lagnaSign])} (Lagna lord ${bnFn(lagnaLord)}${lagnaLordObj ? ` in house ${lagnaLordObj.house}` : ''}). `
    ) +
    (karakaText ? trFn(`প্রধান কারক: ${karakaText}। `) : '') +
    (strong.length ? trFn(`শক্তিশালী গ্রহ: ${strong.join(', ')}। `) : '') +
    (weak.length ? trFn(`দুর্বল গ্রহ: ${weak.join(', ')}। `) : '') +
    trFn(`কেন্দ্র-ত্রিকোণে ${kendraGood}টি গ্রহ অনুকূল অবস্থানে রয়েছে।`);

  return { lagnaRashi: lagnaSign + 1, planets, verdict, tone, summary, lagnaSign };
}
