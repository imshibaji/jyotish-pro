// =====================================================================
//  server/astroKnowledge.js — Personalized Astro-GPT Knowledge Engine
//  Supports Bengali (bn), Hindi (hi), English (en)
//  Covers: 12 Rashis, 9 Planets x 12 Houses (108 matrix), 27x4 Nakshatras,
//  Job vs Business (exact sectors), Loan/Debt (why/when/how),
//  Property & Vehicle, Marriage (when/why-delay/direction/distance/how),
//  Remedies & Follow-up Suggestions.
// =====================================================================

const {
  RASHI_NAMES, RASHI_LORD, HOUSE_THEME, PLANET_REMEDY, TOPICS,
} = require('./constants');
const { NAKSHATRA_DETAILS } = require('./nakshatraData');
const {
  houseFrom, dignityCode, dashaReading, findWindows,
} = require('./functions');

const hOf = (natal, p) => houseFrom(natal.bodies[p].rashiIdx, natal.lagnaIdx);
const lordOfHouse = (natal, h) => RASHI_LORD[(natal.lagnaIdx + h - 1) % 12];
const occupants = (natal, h) => Object.keys(natal.bodies).filter((p) => hOf(natal, p) === h);

// ---------------------------------------------------------------------
// 1. Trilingual Labels (Planets, Rashis, Houses, Directions)
// ---------------------------------------------------------------------
const PLANET_LABEL = {
  Surya:   { en: 'Sun (Surya)',       bn: 'সূর্য (রবি)',    hi: 'सूर्य' },
  Chandra: { en: 'Moon (Chandra)',    bn: 'চন্দ্র (সোম)',   hi: 'चंद्र' },
  Mangal:  { en: 'Mars (Mangal)',     bn: 'মঙ্গল',          hi: 'मंगल' },
  Budha:   { en: 'Mercury (Budha)',   bn: 'বুধ',            hi: 'बुध' },
  Guru:    { en: 'Jupiter (Guru)',    bn: 'বৃহস্পতি',       hi: 'गुरु (बृहस्पति)' },
  Shukra:  { en: 'Venus (Shukra)',    bn: 'শুক্র',          hi: 'शुक्र' },
  Shani:   { en: 'Saturn (Shani)',    bn: 'শনি',            hi: 'शनि' },
  Rahu:    { en: 'Rahu',              bn: 'রাহু',           hi: 'राहु' },
  Ketu:    { en: 'Ketu',              bn: 'কেতু',           hi: 'केतु' },
};

const RASHI_LABEL = {
  Mesh:      { en: 'Aries (Mesh)',         bn: 'মেষ',     hi: 'मेष' },
  Vrish:     { en: 'Taurus (Vrish)',       bn: 'বৃষ',     hi: 'वृषभ' },
  Mithun:    { en: 'Gemini (Mithun)',      bn: 'মিথুন',   hi: 'मिथुन' },
  Kark:      { en: 'Cancer (Kark)',        bn: 'কর্কট',   hi: 'कर्क' },
  Simh:     { en: 'Leo (Simha)',          bn: 'সিংহ',    hi: 'सिंह' },
  Kanya:     { en: 'Virgo (Kanya)',        bn: 'কন্যা',   hi: 'कन्या' },
  Tula:      { en: 'Libra (Tula)',         bn: 'তুলা',    hi: 'तुला' },
  Vrishchik: { en: 'Scorpio (Vrishchik)',  bn: 'বৃশ্চিক', hi: 'वृश्चिक' },
  Dhanu:     { en: 'Sagittarius (Dhanu)',  bn: 'ধনু',     hi: 'धनु' },
  Makar:     { en: 'Capricorn (Makar)',    bn: 'মকর',     hi: 'मकर' },
  Kumbh:     { en: 'Aquarius (Kumbh)',     bn: 'কুম্ভ',    hi: 'कुंभ' },
  Meen:      { en: 'Pisces (Meen)',        bn: 'মীন',     hi: 'मीन' },
};

const HOUSE_LABEL = {
  1:  { en: '1st House (Self & Personality)',     bn: '১ম ভাব (লগ্ন ও ব্যক্তিত্ব)',     hi: 'प्रथम भाव (लग्न व व्यक्तित्व)' },
  2:  { en: '2nd House (Wealth & Family)',        bn: '২য় ভাব (ধন, বাণী ও পরিবার)',    hi: 'द्वितीय भाव (धन, वाणी व परिवार)' },
  3:  { en: '3rd House (Courage & Siblings)',     bn: '৩য় ভাব (পরাক্রম ও ভ্রাতা)',     hi: 'तृतीय भाव (पराक्रम व भाई-बहन)' },
  4:  { en: '4th House (Home, Mother & Vehicle)', bn: '৪র্থ ভাব (গৃহ, মাতা ও যানবাহন)',  hi: 'चतुर्थ भाव (घर, माता व वाहन)' },
  5:  { en: '5th House (Intellect, Love & Child)',bn: '৫ম ভাব (বুদ্ধি, প্রেম ও সন্তান)', hi: 'पंचम भाव (बुद्धि, प्रेम व संतान)' },
  6:  { en: '6th House (Job, Debt & Health)',     bn: '৬ষ্ঠ ভাব (চাকরি, ঋণ ও রোগ)',    hi: 'षष्ठ भाव (नौकरी, ऋण व रोग)' },
  7:  { en: '7th House (Marriage & Business)',    bn: '৭ম ভাব (বিবাহ ও ব্যবসা)',        hi: 'सप्तम भाव (विवाह व व्यापार)' },
  8:  { en: '8th House (Sudden Events & Longevity)',bn:'৮ম ভাব (হঠাৎ পরিবর্তন ও গুপ্ত)', hi: 'अष्टम भाव (अचानक बदलाव व गुप्त)' },
  9:  { en: '9th House (Luck, Father & Travel)',  bn: '৯ম ভাব (ভাগ্য, পিতা ও বিদেশ)',   hi: 'नवम भाव (भाग्य, पिता व विदेश)' },
  10: { en: '10th House (Career & Status)',       bn: '১০ম ভাব (কর্ম, পদ ও সম্মান)',    hi: 'दशम भाव (कर्म, पद व प्रतिष्ठा)' },
  11: { en: '11th House (Income & Fulfillment)',  bn: '১১শ ভাব (আয়, লাভ ও ইচ্ছাপূরণ)', hi: 'एकादश भाव (आय, लाभ व इच्छापूर्ति)' },
  12: { en: '12th House (Expenses & Foreign)',    bn: '১২শ ভাব (ব্যয়, বিদেশ ও মোক্ষ)', hi: 'द्वादश भाव (व्यय, विदेश व मोक्ष)' },
};

// ---------------------------------------------------------------------
// 2. 12 Rashis Detailed Profiles (Direction, Distance, Modality, Sectors)
// ---------------------------------------------------------------------
const RASHI_META = [
  // 0 Mesh
  {
    dir: { en: 'East', bn: 'পূর্ব দিক', hi: 'पूर्व दिशा' },
    modality: 'movable',
    dist: { en: 'Distant city or away from birthplace', bn: 'দূরের শহর বা জন্মস্থান থেকে দূরে', hi: 'दूर के शहर या जन्मस्थान से दूर' },
    spouse: { en: 'energetic, independent, courageous, and straightforward', bn: 'উদ্যমী, স্বাধীনচেতা, সাহসী ও স্পষ্টভাষী', hi: 'ऊर्जावान, स्वतंत्र, साहसी और स्पष्टवादी' },
    biz: { en: 'Engineering, Real Estate, Hardware, Gym/Sports, Security', bn: 'ইঞ্জিনিয়ারিং, রিয়েল এস্টেট, হার্ডওয়্যার, জিম/স্পোর্টস, সিকিউরিটি', hi: 'इंजीनियरिंग, रियल एस्टेट, हार्डवेयर, खेल/फिटनेस, सुरक्षा' },
  },
  // 1 Vrish
  {
    dir: { en: 'South', bn: 'দক্ষিণ দিক', hi: 'दक्षिण दिशा' },
    modality: 'fixed',
    dist: { en: 'Nearby / same district or familiar town', bn: 'কাছাকাছি / নিজ জেলা বা পরিচিত শহর', hi: 'पास ही / अपने जिले या परिचित शहर में' },
    spouse: { en: 'practical, calm, family-oriented, and fond of comfort', bn: 'বাস্তববাদী, শান্ত, পরিবার-প্রেমী ও শৌখিন', hi: 'व्यावहारिक, शांत, परिवार-प्रेमी और सुख-सुविधा प्रिय' },
    biz: { en: 'Banking, Jewellery, Food/Restaurant, Garments, Agriculture', bn: 'ব্যাংকিং, জুয়েলারি, খাদ্য/রেস্তোরাঁ, বস্ত্র, কৃষি ও ডেইরি', hi: 'बैंकिंग, आभूषण, खाद्य/रेस्तरां, वस्त्र, कृषि' },
  },
  // 2 Mithun
  {
    dir: { en: 'West', bn: 'পশ্চিম দিক', hi: 'पश्चिम दिशा' },
    modality: 'dual',
    dist: { en: 'Moderate distance / neighboring district', bn: 'মাঝারি দূরত্ব / পার্শ্ববর্তী জেলা বা শহর', hi: 'मध्यम दूरी / पड़ोसी जिले या शहर में' },
    spouse: { en: 'intelligent, communicative, witty, and adaptable', bn: 'বুদ্ধিমান, মিষ্টভাষী, চতুর ও পরিবর্তনশীল', hi: 'बुद्धिमान, वाक्पटु, हाजिरजवाब और मिलनसार' },
    biz: { en: 'IT/Software, Media, Digital Marketing, Trading, Publishing, Telecom', bn: 'আইটি/সফটওয়্যার, মিডিয়া, ডিজিটাল মার্কেটিং, ট্রেডিং, প্রকাশনা', hi: 'आईटी/सॉफ्टवेयर, मीडिया, डिजिटल मार्केटिंग, ट्रेडिंग, प्रकाशन' },
  },
  // 3 Kark
  {
    dir: { en: 'North', bn: 'উত্তর দিক', hi: 'उत्तर दिशा' },
    modality: 'movable',
    dist: { en: 'Away from home / coastal or different region', bn: 'জন্মস্থান থেকে দূরে বা ভিন্ন অঞ্চলে', hi: 'घर से दूर या किसी अन्य क्षेत्र में' },
    spouse: { en: 'caring, emotional, protective, and devoted to home', bn: 'যত্নশীল, আবেগপ্রবণ, মায়াবী ও সংসারী', hi: 'स्नेही, भावुक, देखभाल करने वाला और परिवारनिष्ठ' },
    biz: { en: 'Hospitality, Dairy/Beverages, Healthcare, Nursing, Marine/Travel', bn: 'হসপিটালিটি, পানীয়/ডেইরি, হেলথকেয়ার, নার্সিং, ট্রাভেল', hi: 'हॉस्पिटैलिटी, डेयरी/पेय, हेल्थकेयर, नर्सिंग, ट्रैवल' },
  },
  // 4 Simha
  {
    dir: { en: 'East', bn: 'পূর্ব দিক', hi: 'पूर्व दिशा' },
    modality: 'fixed',
    dist: { en: 'Nearby or reputed/established family nearby', bn: 'কাছাকাছি বা নিজ শহরের প্রতিষ্ঠিত পরিবার', hi: 'पास ही या अपने शहर के प्रतिष्ठित परिवार में' },
    spouse: { en: 'confident, dignified, ambitious, and warm-hearted', bn: 'আত্মবিশ্বাসী, মর্যাদাবান, উচ্চাকাঙ্ক্ষী ও উদার', hi: 'आत्मविश्वासी, स्वाभिमानी, महत्वाकांक्षी और उदार' },
    biz: { en: 'Management, Govt Contracting, Gold/Pharma, Leadership Consulting', bn: 'ম্যানেজমেন্ট, সরকারি ঠিকাদারি, সোনা/ফার্মা, কনসাল্টিং', hi: 'मैनेजमेंट, सरकारी ठेकेदारी, सोना/फार्मा, कंसल्टिंग' },
  },
  // 5 Kanya
  {
    dir: { en: 'South', bn: 'দক্ষিণ দিক', hi: 'दक्षिण दिशा' },
    modality: 'dual',
    dist: { en: 'Moderate distance / connected via work or relatives', bn: 'মাঝারি দূরত্ব / কর্মক্ষেত্র বা আত্মীয় সূত্রে', hi: 'मध्यम दूरी / कार्यक्षेत्र या रिश्तेदारी से जुड़ाव' },
    spouse: { en: 'analytical, detail-oriented, helpful, and organized', bn: 'বিশ্লেষণধর্মী, পরিপাটি, কর্মঠ ও বুদ্ধিমতী/বুদ্ধিমান', hi: 'विश्लेषणात्मक, व्यवस्थित, मेहनती और समझदार' },
    biz: { en: 'Accounting, CA/Tax, Pharmacy, Data Analytics, E-commerce, Editing', bn: 'অ্যাকাউন্টিং, ট্যাক্স/সিএ, ফার্মেসি, ডেটা অ্যানালিটিক্স, ই-কমার্স', hi: 'अकाउंटिंग, टैक्स/सीए, फार्मेसी, डेटा एनालिटिक्स, ई-कॉमर्स' },
  },
  // 6 Tula
  {
    dir: { en: 'West', bn: 'পশ্চিম দিক', hi: 'पश्चिम दिशा' },
    modality: 'movable',
    dist: { en: 'Distant city or metro hub', bn: 'দূরের শহর বা বড় মেট্রো শহর', hi: 'दूर के शहर या बड़े महानगर में' },
    spouse: { en: 'charming, balanced, diplomatic, and socially graceful', bn: 'আকর্ষণীয়, ভারসাম্যপূর্ণ, কূটনৈতিক ও রুচিশীল', hi: 'आकर्षक, संतुलित, कूटनीतिक और कलाप्रिय' },
    biz: { en: 'Fashion, Boutique, Interior Design, Law, Event Management, Luxury Retail', bn: 'ফ্যাশন, বুটিক, ইন্টেরিয়র ডিজাইন, আইন, ইভেন্ট ম্যানেজমেন্ট, লাক্সারি রিটেইল', hi: 'फैशन, बुटीक, इंटीरियर डिजाइन, कानून, इवेंट मैनेजमेंट' },
  },
  // 7 Vrishchik
  {
    dir: { en: 'North', bn: 'উত্তর দিক', hi: 'उत्तर दिशा' },
    modality: 'fixed',
    dist: { en: 'Same region or sudden/unexpected connection', bn: 'একই অঞ্চল বা অপ্রত্যাশিত/হঠাৎ সূত্রে', hi: 'एक ही क्षेत्र या अचानक बने संबंध से' },
    spouse: { en: 'intense, loyal, perceptive, and strong-willed', bn: 'গভীর ব্যক্তিত্বসম্পন্ন, একনিষ্ঠ, দূরদর্শী ও দৃঢ়চেতা', hi: 'गंभीर, वफादार, दूरदर्शी और दृढ़निश्चयी' },
    biz: { en: 'Research, Diagnostics, Chemical/Pharma, Insurance, Cyber Security, Occult', bn: 'রিসার্চ, ডায়াগনস্টিক, কেমিক্যাল/ফার্মা, ইন্স্যুরেন্স, সাইবার সিকিউরিটি', hi: 'रिसर्च, डायग्नोस्टिक, केमिकल/फार्मा, बीमा, साइबर सुरक्षा' },
  },
  // 8 Dhanu
  {
    dir: { en: 'East', bn: 'পূর্ব দিক', hi: 'पूर्व दिशा' },
    modality: 'dual',
    dist: { en: 'Moderate to far / educated or spiritual background', bn: 'মাঝারি থেকে দূরবর্তী / শিক্ষিত ও ঐতিহ্যবাহী পরিবার', hi: 'मध्यम से दूर / शिक्षित या पारंपरिक परिवार' },
    spouse: { en: 'honest, optimistic, philosophical, and principled', bn: 'সৎ, আশাবাদী, জ্ঞানপিপাসু ও নীতিবান', hi: 'ईमानदार, आशावादी, ज्ञानप्रिय और सिद्धांतवादी' },
    biz: { en: 'Education, EdTech, Coaching, Legal Advisory, Travel, Publishing', bn: 'শিক্ষা, এডটেক, কোচিং, আইনি পরামর্শ, ট্রাভেল, প্রকাশনা', hi: 'शिक्षा, एडटेक, कोचिंग, कानूनी सलाह, ट्रैवल, प्रकाशन' },
  },
  // 9 Makar
  {
    dir: { en: 'South', bn: 'দক্ষিণ দিক', hi: 'दक्षिण दिशा' },
    modality: 'movable',
    dist: { en: 'Distant city / career-connected relocation', bn: 'দূরের শহর / কর্মক্ষেত্র বা পেশাগত কারণে দূরে', hi: 'दूर के शहर / करियर के कारण स्थान परिवर्तन' },
    spouse: { en: 'mature, disciplined, hardworking, and reliable', bn: 'পরিণত, শৃঙ্খলাপরায়ণ, পরিশ্রমী ও নির্ভরযোগ্য', hi: 'परिपक्व, अनुशासित, मेहनती और भरोसेमंद' },
    biz: { en: 'Manufacturing, Construction, Iron/Steel, Logistics, Mining, Corporate Admin', bn: 'ম্যানুফ্যাকচারিং, কনস্ট্রাকশন, লোহা/স্টিল, লজিস্টিকস, কর্পোরেট', hi: 'मैन्युफैक्चरिंग, कंस्ट्रक्शन, लोहा/स्टील, लॉजिस्टिक्स, कॉर्पोरेट' },
  },
  // 10 Kumbh
  {
    dir: { en: 'West', bn: 'পশ্চিম দিক', hi: 'पश्चिम दिशा' },
    modality: 'fixed',
    dist: { en: 'Own metro/region or unconventional/online network', bn: 'নিজ অঞ্চল বা আধুনিক/অনলাইন নেটওয়ার্কের মাধ্যমে', hi: 'अपने क्षेत्र या आधुनिक/ऑनलाइन नेटवर्क से' },
    spouse: { en: 'independent, progressive, humanitarian, and thoughtful', bn: 'স্বাধীনচেতা, প্রগতিশীল, মানবিক ও চিন্তাশীল', hi: 'स्वतंत्र, प्रगतिशील, मानवतावादी और विचारशील' },
    biz: { en: 'AI/Tech Startup, Renewable Energy, Networking, NGO, Research Lab', bn: 'এআই/টেক স্টার্টআপ, রিনিউয়েবল এনার্জি, নেটওয়ার্কিং, এনজিও', hi: 'एआई/टेक स्टार्टअप, रिन्यूएबल एनर्जी, नेटवर्किंग, एनजीओ' },
  },
  // 11 Meen
  {
    dir: { en: 'North', bn: 'উত্তর দিক', hi: 'उत्तर दिशा' },
    modality: 'dual',
    dist: { en: 'Moderate to far / possibly coastal or foreign link', bn: 'মাঝারি থেকে দূরে বা বিদেশ-সংযুক্ত পরিবার', hi: 'मध्यम से दूर या विदेश-संबंधित परिवार' },
    spouse: { en: 'gentle, compassionate, creative, and spiritually inclined', bn: 'নম্র, সহানুভূতিশীল, সৃজনশীল ও আধ্যাত্মিক', hi: 'सौम्य, दयालु, रचनात्मक और आध्यात्मिक' },
    biz: { en: 'Import-Export, Healing/Wellness, Marine, Film/Art, Foreign Trade', bn: 'ইমপোর্ট-এক্সপোর্ট, হিলিং/ওয়েলনেস, সামুদ্রিক বাণিজ্য, আর্ট, বৈদেশিক ব্যবসা', hi: 'इम्पोर्ट-एक्सपोर्ट, हीलिंग/वेलनेस, समुद्री व्यापार, कला, विदेशी व्यापार' },
  },
];

// ---------------------------------------------------------------------
// 3. 9 Planets x 12 Houses (108 Matrix) Behavioral Engine
// ---------------------------------------------------------------------
const PLANET_ARCHETYPE = {
  Surya: {
    core: { en: 'authority, ego, father & vitality', bn: 'আত্মবিশ্বাস, ক্ষমতা, পিতা ও তেজ', hi: 'आत्मविश्वास, अधिकार, पिता और तेज' },
    career: { en: 'Govt/Admin, Leadership, Pharma, Politics', bn: 'সরকারি/প্রশাসন, লিডারশিপ, ফার্মা, ম্যানেজমেন্ট', hi: 'सरकारी/प्रशासन, लीडरशिप, फार्मा, प्रबंधन' },
  },
  Chandra: {
    core: { en: 'mind, emotions, mother & public connection', bn: 'মন, আবেগ, মাতা ও জনসংযোগ', hi: 'मन, भावनाएं, माता और जनसंपर्क' },
    career: { en: 'Hospitality, Healthcare, Dairy/Food, HR/Counseling', bn: 'হসপিটালিটি, হেলথকেয়ার, খাদ্য/পানীয়, কাউন্সেলিং', hi: 'हॉस्पिटैलिटी, हेल्थकेयर, खाद्य/पेय, काउंसलिंग' },
  },
  Mangal: {
    core: { en: 'energy, courage, property & execution', bn: 'সাহস, উদ্যম, ভূমি-সম্পত্তি ও দ্রুত সিদ্ধান্ত', hi: 'साहस, ऊर्जा, भूमि-संपत्ति और निर्णय क्षमता' },
    career: { en: 'Real Estate, Engineering, Defense, Sports, Hardware', bn: 'রিয়েল এস্টেট, ইঞ্জিনিয়ারিং, ডিফেন্স, স্পোর্টস, হার্ডওয়্যার', hi: 'रियल एस्टेट, इंजीनियरिंग, डिफेंस, स्पोर्ट्स, हार्डवेयर' },
  },
  Budha: {
    core: { en: 'intellect, trade, speech & calculation', bn: 'বুদ্ধি, ব্যবসা, বাগ্মিতা ও হিসাবনিকাশ', hi: 'बुद्धि, व्यापार, वाणी और गणित' },
    career: { en: 'IT/Software, Trading, CA/Finance, Digital Media, Education', bn: 'আইটি/সফটওয়্যার, ট্রেডিং, সিএ/অ্যাকাউন্টস, ডিজিটাল মিডিয়া', hi: 'आईटी/सॉफ्टवेयर, ट्रेडिंग, सीए/वित्त, डिजिटल मीडिया' },
  },
  Guru: {
    core: { en: 'wisdom, fortune, wealth & dharma', bn: 'জ্ঞান, ভাগ্য, সমৃদ্ধি ও ধর্ম', hi: 'ज्ञान, भाग्य, समृद्धि और धर्म' },
    career: { en: 'Teaching, Banking/Finance, Law, Advisory, Management', bn: 'শিক্ষা, ব্যাংকিং/ফিন্যান্স, আইন, পরামর্শদাতা', hi: 'शिक्षा, बैंकिंग/वित्त, कानून, सलाहकार' },
  },
  Shukra: {
    core: { en: 'luxury, relationships, art & vehicle', bn: 'সুখ, প্রেম-বিবাহ, কলা ও যানবাহন', hi: 'सुख, प्रेम-विवाह, कला और वाहन' },
    career: { en: 'Fashion, Design, Beauty, Media, Luxury Retail, Automobiles', bn: 'ফ্যাশন, ডিজাইন, বিউটি, মিডিয়া, অটোমোবাইল, লাক্সারি ব্যবসা', hi: 'फैशन, डिजाइन, ब्यूटी, मीडिया, ऑटोमोबाइल' },
  },
  Shani: {
    core: { en: 'discipline, hard work, delay & longevity', bn: 'শৃঙ্খলা, কঠোর পরিশ্রম, ধীরগতি ও স্থায়িত্ব', hi: 'अनुशासन, कठिन परिश्रम, धैर्य और स्थायित्व' },
    career: { en: 'Manufacturing, Law, Construction, Logistics, Corporate Service', bn: 'ম্যানুফ্যাকচারিং, আইন, কনস্ট্রাকশন, লজিস্টিকস, দীর্ঘমেয়াদী চাকরি', hi: 'मैन्युफैक्चरिंग, कानून, कंस्ट्रक्शन, लॉजिस्टिक्स, कॉर्पोरेट सेवा' },
  },
  Rahu: {
    core: { en: 'ambition, foreign/tech, sudden rise & unconventionality', bn: 'উচ্চাকাঙ্ক্ষা, বিদেশ/টেকনোলজি ও হঠাৎ পরিবর্তন', hi: 'महत्वाकांक्षा, विदेश/टेक्नोलॉजी और अचानक बदलाव' },
    career: { en: 'AI/Tech, Digital/Online, Foreign Trade, Aviation, Politics', bn: 'এআই/টেক, অনলাইন ব্যবসা, বিদেশি বাণিজ্য, এভিয়েশন', hi: 'एआई/टेक, ऑनलाइन व्यापार, विदेशी व्यापार, एविएशन' },
  },
  Ketu: {
    core: { en: 'detachment, research, spirituality & deep insight', bn: 'বৈরাগ্য, গবেষণা, আধ্যাত্মিকতা ও সূক্ষ্ম দৃষ্টি', hi: 'वैराग्य, शोध, आध्यात्मिकता और गहन दृष्टि' },
    career: { en: 'Research, Coding/Algorithms, Medical/Healing, Astrology/Occult', bn: 'গবেষণা, কোডিং, চিকিৎসা/হিলিং, জ্যোতিষ ও সূক্ষ্ম বিদ্যা', hi: 'रिसर्च, कोडिंग, चिकित्सा/हीलिंग, ज्योतिष' },
  },
};

const HOUSE_BEHAVIOR = {
  1:  { en: 'shapes personality, self-drive & physical vitality directly', bn: 'ব্যক্তিত্ব, আত্মবিশ্বাস ও শরীর-স্বাস্থ্যের ওপর সরাসরি প্রভাব ফেলে', hi: 'व्यक्तित्व, आत्मबल और स्वास्थ्य पर सीधा प्रभाव डालता है' },
  2:  { en: 'governs accumulated wealth, speech & family harmony', bn: 'সঞ্চিত ধন, কথাবার্তা ও পারিবারিক শান্তিকে নিয়ন্ত্রণ করে', hi: 'संचित धन, वाणी और पारिवारिक सुख को नियंत्रित करता है' },
  3:  { en: 'drives courage, marketing, communication & self-effort', bn: 'সাহস, যোগাযোগ, মার্কেটিং ও নিজ প্রচেষ্টায় সাফল্য নির্ধারণ করে', hi: 'साहस, संचार, मार्केटिंग और स्व-प्रयास से सफलता तय करता है' },
  4:  { en: 'influences home, land, vehicles, mother & inner peace', bn: 'বাড়ি, জমি, গাড়ি, মায়ের স্বাস্থ্য ও মানসিক শান্তির ফল দেয়', hi: 'घर, जमीन, वाहन, माता और मानसिक शांति का फल देता है' },
  5:  { en: 'activates intelligence, speculation, romance & children', bn: 'বুদ্ধিমত্তা, সৃজনশীলতা, প্রেম, শেয়ার/বিনিয়োগ ও সন্তান যোগ জাগায়', hi: 'बुद्धि, रचनात्मकता, प्रेम, निवेश और संतान योग को सक्रिय करता है' },
  6:  { en: 'impacts daily service, loans/debts, competition & health', bn: 'চাকরি, ঋণ/লোন, প্রতিযোগিতা ও রোগ-শত্রু মোকাবিলায় ভূমিকা রাখে', hi: 'नौकरी, ऋण/कर्ज, प्रतिस्पर्धा और रोग-शत्रु पर प्रभाव डालता है' },
  7:  { en: 'governs marriage, spouse, business partnerships & public dealing', bn: 'বিবাহ, জীবনসঙ্গী, অংশীদারি ব্যবসা ও ক্লায়েন্ট ডিলিং নিয়ন্ত্রণ করে', hi: 'विवाह, जीवनसाथी, व्यापार साझेदारी और जनसंपर्क को संभालता है' },
  8:  { en: 'brings sudden transformations, hidden debts, research & inheritance', bn: 'হঠাৎ পরিবর্তন, গুপ্ত ধন/ঋণ, গবেষণা ও জীবনসংগ্রামের পরীক্ষা নেয়', hi: 'अचानक बदलाव, गुप्त धन/कर्ज, शोध और उतार-चढ़ाव लाता है' },
  9:  { en: 'blesses luck, higher learning, dharma, father & long travel', bn: 'ভাগ্যোদয়, উচ্চশিক্ষা, পিতার আশীর্বাদ ও দূরযাত্রা/বিদেশ যোগ আনে', hi: 'भाग्योदय, उच्च शिक्षा, पिता और लंबी/विदेश यात्रा का कारक बनता है' },
  10: { en: 'shapes career peak, social status, karma & profession', bn: 'কর্মজীবন, পদোন্নতি, সামাজিক সম্মান ও পেশাগত সাফল্য নির্ধারণ করে', hi: 'करियर, पदोन्नति, सामाजिक सम्मान और व्यावसायिक सफलता तय करता है' },
  11: { en: 'multiplies income, gains, network & fulfillment of desires', bn: 'আয় বৃদ্ধি, লাভ, নেটওয়ার্ক ও দীর্ঘদিনের ইচ্ছাপূরণে সহায়তা করে', hi: 'आय वृद्धि, लाभ, नेटवर्क और इच्छापूर्ति में सहायक होता है' },
  12: { en: 'triggers expenses, foreign settlement, isolation & spiritual growth', bn: 'ব্যয়, বিদেশ বাস, একাকীত্ব ও আধ্যাত্মিক উন্নতির দিকে চালিত করে', hi: 'व्यय, विदेश निवास, एकांत और आध्यात्मिक विकास की ओर ले जाता है' },
};

function getPlanetInHouseInfo(planet, house, dignity, lang = 'bn') {
  const p = PLANET_ARCHETYPE[planet] || PLANET_ARCHETYPE.Surya;
  const h = HOUSE_BEHAVIOR[house] || HOUSE_BEHAVIOR[1];
  const pLbl = (PLANET_LABEL[planet] && PLANET_LABEL[planet][lang]) || planet;
  const hLbl = (HOUSE_LABEL[house] && HOUSE_LABEL[house][lang]) || `${house}th House`;

  const isDusthana = [6, 8, 12].includes(house);
  const isKendraTrikona = [1, 4, 5, 7, 9, 10, 11].includes(house);
  const isBenefic = ['Guru', 'Shukra', 'Budha', 'Chandra'].includes(planet);

  let tone = '';
  if (lang === 'bn') {
    if (dignity === 'exalted' || dignity === 'own' || (isKendraTrikona && isBenefic)) {
      tone = 'এটি শুভ ও শক্তিশালী অবস্থানে আছে—ফল দ্রুত ও ইতিবাচক হতে পারে।';
    } else if (dignity === 'debilitated' || isDusthana) {
      tone = 'এটি সংবেদনশীল বা পরীক্ষার অবস্থানে আছে—ধৈর্য, সঠিক পরিকল্পনা ও প্রতিকার প্রয়োজন।';
    } else {
      tone = 'এটি মিশ্র কিন্তু প্রচেষ্টায় ফলদায়ী অবস্থানে আছে।';
    }
    return {
      title: `${pLbl} — ${hLbl}`,
      summary: `${pLbl} (${p.core.bn}) ${hLbl}-এ অবস্থান করে ${h.bn}। ${tone}`,
      careerNote: `পেশাগত ক্ষেত্র: ${p.career.bn}`,
      remedy: PLANET_REMEDY[planet],
    };
  }
  if (lang === 'hi') {
    if (dignity === 'exalted' || dignity === 'own' || (isKendraTrikona && isBenefic)) {
      tone = 'यह शुभ और मजबूत स्थिति में है—परिणाम सकारात्मक और सहयोगी रहेंगे।';
    } else if (dignity === 'debilitated' || isDusthana) {
      tone = 'यह संवेदनशील या परीक्षा की स्थिति में है—धैर्य, सही योजना और उपाय आवश्यक हैं।';
    } else {
      tone = 'यह मिश्रित लेकिन निरंतर प्रयास से अच्छा फल देने वाली स्थिति है।';
    }
    return {
      title: `${pLbl} — ${hLbl}`,
      summary: `${pLbl} (${p.core.hi}) ${hLbl} में स्थित होकर ${h.hi}। ${tone}`,
      careerNote: `करियर क्षेत्र: ${p.career.hi}`,
      remedy: PLANET_REMEDY[planet],
    };
  }
  if (dignity === 'exalted' || dignity === 'own' || (isKendraTrikona && isBenefic)) {
    tone = 'Placed strongly and supportively—yields constructive results.';
  } else if (dignity === 'debilitated' || isDusthana) {
    tone = 'Placed in a sensitive or testing position—requires patience, planning, and remedies.';
  } else {
    tone = 'Mixed placement that rewards steady, disciplined effort.';
  }
  return {
    title: `${pLbl} in ${hLbl}`,
    summary: `${pLbl} (${p.core.en}) placed in ${hLbl} ${h.en}. ${tone}`,
    careerNote: `Career domains: ${p.career.en}`,
    remedy: PLANET_REMEDY[planet],
  };
}

// ---------------------------------------------------------------------
// 4. Language & Intent Detection (BN / HI / EN)
// ---------------------------------------------------------------------
function detectLang(question, fallback = 'bn') {
  const q = String(question || '');
  if (/[\u0980-\u09FF]/.test(q)) return 'bn';
  if (/[\u0900-\u097F]/.test(q)) return 'hi';
  if (/[a-zA-Z]{3,}/.test(q)) return 'en';
  return ['bn', 'hi', 'en'].includes(fallback) ? fallback : 'bn';
}

function detectQuestionIntents(question) {
  const q = String(question || '').toLowerCase();
  const intents = [];

  const has = (arr) => arr.some((k) => q.includes(k));

  if (has(['loan', 'debt', 'emi', 'karz', 'udhar', 'লোন', 'ঋণ', 'ধার', 'কর্জ', 'দেনা', 'कर्ज', 'ऋण', 'लोन', 'उधार'])) {
    intents.push('loan');
  }
  if (has(['house', 'home', 'property', 'land', 'flat', 'car', 'vehicle', 'bike', 'বাড়ি', 'জমি', 'ফ্ল্যাট', 'গাড়ি', 'সম্পত্তি', 'ঘর', 'घर', 'मकान', 'जमीन', 'वाहन', 'गाड़ी', 'संपत्ति'])) {
    intents.push('property');
  }
  if (has(['marriage', 'marry', 'spouse', 'wife', 'husband', 'wedding', 'love', 'arrange', 'direction', 'distance', 'বিয়ে', 'বিবাহ', 'স্বামী', 'স্ত্রী', 'দাম্পত্য', 'প্রেম', 'কোথায়', 'দূরে', 'शादी', 'विवाह', 'पति', 'पत्नी', 'प्रेम', 'कब होगी', 'कहाँ'])) {
    intents.push('marriage');
  }
  if (has(['job', 'business', 'career', 'work', 'profession', 'govt', 'startup', 'venture', 'market', 'চাকরি', 'চাকরী', 'ব্যবসা', 'বাবসা', 'ব্যাবসা', 'উদ্যোগ', 'কাজ', 'পেশা', 'কেরিয়ার', 'ক্যারিয়ার', 'সরকারি', 'মার্কেট', 'শুরু', 'नौकरी', 'व्यापार', 'बिजनेस', 'धंधा', 'करियर', 'काम', 'सरकारी', 'शुरू'])) {
    intents.push('career');
  }
  if (has(['foreign', 'abroad', 'visa', 'travel', 'settle', 'বিদেশ', 'ভিসা', 'विदेश', 'वीजा'])) {
    intents.push('foreign');
  }
  if (has(['health', 'sick', 'disease', 'illness', 'স্বাস্থ্য', 'রোগ', 'অসুখ', 'স্বাস্থ', 'स्वास्थ्य', 'बीमारी', 'रोग'])) {
    intents.push('health');
  }
  if (has(['child', 'baby', 'son', 'daughter', 'সন্তান', 'ছেলে', 'মেয়ে', 'সংতান', 'संतान', 'बच्चा', 'पुत्र'])) {
    intents.push('children');
  }
  if (has(['study', 'education', 'exam', 'degree', 'পড়াশোনা', 'শিক্ষা', 'পরীক্ষা', 'पढ़ाई', 'शिक्षा', 'परीक्षा'])) {
    intents.push('education');
  }
  if (has(['dasha', 'mahadasha', 'antardasha', 'transit', 'gochar', 'remedy', 'দশা', 'মহাদশা', 'গোচর', 'প্রতিকার', 'दशा', 'महादशा', 'गोचर', 'उपाय'])) {
    intents.push('dasha');
  }

  return intents;
}

// Helper for localized lists & headers
function lblPlanet(p, lang) { return (PLANET_LABEL[p] && PLANET_LABEL[p][lang]) || p; }
function lblRashi(idx, lang) {
  const name = RASHI_NAMES[idx];
  return (RASHI_LABEL[name] && RASHI_LABEL[name][lang]) || name;
}

function formatWin(w) {
  return w ? `${w.from} – ${w.to}${w.label ? ` (${w.label})` : ''}` : '';
}

// ---------------------------------------------------------------------
// 5. Deep Domain Analyzers (Career, Loan, Property, Marriage)
// ---------------------------------------------------------------------
function analyzeJobVsBusiness(natal, timeline, nowMs, lang) {
  const l6 = lordOfHouse(natal, 6);
  const l7 = lordOfHouse(natal, 7);
  const l10 = lordOfHouse(natal, 10);
  const l11 = lordOfHouse(natal, 11);
  const h6 = hOf(natal, l6), h7 = hOf(natal, l7), h10 = hOf(natal, l10), h11 = hOf(natal, l11);

  let jobScore = 0, bizScore = 0, govtScore = 0;
  if ([1, 2, 6, 10, 11].includes(h6)) jobScore += 2;
  if (occupants(natal, 6).length) jobScore += 1;
  if ([1, 4, 7, 10, 11].includes(hOf(natal, 'Shani'))) jobScore += 1;
  if ([1, 5, 9, 10, 11].includes(hOf(natal, 'Surya'))) govtScore += 2;
  if ([1, 5, 9, 10].includes(hOf(natal, 'Guru'))) govtScore += 1;

  if ([1, 2, 5, 7, 9, 10, 11].includes(h7)) bizScore += 2;
  if (occupants(natal, 7).length) bizScore += 1;
  if ([1, 2, 5, 7, 10, 11].includes(hOf(natal, 'Budha'))) bizScore += 2;
  if ([3, 6, 10, 11].includes(hOf(natal, 'Rahu'))) bizScore += 1;

  // Determine best sectors from 10th lord, 10th occupants, 7th lord, and strongest career planet
  const sectorPlanets = [...new Set([l10, ...occupants(natal, 10), l7, 'Budha', l11])].slice(0, 3);
  const bizSectors = sectorPlanets.map((p) => PLANET_ARCHETYPE[p]?.career[lang]).filter(Boolean);
  const rashi10 = (natal.lagnaIdx + 9) % 12;
  const rashiSector = RASHI_META[rashi10].biz[lang];

  const wins = findWindows(TOPICS.career, natal, timeline, natal.birthMs || nowMs, nowMs, null);
  const topWin = (wins.future || []).slice(0, 3).map(formatWin);

  const budhaH = hOf(natal, 'Budha');
  const mangalH = hOf(natal, 'Mangal');
  const lowCapitalCaution = [6, 8, 12].includes(budhaH) || [6, 8, 12].includes(mangalH) || [6, 8, 12].includes(h7);

  if (lang === 'bn') {
    const verdict = bizScore > jobScore
      ? 'ব্যবসা ও স্বাধীন উদ্যোগে সাফল্যের যোগ চাকরির চেয়ে বেশি প্রবল।'
      : jobScore > bizScore
      ? 'নিয়মিত চাকরি বা সার্ভিস-ভিত্তিক কনসাল্টিংয়ে স্থায়িত্ব বেশি; সরাসরি বড় পুঁজির ঝুঁকি না নিয়ে সার্ভিস/সাপ্লাই মডেল দিয়ে ব্যবসা শুরু করা সবচেয়ে নিরাপদ।'
      : 'চাকরি ও ব্যবসা—দুটোতেই সমান সম্ভাবনা আছে; কম পুঁজিতে পার্ট-টাইম বা সার্ভিস মডেল দিয়ে শুরু করে ধাপে ধাপে বড় করা সবচেয়ে বুদ্ধিমানের কাজ।';
    const govtNote = govtScore >= 2
      ? 'সরকারি বা আধাসরকারি প্রজেক্ট/সার্ভিসের দিকেও ভালো যোগ আছে।'
      : 'প্রাইভেট সেক্টর, ডিজিটাল/টেক সার্ভিস বা নিশ কনসাল্টিংয়ে দ্রুত প্রবৃদ্ধির সুযোগ বেশি।';
    const riskNote = lowCapitalCaution
      ? 'কুণ্ডলীতে ৬ষ্ঠ/৮ম/১২শ ভাব সক্রিয় থাকায় শুরুতে **বড় লোন বা ভারী স্টক/ইনভেন্টরি নেবেন না**—সার্ভিস-ফার্স্ট, অনলাইন বা প্রি-অর্ডার মডেলে শুরু করুন।'
      : 'পার্টনারশিপ করলে লিখিত চুক্তি ও স্বচ্ছ হিসাব রাখুন।';
    return {
      title: '💼 ব্যবসা ও ক্যারিয়ার কনসাল্টেশন + বাস্তব রোডম্যাপ',
      bullets: [
        `**মূল সিদ্ধান্ত:** ${verdict} ${govtNote}`,
        `**গ্রহগত বিশ্লেষণ:** ১০ম পতি ${lblPlanet(l10, 'bn')} ${h10}ম ভাবে, ৬ষ্ঠ পতি ${lblPlanet(l6, 'bn')} ${h6}ষ্ঠ ভাবে এবং ৭ম পতি ${lblPlanet(l7, 'bn')} ${h7}ম ভাবে অবস্থান করছে। ১১শ পতি ${lblPlanet(l11, 'bn')} ${h11}শ ভাবে আয়ের গতি নিয়ন্ত্রণ করছে।`,
        `**আপনার জন্য সেরা ব্যবসার ক্ষেত্র:** ${rashiSector}; এবং সহায়ক সেক্টর: ${bizSectors.join(' · ')}।`,
        `**ঝুঁকি ও পুঁজি সতর্কতা:** ${riskNote}`,
        `**ধাপ ১ (১–৩০ দিন · মার্কেট যাচাই):** বড় অফিস বা স্টক না কিনে ৩–৫ জন বাস্তব ক্লায়েন্টের সমস্যা সমাধান করে চাহিদা (Market Demand) যাচাই করুন।`,
        `**ধাপ ২ (৩১–৬০ দিন · কম পুঁজিতে MVP ও ক্যাশফ্লো):** স্থায়ী খরচ (Fixed Cost) কম রেখে প্রথম পেইড অর্ডার ও রেফারেন্স তৈরি করুন; অগ্রিম পেমেন্ট বা রিকারিং সার্ভিস মডেলে জোর দিন।`,
        `**ধাপ ৩ (৬১–৯০ দিন · ডিজিটাল ব্র্যান্ডিং ও স্কেল):** গুগল বিজনেস প্রোফাইল, লিংকডইন/হোয়াটসঅ্যাপ নেটওয়ার্ক ও রিপিট-ক্লায়েন্ট সিস্টেম সেট করুন।`,
        topWin.length ? `**শুভ সময় (উন্নতি ও সম্প্রসারণ):** ${topWin.join(' | ')}` : '**সময় পরামর্শ:** বর্তমান দশায় দক্ষতা ও ক্লায়েন্ট-বেস শক্তিশালী রাখুন।',
      ],
    };
  }
  if (lang === 'hi') {
    const verdict = bizScore > jobScore
      ? 'आपके चार्ट में नौकरी की तुलना में स्वतंत्र व्यापार और उद्यम का योग अधिक प्रबल है।'
      : jobScore > bizScore
      ? 'नियमित नौकरी या सर्विस-आधारित मॉडल में स्थिरता अधिक है; भारी पूंजी लगाने के बजाय कम जोखिम वाले सर्विस मॉडल से शुरुआत करना श्रेष्ठ रहेगा।'
      : 'नौकरी और व्यापार दोनों में संतुलित योग है; कम पूंजी और अनुभव के साथ शुरुआत करके धीरे-धीरे विस्तार करें।';
    const riskNote = lowCapitalCaution
      ? 'कुंडली में 6/8/12 भाव सक्रिय होने से शुरुआत में **बड़ा कर्ज या भारी स्टॉक न लें**—सर्विस-फर्स्ट, डिजिटल या प्री-ऑर्डर मॉडल अपनाएं।'
      : 'साझेदारी में स्पष्ट लिखित अनुबंध और पारदर्शी हिसाब रखें।';
    return {
      title: '💼 व्यापार और करियर परामर्श + व्यावहारिक रोडमैप',
      bullets: [
        `**मुख्य निष्कर्ष:** ${verdict}`,
        `**ग्रह स्थिति:** दशमेश ${lblPlanet(l10, 'hi')} ${h10}वें भाव में, षष्ठेश ${lblPlanet(l6, 'hi')} ${h6}वें भाव में, सप्तमेश ${lblPlanet(l7, 'hi')} ${h7}वें भाव में और एकादशेश ${lblPlanet(l11, 'hi')} ${h11}वें भाव में हैं।`,
        `**उपयुक्त व्यापार क्षेत्र:** ${rashiSector}; सहायक क्षेत्र: ${bizSectors.join(' · ')}।`,
        `**पूंजी व जोखिम प्रबंधन:** ${riskNote}`,
        `**चरण 1 (दिन 1–30 · मार्केट जांच):** बड़ा निवेश किए बिना 3–5 वास्तविक ग्राहकों के साथ मांग और मूल्य निर्धारण की जांच करें।`,
        `**चरण 2 (दिन 31–60 · कम लागत MVP):** फिक्स्ड खर्च न्यूनतम रखकर पहले पेड ऑर्डर और नियमित कैशफ्लो बनाएं।`,
        `**चरण 3 (दिन 61–90 · डिजिटल विस्तार):** डिजिटल उपस्थिति, रेफरल नेटवर्क और दोहराए जाने वाले ग्राहक सिस्टम तैयार करें।`,
        topWin.length ? `**उन्नति का शुभ समय:** ${topWin.join(' | ')}` : '**समय मार्गदर्शन:** वर्तमान दशा में कौशल और नेटवर्क मजबूत करें।',
      ],
    };
  }
  const verdict = bizScore > jobScore
    ? 'Business and independent ventures are more strongly favored than routine salaried employment.'
    : jobScore > bizScore
    ? 'Structured service or consulting-led work is stronger; start lean with a service/skill model before committing heavy capital.'
    : 'Both job and business carry balanced promise; validate a lean side-venture before scaling full-time.';
  const riskNote = lowCapitalCaution
    ? 'With 6th/8th/12th house activation, avoid heavy upfront loans or inventory—start with a low-capital, service-first, or pre-order model.'
    : 'Keep written agreements and clean bookkeeping if working with partners.';
  return {
    title: '💼 Business & Career Consultation + Action Roadmap',
    bullets: [
      `**Core Verdict:** ${verdict}`,
      `**Planetary Basis:** 10th lord ${lblPlanet(l10, 'en')} in House ${h10}, 6th lord ${lblPlanet(l6, 'en')} in House ${h6}, 7th lord ${lblPlanet(l7, 'en')} in House ${h7}, and 11th lord ${lblPlanet(l11, 'en')} in House ${h11}.`,
      `**Best-Suited Sectors:** ${rashiSector}; also ${bizSectors.join(' · ')}.`,
      `**Capital & Risk Discipline:** ${riskNote}`,
      `**Phase 1 (Days 1–30 · Market Validation):** Test real demand with 3–5 paying pilot clients before renting space or buying stock.`,
      `**Phase 2 (Days 31–60 · Lean Cashflow):** Keep fixed overhead near zero and focus on recurring retainers or upfront deposits.`,
      `**Phase 3 (Days 61–90 · Digital Growth):** Build Google Business / LinkedIn presence, referral loops, and repeatable delivery.`,
      topWin.length ? `**Upcoming Growth Windows:** ${topWin.join(' | ')}` : '**Timing:** Focus on skill-building and client acquisition during the active sub-period.',
    ],
  };
}

function analyzeLoanDebt(natal, timeline, nowMs, lang) {
  const l6 = lordOfHouse(natal, 6);
  const l8 = lordOfHouse(natal, 8);
  const l11 = lordOfHouse(natal, 11);
  const l2 = lordOfHouse(natal, 2);
  const l12 = lordOfHouse(natal, 12);

  const h6 = hOf(natal, l6), h8 = hOf(natal, l8), h11 = hOf(natal, l11), h2 = hOf(natal, l2), h12 = hOf(natal, l12);
  const occ6 = occupants(natal, 6);
  const occ12 = occupants(natal, 12);
  const dr = dashaReading(natal, timeline, nowMs);

  const whyReasons = [];
  if ([6, 8, 12].includes(h2) || [6, 8, 12].includes(h11)) {
    whyReasons.push(lang === 'bn'
      ? `ধন-ভাবের পতি (${lblPlanet(l2, 'bn')}) বা লাভ-ভাবের পতি (${lblPlanet(l11, 'bn')}) ৬/৮/১২ ভাবে যাওয়ায় নগদ অর্থে চাপ বা অপ্রত্যাশিত খরচ হয়েছে।`
      : lang === 'hi'
      ? `धन या लाभ भाव के स्वामी (${lblPlanet(l2, 'hi')}/${lblPlanet(l11, 'hi')}) के 6/8/12 भाव में जाने से नकदी पर दबाव और कर्ज की स्थिति बनी।`
      : `Wealth/Gains lords (${lblPlanet(l2, 'en')}/${lblPlanet(l11, 'en')}) connecting with 6th/8th/12th houses create cashflow pressure.`);
  }
  if (occ6.length || [6, 8, 12].includes(hOf(natal, 'Mangal')) || [6, 8, 12].includes(hOf(natal, 'Rahu'))) {
    whyReasons.push(lang === 'bn'
      ? `৬ষ্ঠ ভাবে ${occ6.length ? occ6.map(p => lblPlanet(p, 'bn')).join(', ') : 'গ্রহের'} প্রভাব এবং মঙ্গল/রাহুর অবস্থান ঋণ বা ইএমআই (EMI)-এর চাপ বাড়িয়েছে।`
      : lang === 'hi'
      ? `षष्ठ भाव में ${occ6.length ? occ6.map(p => lblPlanet(p, 'hi')).join(', ') : 'ग्रह'} प्रभाव और मंगल/राहु की स्थिति के कारण कर्ज का बोझ बढ़ा है।`
      : `6th-house activation (${occ6.join(', ') || 'Mars/Rahu'}) increases borrowing or EMI obligations.`);
  }
  if (occ12.length || [6, 8, 12].includes(h12)) {
    whyReasons.push(lang === 'bn'
      ? `১২শ ভাব (${lblPlanet(l12, 'bn')} ${h12}ম ভাবে) অতিরিক্ত ব্যয়, চিকিৎসা, ব্যবসা বা পারিবারিক প্রয়োজনে ঋণের কারণ হয়েছে।`
      : lang === 'hi'
      ? `द्वादश भाव (${lblPlanet(l12, 'hi')}) के कारण अचानक खर्च, व्यापार या पारिवारिक जरूरतों से ऋण लेना पड़ा।`
      : `12th-house activity (${lblPlanet(l12, 'en')}) indicates expenses driving borrowing.`);
  }
  if (!whyReasons.length) {
    whyReasons.push(lang === 'bn'
      ? `মূল কুণ্ডলীতে ৬ষ্ঠ পতি ${lblPlanet(l6, 'bn')} (${h6}ষ্ঠ ভাব) ও চলমান দশার প্রভাবে সাময়িক আর্থিক ভারসাম্যহীনতা তৈরি হয়েছে।`
      : lang === 'hi'
      ? `कुंडली में षष्ठेश ${lblPlanet(l6, 'hi')} और वर्तमान दशा के कारण अस्थायी वित्तीय दबाव बना है।`
      : `Temporary debt pressure stems from 6th lord ${lblPlanet(l6, 'en')} and the active Dasha period.`);
  }

  // Find upcoming favorable windows for 11th/2nd/9th/10th lords (repayment windows)
  const repaymentCfg = { houses: [2, 11, 10, 9], karakas: ['Guru', 'Budha', 'Shukra'] };
  const repayWins = findWindows(repaymentCfg, natal, timeline, natal.birthMs || nowMs, nowMs, null);
  const clearWindows = (repayWins.future || []).slice(0, 3).map(formatWin);

  if (lang === 'bn') {
    return {
      title: '💳 লোন / ঋণ মুক্তি বিশ্লেষণ (কেন, কবে ও কিভাবে মিটবে)',
      bullets: [
        `**১. কেন লোন হয়েছে:** ${whyReasons.join(' ')}${dr ? ` বর্তমানে **${lblPlanet(dr.mahadasha.planet, 'bn')} মহাদশা — ${lblPlanet(dr.antardasha.planet, 'bn')} অন্তর্দশা** চলছে।` : ''}`,
        `**২. লোন কবে মিটবে:** ১১শ (আয়) ও ২য় (সঞ্চয়) ভাবের শুভ দশা-অন্তর্দশা যখন সক্রিয় হবে তখন ঋণ পরিশোধের গতি বাড়বে। আপনার জন্য সম্ভাব্য শুভ সময়: ${clearWindows.length ? clearWindows.join(' | ') : 'আগামী বৃহস্পতি ও বুধের অন্তর্দশায় ঋণ হ্রাস পাবে।'}`,
        `**৩. কিভাবে মিটবে (বাস্তব ও শাস্ত্রীয় উপায়):** (ক) উচ্চ-সুদের লোন আগে বন্ধ করে একত্রীকরণ (Consolidation) করুন ও নতুন ধার এড়িয়ে চলুন। (খ) **মঙ্গলবার** ঋণের কিস্তি পরিশোধ করা শুরু করুন এবং হনুমান চালিসা পাঠ ও মসুর ডাল দান করুন (মঙ্গল ঋণ-মুক্তির কারক)। (গ) **বুধবার** সবুজ মুগ দান ও গণেশ আরাধনা আয়-ব্যয়ের হিসাব ঠিক রাখবে।`,
      ],
    };
  }
  if (lang === 'hi') {
    return {
      title: '💳 ऋण / लोन मुक्ति विश्लेषण (क्यों, कब और कैसे)',
      bullets: [
        `**1. लोन क्यों हुआ:** ${whyReasons.join(' ')}${dr ? ` वर्तमान में **${lblPlanet(dr.mahadasha.planet, 'hi')} महादशा — ${lblPlanet(dr.antardasha.planet, 'hi')} अंतर्दशा** चल रही है।` : ''}`,
        `**2. लोन कब खत्म होगा:** एकादश (आय) और द्वितीय (बचत) भाव के शुभ गोचर व दशा में कर्ज तेजी से कम होगा। प्रमुख शुभ समय: ${clearWindows.length ? clearWindows.join(' | ') : 'आगामी गुरु और बुध की अंतर्दशा में राहत मिलेगी।'}`,
        `**3. कैसे खत्म होगा (व्यावहारिक व शास्त्रीय उपाय):** (क) अधिक ब्याज वाले कर्ज को पहले चुकाएं और नया उधार न लें। (ख) **मंगलवार** को कर्ज की किस्त चुकाएं, हनुमान चालीसा का पाठ करें। (ग) **बुधवार** को गणेश पूजन व हरी मूंग दान से आर्थिक संतुलन सुधरेगा।`,
      ],
    };
  }
  return {
    title: '💳 Loan & Debt Recovery Analysis (Why, When & How)',
    bullets: [
      `**1. Why Debt Occurred:** ${whyReasons.join(' ')}${dr ? ` Active period: **${lblPlanet(dr.mahadasha.planet, 'en')} MD / ${lblPlanet(dr.antardasha.planet, 'en')} AD**.` : ''}`,
      `**2. When It Clears:** Repayment accelerates during 11th/2nd/9th-supporting periods: ${clearWindows.length ? clearWindows.join(' | ') : 'Upcoming Jupiter/Mercury sub-periods support steady clearance.'}`,
      `**3. How to Clear:** Prioritize high-interest debt consolidation and avoid new credit. Traditionally, paying EMIs on **Tuesdays**, reciting Hanuman Chalisa (Mars), and Wednesday Ganesha worship (Mercury) support financial discipline.`,
    ],
  };
}

function analyzePropertyVehicle(natal, timeline, nowMs, lang) {
  const l4 = lordOfHouse(natal, 4);
  const h4 = hOf(natal, l4);
  const occ4 = occupants(natal, 4);
  const hMangal = hOf(natal, 'Mangal');
  const hShukra = hOf(natal, 'Shukra');
  const rashi4 = (natal.lagnaIdx + 3) % 12;

  const propCfg = { houses: [4, 11, 2, 9], karakas: ['Mangal', 'Shukra', 'Guru'] };
  const propWins = findWindows(propCfg, natal, timeline, natal.birthMs || nowMs, nowMs, null);
  const winList = (propWins.future || []).slice(0, 3).map(formatWin);

  if (lang === 'bn') {
    const typeNote = [1, 4, 7, 10].includes(hMangal) || [1, 4, 7, 10].includes(h4)
      ? 'নিজস্ব জমি কিনে বাড়ি তৈরি বা ফ্ল্যাট—দুই ক্ষেত্রেই শক্তিশালী যোগ রয়েছে।'
      : 'রেডি ফ্ল্যাট বা পরিবারের সহায়তায় গৃহলাভের সম্ভাবনা বেশি।';
    const vehNote = [1, 2, 4, 5, 9, 11].includes(hShukra)
      ? 'শুক্র অনুকূলে থাকায় আরামদায়ক ও ভালো মানের গাড়ি/যানবাহন যোগ শুভ।'
      : 'গাড়ি কেনার আগে ঋণ ও বাজেট যাচাই করে ধাপে ধাপে এগোনো ভালো।';
    return {
      title: '🏠 বাড়ি, জমি ও গাড়ি (সম্পত্তি যোগ)',
      bullets: [
        `**চতুর্থ ভাব ও কারক:** ৪র্থ রাশি ${lblRashi(rashi4, 'bn')}, ৪র্থ পতি ${lblPlanet(l4, 'bn')} (${h4}ম ভাবে)${occ4.length ? `, ৪র্থ ভাবে উপস্থিত: ${occ4.map(p => lblPlanet(p, 'bn')).join(', ')}` : ''}। ভূমি কারক মঙ্গল ${hMangal}ম ভাবে এবং বাহন কারক শুক্র ${hShukra}ম ভাবে।`,
        `**বাড়ি ও জমির ধরন:** ${typeNote}`,
        `**গাড়ি ও যানবাহন যোগ:** ${vehNote}`,
        winList.length ? `**সম্পত্তি ও গাড়ি লাভের শুভ সময়:** ${winList.join(' | ')}` : '**শুভ সময়:** চতুর্থ পতি, মঙ্গল বা শুক্রের অন্তর্দশায় গৃহ-যানবাহন লাভ হবে।',
      ],
    };
  }
  if (lang === 'hi') {
    const typeNote = [1, 4, 7, 10].includes(hMangal) || [1, 4, 7, 10].includes(h4)
      ? 'स्वयं की जमीन या मकान/फ्लैट खरीदने का मजबूत योग है।'
      : 'बने हुए घर/फ्लैट या परिवार के सहयोग से संपत्ति प्राप्ति का योग प्रबल है।';
    return {
      title: '🏠 घर, जमीन और वाहन योग',
      bullets: [
        `**चतुर्थ भाव स्थिति:** चतुर्थेश ${lblPlanet(l4, 'hi')} ${h4}वें भाव में, भूमि कारक मंगल ${hMangal}वें और वाहन कारक शुक्र ${hShukra}वें भाव में स्थित हैं।`,
        `**संपत्ति व वाहन प्रकार:** ${typeNote}`,
        winList.length ? `**संपत्ति व वाहन का शुभ समय:** ${winList.join(' | ')}` : '**शुभ समय:** चतुर्थेश, मंगल या शुक्र की अंतर्दशा में लाभ होगा।',
      ],
    };
  }
  return {
    title: '🏠 Home, Land & Vehicle Prospects',
    bullets: [
      `**4th House & Karakas:** 4th lord ${lblPlanet(l4, 'en')} in House ${h4}; Mars (land) in House ${hMangal}; Venus (vehicles) in House ${hShukra}.`,
      `**Property & Vehicle Outlook:** ${[1, 4, 7, 10].includes(h4) || [1, 4, 7, 10].includes(hMangal) ? 'Strong indicator for owning land or residential property.' : 'Favorable for ready apartments or family-supported property.'}`,
      winList.length ? `**Favorable Windows:** ${winList.join(' | ')}` : '**Timing:** 4th lord, Mars, or Venus sub-periods activate property acquisition.',
    ],
  };
}

function analyzeMarriageDeep(natal, timeline, nowMs, gender, lang) {
  const s7 = (natal.lagnaIdx + 6) % 12;
  const l7 = lordOfHouse(natal, 7);
  const h7 = hOf(natal, l7);
  const occ7 = occupants(natal, 7);
  const l5 = lordOfHouse(natal, 5);
  const h5 = hOf(natal, l5);
  const karaka = gender === 'female' ? 'Guru' : 'Shukra';
  const hKaraka = hOf(natal, karaka);
  const r7Meta = RASHI_META[s7];
  const rL7Meta = RASHI_META[natal.bodies[l7].rashiIdx];

  // Delay reasons
  const delayFactors = [];
  if (occ7.some((p) => ['Shani', 'Rahu', 'Ketu'].includes(p)) || ['Shani', 'Rahu', 'Ketu'].includes(l7)) {
    delayFactors.push(lang === 'bn' ? '৭ম ভাবে বা ৭ম পতিতে শনি/রাহু/কেতুর প্রভাব' : lang === 'hi' ? 'सप्तम भाव या सप्तमेश पर शनि/राहु/केतु का प्रभाव' : 'Saturn/Rahu/Ketu influence on 7th house or lord');
  }
  if ([6, 8, 12].includes(h7)) {
    delayFactors.push(lang === 'bn' ? `৭ম পতি ${lblPlanet(l7, 'bn')} ${h7}ম (দুঃস্থান) ভাবে অবস্থান` : lang === 'hi' ? `सप्तमेश ${lblPlanet(l7, 'hi')} का ${h7}वें भाव में होना` : `7th lord placed in House ${h7}`);
  }
  if ([1, 4, 7, 8, 12].includes(hOf(natal, 'Mangal'))) {
    delayFactors.push(lang === 'bn' ? 'মাঙ্গলিক যোগের কারণে কুণ্ডলী মিলান ও সতর্কতা' : lang === 'hi' ? 'मांगलिक योग के कारण उचित मिलान में समय' : 'Manglik placement requiring careful matching');
  }

  // Love vs Arranged
  const loveScore = (h5 === 7 || h7 === 5 || hOf(natal, 'Shukra') === 5 || hOf(natal, 'Shukra') === 7 || occ7.includes('Rahu') || occupants(natal, 5).includes('Shukra')) ? 2 : 0;

  // Distance
  const farLink = [3, 9, 12].includes(h7) || r7Meta.modality === 'movable' || rL7Meta.modality === 'movable';

  const wins = findWindows(TOPICS.marriage, natal, timeline, natal.birthMs || nowMs, nowMs, gender);
  const winList = (wins.future || []).slice(0, 3).map(formatWin);

  if (lang === 'bn') {
    return {
      title: '💍 বিবাহের সম্পূর্ণ বিশ্লেষণ (কবে, কেন দেরি, কোথায়, কত দূরে ও কিভাবে)',
      bullets: [
        `**১. বিবাহ কবে হবে (শুভ সময়):** ${winList.length ? winList.join(' | ') : '৭ম পতি, শুক্র/বৃহস্পতির অনুকূল অন্তর্দশা ও বৃহস্পতির গোচরে বিবাহ যোগ সক্রিয় হবে।'}`,
        `**২. বিবাহে দেরি হলে কারণ:** ${delayFactors.length ? delayFactors.join('; ') + ' — এই কারণে সিদ্ধান্ত নিতে সময় লাগতে পারে।' : 'জন্মকুণ্ডলীতে বড় কোনো বাধা নেই; সঠিক সময় ও দশার অপেক্ষা মাত্র।'}`,
        `**৩. কোথায় ও কত দূরে বিয়ে হবে:** সম্ভাব্য দিক — **${r7Meta.dir.bn}** (বা ৭ম পতির রাশি অনুযায়ী **${rL7Meta.dir.bn}**)। দূরত্ব — ${farLink ? 'জন্মস্থান থেকে **দূরের শহর বা ভিন্ন অঞ্চলে** বিবাহের যোগ প্রবল।' : r7Meta.dist.bn + '।'}`,
        `**৪. কিভাবে বিয়ে হবে (প্রেম না অ্যারেঞ্জড) ও জীবনসঙ্গী:** ${loveScore >= 2 ? '৫ম-৭ম-শুক্রের সংযোগ থাকায় **প্রেম বা পরিচিত/নিজের পছন্দের মাধ্যমে** বিবাহের প্রবল যোগ আছে (পরিবারের সম্মতিতে)।' : 'পারিবারিক উদ্যোগ ও **অ্যারেঞ্জড ম্যারেজের** মাধ্যমে বিবাহের সম্ভাবনা বেশি।'} জীবনসঙ্গী সাধারণত ${r7Meta.spouse.bn} হবেন।`,
        `**৫. শুভ প্রতিকার:** ৭ম পতি ${lblPlanet(l7, 'bn')} ও কারক ${lblPlanet(karaka, 'bn')}-এর মন্ত্র জপ এবং প্রতি বৃহস্পতিবার/শুক্রবার সাদা বা হলুদ মিষ্টি দান করুন।`,
      ],
    };
  }
  if (lang === 'hi') {
    return {
      title: '💍 विवाह का संपूर्ण विश्लेषण (कब, देरी का कारण, दिशा, दूरी और प्रकार)',
      bullets: [
        `**1. विवाह कब होगा (शुभ समय):** ${winList.length ? winList.join(' | ') : 'सप्तमेश, शुक्र/गुरु की अनुकूल अंतर्दशा में विवाह योग बनेगा।'}`,
        `**2. देरी का कारण:** ${delayFactors.length ? delayFactors.join('; ') : 'कुंडली में कोई बड़ा अवरोध नहीं है, सही दशा की प्रतीक्षा है।'}`,
        `**3. कहाँ और कितनी दूर विवाह होगा:** संभावित दिशा — **${r7Meta.dir.hi}** (या **${rL7Meta.dir.hi}**)। दूरी — ${farLink ? 'जन्मस्थान से **दूर के शहर या अन्य क्षेत्र** में विवाह का योग अधिक है।' : r7Meta.dist.hi + '।'}`,
        `**4. विवाह का प्रकार व जीवनसाथी:** ${loveScore >= 2 ? 'पंचम-सप्तम संबंध के कारण **प्रेम विवाह या अपनी पसंद** से विवाह के प्रबल योग हैं।' : 'पारिवारिक सहमति से **अरेंज मैरिज** की संभावना अधिक है।'} जीवनसाथी ${r7Meta.spouse.hi} होंगे।`,
      ],
    };
  }
  return {
    title: '💍 Complete Marriage Analysis (When, Delays, Direction, Distance & Type)',
    bullets: [
      `**1. Timing Windows:** ${winList.length ? winList.join(' | ') : 'Upcoming 7th-lord/Venus/Jupiter sub-periods activate marriage.'}`,
      `**2. Why Delay (if any):** ${delayFactors.length ? delayFactors.join('; ') : 'No severe planetary block; timing awaits favorable Dasha-Gochar alignment.'}`,
      `**3. Direction & Distance:** Likely direction is **${r7Meta.dir.en}** (or **${rL7Meta.dir.en}**). Distance: ${farLink ? 'Likely **away from birthplace / distant city**.' : r7Meta.dist.en + '.'}`,
      `**4. How (Love vs Arranged) & Spouse:** ${loveScore >= 2 ? '**Love / self-choice** (5th-7th-Venus link) with family acceptance is strongly indicated.' : '**Arranged / family-introduced marriage** is more likely.'} Spouse tends to be ${r7Meta.spouse.en}.`,
    ],
  };
}

// ---------------------------------------------------------------------
// 6. Specific Planet / House / Nakshatra Query Detector
// ---------------------------------------------------------------------
function analyzeSpecificPlanetOrHouse(question, natal, lang) {
  const q = String(question || '').toLowerCase();
  const planetAliases = {
    Surya: ['sun', 'surya', 'সূর্য', 'রবি', 'सूर्य'],
    Chandra: ['moon', 'chandra', 'চন্দ্র', 'চাঁদ', 'সোম', 'चंद्र', 'चन्द्र'],
    Mangal: ['mars', 'mangal', 'মঙ্গল', 'मंगल'],
    Budha: ['mercury', 'budha', 'বুধ', 'बुध'],
    Guru: ['jupiter', 'guru', 'brihaspati', 'বৃহস্পতি', 'গুরু', 'गुरु', 'बृहस्पति'],
    Shukra: ['venus', 'shukra', 'শুক্র', 'शुक्र'],
    Shani: ['saturn', 'shani', 'শনি', 'शनि'],
    Rahu: ['rahu', 'রাহু', 'राहु'],
    Ketu: ['ketu', 'কেতু', 'केतु'],
  };

  const matchedPlanets = Object.entries(planetAliases)
    .filter(([, keys]) => keys.some((k) => q.includes(k)))
    .map(([p]) => p);

  if (!matchedPlanets.length) return null;

  const sections = matchedPlanets.slice(0, 3).map((p) => {
    const b = natal.bodies[p];
    const h = hOf(natal, p);
    const dig = dignityCode(p, b.rashiIdx);
    const info = getPlanetInHouseInfo(p, h, dig, lang);
    const nak = b.nakshatra;
    const pada = b.pada || 1;
    const nd = NAKSHATRA_DETAILS[nak];
    const pd = nd && nd.padas && nd.padas[String(pada)];

    const bullets = [
      info.summary,
      info.careerNote,
      nd ? (lang === 'bn'
        ? `**নক্ষত্র ও পদ:** ${nak} (পদ ${pada}, নবাংশ: ${pd?.navamsha || ''}, পুরুষার্থ: ${pd?.purushartha || ''}) — অধিপতি ${nd.lord}।`
        : lang === 'hi'
        ? `**नक्षत्र व पद:** ${nak} (पद ${pada}, नवांश: ${pd?.navamsha || ''}, पुरुषार्थ: ${pd?.purushartha || ''}) — स्वामी ${nd.lord}।`
        : `**Nakshatra & Pada:** ${nak} Pada ${pada} (${pd?.navamsha || ''} Navamsha, ${pd?.purushartha || ''}) ruled by ${nd.lord}.`) : '',
    ].filter(Boolean);

    if (info.remedy) {
      bullets.push(lang === 'bn'
        ? `**প্রতিকার:** মন্ত্র — *${info.remedy.mantra}* | দান — ${info.remedy.daan}`
        : lang === 'hi'
        ? `**उपाय:** मंत्र — *${info.remedy.mantra}* | दान — ${info.remedy.daan}`
        : `**Remedy:** Mantra — *${info.remedy.mantra}* | Daan — ${info.remedy.daan}`);
    }

    return { title: info.title, bullets };
  });

  return sections;
}

// ---------------------------------------------------------------------
// 7. Main Entry Point: answerAstroGpt
// ---------------------------------------------------------------------
function applyDbOverrides(dbRules) {
  if (!Array.isArray(dbRules) || dbRules.length === 0) return null;
  const map = {};
  for (const r of dbRules) {
    if (!r || !r.category || !r.ruleKey) continue;
    map[`${r.category}:${r.ruleKey}`] = r.data || {};
  }
  // Apply live Rashi overrides to RASHI_META
  for (let i = 0; i < RASHI_NAMES.length; i++) {
    const rName = RASHI_NAMES[i];
    const d = map[`rashi:${rName}`];
    if (d && RASHI_META[i]) {
      for (const field of ['dir', 'dist', 'spouse', 'biz']) {
        if (d[field]) RASHI_META[i][field].en = d[field];
        if (d.i18n?.bn?.[field]) RASHI_META[i][field].bn = d.i18n.bn[field];
        if (d.i18n?.hi?.[field]) RASHI_META[i][field].hi = d.i18n.hi[field];
      }
    }
  }
  return map;
}

function answerAstroGpt({ question, natal, timeline, birthMs, nowMs, gender, kp, lang: preferredLang, dbRules }) {
  if (birthMs && !natal.birthMs) natal.birthMs = birthMs;
  const dbMap = applyDbOverrides(dbRules);
  const lang = detectLang(question, preferredLang || 'bn');
  const intents = detectQuestionIntents(question);
  const sections = [];

  const dr = dashaReading(natal, timeline, nowMs);
  const lagnaName = lblRashi(natal.lagnaIdx, lang);
  const moonB = natal.bodies.Chandra;
  const moonRashi = lblRashi(moonB.rashiIdx, lang);
  const moonNak = (timeline && timeline.nakshatra) || moonB.nakshatra || 'Ashwini';
  const moonPada = (timeline && timeline.nakshatraPada) || moonB.pada || 1;
  const moonNakData = NAKSHATRA_DETAILS[moonNak];
  const moonPadaData = moonNakData && moonNakData.padas && moonNakData.padas[String(moonPada)];

  // 1. Specific Planet deep dive if asked
  const planetSections = analyzeSpecificPlanetOrHouse(question, natal, lang);
  if (planetSections && planetSections.length) {
    sections.push(...planetSections);
  }

  // 2. Specific Life-Event Intents
  if (intents.includes('career')) sections.push(analyzeJobVsBusiness(natal, timeline, nowMs, lang));
  if (intents.includes('loan')) sections.push(analyzeLoanDebt(natal, timeline, nowMs, lang));
  if (intents.includes('property')) sections.push(analyzePropertyVehicle(natal, timeline, nowMs, lang));
  if (intents.includes('marriage')) sections.push(analyzeMarriageDeep(natal, timeline, nowMs, gender, lang));

  // 3. Other classic topics (foreign, health, children, education, dasha)
  for (const key of ['foreign', 'health', 'children', 'education']) {
    if (intents.includes(key) && TOPICS[key]) {
      const wins = findWindows(TOPICS[key], natal, timeline, natal.birthMs || nowMs, nowMs, gender);
      const topW = (wins.future || []).slice(0, 3).map(formatWin);
      const cfg = TOPICS[key];
      const relPlanets = [...new Set([...(cfg.karakas || []), ...cfg.houses.map((h) => lordOfHouse(natal, h))])].slice(0, 3);
      const placements = relPlanets.map((p) => {
        const h = hOf(natal, p);
        return getPlanetInHouseInfo(p, h, dignityCode(p, natal.bodies[p].rashiIdx), lang).summary;
      });
      sections.push({
        title: lang === 'bn' ? `🔮 ${cfg.label} বিশ্লেষণ` : lang === 'hi' ? `🔮 ${cfg.label} विश्लेषण` : `🔮 ${cfg.label} Analysis`,
        bullets: [
          ...placements,
          topW.length ? (lang === 'bn' ? `**শুভ সময়:** ${topW.join(' | ')}` : lang === 'hi' ? `**शुभ समय:** ${topW.join(' | ')}` : `**Favorable Windows:** ${topW.join(' | ')}`) : '',
        ].filter(Boolean),
      });
    }
  }

  // 4. If no specific intent matched or 'dasha' asked, give Chart + Nakshatra Pada + Dasha + Key Houses
  if (sections.length === 0 || intents.includes('dasha')) {
    const keyPlanets = ['Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani'];
    const highlights = keyPlanets.slice(0, 4).map((p) => {
      const h = hOf(natal, p);
      return getPlanetInHouseInfo(p, h, dignityCode(p, natal.bodies[p].rashiIdx), lang).summary;
    });
    if (lang === 'bn') {
      sections.unshift({
        title: `✨ আপনার কুণ্ডলী সারসংক্ষেপ (${lagnaName} লগ্ন · ${moonRashi} রাশি)`,
        bullets: [
          `**জন্ম নক্ষত্র ও পদ:** ${moonNak} (পদ ${moonPada}${moonPadaData ? `, নবাংশ: ${moonPadaData.navamsha}, পুরুষার্থ: ${moonPadaData.purushartha}` : ''}) — ${moonPadaData?.good || ''}`,
          dr ? `**বর্তমান দশা:** ${lblPlanet(dr.mahadasha.planet, 'bn')} মহাদশা (${dr.mahadasha.from} – ${dr.mahadasha.to}) → ${lblPlanet(dr.antardasha.planet, 'bn')} অন্তর্দশা (${dr.antardasha.from} – ${dr.antardasha.to})` : '',
          ...highlights,
        ].filter(Boolean),
      });
    } else if (lang === 'hi') {
      sections.unshift({
        title: `✨ आपकी कुंडली का सारांश (${lagnaName} लग्न · ${moonRashi} राशि)`,
        bullets: [
          `**जन्म नक्षत्र व पद:** ${moonNak} (पद ${moonPada}${moonPadaData ? `, नवांश: ${moonPadaData.navamsha}, पुरुषार्थ: ${moonPadaData.purushartha}` : ''})`,
          dr ? `**वर्तमान दशा:** ${lblPlanet(dr.mahadasha.planet, 'hi')} महादशा (${dr.mahadasha.from} – ${dr.mahadasha.to}) → ${lblPlanet(dr.antardasha.planet, 'hi')} अंतर्दशा (${dr.antardasha.from} – ${dr.antardasha.to})` : '',
          ...highlights,
        ].filter(Boolean),
      });
    } else {
      sections.unshift({
        title: `✨ Chart Summary (${lagnaName} Ascendant · ${moonRashi} Moon)`,
        bullets: [
          `**Birth Nakshatra & Pada:** ${moonNak} Pada ${moonPada}${moonPadaData ? ` (${moonPadaData.navamsha} Navamsha, ${moonPadaData.purushartha})` : ''} — ${moonPadaData?.good || ''}`,
          dr ? `**Active Dasha:** ${lblPlanet(dr.mahadasha.planet, 'en')} MD (${dr.mahadasha.from} – ${dr.mahadasha.to}) → ${lblPlanet(dr.antardasha.planet, 'en')} AD (${dr.antardasha.from} – ${dr.antardasha.to})` : '',
          ...highlights,
        ].filter(Boolean),
      });
    }
  }

  // Build localized KP Promise summary if provided
  if (kp && Array.isArray(kp.promise) && kp.promise.length > 0 && sections.length > 0) {
    const kpTopicLoc = {
      marriage: { bn: 'বিবাহ', hi: 'विवाह', en: 'Marriage' },
      children: { bn: 'সন্তান', hi: 'संतान', en: 'Children' },
      career: { bn: 'কর্ম ও ব্যবসা', hi: 'करियर व व्यापार', en: 'Career & Work' },
      money: { bn: 'ধন ও আয়', hi: 'धन व आय', en: 'Wealth & Income' },
      property: { bn: 'বাড়ি ও সম্পত্তি', hi: 'घर व संपत्ति', en: 'Property & Vehicle' },
      foreign: { bn: 'বিদেশ যাত্রা', hi: 'विदेश यात्रा', en: 'Foreign Travel' },
      education: { bn: 'শিক্ষা', hi: 'शिक्षा', en: 'Education' },
      health: { bn: 'স্বাস্থ্য', hi: 'स्वास्थ्य', en: 'Health' },
    };
    const locVerdict = (v) => {
      const s = String(v || '');
      if (lang === 'en') return s;
      if (/strong|yes|favorable/i.test(s)) return lang === 'bn' ? 'শুভ ও শক্তিশালী' : 'शुभ व मजबूत';
      if (/mixed|delay|obstacle/i.test(s)) return lang === 'bn' ? 'মিশ্র (কিছু বাধা বা বিলম্বসহ—সঠিক কৌশলে সফল)' : 'मिश्रित (कुछ बाधा या विलंब सहित—सही रणनीति से सफल)';
      if (/weak|no|denial/i.test(s)) return lang === 'bn' ? 'দুর্বল / অতিরিক্ত প্রচেষ্টা প্রয়োজন' : 'कमजोर / अतिरिक्त प्रयास आवश्यक';
      return s;
    };
    const relevantKp = kp.promise.slice(0, 4).map((x) => {
      const tLbl = (kpTopicLoc[x.topic] && kpTopicLoc[x.topic][lang]) || x.label;
      return `${tLbl}: **${locVerdict(x.verdict)}** (CSL: ${lblPlanet(x.csl, lang)})`;
    });
    sections.push({
      title: lang === 'bn' ? '📐 KP পদ্ধতি (সাব-লর্ড নির্দেশ)' : lang === 'hi' ? '📐 KP पद्धति (सब-लॉर्ड संकेत)' : '📐 KP System Sub-Lord Confirmation',
      bullets: relevantKp,
    });
  }

  if (dbMap) {
    const intentDomainMap = { career: 'career_business', loan: 'loan_debt', property: 'property_vehicle', marriage: 'marriage_deep' };
    for (const it of intents) {
      const domKey = intentDomainMap[it];
      const dom = domKey && dbMap[`astro_domain:${domKey}`];
      if (dom) {
        const note = lang === 'bn' ? (dom.i18n?.bn?.remedyNote || dom.remedyNote)
          : lang === 'hi' ? (dom.i18n?.hi?.remedyNote || dom.remedyNote)
          : dom.remedyNote;
        if (note && sections.length > 0) {
          const targetSec = sections.find((s) => s.title) || sections[0];
          const label = lang === 'bn' ? 'বিশেষ পরামর্শ' : lang === 'hi' ? 'विशेष सलाह' : 'Admin Guidance';
          if (!targetSec.bullets.some((b) => b.includes(note))) {
            targetSec.bullets.push(`**${label}:** ${note}`);
          }
        }
      }
    }
  }

  // Render clean Markdown
  const answerMarkdown = sections
    .map((sec) => `### ${sec.title}\n\n${sec.bullets.map((b) => `- ${b}`).join('\n')}`)
    .join('\n\n');

  const followUpSuggestions = lang === 'bn'
    ? [
        'আমি চাকরি করব না ব্যবসা? কোন ব্যবসা শুভ?',
        'আমার লোন কবে ও কিভাবে মিটবে?',
        'বাড়ি ও গাড়ি কেনার যোগ কখন?',
        'বিয়ে কবে, কোথায় ও কত দূরে হবে?',
      ]
    : lang === 'hi'
    ? [
        'नौकरी करूं या व्यापार? कौन सा व्यापार शुभ रहेगा?',
        'मेरा लोन/कर्ज कब और कैसे खत्म होगा?',
        'घर और वाहन खरीदने का योग कब है?',
        'शादी कब, कहाँ और कितनी दूर होगी?',
      ]
    : [
        'Should I do a Job or Business? Which sectors suit me?',
        'Why did debt happen and when/how will my loan clear?',
        'When will I buy a home or vehicle?',
        'When, where, how far, and how will my marriage happen?',
      ];

  const focusHouses = [];
  let recommendedVarga = 'D1';
  let kpFocusCusp = 1;
  if (intents.includes('career')) {
    focusHouses.push(10, 6, 7, 11);
    recommendedVarga = 'D10';
    kpFocusCusp = 10;
  }
  if (intents.includes('marriage')) {
    focusHouses.push(7, 2, 11, 5);
    if (recommendedVarga === 'D1') recommendedVarga = 'D9';
    if (kpFocusCusp === 1) kpFocusCusp = 7;
  }
  if (intents.includes('property')) {
    focusHouses.push(4, 11);
    if (recommendedVarga === 'D1') recommendedVarga = 'D4';
    if (kpFocusCusp === 1) kpFocusCusp = 4;
  }
  if (intents.includes('loan')) {
    focusHouses.push(6, 8, 12, 2, 11);
    if (recommendedVarga === 'D1') recommendedVarga = 'D6';
    if (kpFocusCusp === 1) kpFocusCusp = 6;
  }
  const uniqueHouses = Array.from(new Set(focusHouses.length ? focusHouses : [1, 9, 10]));

  const analysisSummary = {
    focusHouses: uniqueHouses,
    recommendedVarga,
    kpFocusCusp,
  };

  return {
    lang,
    intents,
    sections,
    answerMarkdown,
    followUpSuggestions,
    analysisSummary,
    chartHighlights: {
      lagna: lagnaName,
      moonRashi,
      moonNakshatra: `${moonNak} (Pada ${moonPada})`,
      currentDasha: dr ? `${dr.mahadasha.planet} / ${dr.antardasha.planet}` : '',
    },
  };
}

module.exports = {
  RASHI_META,
  PLANET_ARCHETYPE,
  HOUSE_BEHAVIOR,
  getPlanetInHouseInfo,
  detectLang,
  detectQuestionIntents,
  answerAstroGpt,
};
