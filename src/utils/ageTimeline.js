// src/utils/ageTimeline.js
// Single source of truth for DOB-based age calculation and age-wise Past / Present / Future
// life-phase timelines across Astro-GPT Chat, Vedic AskTab, KP PredictTab, and PDF Book Maker.

const PLANET_THEMES = {
  Surya: {
    bn: 'আত্মপরিচয়, নেতৃত্ব, সরকারি/কর্তৃত্বমূলক কাজ ও সামাজিক সম্মান',
    hi: 'आत्मपहचान, नेतृत्व, सरकारी/अधिकारपूर्ण कार्य और सामाजिक सम्मान',
    en: 'Identity, leadership, authority/government roles & social honor',
  },
  Chandra: {
    bn: 'মন, আবেগ, পরিবার, বাড়ি-গৃহ, ভ্রমণ ও জনসংযোগ',
    hi: 'मन, भावनाएँ, परिवार, घर-सुख, यात्रा और जनसंपर्क',
    en: 'Mind, emotions, family, home life, travel & public connection',
  },
  Mangal: {
    bn: 'সাহস, উদ্যম, প্রতিযোগিতা, ভূমি-সম্পত্তি, প্রযুক্তি ও দ্রুত সিদ্ধান্ত',
    hi: 'साहस, ऊर्जा, प्रतिस्पर्धा, भूमि-संपत्ति, तकनीक और त्वरित निर्णय',
    en: 'Courage, drive, competition, property, technical action & bold decisions',
  },
  Budha: {
    bn: 'শিক্ষা, বুদ্ধি, যোগাযোগ, ব্যবসা, লেখালেখি, হিসাব ও আইটি',
    hi: 'शिक्षा, बुद्धि, संवाद, व्यापार, लेखन, लेखा और आईटी',
    en: 'Learning, intellect, communication, trade, writing, finance & IT',
  },
  Guru: {
    bn: 'উচ্চশিক্ষা, জ্ঞান, ভাগ্য, পরামর্শ, সন্তান, অর্থনৈতিক সমৃদ্ধি ও আধ্যাত্মিকতা',
    hi: 'उच्च शिक्षा, ज्ञान, भाग्य, परामर्श, संतान, आर्थिक समृद्धि और अध्यात्म',
    en: 'Wisdom, higher study, fortune, mentoring, children, prosperity & dharma',
  },
  Shukra: {
    bn: 'বিবাহ, সম্পর্ক, শিল্প-সৌন্দর্য, আরাম, যানবাহন ও আর্থিক স্বাচ্ছন্দ্য',
    hi: 'विवाह, संबंध, कला-सौंदर्य, सुख-सुविधा, वाहन और आर्थिक आराम',
    en: 'Marriage, relationships, arts, luxury, vehicles & financial comfort',
  },
  Shani: {
    bn: 'কঠোর পরিশ্রম, দায়িত্ব, ধৈর্য, কর্মজীবনে স্থিতি ও দীর্ঘমেয়াদী ভিত্তি',
    hi: 'कठिन परिश्रम, जिम्मेदारी, धैर्य, करियर स्थिरता और दीर्घकालिक नींव',
    en: 'Discipline, responsibility, patience, steady career & lasting foundations',
  },
  Rahu: {
    bn: 'আকস্মিক পরিবর্তন, উচ্চাকাঙ্ক্ষা, বিদেশযোগ, আধুনিক প্রযুক্তি ও নতুন পথ',
    hi: 'अचानक परिवर्तन, महत्वाकांक्षा, विदेश योग, आधुनिक तकनीक और नए रास्ते',
    en: 'Breakthroughs, ambition, foreign ties, technology & unconventional paths',
  },
  Ketu: {
    bn: 'অন্তর্মুখিতা, গবেষণা, আধ্যাত্মিকতা, বিচ্ছিন্নতা ও কর্মফল উপলব্ধি',
    hi: 'अंतर्मुखता, शोध, अध्यात्म, वैराग्य और कर्मफल बोध',
    en: 'Introspection, research, spirituality, detachment & inner clarity',
  },
};

function parseYear(val) {
  if (!val) return null;
  const m = String(val).match(/(\d{4})/);
  return m ? Number(m[1]) : null;
}

export function parseBirthDate(life, profileSnapshot) {
  const candidates = [profileSnapshot?.date, life?.meta?.birthLocal];
  for (const raw of candidates) {
    if (!raw) continue;
    const s = String(raw).trim();
    // YYYY-MM-DD
    let m = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!Number.isNaN(d.getTime())) return d;
    }
    // DD-MM-YYYY or DD/MM/YYYY
    m = s.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) {
      const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return null;
}

export function computeAgeInfo(birthDate, now = new Date()) {
  if (!(birthDate instanceof Date) || Number.isNaN(birthDate.getTime())) return null;
  let years = now.getFullYear() - birthDate.getFullYear();
  let months = now.getMonth() - birthDate.getMonth();
  if (now.getDate() < birthDate.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null;
  const isoDob = `${birthDate.getFullYear()}-${String(birthDate.getMonth() + 1).padStart(2, '0')}-${String(birthDate.getDate()).padStart(2, '0')}`;
  const asOf = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    birthDate: isoDob,
    birthYear: birthDate.getFullYear(),
    currentAge: years,
    months,
    asOfDate: asOf,
  };
}

export function buildAgeWisePhases(life, profileSnapshot, lang = 'en', now = new Date()) {
  const dob = parseBirthDate(life, profileSnapshot);
  const ageInfo = computeAgeInfo(dob, now);
  if (!ageInfo) return { ageInfo: null, phases: [] };

  const periods = Array.isArray(life?.dashaTimeline?.periods) ? life.dashaTimeline.periods : [];
  const grouped = [];

  for (const p of periods) {
    const maha = String(p?.maha || '').trim();
    const fy = parseYear(p?.from);
    const ty = parseYear(p?.to);
    if (!maha || fy == null || ty == null) continue;
    const prev = grouped[grouped.length - 1];
    if (prev && prev.maha === maha) {
      prev.toYear = Math.max(prev.toYear, ty);
      prev.toRaw = p?.to || prev.toRaw;
    } else {
      grouped.push({ maha, fromYear: fy, toYear: ty, fromRaw: p?.from || String(fy), toRaw: p?.to || String(ty) });
    }
  }

  // Fallback to classic life-stage bands if dashaTimeline is absent
  const rawPhases = grouped.length
    ? grouped
    : [
        { maha: 'Budha', fromYear: ageInfo.birthYear, toYear: ageInfo.birthYear + 18 },
        { maha: 'Shukra', fromYear: ageInfo.birthYear + 18, toYear: ageInfo.birthYear + 28 },
        { maha: 'Surya', fromYear: ageInfo.birthYear + 28, toYear: ageInfo.birthYear + 38 },
        { maha: 'Guru', fromYear: ageInfo.birthYear + 38, toYear: ageInfo.birthYear + 50 },
        { maha: 'Shani', fromYear: ageInfo.birthYear + 50, toYear: ageInfo.birthYear + 65 },
        { maha: 'Ketu', fromYear: ageInfo.birthYear + 65, toYear: ageInfo.birthYear + 82 },
      ];

  const phases = [];
  for (let i = 0; i < rawPhases.length; i++) {
    const cur = rawPhases[i];
    const startAge = Math.max(0, cur.fromYear - ageInfo.birthYear);
    const endAge = Math.max(startAge, cur.toYear - ageInfo.birthYear);
    if (startAge > 90) break;

    let status = 'future';
    if (endAge < ageInfo.currentAge) status = 'past';
    else if (startAge <= ageInfo.currentAge && ageInfo.currentAge <= endAge) status = 'present';

    const themeObj = PLANET_THEMES[cur.maha] || { bn: cur.maha, hi: cur.maha, en: cur.maha };
    const theme = themeObj[lang] || themeObj.bn;

    let shiftNote = '';
    if (i > 0) {
      const prevMaha = rawPhases[i - 1].maha;
      if (lang === 'hi') {
        shiftNote = `${prevMaha} से ${cur.maha} महादशा में परिवर्तन: जीवन का मुख्य केंद्र बदलकर इस चरण की प्राथमिकताओं पर आता है।`;
      } else if (lang === 'en') {
        shiftNote = `Shift from ${prevMaha} to ${cur.maha}: life focus transitions toward new priorities in this bracket.`;
      } else {
        shiftNote = `${prevMaha} থেকে ${cur.maha} দশায় পরিবর্তন: জীবনের মূল ফোকাস বদলে এই বয়সের নতুন দায়িত্বে যায়।`;
      }
    }

    phases.push({
      maha: cur.maha,
      fromYear: cur.fromYear,
      toYear: cur.toYear,
      startAge,
      endAge,
      status,
      theme,
      shiftNote,
    });
  }

  return { ageInfo, phases };
}

/**
 * Compact DOB + Age-Wise Past/Present/Future context string to inject into AI prompts.
 */
export function buildAgePromptContext(life, profileSnapshot, lang = 'en', now = new Date()) {
  const { ageInfo, phases } = buildAgeWisePhases(life, profileSnapshot, lang, now);
  if (!ageInfo) return '';

  const past = phases.filter((p) => p.status === 'past').slice(-2);
  const present = phases.find((p) => p.status === 'present');
  const future = phases.filter((p) => p.status === 'future').slice(0, 3);

  const fmt = (p) => `Age ${p.startAge}-${p.endAge} (${p.fromYear}-${p.toYear}, ${p.maha})`;

  return [
    `DOB: ${ageInfo.birthDate} | As of: ${ageInfo.asOfDate} | Exact Current Age: ${ageInfo.currentAge} yrs ${ageInfo.months} mos`,
    past.length ? `PAST (already completed before age ${ageInfo.currentAge}): ${past.map(fmt).join('; ')}` : '',
    present ? `PRESENT (active RIGHT NOW at age ${ageInfo.currentAge}): ${fmt(present)}` : '',
    future.length ? `FUTURE (upcoming after age ${ageInfo.currentAge}): ${future.map(fmt).join('; ')}` : '',
    `AGE RULE: Strictly distinguish Past (before age ${ageInfo.currentAge}), Present (age ${ageInfo.currentAge}), and Future (upcoming ages). Never predict already-passed ages as the future.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Print-ready HTML block showing Age-Wise Life Prediction Roadmap for PdfBookMaker.jsx.
 */
export function buildAgeTimelineHtml(life, profileSnapshot, lang = 'en', tx = (s) => s, esc = (s) => s) {
  const { ageInfo, phases } = buildAgeWisePhases(life, profileSnapshot, lang);
  if (!ageInfo || !phases.length) return '';

  const labels = lang === 'hi'
    ? {
        heading: 'आयु के अनुसार जीवन-चरण एवं परिवर्तन (Past → Present → Future)',
        ageNow: 'वर्तमान आयु',
        yrs: 'वर्ष',
        mos: 'माह',
        colAge: 'आयु सीमा',
        colYear: 'वर्ष',
        colDasha: 'महादशा',
        colStatus: 'स्थिति',
        colFocus: 'मुख्य प्रभाव एवं पिछले चरण से अंतर',
        past: 'अतीत (बीत चुका)',
        present: 'वर्तमान (चल रहा)',
        future: 'भविष्य (आगामी)',
        note: 'जन्मतिथि के आधार पर यह समय-रेखा स्वतः बनाई गई है: वर्तमान आयु से पहले के चरण अतीत हैं और आगे के चरण भविष्य के संभावित पड़ाव हैं।',
      }
    : lang === 'en'
    ? {
        heading: 'Age-Wise Life Prediction Roadmap (Past → Present → Future)',
        ageNow: 'Current Age',
        yrs: 'yrs',
        mos: 'mos',
        colAge: 'Age Range',
        colYear: 'Years',
        colDasha: 'Mahadasha',
        colStatus: 'Status',
        colFocus: 'Core Focus & Shift From Previous Phase',
        past: 'Past',
        present: 'Present',
        future: 'Future',
        note: 'Calculated directly from Date of Birth: phases below your current age are past stages, while upcoming brackets represent future transitions.',
      }
    : {
        heading: 'বয়স অনুযায়ী জীবন-পর্যায় ও পরিবর্তন (অতীত → বর্তমান → ভবিষ্যৎ)',
        ageNow: 'বর্তমান বয়স',
        yrs: 'বছর',
        mos: 'মাস',
        colAge: 'বয়সের সীমা',
        colYear: 'সাল',
        colDasha: 'মহাদশা',
        colStatus: 'অবস্থা',
        colFocus: 'মূল প্রভাব ও আগের বয়সের সাথে পার্থক্য',
        past: 'অতীত (শেষ হয়েছে)',
        present: 'বর্তমান (চলমান)',
        future: 'ভবিষ্যৎ (আসন্ন)',
        note: 'জন্মতারিখ অনুযায়ী এই বয়স-তালিকা তৈরি করা হয়েছে: বর্তমান বয়সের আগের অংশগুলো অতীত, আর পরের অংশগুলো ভবিষ্যতের সম্ভাব্য পরিবর্তন।',
      };

  const badgeStyle = (status) => {
    if (status === 'present') return 'background:#dcfce7;color:#14532d;border:1px solid #86efac;';
    if (status === 'future') return 'background:#fef3c7;color:#78350f;border:1px solid #fcd34d;';
    return 'background:#f3f4f6;color:#4b5563;border:1px solid #d1d5db;';
  };

  const statusText = (status) => (status === 'present' ? labels.present : status === 'future' ? labels.future : labels.past);

  const rows = phases
    .map((p) => {
      const mahaTx = tx(p.maha);
      const shiftTx = p.shiftNote ? `<div style="font-size:10.5px;color:#6b4f1d;margin-top:3px;">↪ ${esc(tx(p.shiftNote))}</div>` : '';
      return `<tr style="${p.status === 'present' ? 'background:#f0fdf4;' : ''}">
        <td style="white-space:nowrap;font-weight:700;">${p.startAge} – ${p.endAge} ${esc(labels.yrs)}</td>
        <td style="white-space:nowrap;">${p.fromYear} – ${p.toYear}</td>
        <td style="font-weight:600;">${esc(mahaTx)}</td>
        <td style="white-space:nowrap;"><span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;${badgeStyle(p.status)}">${esc(statusText(p.status))}</span></td>
        <td>${esc(p.theme)}${shiftTx}</td>
      </tr>`;
    })
    .join('');

  return `
    <div style="margin:14px 0 18px;padding:12px 14px;border:1px solid #e5d5b0;border-radius:10px;background:#fffcf4;">
      <h4 style="margin:0 0 6px;">${esc(labels.heading)}</h4>
      <p style="margin:0 0 10px;font-size:11.5px;color:#5c400d;">
        <strong>${esc(labels.ageNow)}:</strong> ${ageInfo.currentAge} ${esc(labels.yrs)} ${ageInfo.months} ${esc(labels.mos)}
        (${esc(ageInfo.birthDate)} → ${esc(ageInfo.asOfDate)}) · ${esc(labels.note)}
      </p>
      <table class="book-table" style="margin:0;">
        <thead>
          <tr>
            <th>${esc(labels.colAge)}</th>
            <th>${esc(labels.colYear)}</th>
            <th>${esc(labels.colDasha)}</th>
            <th>${esc(labels.colStatus)}</th>
            <th>${esc(labels.colFocus)}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}
