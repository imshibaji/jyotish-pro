// =====================================================================
//  server/matrixRulesSeed.js — 3D Vedic Astrology Rule Matrices
//  1) 12 Rashis x 12 Houses = 144 Rashi-in-House Rules (rashi_house)
//  2) 9 Planets x 12 Houses = 108 Planet-in-House + Own Sign + Drishti Rules (planet_house)
//  Fully pre-filled in English (en), Bengali (bn), and Hindi (hi).
// =====================================================================

const RASHI_PROFILES = [
  {
    key: 'Mesh',
    lord: { en: 'Mangal (Mars)', bn: 'মঙ্গল', hi: 'मंगल' },
    element: { en: 'Fire', bn: 'অগ্নি', hi: 'अग्नि' },
    nature: { en: 'Movable (Chara)', bn: 'চর', hi: 'चर' },
    ownHouses: '1st & 8th natural zodiac',
    trait: {
      en: 'pioneering energy, courage, quick initiative, and direct action',
      bn: 'অগ্রণী উদ্যম, সাহস, দ্রুত সিদ্ধান্ত ও সরাসরি কর্মক্ষমতা',
      hi: 'अग्रणी ऊर्जा, साहस, त्वरित पहल और सीधी कार्यक्षमता',
    },
    caution: {
      en: 'impulsiveness, impatience, or heated reactions',
      bn: 'তাড়াহুড়ো, অধৈর্য বা অতিরিক্ত রাগ',
      hi: 'जल्दबाजी, अधीरता या क्रोध',
    },
  },
  {
    key: 'Vrishabh',
    lord: { en: 'Shukra (Venus)', bn: 'শুক্র', hi: 'शुक्र' },
    element: { en: 'Earth', bn: 'পৃথ্বী', hi: 'पृथ्वी' },
    nature: { en: 'Fixed (Sthira)', bn: 'স্থির', hi: 'स्थिर' },
    trait: {
      en: 'steadiness, material comfort, artistic taste, and financial persistence',
      bn: 'স্থিরতা, ভোগ-সুখ, শিল্পবোধ ও আর্থিক ধৈর্য',
      hi: 'स्थिरता, भौतिक सुख, कलात्मक रुचि और आर्थिक धैर्य',
    },
    caution: {
      en: 'stubbornness, possessiveness, or resistance to change',
      bn: 'একগুঁয়েমি, অতিরিক্ত আসক্তি বা পরিবর্তনে অনীহা',
      hi: 'हठ, अत्यधिक मोह या बदलाव का विरोध',
    },
  },
  {
    key: 'Mithun',
    lord: { en: 'Budha (Mercury)', bn: 'বুধ', hi: 'बुध' },
    element: { en: 'Air', bn: 'বায়ু', hi: 'वायु' },
    nature: { en: 'Dual (Dwiswabhava)', bn: 'দ্ব্যাত্মক', hi: 'द्विस्वभाव' },
    trait: {
      en: 'intellect, versatile communication, curiosity, and business adaptability',
      bn: 'তীক্ষ্ণ বুদ্ধি, বাগ্মিতা, কৌতূহল ও ব্যবসায়িক মানিয়ে নেওয়ার ক্ষমতা',
      hi: 'तीव्र बुद्धि, संवाद कौशल, जिज्ञासा और व्यावसायिक लचीलापन',
    },
    caution: {
      en: 'restlessness, scattered focus, or overthinking',
      bn: 'অস্থিরতা, মনোযোগের বিক্ষেপ বা অতিরিক্ত চিন্তা',
      hi: 'अस्थिरता, ध्यान भटकना या अत्यधिक सोचना',
    },
  },
  {
    key: 'Kark',
    lord: { en: 'Chandra (Moon)', bn: 'চন্দ্র', hi: 'चंद्र' },
    element: { en: 'Water', bn: 'জল', hi: 'जल' },
    nature: { en: 'Movable (Chara)', bn: 'চর', hi: 'चर' },
    trait: {
      en: 'emotional depth, nurturing care, intuition, and protective attachment',
      bn: 'গভীর আবেগ, মমতা, অন্তর্দৃষ্টি ও পরিবারকেন্দ্রিক যত্ন',
      hi: 'गहरी भावनाएं, पोषण, अंतर्ज्ञान और पारिवारिक सुरक्षा',
    },
    caution: {
      en: 'mood swings, oversensitivity, or clinging to the past',
      bn: 'মানসিক ওঠানামা, অতিরিক্ত সংবেদনশীলতা বা অতীত আঁকড়ে ধরা',
      hi: 'मनोभावों में उतार-चढ़ाव, अतिसंवेदनशीलता या अतीत से लगाव',
    },
  },
  {
    key: 'Simh',
    lord: { en: 'Surya (Sun)', bn: 'সূর্য', hi: 'सूर्य' },
    element: { en: 'Fire', bn: 'অগ্নি', hi: 'अग्नि' },
    nature: { en: 'Fixed (Sthira)', bn: 'স্থির', hi: 'स्थिर' },
    trait: {
      en: 'royal confidence, leadership, generosity, and creative authority',
      bn: 'রাজকীয় আত্মবিশ্বাস, নেতৃত্ব, উদারতা ও সৃজনশীল কর্তৃত্ব',
      hi: 'राजसी आत्मविश्वास, नेतृत्व, उदारता और रचनात्मक अधिकार',
    },
    caution: {
      en: 'ego clashes, pride, or domineering tendencies',
      bn: 'অহংবোধ, গর্ব বা আধিপত্য বিস্তারের প্রবণতা',
      hi: 'अहंकार, अभिमान या प्रभुत्व जताने की प्रवृत्ति',
    },
  },
  {
    key: 'Kanya',
    lord: { en: 'Budha (Mercury)', bn: 'বুধ', hi: 'बुध' },
    element: { en: 'Earth', bn: 'পৃথ্বী', hi: 'पृथ्वी' },
    nature: { en: 'Dual (Dwiswabhava)', bn: 'দ্ব্যাত্মক', hi: 'द्विस्वभाव' },
    trait: {
      en: 'analytical precision, practical service, organization, and sharp discernment',
      bn: 'সূক্ষ্ম বিশ্লেষণ, বাস্তববাদী সেবা, শৃঙ্খলা ও বিচারবুদ্ধি',
      hi: 'सूक्ष्म विश्लेषण, व्यावहारिक सेवा, व्यवस्था और विवेक',
    },
    caution: {
      en: 'excessive perfectionism, worry, or critical attitude',
      bn: 'অতিরিক্ত খুঁতখুঁতে স্বভাব, দুশ্চিন্তা বা সমালোচনামূলক মনোভাব',
      hi: 'अत्यधिक पूर्णतावाद, चिंता या आलोचनात्मक रवैया',
    },
  },
  {
    key: 'Tula',
    lord: { en: 'Shukra (Venus)', bn: 'শুক্র', hi: 'शुक्र' },
    element: { en: 'Air', bn: 'বায়ু', hi: 'वायु' },
    nature: { en: 'Movable (Chara)', bn: 'চর', hi: 'चर' },
    trait: {
      en: 'diplomacy, fairness, partnership harmony, and refined aesthetics',
      bn: 'কূটনৈতিক ভারসাম্য, ন্যায়বোধ, অংশীদারিত্ব ও রুচিশীল সৌন্দর্য',
      hi: 'कूटनीतिक संतुलन, न्यायप्रियता, साझेदारी और सौंदर्यबोध',
    },
    caution: {
      en: 'indecisiveness, people-pleasing, or avoiding confrontation',
      bn: 'সিদ্ধান্তহীনতা, সবাইকে খুশি করার চেষ্টা বা দ্বন্দ্ব এড়ানো',
      hi: 'अनिर्णय, सबको खुश करने की प्रवृत्ति या टकराव से बचना',
    },
  },
  {
    key: 'Vrishchik',
    lord: { en: 'Mangal (Mars)', bn: 'মঙ্গল', hi: 'मंगल' },
    element: { en: 'Water', bn: 'জল', hi: 'जल' },
    nature: { en: 'Fixed (Sthira)', bn: 'স্থির', hi: 'स्थिर' },
    trait: {
      en: 'intense focus, research depth, resilience, and transformative willpower',
      bn: 'গভীর একাগ্রতা, গবেষণা দক্ষতা, অদম্য মনোবল ও রূপান্তর শক্তি',
      hi: 'गहन एकाग्रता, शोध क्षमता, अदम्य इच्छाशक्ति और रूपांतरण',
    },
    caution: {
      en: 'secrecy, jealousy, or holding onto grudges',
      bn: 'গোপনীয়তা, ঈর্ষা বা দীর্ঘদিন ক্ষোভ পুষে রাখা',
      hi: 'गोपनीयता, ईर्ष्या या मन में बैर रखना',
    },
  },
  {
    key: 'Dhanu',
    lord: { en: 'Guru (Jupiter)', bn: 'বৃহস্পতি', hi: 'गुरु' },
    element: { en: 'Fire', bn: 'অগ্নি', hi: 'अग्नि' },
    nature: { en: 'Dual (Dwiswabhava)', bn: 'দ্ব্যাত্মক', hi: 'द्विस्वभाव' },
    trait: {
      en: 'wisdom, optimism, dharmic values, higher vision, and teaching spirit',
      bn: 'প্রজ্ঞা, আশাবাদ, ধর্মবোধ, উচ্চ আদর্শ ও শিক্ষাদানের মানসিকতা',
      hi: 'प्रज्ञा, आशावाद, धर्मनिष्ठा, उच्च दृष्टि और मार्गदर्शन भावना',
    },
    caution: {
      en: 'over-optimism, blunt speech, or neglecting small details',
      bn: 'অতিরিক্ত আশাবাদ, সোজাসাপ্টা কড়া কথা বা খুঁটিনাটি অবহেলা',
      hi: 'अति-आशावाद, स्पष्टवादी कठोरता या बारीकियों की अनदेखी',
    },
  },
  {
    key: 'Makar',
    lord: { en: 'Shani (Saturn)', bn: 'শনি', hi: 'शनि' },
    element: { en: 'Earth', bn: 'পৃথ্বী', hi: 'पृथ्वी' },
    nature: { en: 'Movable (Chara)', bn: 'চর', hi: 'चर' },
    trait: {
      en: 'discipline, long-term ambition, structured endurance, and responsibility',
      bn: 'শৃঙ্খলা, দীর্ঘমেয়াদী উচ্চাকাঙ্ক্ষা, ধৈর্যশীল অধ্যবসায় ও দায়িত্ববোধ',
      hi: 'अनुशासन, दीर्घकालिक महत्वाकांक्षा, धैर्य और उत्तरदायित्व',
    },
    caution: {
      en: 'rigidity, pessimism, or workaholic emotional distance',
      bn: 'কঠোরতা, হতাশা বা অতিরিক্ত কাজের চাপে আবেগিক দূরত্ব',
      hi: 'कठोरता, निराशावाद या काम के कारण भावनात्मक दूरी',
    },
  },
  {
    key: 'Kumbh',
    lord: { en: 'Shani (Saturn)', bn: 'শনি', hi: 'शनि' },
    element: { en: 'Air', bn: 'বায়ু', hi: 'वायु' },
    nature: { en: 'Fixed (Sthira)', bn: 'স্থির', hi: 'स्थिर' },
    trait: {
      en: 'innovation, humanitarian vision, independent thinking, and social networks',
      bn: 'উদ্ভাবনী চিন্তা, মানবতাবাদী দৃষ্টি, স্বাধীনচেতা স্বভাব ও নেটওয়ার্কিং',
      hi: 'नवाचार, मानवतावादी दृष्टिकोण, स्वतंत्र सोच और सामाजिक नेटवर्क',
    },
    caution: {
      en: 'emotional detachment, stubborn unconventionality, or unpredictability',
      bn: 'আবেগিক বিচ্ছিন্নতা, প্রথা-বিরোধী একগুঁয়েমি বা অপ্রত্যাশিত আচরণ',
      hi: 'भावनात्मक अलगाव, हठी स्वतंत्रपन या अप्रत्याशित व्यवहार',
    },
  },
  {
    key: 'Meen',
    lord: { en: 'Guru (Jupiter)', bn: 'বৃহস্পতি', hi: 'गुरु' },
    element: { en: 'Water', bn: 'জল', hi: 'जल' },
    nature: { en: 'Dual (Dwiswabhava)', bn: 'দ্ব্যাত্মক', hi: 'द्विस्वभाव' },
    trait: {
      en: 'compassion, imagination, spiritual intuition, and artistic sensitivity',
      bn: 'করুণা, কল্পনাশক্তি, আধ্যাত্মিক অন্তর্দৃষ্টি ও শিল্পীসুলভ সংবেদনশীলতা',
      hi: 'करुणा, कल्पनाशीलता, आध्यात्मिक अंतर्ज्ञान और कलात्मक संवेदनशीलता',
    },
    caution: {
      en: 'escapism, lack of boundaries, or indecisiveness',
      bn: 'বাস্তবতা এড়িয়ে চলা, সীমারেখার অভাব বা সিদ্ধান্তহীনতা',
      hi: 'पलायनवादिता, सीमाओं की कमी या अनिर्णय',
    },
  },
];

const HOUSE_DOMAINS = {
  1:  { en: '1st House (Self, Personality & Vitality)', bn: '১ম ভাব (ব্যক্তিত্ব, শরীর ও আত্মপ্রকাশ)', hi: 'प्रथम भाव (व्यक्तित्व, शरीर और आत्मबल)' },
  2:  { en: '2nd House (Wealth, Speech & Family)', bn: '২য় ভাব (ধন, বাণী ও পরিবার)', hi: 'द्वितीय भाव (धन, वाणी और परिवार)' },
  3:  { en: '3rd House (Courage, Siblings & Communication)', bn: '৩য় ভাব (সাহস, ভাইবোন ও যোগাযোগ)', hi: 'तृतीय भाव (साहस, भाई-बहन और संवाद)' },
  4:  { en: '4th House (Home, Mother, Property & Peace)', bn: '৪র্থ ভাব (গৃহ, মাতা, সম্পত্তি ও শান্তি)', hi: 'चतुर्थ भाव (घर, माता, संपत्ति और सुख)' },
  5:  { en: '5th House (Intellect, Children & Creativity)', bn: '৫ম ভাব (বুদ্ধি, সন্তান ও সৃজনশীলতা)', hi: 'पंचम भाव (बुद्धि, संतान और रचनात्मकता)' },
  6:  { en: '6th House (Service, Competition, Debt & Health)', bn: '৬ষ্ঠ ভাব (চাকরি, প্রতিযোগিতা, ঋণ ও স্বাস্থ্য)', hi: 'षष्ठ भाव (सेवा, प्रतिस्पर्धा, कर्ज और स्वास्थ्य)' },
  7:  { en: '7th House (Marriage, Spouse & Partnerships)', bn: '৭ম ভাব (বিবাহ, জীবনসঙ্গী ও অংশীদারিত্ব)', hi: 'सप्तम भाव (विवाह, जीवनसाथी और साझेदारी)' },
  8:  { en: '8th House (Transformation, Research & Inheritance)', bn: '৮ম ভাব (রূপান্তর, গবেষণা ও উত্তরাধিকার)', hi: 'अष्टम भाव (परिवर्तन, शोध और पैतृक संपत्ति)' },
  9:  { en: '9th House (Fortune, Father, Dharma & Higher Learning)', bn: '৯ম ভাব (ভাগ্য, পিতা, ধর্ম ও উচ্চশিক্ষা)', hi: 'नवम भाव (भाग्य, पिता, धर्म और उच्च शिक्षा)' },
  10: { en: '10th House (Career, Status & Karma)', bn: '১০ম ভাব (কর্ম, পদমর্যাদা ও পেশা)', hi: 'दशम भाव (करियर, पद-प्रतिष्ठा और कर्म)' },
  11: { en: '11th House (Gains, Income & Social Network)', bn: '১১শ ভাব (আয়, লাভ ও সামাজিক নেটওয়ার্ক)', hi: 'एकादश भाव (आय, लाभ और सामाजिक नेटवर्क)' },
  12: { en: '12th House (Expenses, Foreign Lands & Moksha)', bn: '১২শ ভাব (ব্যয়, বিদেশ ও আধ্যাত্মিক মুক্তি)', hi: 'द्वादश भाव (व्यय, विदेश और आध्यात्मिकता)' },
};

const PLANET_ASPECTS_MAP = {
  Surya:   [7],
  Chandra: [7],
  Mangal:  [4, 7, 8],
  Budha:   [7],
  Guru:    [5, 7, 9],
  Shukra:  [7],
  Shani:   [3, 7, 10],
  Rahu:    [5, 7, 9],
  Ketu:    [5, 7, 9],
};

const PLANET_META = {
  Surya:   { en: 'Sun (Surya)', bn: 'সূর্য', hi: 'सूर्य', own: { en: 'Simh (Leo)', bn: 'সিংহ রাশি', hi: 'सिंह राशि' }, exalt: { en: 'Mesh (Aries)', bn: 'মেষ রাশি', hi: 'मेष राशि' } },
  Chandra: { en: 'Moon (Chandra)', bn: 'চন্দ্র', hi: 'चंद्र', own: { en: 'Kark (Cancer)', bn: 'কর্কট রাশি', hi: 'कर्क राशि' }, exalt: { en: 'Vrishabh (Taurus)', bn: 'বৃষ রাশি', hi: 'वृषभ राशि' } },
  Mangal:  { en: 'Mars (Mangal)', bn: 'মঙ্গল', hi: 'मंगल', own: { en: 'Mesh / Vrishchik', bn: 'মেষ / বৃশ্চিক রাশি', hi: 'मेष / वृश्चिक राशि' }, exalt: { en: 'Makar (Capricorn)', bn: 'मकर -> মকর রাশি', hi: 'मकर राशि' } },
  Budha:   { en: 'Mercury (Budha)', bn: 'বুধ', hi: 'बुध', own: { en: 'Mithun / Kanya', bn: 'মিথুন / কন্যা রাশি', hi: 'मिथुन / कन्या राशि' }, exalt: { en: 'Kanya (Virgo)', bn: 'কন্যা রাশি', hi: 'कन्या राशि' } },
  Guru:    { en: 'Jupiter (Guru)', bn: 'বৃহস্পতি', hi: 'गुरु', own: { en: 'Dhanu / Meen', bn: 'ধনু / মীন রাশি', hi: 'धनु / मीन राशि' }, exalt: { en: 'Kark (Cancer)', bn: 'কর্কট রাশি', hi: 'कर्क राशि' } },
  Shukra:  { en: 'Venus (Shukra)', bn: 'শুক্র', hi: 'शुक्र', own: { en: 'Vrishabh / Tula', bn: 'বৃষ / তুলা রাশি', hi: 'वृषभ / तुला राशि' }, exalt: { en: 'Meen (Pisces)', bn: 'মীন রাশি', hi: 'मीन राशि' } },
  Shani:   { en: 'Saturn (Shani)', bn: 'শনি', hi: 'शनि', own: { en: 'Makar / Kumbh', bn: 'মকর / কুম্ভ রাশি', hi: 'मकर / कुंभ राशि' }, exalt: { en: 'Tula (Libra)', bn: 'তুলা রাশি', hi: 'तुला राशि' } },
  Rahu:    { en: 'Rahu', bn: 'রাহু', hi: 'राहु', own: { en: 'Kumbh (co-lord)', bn: 'কুম্ভ রাশি (সহ-অধিপতি)', hi: 'कुंभ राशि (सह-स्वामी)' }, exalt: { en: 'Vrishabh / Mithun', bn: 'বৃষ / মিথুন রাশি', hi: 'वृषभ / मिथुन राशि' } },
  Ketu:    { en: 'Ketu', bn: 'কেতু', hi: 'केतु', own: { en: 'Vrishchik (co-lord)', bn: 'বৃশ্চিক রাশি (সহ-অধিপতি)', hi: 'वृश्चिक राशि (सह-स्वामी)' }, exalt: { en: 'Vrishchik / Dhanu', bn: 'বৃশ্চিক / ধনু রাশি', hi: 'वृश्चिक / धनु राशि' } },
};
// Fix Mangal own/exalt clean Bengali typo
PLANET_META.Mangal.exalt.bn = 'মকর রাশি';

function buildRashiHouseEntries() {
  const entries = [];
  for (let rIdx = 0; rIdx < RASHI_PROFILES.length; rIdx++) {
    const r = RASHI_PROFILES[rIdx];
    for (let h = 1; h <= 12; h++) {
      const hd = HOUSE_DOMAINS[h];
      const key = `${r.key}_H${h}`;
      const title = `Rashi ${rIdx + 1}: ${r.key} in House ${h}`;
      const dataObj = {
        rashi: r.key,
        house: String(h),
        lord: r.lord.en,
        element: `${r.element.en} · ${r.nature.en}`,
        character: `When ${r.key} occupies the ${hd.en}, this life area expresses ${r.trait.en}. Ruled by ${r.lord.en}, actions in this house reflect ${r.element.en} temperament.`,
        good: `Strong ${r.lord.en} blesses ${hd.en} with constructive ${r.trait.en}, steady progress, and clear opportunities.`,
        moderate: `Balanced ${r.key} energy in House ${h} brings gradual growth when ${r.nature.en} effort stays consistent.`,
        bad: `Affliction to ${r.key} or ${r.lord.en} in House ${h} can trigger ${r.caution.en}, creating friction in ${hd.en}.`,
        i18n: {
          bn: {
            rashi: r.key,
            house: String(h),
            lord: r.lord.bn,
            element: `${r.element.bn} · ${r.nature.bn}`,
            character: `${hd.bn}-এ ${r.key} রাশি থাকলে এই ক্ষেত্রে ${r.trait.bn} প্রকাশ পায়। ${r.lord.bn}-এর অধিপত্যে এই ভাবের আচরণ ${r.element.bn} তত্ত্বের মতো হয়।`,
            good: `${r.lord.bn} বলবান হলে ${hd.bn}-এ ${r.trait.bn} বৃদ্ধি পায় এবং সুন্দর অগ্রগতি আসে।`,
            moderate: `${h}নং ভাবে ${r.key} রাশির মিশ্র প্রভাবে নিয়মিত ${r.nature.bn} প্রচেষ্টায় ধাপে ধাপে ফল পাওয়া যায়।`,
            bad: `${r.lord.bn} বা ${h}নং ভাব পীড়িত হলে ${r.caution.bn} থেকে ${hd.bn}-এ বাধা আসতে পারে।`,
          },
          hi: {
            rashi: r.key,
            house: String(h),
            lord: r.lord.hi,
            element: `${r.element.hi} · ${r.nature.hi}`,
            character: `${hd.hi} में ${r.key} राशि होने पर इस क्षेत्र में ${r.trait.hi} प्रकट होती है। ${r.lord.hi} के स्वामित्व से यह भाव ${r.element.hi} तत्व जैसा व्यवहार करता है।`,
            good: `${r.lord.hi} बली होने पर ${hd.hi} में ${r.trait.hi} से श्रेष्ठ लाभ और प्रगति मिलती है।`,
            moderate: `भाव ${h} में ${r.key} राशि के मिश्रित प्रभाव से निरंतर ${r.nature.hi} प्रयास से धीरे-धीरे सफलता मिलती है।`,
            bad: `${r.lord.hi} या भाव ${h} पीड़ित होने पर ${r.caution.hi} के कारण ${hd.hi} में तनाव आ सकता है।`,
          },
        },
      };
      entries.push(['rashi_house', key, title, dataObj]);
    }
  }
  return entries;
}

function buildPlanetHouseEntries(PLANET_ARCHETYPE, HOUSE_BEHAVIOR) {
  const entries = [];
  const planets = Object.keys(PLANET_META);
  for (const pName of planets) {
    const pm = PLANET_META[pName];
    const pa = (PLANET_ARCHETYPE && PLANET_ARCHETYPE[pName]) || {
      core: { en: pName, bn: pName, hi: pName },
      career: { en: pName, bn: pName, hi: pName },
    };
    const aspOffsets = PLANET_ASPECTS_MAP[pName] || [7];

    for (let h = 1; h <= 12; h++) {
      const hd = HOUSE_DOMAINS[h];
      const hb = (HOUSE_BEHAVIOR && HOUSE_BEHAVIOR[h]) || hd;
      const targetHouses = aspOffsets.map((off) => ((h - 1 + off - 1) % 12) + 1);
      const targetEn = targetHouses.map((th) => `H${th}`).join(', ');
      const targetBn = targetHouses.map((th) => `${th}নং ভাব`).join(', ');
      const targetHi = targetHouses.map((th) => `भाव ${th}`).join(', ');
      const aspLabelEn = aspOffsets.map((a) => `${a}th`).join(', ');

      const key = `${pName}_H${h}`;
      const title = `${pName} in House ${h}`;
      const dataObj = {
        planet: pm.en,
        house: String(h),
        aspects: `${aspLabelEn} aspect -> ${targetEn}`,
        generalResult: `${pm.en} (${pa.core.en}) in ${hd.en} ${hb.en}.`,
        ownSignResult: `In its own sign (${pm.own.en}) or exaltation (${pm.exalt.en}) in House ${h}, ${pm.en} gives strong, protective, and enduring results for ${hd.en}.`,
        aspectResult: `From House ${h}, ${pm.en} casts ${aspLabelEn} Drishti onto ${targetEn}, influencing ${targetHouses.map((th) => HOUSE_DOMAINS[th].en).join('; ')}.`,
        good: `Well-placed ${pm.en} in House ${h} enhances ${pa.core.en} and supports ${pa.career.en}.`,
        moderate: `Average ${pm.en} in House ${h} produces steady results through disciplined effort and balanced expectations.`,
        bad: `Afflicted or debilitated ${pm.en} in House ${h} may cause friction or delays in ${hd.en} and aspected houses (${targetEn}).`,
        i18n: {
          bn: {
            planet: pm.bn,
            house: String(h),
            aspects: `${aspOffsets.map((a) => `${a}ম`).join(', ')} দৃষ্টি -> ${targetBn}`,
            generalResult: `${pm.bn} (${pa.core.bn}) ${hd.bn}-এ অবস্থান করে ${hb.bn}।`,
            ownSignResult: `${h}নং ভাবে ${pm.bn} নিজের ঘরে (${pm.own.bn}) বা তুঙ্গী স্থানে (${pm.exalt.bn}) থাকলে অত্যন্ত শুভ, সুরক্ষিত ও দীর্ঘস্থায়ী সুফল দেয়।`,
            aspectResult: `${h}নং ভাব থেকে ${pm.bn}-এর দৃষ্টি পড়ে ${targetBn}-এর ওপর, যা উক্ত ভাবগুলির ফলাফলে সরাসরি প্রভাব ফেলে।`,
            good: `${h}নং ভাবে শুভ ${pm.bn} থাকলে ${pa.core.bn} শক্তিশালী হয় এবং ${pa.career.bn} ক্ষেত্রে সাফল্য আসে।`,
            moderate: `${h}নং ভাবে মাঝারি ${pm.bn} থাকলে ধৈর্য ও নিয়মিত চেষ্টায় ভারসাম্যপূর্ণ উন্নতি হয়।`,
            bad: `${h}নং ভাবে ${pm.bn} পীড়িত বা নীচস্থ হলে ${hd.bn} এবং দৃষ্ট ভাবগুলোতে (${targetBn}) বাধা বা চাপ আসতে পারে।`,
          },
          hi: {
            planet: pm.hi,
            house: String(h),
            aspects: `${aspOffsets.map((a) => `${a}वीं`).join(', ')} दृष्टि -> ${targetHi}`,
            generalResult: `${pm.hi} (${pa.core.hi}) ${hd.hi} में स्थित होकर ${hb.hi}।`,
            ownSignResult: `भाव ${h} में ${pm.hi} स्वराशि (${pm.own.hi}) या उच्च राशि (${pm.exalt.hi}) में हो तो ${hd.hi} के लिए अत्यंत शुभ, सुरक्षित और स्थायी फल देता है।`,
            aspectResult: `भाव ${h} से ${pm.hi} की दृष्टि ${targetHi} पर पड़ती है, जिससे उन भावों के परिणाम सीधे प्रभावित होते हैं।`,
            good: `भाव ${h} में शुभ ${pm.hi} होने से ${pa.core.hi} मजबूत होता है और ${pa.career.hi} में सफलता मिलती है।`,
            moderate: `भाव ${h} में मध्यम ${pm.hi} होने पर अनुशासन और निरंतर प्रयास से संतुलित प्रगति होती है।`,
            bad: `भाव ${h} में ${pm.hi} पीड़ित या नीच का होने पर ${hd.hi} और दृष्ट भावों (${targetHi}) में विलंब या तनाव आ सकता है।`,
          },
        },
      };
      entries.push(['planet_house', key, title, dataObj]);
    }
  }
  return entries;
}

module.exports = {
  buildRashiHouseEntries,
  buildPlanetHouseEntries,
};
