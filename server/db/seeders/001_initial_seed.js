// =====================================================================
//  server/db/seeders/001_initial_seed.js — Knex.js Master Seeder
//  Seeds Admin Config, Tutorial Modules/Lessons, Prediction Rules,
//  and SSR/SEO CMS Pages idempotently via Knex Query Builder.
// =====================================================================
const crypto = require('crypto');
const adminConfig = require('../../adminConfig');
const constants = require('../../constants');
const rashiTransit = require('../../rashiTransit');
const nakshatraData = require('../../nakshatraData');
const numerology = require('../../numerology');
const { translatePayload } = require('../../i18n');
const { bn: BN_LOCALE_DATA, hi: HI_LOCALE_DATA } = require('../../locales');
const SEED_TR = require('../../seedTranslations.json');
const CMS_PAGE_SEEDS = require('../../cmsPagesSeed');

const NON_TEXT_KEYS = new Set(['houses', 'karakas', 'cusp', 'nums', 'index', 'padas', 'i18n', 'friends', 'enemies']);
const BN_LABEL_MAP = new Map((BN_LOCALE_DATA.TEXT_FROM_EN && BN_LOCALE_DATA.TEXT_FROM_EN.labels) || []);
const HI_LABEL_MAP = new Map((HI_LOCALE_DATA.TEXT_FROM_EN && HI_LOCALE_DATA.TEXT_FROM_EN.labels) || []);

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function trSeed(val, lang) {
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return val;
    if (SEED_TR[s] && SEED_TR[s][lang]) return SEED_TR[s][lang];
    const map = lang === 'bn' ? BN_LABEL_MAP : HI_LABEL_MAP;
    if (map.has(s)) return map.get(s);
    return translatePayload(s, lang);
  }
  if (Array.isArray(val)) return val.map((x) => trSeed(x, lang));
  return val;
}

function needsUpgrade(cur, target, lang) {
  if (!cur) return true;
  if (Array.isArray(cur)) {
    if (cur.length === 0) return true;
    return cur.some((x, idx) => needsUpgrade(x, Array.isArray(target) ? target[idx] : '', lang));
  }
  if (typeof cur !== 'string' || !cur.trim()) return true;
  const re = lang === 'bn' ? /[\u0980-\u09FF]/ : /[\u0900-\u097F]/;
  if (!re.test(cur) && typeof target === 'string' && re.test(target)) return true;
  return false;
}


const NATIVE_I18N_ADDITIONS = {
  house: {
    '1': {
      bn: { note: '১ম ভাব (তনু ভাব) শরীর, স্বাস্থ্য, স্বভাব, ব্যক্তিত্ব ও জীবনের মূল দিকনির্দেশনা বোঝায়; লগ্নাধিপতির শক্তি অনুযায়ী চার্টের সব যোগের ফল প্রকাশ পায়।' },
      hi: { note: 'प्रथम भाव (तनु भाव) शरीर, स्वास्थ्य, स्वभाव, व्यक्तित्व और जीवन की दिशा दर्शाता है; लग्नेश की शक्ति से सभी योगों का फल निर्धारित होता है।' },
    },
    '2': {
      bn: { note: '২য় ভাব (ধন ভাব) সঞ্চিত অর্থ, পরিবার, বাণী, খাদ্যাভ্যাস ও প্রাথমিক শিক্ষার নির্দেশক; ২য় পতি ও বৃহস্পতি আর্থিক স্থিতিশীলতা দেয়।' },
      hi: { note: 'द्वितीय भाव (धन भाव) संचित धन, परिवार, वाणी और खान-पान का कारक है; द्वितीयेश व गुरु आर्थिक स्थिरता प्रदान करते हैं।' },
    },
    '3': {
      bn: { note: '৩য় ভাব (সহজ ভাব) সাহস, উদ্যোগ, ছোট ভাইবোন, স্বল্প ভ্রমণ ও যোগাযোগ দক্ষতা বোঝায়; মঙ্গল ও ৩য় পতি কর্মোদ্যম নিয়ন্ত্রণ করে।' },
      hi: { note: 'तृतीय भाव (सहज भाव) साहस, पराक्रम, छोटे भाई-बहन, छोटी यात्रा और संवाद कौशल दर्शाता है; मंगल व तृतीयेश पहल शक्ति देते हैं।' },
    },
    '4': {
      bn: { note: '৪র্থ ভাব (সুখ ভাব) মা, বাড়ি, জমি, যানবাহন, মানসিক শান্তি ও মৌলিক শিক্ষার কারক; চন্দ্র ও ৪র্থ পতি অন্তরের প্রশান্তি নির্ধারণ করে।' },
      hi: { note: 'चतुर्थ भाव (सुख भाव) माता, घर, भूमि, वाहन, मानसिक शांति और बुनियादी शिक्षा दर्शाता है; चंद्र व चतुर्थेश आंतरिक सुख तय करते हैं।' },
    },
    '5': {
      bn: { note: '৫ম ভাব (পুত্র ভাব) বুদ্ধি, সৃজনশীলতা, সন্তান, প্রেম ও পূর্বপুণ্য নির্দেশ করে; বৃহস্পতি ও ৫ম পতি জ্ঞান ও প্রজ্ঞা বৃদ্ধি করে।' },
      hi: { note: 'पंचम भाव (पुत्र भाव) बुद्धि, रचनात्मकता, संतान, प्रेम और पूर्व पुण्य का प्रतीक है; गुरु व पंचमेश ज्ञान और विवेक देते हैं।' },
    },
    '6': {
      bn: { note: '৬ষ্ঠ ভাব (অরি ভাব) চাকরি, দৈনন্দিন কর্মশৃঙ্খলা, প্রতিযোগিতা, ঋণ ও রোগ নির্দেশ করে; মঙ্গল ও শনি শৃঙ্খলার মাধ্যমে বাধা জয়ে সাহায্য করে।' },
      hi: { note: 'षष्ठ भाव (अरि भाव) नौकरी, दिनचर्या, प्रतिस्पर्धा, कर्ज और रोगों को दर्शाता है; मंगल व शनि अनुशासन से बाधाओं पर विजय दिलाते हैं।' },
    },
    '7': {
      bn: { note: '৭ম ভাব (কলত্র ভাব) বিবাহ, জীবনসঙ্গী, ব্যবসায়িক অংশীদারিত্ব ও সামাজিক সম্পর্ক বোঝায়; শুক্র, বৃহস্পতি ও ৭ম পতি দাম্পত্য সামঞ্জস্য গড়ে তোলে।' },
      hi: { note: 'सप्तम भाव (कलत्र भाव) विवाह, जीवनसाथी, व्यापारिक साझेदारी और सामाजिक संबंध दर्शाता है; शुक्र, गुरु व सप्तमेश दांपत्य सुख तय करते हैं।' },
    },
    '8': {
      bn: { note: '৮ম ভাব (রন্ধ্র ভাব) আয়ু, আকস্মিক পরিবর্তন, উত্তরাধিকার, গবেষণা ও গুপ্তবিদ্যার কারক; শনি ও ৮ম পতি সংকট কাটিয়ে ওঠার শক্তি দেয়।' },
      hi: { note: 'अष्टम भाव (रंध्र भाव) आयु, आकस्मिक परिवर्तन, पैतृक संपत्ति, शोध और गूढ़ ज्ञान दर्शाता है; शनि व अष्टमेश संकट से उबरने की शक्ति देते हैं।' },
    },
    '9': {
      bn: { note: '৯ম ভাব (ভাগ্য ভাব) ভাগ্য, পিতা, গুরুজন, উচ্চশিক্ষা, দূরভ্রমণ ও ধর্মবোধ নির্দেশ করে; সূর্য ও বৃহস্পতি সৎপথে ভাগ্যোদয় ঘটায়।' },
      hi: { note: 'नवम भाव (भाग्य भाव) भाग्य, पिता, गुरु, उच्च शिक्षा, लंबी यात्रा और धर्म का प्रतीक है; सूर्य व गुरु सद्मार्ग से भाग्योदय करते हैं।' },
    },
    '10': {
      bn: { note: '১০ম ভাব (কর্ম ভাব) পেশা, সামাজিক সম্মান, ক্ষমতা ও কর্মক্ষেত্রের সাফল্য বোঝায়; সূর্য, শনি, বুধ ও ১০ম পতি পেশাগত উন্নতি ঘটায়।' },
      hi: { note: 'दशम भाव (कर्म भाव) करियर, पद-प्रतिष्ठा, अधिकार और कर्मफल दर्शाता है; सूर्य, शनि, बुध व दशमेश व्यावसायिक उन्नति दिलाते हैं।' },
    },
    '11': {
      bn: { note: '১১শ ভাব (লাভ ভাব) একাধিক আয়ের উৎস, ইচ্ছাপূরণ, বড় ভাইবোন ও বন্ধুমহলের সহযোগিতা নির্দেশ করে; ১১শ পতি ও বৃহস্পতি লাভ বাড়ায়।' },
      hi: { note: 'एकादश भाव (लाभ भाव) आय के विविध स्रोत, इच्छापूर्ति, बड़े भाई-बहन और मित्र नेटवर्क दर्शाता है; एकादशेश व गुरु लाभ बढ़ाते हैं।' },
    },
    '12': {
      bn: { note: '১২শ ভাব (ব্যয় ভাব) খরচ, বিদেশবাস, নিদ্রা, একাকীত্ব, দান ও আধ্যাত্মিক মুক্তির কারক; ১২শ পতি ও কেতু বস্তুগত ব্যয় ও অন্তর্দৃষ্টির ভারসাম্য রাখে।' },
      hi: { note: 'द्वादश भाव (व्यय भाव) खर्च, विदेश प्रवास, निद्रा, दान और मोक्ष का कारक है; द्वादशेश व केतु भौतिक व्यय और आध्यात्मिक प्रगति में संतुलन रखते हैं।' },
    },
  },
  topic: {
    marriage: {
      bn: {
        good: '২য়, ৭ম ও ১১শ ভাবের শুভ সংযোগ এবং শুক্র/বৃহস্পতির অনুগ্রহে সময়মতো বিবাহ, পারস্পরিক বোঝাপড়া ও স্থায়ী দাম্পত্য সুখ আসে।',
        moderate: '৭ম ভাবে মিশ্র প্রভাব থাকলে ধৈর্য ও সঠিক কুষ্টি বিচারের পর বিবাহ হয়; খোলামেলা আলোচনা ছোট ভুলবোঝাবুঝি দূর করে।',
        bad: '৬ষ্ঠ, ৮ম বা ১২শ ভাব, শনি বা রাহুর প্রভাবে বিবাহে বিলম্ব বা সম্পর্কে টানাপোড়েন হতে পারে; যথাযথ মিলন বিচার ও ধৈর্য জরুরি।',
      },
      hi: {
        good: 'द्वितीय, सप्तम और एकादश भाव का शुभ योग तथा शुक्र/गुरु की कृपा समय पर विवाह, आपसी समझ और स्थायी सुख लाती है।',
        moderate: 'सप्तम भाव में मिश्रित प्रभाव होने पर धैर्य और सही मिलान के बाद विवाह होता है; स्पष्ट संवाद से छोटे मतभेद दूर रहते हैं।',
        bad: 'षष्ठ, अष्टम या द्वादश भाव, शनि या राहु के प्रभाव से विवाह में देरी या तनाव हो सकता है; धैर्य और सही कुंडली मिलान आवश्यक है।',
      },
    },
    spouse: {
      bn: {
        title: 'জীবনসঙ্গী ও দাম্পত্য স্বভাব',
        good: 'শুভ ৭ম পতি, শুক্র ও বৃহস্পতি যত্নশীল, সহযোগী ও বিশ্বস্ত জীবনসঙ্গী নির্দেশ করে যিনি জীবনে স্থিতিশীলতা ও সমৃদ্ধি আনেন।',
        moderate: '৭ম ভাবে মিশ্র প্রভাব থাকলে বাস্তববাদী জীবনসঙ্গী মেলে; স্বভাবে সামান্য ভিন্নতা থাকলেও পারস্পরিক শ্রদ্ধায় তা মিটে যায়।',
        bad: '৭ম ভাব বা শুক্র/বৃহস্পতি পীড়িত হলে অহংবোধ বা যোগাযোগের ঘাটতি হতে পারে; সহানুভূতি ও ধৈর্য সম্পর্ক দৃঢ় করে।',
        practical: [
          'বাহ্যিক বিষয়ের চেয়ে অভিন্ন মূল্যবোধ, মানসিক পরিপক্বতা ও সৎ যোগাযোগকে অগ্রাধিকার দিন',
          'বিয়ের আগেই আর্থিক অভ্যাস, পারিবারিক দায়িত্ব ও ক্যারিয়ার পরিকল্পনা নিয়ে খোলামেলা কথা বলুন',
          'দৈনন্দিন দাম্পত্য জীবনে পারস্পরিক সম্মান ও ব্যক্তিগত পরিসর বজায় রাখুন',
        ],
      },
      hi: {
        title: 'जीवनसाथी एवं दांपत्य स्वभाव',
        good: 'शुभ सप्तमेश, शुक्र और गुरु एक देखभाल करने वाले, सहयोगी और निष्ठावान जीवनसाथी का संकेत देते हैं जो स्थिरता लाते हैं।',
        moderate: 'सप्तम भाव में मिश्रित प्रभाव से व्यावहारिक जीवनसाथी मिलता है; स्वभाव के छोटे अंतर आपसी सम्मान से सुलझ जाते हैं।',
        bad: 'सप्तम भाव या शुक्र/गुरु पर अशुभ प्रभाव से अहं या संवाद की कमी हो सकती है; धैर्य और सहानुभूति रिश्ता मजबूत करते हैं।',
        practical: [
          'बाहरी दिखावे की बजाय समान जीवन मूल्यों, भावनात्मक परिपक्वता और ईमानदार संवाद को महत्व दें',
          'विवाह से पहले आर्थिक आदतों, पारिवारिक जिम्मेदारियों और करियर योजनाओं पर खुलकर बात करें',
          'दैनिक दांपत्य जीवन में आपसी सम्मान और व्यक्तिगत स्थान बनाए रखें',
        ],
      },
    },
    children: {
      bn: {
        good: '৫ম ও ৯ম ভাবের শুভ শক্তি ও সবল বৃহস্পতি সন্তানসুখ, সুস্থ বৃদ্ধি ও সন্তানের সাফল্যে গর্ব এনে দেয়।',
        moderate: '৫ম ভাব মাঝারি থাকলে পরিবারে স্বাভাবিক অগ্রগতি হয়; ধৈর্য ও সময়মতো চিকিৎসকের পরামর্শ পরিকল্পনা সহজ করে।',
        bad: '৫ম ভাব বা বৃহস্পতির ওপর পাপপ্রভাব থাকলে সন্তানলাভে বিলম্ব বা সন্তানের স্বাস্থ্য/পড়াশোনা নিয়ে চিন্তা হতে পারে।',
      },
      hi: {
        good: 'पंचम व नवम भाव की शुभ स्थिति और बली गुरु संतान सुख, उत्तम स्वास्थ्य तथा संतान की उपलब्धियों से गौरव दिलाते हैं।',
        moderate: 'पंचम भाव मध्यम होने पर सामान्य पारिवारिक प्रगति होती है; धैर्य और समय पर चिकित्सीय सलाह से योजना सफल होती है।',
        bad: 'पंचम भाव या गुरु पर अशुभ प्रभाव से संतान प्राप्ति में देरी या संतान के स्वास्थ्य व शिक्षा को लेकर चिंता रह सकती है।',
      },
    },
    career: {
      bn: {
        good: '১০ম, ১১শ ও ৬ষ্ঠ ভাবের সাথে শনি/সূর্য/বুধের শুভ সংযোগ পদোন্নতি, কর্তৃত্ব ও লাভজনক পেশাগত উন্নতি আনে।',
        moderate: 'কর্মক্ষেত্রে ভারসাম্যপূর্ণ যোগ থাকলে নিয়মিত দক্ষতা বৃদ্ধির মাধ্যমে স্থির উন্নতি হয়; মিশ্র দশায় তাড়াহুড়ো করে চাকরি বদলাবেন না।',
        bad: '১০ম পতির ওপর ৮ম/১২শ ভাবের চাপে কর্মক্ষেত্রে মতবিরোধ, স্বীকৃতিতে বিলম্ব বা আকস্মিক পরিবর্তনের সাথে মানিয়ে নিতে হতে পারে।',
      },
      hi: {
        good: 'दशम, एकादश और षष्ठ भाव के साथ शनि/सूर्य/बुध का शुभ योग पदोन्नति, अधिकार और लाभदायक करियर वृद्धि लाता है।',
        moderate: 'संतुलित करियर योग निरंतर कौशल विकास से स्थिर प्रगति दर्शाते हैं; मिश्रित दशा में जल्दबाजी में नौकरी न बदलें।',
        bad: 'दशमेश पर अष्टम/द्वादश भाव का दबाव कार्यस्थल पर मतभेद, पहचान में देरी या अचानक बदलाव ला सकता है।',
      },
    },
    health: {
      bn: {
        good: 'সবল লগ্ন, সূর্য ও চন্দ্র ভালো প্রাণশক্তি, রোগপ্রতিরোধ ক্ষমতা ও ছোটখাটো অসুস্থতা থেকে দ্রুত আরোগ্য দেয়।',
        moderate: 'স্বাস্থ্য মোটামুটি সামঞ্জস্যপূর্ণ থাকে; নিয়মিত ঘুম, সুষম খাদ্য ও মানসিক চাপ নিয়ন্ত্রণ করলে ক্লান্তি দূরে থাকে।',
        bad: '৬ষ্ঠ, ৮ম বা ১২শ ভাবের দশা চললে ক্লান্তি, মানসিক চাপ বা বারবার অসুস্থতা দেখা দিতে পারে; নিয়মিত স্বাস্থ্য পরীক্ষা ও চিকিৎসা জরুরি।',
      },
      hi: {
        good: 'बली लग्न, सूर्य और चंद्र उत्तम जीवनशक्ति, रोग प्रतिरोधक क्षमता और रोगों से शीघ्र स्वास्थ्य लाभ देते हैं।',
        moderate: 'स्वास्थ्य सामान्यतः ठीक रहता है; नियमित नींद, संतुलित आहार और तनाव प्रबंधन से मौसमी थकान दूर रहती है।',
        bad: 'षष्ठ, अष्टम या द्वादश भाव की दशा में थकान, तनाव या स्वास्थ्य समस्याएं उभर सकती हैं; नियमित जांच और उपचार को प्राथमिकता दें।',
      },
    },
    father: {
      bn: {
        good: 'সবল ৯ম ভাব ও সূর্য পিতার স্নেহ-পরামর্শ, পিতার সুস্বাস্থ্য এবং গুরুজনদের আশীর্বাদ নির্দেশ করে।',
        moderate: '৯ম ভাবে মিশ্র প্রভাব থাকলে পিতার সাথে সম্পর্ক স্থির থাকে, তবে মতামতে প্রজন্মগত পার্থক্য থাকতে পারে।',
        bad: '৯ম ভাব বা সূর্যের ওপর পাপপ্রভাব থাকলে পিতার স্বাস্থ্যের অতিরিক্ত যত্ন এবং কথাবার্তায় শ্রদ্ধাশীল ধৈর্য প্রয়োজন।',
      },
      hi: {
        good: 'बली नवम भाव और सूर्य पिता के सहयोगी मार्गदर्शन, उत्तम पैतृक स्वास्थ्य और बड़ों के आशीर्वाद का संकेत देते हैं।',
        moderate: 'नवम भाव में मिश्रित प्रभाव से पिता के साथ संबंध स्थिर रहते हैं, यद्यपि विचारों में कुछ अंतर हो सकता है।',
        bad: 'नवम भाव या सूर्य पर अशुभ प्रभाव होने पर पिता के स्वास्थ्य की विशेष देखभाल और संवाद में विनम्र धैर्य रखें।',
      },
    },
    mother: {
      bn: {
        good: 'সুস্থিত ৪র্থ ভাব ও চন্দ্র মায়ের স্নেহ, মানসিক নিরাপত্তা ও শান্তিপূর্ণ গৃহপরিবেশ প্রদান করে।',
        moderate: '৪র্থ ভাবে মিশ্র প্রভাব থাকলে ঘরোয়া জীবন স্বাভাবিক থাকে; নিয়মিত যত্ন ও সময় দিলে মায়ের স্বাস্থ্য ও শান্তি বজায় থাকে।',
        bad: '৪র্থ ভাব বা চন্দ্র পীড়িত হলে মানসিক অস্থিরতা বা মায়ের স্বাস্থ্যের প্রতি অতিরিক্ত মনোযোগ দেওয়ার প্রয়োজন হতে পারে।',
      },
      hi: {
        good: 'शुभ चतुर्थ भाव और चंद्र माता का स्नेह, भावनात्मक सुरक्षा और शांत घरेलू वातावरण प्रदान करते हैं।',
        moderate: 'चतुर्थ भाव में मिश्रित प्रभाव से पारिवारिक जीवन सामान्य रहता है; नियमित देखभाल से माता का स्वास्थ्य स्थिर रहता है।',
        bad: 'चतुर्थ भाव या चंद्र पीड़ित होने पर मानसिक बेचैनी या माता के स्वास्थ्य पर विशेष ध्यान देने की आवश्यकता होती है।',
      },
    },
    friends: {
      bn: {
        good: '১১শ ভাব ও বুধের শুভ প্রভাবে বিশ্বস্ত বন্ধু, সহায়ক নেটওয়ার্ক এবং যৌথ কাজের সুযোগ লাভ হয়।',
        moderate: 'স্বাভাবিক বন্ধুমহল; সম্পর্ক সুন্দর রাখতে বাস্তবসম্মত প্রত্যাশা ও স্বচ্ছ আর্থিক লেনদেন বজায় রাখুন।',
        bad: '১১শ ভাবের সাথে ৬ষ্ঠ/৮ম/১২শ সংযোগ থাকলে বন্ধুমহলে ভুলবোঝাবুঝি বা স্বার্থপর মানুষের থেকে সতর্ক থাকা উচিত।',
      },
      hi: {
        good: 'एकादश भाव और बुध पर शुभ प्रभाव निष्ठावान मित्र, सहायक नेटवर्क और सहयोगी अवसर दिलाता है।',
        moderate: 'सामान्य मित्र मंडली; सद्भाव बनाए रखने के लिए अपेक्षाएं व्यावहारिक और आर्थिक लेन-देन पारदर्शी रखें।',
        bad: 'एकादश भाव से षष्ठ/अष्टम/द्वादश का संबंध मित्रों में गलतफहमी या अविश्वसनीय लोगों से सावधान रहने का संकेत देता है।',
      },
    },
    siblings: {
      bn: {
        good: 'সবল ৩য় ভাব ও মঙ্গল ভাইবোনদের মধ্যে উষ্ণ সম্পর্ক, পারস্পরিক সাহস ও বাস্তব সহযোগিতা বৃদ্ধি করে।',
        moderate: 'ভাইবোনদের সাথে সম্পর্ক মোটামুটি ভালো থাকে; স্পষ্ট কথাবার্তা দায়িত্ব ভাগাভাগির ছোটখাটো মতভেদ দূর করে।',
        bad: '৩য় ভাব বা মঙ্গলে চাপ থাকলে ভাইবোনদের সাথে দূরত্ব বা মতবিরোধ হতে পারে; সম্পত্তি ও আর্থিক বিষয় লিখিতভাবে স্পষ্ট রাখুন।',
      },
      hi: {
        good: 'बली तृतीय भाव और मंगल भाई-बहनों के बीच स्नेह, आपसी साहस और व्यावहारिक सहयोग बढ़ाते हैं।',
        moderate: 'भाई-बहनों से संबंध सामान्यतः मधुर रहते हैं; स्पष्ट संवाद से छोटे मतभेद आसानी से सुलझ जाते हैं।',
        bad: 'तृतीय भाव या मंगल पर तनाव से भाई-बहनों में दूरी या विवाद हो सकता है; संपत्ति व आर्थिक मामले लिखित रूप में स्पष्ट रखें।',
      },
    },
    relatives: {
      bn: {
        good: '৩য়, ৪র্থ ও ১১শ ভাবের সামঞ্জস্য আত্মীয়স্বজনের সহযোগিতা, পারিবারিক উষ্ণতা ও সময়মতো সাহায্য এনে দেয়।',
        moderate: 'আত্মীয়দের সাথে ভারসাম্যপূর্ণ সম্পর্ক থাকে; ভদ্র সীমারেখা বজায় রাখলে ও গুজব এড়িয়ে চললে সম্পর্ক মসৃণ থাকে।',
        bad: '৪র্থ ভাবে অশুভ গোচর বা দশায় পারিবারিক বিবাদ বা সম্পত্তি নিয়ে টানাপোড়েন হতে পারে; শান্ত ও নিরপেক্ষ থাকুন।',
      },
      hi: {
        good: 'तृतीय, चतुर्थ और एकादश भाव का तालमेल रिश्तेदारों से सहयोग, पारिवारिक स्नेह और समय पर सहायता दिलाता है।',
        moderate: 'परिवार में संतुलित व्यवहार रहता है; शालीन सीमाएं रखने और अफवाहों से बचने से संबंध मधुर बने रहते हैं।',
        bad: 'चतुर्थ भाव पर अशुभ गोचर या दशा से पारिवारिक विवाद या संपत्ति तनाव उभर सकता है; शांत और तटस्थ रहें।',
      },
    },
    education: {
      bn: {
        good: 'সবল ৪র্থ, ৫ম ও ৯ম ভাব এবং বুধ-বৃহস্পতির কৃপায় তীক্ষ্ণ মেধা, পরীক্ষায় সাফল্য ও উচ্চশিক্ষায় কৃতিত্ব আসে।',
        moderate: 'নিয়মিত অধ্যবসায়ের মাধ্যমে পড়াশোনায় স্থির উন্নতি হয়; পরিকল্পিত রিভিশন ও শিক্ষকের পরামর্শ ভালো ফল দেয়।',
        bad: '৪র্থ/৫ম ভাবে ৬ষ্ঠ/৮ম/১২শ প্রভাব থাকলে মনোযোগের ঘাটতি বা পরীক্ষায় উদ্বেগ হতে পারে; নির্দিষ্ট রুটিন মেনে চলুন।',
      },
      hi: {
        good: 'बली चतुर्थ, पंचम व नवम भाव तथा बुध-गुरु की कृपा से तीव्र बुद्धि, परीक्षा में सफलता और उच्च शैक्षणिक सम्मान मिलता है।',
        moderate: 'अनुशासित अध्ययन से शैक्षणिक प्रगति स्थिर रहती है; नियमित अभ्यास और गुरुजनों का मार्गदर्शन श्रेष्ठ फल देता है।',
        bad: 'चतुर्थ/पंचम भाव पर षष्ठ/अष्टम/द्वादश प्रभाव से पढ़ाई में व्यवधान या परीक्षा का तनाव हो सकता है; नियमित दिनचर्या अपनाएं।',
      },
    },
    foreign: {
      bn: {
        good: 'সক্রিয় ১২শ, ৯ম ও ৩য় ভাব এবং রাহু বা চন্দ্রের অনুগ্রহে সহজে ভিসা, বিদেশ ভ্রমণ ও আন্তর্জাতিক ক্যারিয়ারে উন্নতি হয়।',
        moderate: 'আংশিক বিদেশ যোগ থাকলে স্বল্পমেয়াদি বিদেশ ভ্রমণ বা রিমোট আন্তর্জাতিক কাজের সুযোগ মেলে; কাগজপত্র ভালোভাবে যাচাই করুন।',
        bad: '২য়/৪র্থ ভাবের প্রবল টান বা ৮ম ভাবের বাধায় ভিসা প্রক্রিয়ায় দেরি হতে পারে; সরকারি নথিপত্র ভালোভাবে পরীক্ষা করুন।',
      },
      hi: {
        good: 'सक्रिय द्वादश, नवम और तृतीय भाव के साथ राहु या चंद्र का सहयोग सुगम वीजा, विदेश यात्रा और अंतरराष्ट्रीय करियर वृद्धि देता है।',
        moderate: 'आंशिक विदेश योग होने पर अल्पकालिक विदेश यात्रा या रिमोट अंतरराष्ट्रीय कार्य के अवसर मिलते हैं; दस्तावेज़ पूरे रखें।',
        bad: 'द्वितीय/चतुर्थ भाव के प्रबल बंधन या अष्टम भाव की बाधा से वीजा प्रक्रिया धीमी हो सकती है; आधिकारिक कागजात की सावधानी से जांच करें।',
      },
    },
  },
  kp_topic: {
    marriage: {
      bn: {
        good: '৭ম কাস্পের সাব-লর্ড ২, ৭ ও ১১ ভাবের সূচক হলে বিবাহ, সুখী দাম্পত্য ও পরিবার বৃদ্ধির প্রবল যোগ তৈরি হয়।',
        moderate: 'মিশ্র সূচক (যেমন ২, ৭, ১১-এর সাথে ১ বা ৬) থাকলে প্রাথমিক বিলম্ব বা আলোচনার পর বিবাহ সম্পন্ন হয়।',
        bad: '৭ম কাস্পের সাব-লর্ড ২, ৭, ১১ ছাড়া শুধু ১, ৬, ১০ সূচক হলে বিবাহে বাধা, বিলম্ব বা মতানৈক্যের প্রবণতা দেখা দেয়।',
      },
      hi: {
        good: 'सप्तम कस्प का सब-लॉर्ड 2, 7 और 11 भावों का सूचक हो तो विवाह, सुखद दांपत्य और परिवार वृद्धि का प्रबल योग बनता है।',
        moderate: 'मिश्रित सूचक (जैसे 2, 7, 11 के साथ 1 या 6) होने पर प्रारंभिक देरी या विचार-विमर्श के बाद विवाह होता है।',
        bad: 'सप्तम कस्प का सब-लॉर्ड 2, 7, 11 के बिना केवल 1, 6, 10 का सूचक हो तो विवाह में बाधा, देरी या मतभेद की संभावना रहती है।',
      },
    },
    children: {
      bn: {
        good: '৫ম কাস্পের সাব-লর্ড ২, ৫ ও ১১ ভাবের সূচক হলে সন্তানলাভ, সুস্থ সন্তান ও পারিবারিক আনন্দ নিশ্চিত হয়।',
        moderate: '৫ম কাস্পে মিশ্র সূচক থাকলে ধৈর্য ও অনুকূল দশা-ভুক্তিতে চিকিৎসা সহায়তাসহ সন্তান যোগ আসে।',
        bad: '৫ম কাস্পের সাব-লর্ড ১, ৪, ১০ ভাবের সূচক হলে সন্তানলাভে বিলম্ব বা বাধা আসে; প্রতিকারের পাশাপাশি বিশেষজ্ঞ চিকিৎসকের পরামর্শ নিন।',
      },
      hi: {
        good: 'पंचम कस्प का सब-लॉर्ड 2, 5 और 11 भावों का सूचक हो तो संतान प्राप्ति, स्वस्थ संतान और पारिवारिक सुख मिलता है।',
        moderate: 'पंचम कस्प में मिश्रित सूचक होने पर धैर्य और शुभ दशा-भुक्ति में चिकित्सकीय सहायता से संतान योग बनता है।',
        bad: 'पंचम कस्प का सब-लॉर्ड 1, 4, 10 का सूचक हो तो संतान प्राप्ति में देरी या बाधा आती है; उपायों के साथ विशेषज्ञ चिकित्सक की सलाह लें।',
      },
    },
    career: {
      bn: {
        good: '১০ম কাস্পের সাব-লর্ড ২, ৬, ১০ ও ১১ ভাবের সূচক হলে কর্মক্ষেত্রে দ্রুত উন্নতি, পদোন্নতি ও স্থায়ী আয় নিশ্চিত হয়।',
        moderate: '১০ম কাস্পে মিশ্র সূচক থাকলে কাজকর্ম স্থির থাকে তবে মাঝে মাঝে দায়িত্ব পরিবর্তন হতে পারে; শুভ ভুক্তিতে বড় সিদ্ধান্ত নিন।',
        bad: '১০ম কাস্পের সাব-লর্ড ৫, ৮, ৯, ১২ সূচক হলে চাকরিতে অস্থিরতা, কর্মক্ষেত্রে বাধা বা হঠাৎ পরিবর্তনের সতর্কতা থাকে।',
      },
      hi: {
        good: 'दशम कस्प का सब-लॉर्ड 2, 6, 10 और 11 भावों का सूचक हो तो करियर में उन्नति, पदोन्नति और स्थिर आय मिलती है।',
        moderate: 'दशम कस्प में मिश्रित सूचक होने पर कार्य स्थिर रहता है परंतु समय-समय पर भूमिका बदल सकती है; शुभ भुक्ति में बड़े कदम उठाएं।',
        bad: 'दशम कस्प का सब-लॉर्ड 5, 8, 9, 12 का सूचक हो तो नौकरी में अस्थिरता, कार्यस्थल की बाधा या अचानक बदलाव का संकेत रहता है।',
      },
    },
    money: {
      bn: {
        good: '২য় কাস্পের সাব-লর্ড ২, ৬, ১০ ও ১১ ভাবের সূচক হলে ভালো অর্থপ্রবাহ, সঞ্চয় বৃদ্ধি ও আর্থিক লাভ হয়।',
        moderate: '২য় কাস্পে মিশ্র সূচক থাকলে আয় ও ব্যয় সমান থাকে; সুশৃঙ্খল বাজেট মেনে চললে অর্থসংকট এড়ানো যায়।',
        bad: '২য় কাস্পের সাব-লর্ড ৫, ৮, ১২ সূচক হলে অতিরিক্ত খরচ, আর্থিক চাপ বা ফাটকা বিনিয়োগে ক্ষতির আশঙ্কা থাকে।',
      },
      hi: {
        good: 'द्वितीय कस्प का सब-लॉर्ड 2, 6, 10 और 11 भावों का सूचक हो तो उत्तम धन प्रवाह, बचत वृद्धि और आर्थिक लाभ होता है।',
        moderate: 'द्वितीय कस्प में मिश्रित सूचक होने पर आय और व्यय संतुलित रहते हैं; अनुशासित बजट से नकदी संकट नहीं होता।',
        bad: 'द्वितीय कस्प का सब-लॉर्ड 5, 8, 12 का सूचक हो तो भारी खर्च, आर्थिक दबाव या सट्टेबाजी में हानि की आशंका रहती है।',
      },
    },
    foreign: {
      bn: {
        good: '১২শ কাস্পের সাব-লর্ড ৩, ৯ ও ১২ ভাবের সূচক হলে বিদেশ ভ্রমণ, ভিসা সাফল্য ও বিদেশে স্থায়ী বসবাসের প্রবল যোগ হয়।',
        moderate: '১২শ কাস্পে মিশ্র সূচক থাকলে স্বল্পমেয়াদি বিদেশ সফর বা কাজের ভ্রমণ শেষে দেশে ফেরার যোগ বোঝায়।',
        bad: '১২শ কাস্পের সাব-লর্ড ২, ৪, ১১ সূচক হলে নিজ দেশে থাকা অনুকূল হয় এবং বিদেশ যাত্রায় বিলম্ব ঘটে।',
      },
      hi: {
        good: 'द्वादश कस्प का सब-लॉर्ड 3, 9 और 12 भावों का सूचक हो तो विदेश यात्रा, वीजा सफलता और विदेश में बसने का प्रबल योग बनता है।',
        moderate: 'द्वादश कस्प में मिश्रित सूचक होने पर अस्थायी विदेश यात्रा या कार्य-प्रवास के बाद स्वदेश लौटने का संकेत मिलता है।',
        bad: 'द्वादश कस्प का सब-लॉर्ड 2, 4, 11 का सूचक हो तो स्वदेश में रहना अनुकूल रहता है और विदेश गमन में देरी होती है।',
      },
    },
    education: {
      bn: {
        good: '৪র্থ কাস্পের সাব-লর্ড ৪, ৯ ও ১১ ভাবের সূচক হলে পরীক্ষায় কৃতিত্ব, উচ্চতর ডিগ্রি ও শিক্ষাগত সাফল্য আসে।',
        moderate: '৪র্থ কাস্পে মিশ্র সূচক থাকলে ধারাবাহিক অনুশীলন ও অতিরিক্ত মনোযোগে পড়াশোনায় ভালো ফল পাওয়া যায়।',
        bad: '৪র্থ কাস্পের সাব-লর্ড ৩, ৮, ১২ সূচক হলে পড়াশোনায় বিরতি, মনঃসংযোগের অভাব বা পরীক্ষায় বাধার আশঙ্কা থাকে।',
      },
      hi: {
        good: 'चतुर्थ कस्प का सब-लॉर्ड 4, 9 और 11 भावों का सूचक हो तो परीक्षा में श्रेष्ठ सफलता और उच्च डिग्री की प्राप्ति होती है।',
        moderate: 'चतुर्थ कस्प में मिश्रित सूचक होने पर अतिरिक्त एकाग्रता और व्यवस्थित तैयारी से पढ़ाई में स्थिर प्रगति होती है।',
        bad: 'चतुर्थ कस्प का सब-लॉर्ड 3, 8, 12 का सूचक हो तो पढ़ाई में व्यवधान, भटकाव या परीक्षा में अवरोध की आशंका रहती है।',
      },
    },
    property: {
      bn: {
        good: '৪র্থ কাস্পের সাব-লর্ড ৪, ১১ ও ১২ ভাবের সূচক হলে জমি, বাড়ি, ফ্ল্যাট বা গাড়ি কেনার এবং স্থায়ী সুখের যোগ তৈরি হয়।',
        moderate: '৪র্থ কাস্পে মিশ্র সূচক থাকলে আইনি কাগজপত্র ভালোভাবে যাচাইয়ের পর ধাপে ধাপে সম্পত্তি ক্রয় বা সংস্কার হয়।',
        bad: '৪র্থ কাস্পের সাব-লর্ড ৩, ৫, ১০ সূচক হলে সম্পত্তি কেনায় বিলম্ব, বিবাদ বা সম্পদ বিক্রির প্রবণতা দেখা দেয়।',
      },
      hi: {
        good: 'चतुर्थ कस्प का सब-लॉर्ड 4, 11 और 12 भावों का सूचक हो तो भूमि, मकान, फ्लैट या वाहन खरीदने और सुख भोगने का योग बनता है।',
        moderate: 'चतुर्थ कस्प में मिश्रित सूचक होने पर कानूनी जांच के बाद धीरे-धीरे संपत्ति क्रय या नवीनीकरण संभव होता है।',
        bad: 'चतुर्थ कस्प का सब-लॉर्ड 3, 5, 10 का सूचक हो तो संपत्ति खरीदने में देरी, विवाद या संपत्ति बेचने की स्थिति बनती है।',
      },
    },
    health: {
      bn: {
        good: '১ম কাস্পের সাব-লর্ড ১, ৫ ও ১১ ভাবের সূচক হলে সুস্বাস্থ্য, শক্তিশালী রোগপ্রতিরোধ ক্ষমতা ও দ্রুত আরোগ্য লাভ হয়।',
        moderate: '১ম কাস্পে মিশ্র সূচক থাকলে স্বাস্থ্য সাধারণত সামঞ্জস্যপূর্ণ থাকে; নিয়মিত জীবনযাপন শক্তি বজায় রাখে।',
        bad: '১ম কাস্পের সাব-লর্ড ৬, ৮, ১২ সূচক হলে নিয়মিত স্বাস্থ্য পরীক্ষা, বিশ্রাম ও সুশৃঙ্খল চিকিৎসার বিশেষ প্রয়োজন হয়।',
      },
      hi: {
        good: 'प्रथम कस्प का सब-लॉर्ड 1, 5 और 11 भावों का सूचक हो तो उत्तम स्वास्थ्य, मजबूत प्रतिरक्षा और शीघ्र स्वास्थ्य लाभ मिलता है।',
        moderate: 'प्रथम कस्प में मिश्रित सूचक होने पर स्वास्थ्य सामान्य रहता है; नियमित दिनचर्या से ऊर्जा संतुलित रहती है।',
        bad: 'प्रथम कस्प का सब-लॉर्ड 6, 8, 12 का सूचक हो तो नियमित स्वास्थ्य जांच, विश्राम और अनुशासित देखभाल की आवश्यकता रहती है।',
      },
    },
  },
};

function mergeMissingRuleFields(existing, canonical) {
  if (!existing || typeof existing !== 'object' || !canonical || typeof canonical !== 'object') return false;
  let changed = false;
  for (const [k, cv] of Object.entries(canonical)) {
    if (k === 'i18n') continue;
    const ev = existing[k];
    const isEmptyStr = typeof ev === 'string' && !ev.trim();
    const isEmptyArr = Array.isArray(ev) && ev.length === 0;
    if (ev === undefined || ev === null || isEmptyStr || isEmptyArr) {
      if (cv !== undefined && cv !== null) {
        existing[k] = JSON.parse(JSON.stringify(cv));
        changed = true;
      }
    }
  }

  const nativeCat = ruleKey && NATIVE_I18N_ADDITIONS[category] && NATIVE_I18N_ADDITIONS[category][String(ruleKey)];
  if (nativeCat) {
    for (const lc of ['bn', 'hi']) {
      if (nativeCat[lc]) {
        for (const [fk, fv] of Object.entries(nativeCat[lc])) {
          const cur = dataObj.i18n[lc][fk];
          const isBlank = !cur || (typeof cur === 'string' && !cur.trim()) || (Array.isArray(cur) && cur.length === 0);
          const re = lc === 'bn' ? /[\u0980-\u09FF]/ : /[\u0900-\u097F]/;
          const lacksScript = (typeof cur === 'string' && !re.test(cur)) || (Array.isArray(cur) && cur.some((x) => typeof x === 'string' && !re.test(x)));
          if (isBlank || lacksScript) {
            dataObj.i18n[lc][fk] = JSON.parse(JSON.stringify(fv));
            changed = true;
          }
        }
      }
    }
  }
  return changed;
}

function populateRuleI18n(category, dataObj, ruleKey) {
  if (!dataObj || typeof dataObj !== 'object') return false;
  let changed = false;
  if (!dataObj.i18n || typeof dataObj.i18n !== 'object') {
    dataObj.i18n = { bn: {}, hi: {} };
    changed = true;
  }
  if (!dataObj.i18n.bn) { dataObj.i18n.bn = {}; changed = true; }
  if (!dataObj.i18n.hi) { dataObj.i18n.hi = {}; changed = true; }

  for (const [k, v] of Object.entries(dataObj)) {
    if (NON_TEXT_KEYS.has(k)) continue;
    if (typeof v === 'string' && v.trim()) {
      const bnVal = trSeed(v, 'bn');
      const hiVal = trSeed(v, 'hi');
      if (needsUpgrade(dataObj.i18n.bn[k], bnVal, 'bn')) { dataObj.i18n.bn[k] = bnVal; changed = true; }
      if (needsUpgrade(dataObj.i18n.hi[k], hiVal, 'hi')) { dataObj.i18n.hi[k] = hiVal; changed = true; }
    } else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') {
      const bnArr = trSeed(v, 'bn');
      const hiArr = trSeed(v, 'hi');
      if (needsUpgrade(dataObj.i18n.bn[k], bnArr, 'bn')) { dataObj.i18n.bn[k] = bnArr; changed = true; }
      if (needsUpgrade(dataObj.i18n.hi[k], hiArr, 'hi')) { dataObj.i18n.hi[k] = hiArr; changed = true; }
    }
  }

  if (category === 'nakshatra' && dataObj.padas && typeof dataObj.padas === 'object') {
    const PUR_BN = {
      Dharma: 'ধর্ম, নৈতিকতা, উদ্যোগ ও নেতৃত্ব',
      Artha: 'অর্থ, স্থিতিশীলতা, কর্মদক্ষতা ও বাস্তব উন্নতি',
      Kama: 'যোগাযোগ, সৃজনশীলতা, সামাজিকতা ও ইচ্ছাপূরণ',
      Moksha: 'অন্তর্দৃষ্টি, গবেষণা, আধ্যাত্মিকতা ও মানসিক গভীরতা',
    };
    const PUR_HI = {
      Dharma: 'धर्म, नेतृत्व, नैतिकता और नई पहल',
      Artha: 'अर्थ, व्यावहारिक स्थिरता, कौशल और धन लाभ',
      Kama: 'संवाद, रचनात्मकता, सामाजिक कौशल और इच्छापूर्ति',
      Moksha: 'अंतर्ज्ञान, शोध, आध्यात्मिकता और मानसिक गहराई',
    };
    const lord = dataObj.lord || '';
    for (const pNum of ['1', '2', '3', '4']) {
      const pd = dataObj.padas[pNum];
      if (!pd || typeof pd !== 'object') continue;
      if (!pd.i18n || typeof pd.i18n !== 'object') {
        pd.i18n = { bn: {}, hi: {} };
        changed = true;
      }
      if (!pd.i18n.bn) { pd.i18n.bn = {}; changed = true; }
      if (!pd.i18n.hi) { pd.i18n.hi = {}; changed = true; }
      const nav = pd.navamsha || '';
      const syl = pd.syllable || '';
      const pur = pd.purushartha || '';
      const bnFocus = PUR_BN[pur] || 'উন্নতি ও ভারসাম্য';
      const hiFocus = PUR_HI[pur] || 'प्रगति और संतुलन';
      const bnFallback = {
        good: `পাদ ${pNum} (${nav} নবাংশ, অক্ষর "${syl}", ${pur}): ${bnFocus} ক্ষেত্রে শক্তিশালী শুভ ফল দেয়; ${lord} গ্রহের অনুগ্রহে স্পষ্টতা ও অগ্রগতি আসে।`,
        moderate: `পাদ ${pNum} (${nav} নবাংশ, অক্ষর "${syl}"): ${bnFocus} বিষয়ে মিশ্র ও ভারসাম্যপূর্ণ ফল; নিয়মিত প্রচেষ্টায় ধাপে ধাপে উন্নতি হবে।`,
        bad: `পাদ ${pNum} (${nav} নবাংশ): ${bnFocus} ক্ষেত্রে তাড়াহুড়ো বা অতিরিক্ত মানসিক চাপ এড়িয়ে চলুন; ধৈর্য ও শৃঙ্খলা বজায় রাখুন।`,
      };
      const hiFallback = {
        good: `पद ${pNum} (${nav} नवांश, अक्षर "${syl}", ${pur}): ${hiFocus} के क्षेत्र में प्रबल शुभ फल देता है; ${lord} के प्रभाव से स्पष्टता और उन्नति मिलती है।`,
        moderate: `पद ${pNum} (${nav} नवांश, अक्षर "${syl}"): ${hiFocus} में संतुलित और मिश्रित परिणाम; निरंतर प्रयास से धीरे-धीरे लाभ होगा।`,
        bad: `पद ${pNum} (${nav} नवांश): ${hiFocus} से जुड़े मामलों में जल्दबाजी या अधिक तनाव से बचें; धैर्य और अनुशासन बनाए रखें।`,
      };
      for (const pk of ['good', 'moderate', 'bad']) {
        const bnTr = typeof pd[pk] === 'string' && pd[pk].trim() ? trSeed(pd[pk], 'bn') : '';
        const hiTr = typeof pd[pk] === 'string' && pd[pk].trim() ? trSeed(pd[pk], 'hi') : '';
        const targetBn = /[\u0980-\u09FF]/.test(bnTr) ? bnTr : bnFallback[pk];
        const targetHi = /[\u0900-\u097F]/.test(hiTr) ? hiTr : hiFallback[pk];
        if (needsUpgrade(pd.i18n.bn[pk], targetBn, 'bn')) { pd.i18n.bn[pk] = targetBn; changed = true; }
        if (needsUpgrade(pd.i18n.hi[pk], targetHi, 'hi')) { pd.i18n.hi[pk] = targetHi; changed = true; }
      }
    }
  }
  return changed;
}

exports.populateRuleI18n = populateRuleI18n;

exports.seed = async function seed(knex) {
  const now = new Date().toISOString();

  // 1. Default Super Admin
  const adminUser = adminConfig.defaultUsername || adminConfig.username || 'admin';
  const adminPass = adminConfig.defaultPassword || adminConfig.password || 'adminpass';
  const existingAdmin = await knex('admin_config')
    .where({ username: adminUser })
    .first();
  if (!existingAdmin) {
    const { salt, hash } = hashPassword(adminPass);
    await knex('admin_config')
      .insert({ username: adminUser, password_hash: hash, salt })
      .onConflict('username')
      .ignore();
  }

  // 2. Prediction Rules (Nakshatra, Rashi, House, Planet, Topic, KP, Transit, Numerology, Astro-GPT)

  const ruleEntries = [];
  for (let h = 1; h <= 12; h++) {
    const hr = constants.HOUSE_RESULTS[h] || {};
    const data = {
      theme: constants.HOUSE_THEME[h] || '',
      good: hr.good || [],
      moderate: hr.moderate || [],
      bad: hr.bad || [],
      note: hr.note || '',
    };
    ruleEntries.push(['house', String(h), `House ${h}: ${data.theme}`, data]);
  }
  for (const pName of Object.keys(constants.PLANET_NATURE)) {
    const rem = constants.PLANET_REMEDY[pName] || {};
    const pp = (constants.PLANET_PREDICTIONS && constants.PLANET_PREDICTIONS[pName]) || {};
    ruleEntries.push([
      'planet',
      pName,
      `Planet: ${pName}`,
      {
        nature: constants.PLANET_NATURE[pName] || '',
        good: pp.good || '',
        moderate: pp.moderate || '',
        bad: pp.bad || '',
        mantra: rem.mantra || '',
        daan: rem.daan || '',
        habit: rem.habit || '',
      },
    ]);
  }
  for (const [key, cfg] of Object.entries(constants.TOPICS)) {
    const title = cfg.label || key;
    ruleEntries.push([
      'topic',
      key,
      `Topic: ${title}`,
      {
        title,
        houses: cfg.houses || [],
        karakas: typeof cfg.karakas === 'function' ? cfg.karakas() : (cfg.karakas || []),
        good: cfg.good || '',
        moderate: cfg.moderate || '',
        bad: cfg.bad || '',
        practical: constants.TOPIC_PRACTICAL[key] || [],
      },
    ]);
  }
  for (const [key, cfg] of Object.entries(constants.KP_TOPICS)) {
    const label = cfg.label || key;
    ruleEntries.push([
      'kp_topic',
      key,
      `KP: ${label}`,
      {
        label,
        cusp: cfg.cusp,
        good: cfg.goodText || '',
        moderate: cfg.moderateText || '',
        bad: cfg.badText || '',
        rule: cfg.rule || '',
      },
    ]);
  }
  for (const pName of Object.keys(rashiTransit.PARASHARI_GOOD_NOTES)) {
    ruleEntries.push([
      'transit',
      pName,
      `Transit: ${pName}`,
      {
        goodNote: rashiTransit.PARASHARI_GOOD_NOTES[pName] || '',
        moderateNote: (rashiTransit.PARASHARI_MODERATE_NOTES && rashiTransit.PARASHARI_MODERATE_NOTES[pName]) || '',
        badNote: rashiTransit.PARASHARI_BAD_NOTES[pName] || '',
      },
    ]);
  }
  for (const [nakName, nd] of Object.entries(nakshatraData.NAKSHATRA_DETAILS)) {
    ruleEntries.push(['nakshatra', nakName, `Nakshatra ${nd.index}: ${nakName} (${nd.lord})`, nd]);
  }
  for (const [numKey, nd] of Object.entries(numerology.NUM_DATA)) {
    ruleEntries.push([
      'numerology',
      String(numKey),
      `Numerology ${numKey}: ${nd.planet}`,
      {
        planet: nd.planet,
        trait: nd.trait,
        career: nd.career,
        health: nd.health,
        love: nd.love,
        color: nd.color,
        day: nd.day,
        gem: nd.gem,
        good: nd.good || '',
        moderate: nd.moderate || '',
        bad: nd.bad || '',
        missingRemedy: numerology.MISSING_REMEDY[Number(numKey)] || '',
        yearForecast: numerology.YEAR_FORECAST[Number(numKey)] || '',
      },
    ]);
  }
  for (const pl of numerology.LOSHU_PLANES || []) {
    ruleEntries.push([
      'numerology_plane',
      pl.key,
      `Plane: ${pl.name}`,
      {
        name: pl.name,
        nums: pl.nums,
        desc: pl.desc,
        good: pl.good || '',
        moderate: pl.moderate || '',
        bad: pl.bad || '',
      },
    ]);
  }

  // 12 Rashis (Direction, Distance, Spouse Nature, Career/Business Sectors)
  try {
    const { RASHI_META } = require('../../astroKnowledge');
    for (let rIdx = 0; rIdx < constants.RASHI_NAMES.length; rIdx++) {
      const rName = constants.RASHI_NAMES[rIdx];
      const rm = RASHI_META[rIdx];
      if (!rm) continue;
      ruleEntries.push([
        'rashi',
        rName,
        `Rashi ${rIdx + 1}: ${rName}`,
        {
          dir: rm.dir.en,
          dist: rm.dist.en,
          spouse: rm.spouse.en,
          biz: rm.biz.en,
          i18n: {
            bn: { dir: rm.dir.bn, dist: rm.dist.bn, spouse: rm.spouse.bn, biz: rm.biz.bn },
            hi: { dir: rm.dir.hi, dist: rm.dist.hi, spouse: rm.spouse.hi, biz: rm.biz.hi },
          },
        },
      ]);
    }
  } catch {}

  // Astro-GPT Rules: 12 House Vedic+KP Rules + 4 Core Domain Rules (16 total)
  try {
    const { buildAstroDomainEntries } = require('../../astroDomainRulesSeed');
    for (const entry of buildAstroDomainEntries()) {
      ruleEntries.push(entry);
    }
  } catch {}

  // 144 Rashi x House & 108 Planet x House (Own Sign + Drishti) 3D Matrix Rules
  try {
    const { PLANET_ARCHETYPE, HOUSE_BEHAVIOR } = require('../../astroKnowledge');
    const { buildRashiHouseEntries, buildPlanetHouseEntries } = require('../../matrixRulesSeed');
    for (const entry of buildRashiHouseEntries()) {
      ruleEntries.push(entry);
    }
    for (const entry of buildPlanetHouseEntries(PLANET_ARCHETYPE, HOUSE_BEHAVIOR)) {
      ruleEntries.push(entry);
    }

    const { buildProblemMatrixEntries } = require('../../problemRulesSeed');
    for (const entry of buildProblemMatrixEntries()) {
      ruleEntries.push(entry);
    }
  } catch {}

  for (const [cat, key, title, dataObj] of ruleEntries) {
    const cloned = JSON.parse(JSON.stringify(dataObj));
    populateRuleI18n(cat, cloned, key);
    await knex('prediction_rules')
      .insert({
        category: cat,
        rule_key: key,
        title,
        is_system: 1,
        data_json: JSON.stringify(cloned),
        updated_at: now,
      })
      .onConflict(['category', 'rule_key'])
      .ignore();
  }

  // Backfill missing fields & BN/HI i18n for any existing rows
  const canonicalMap = new Map();
  for (const [cat, key, , dataObj] of ruleEntries) {
    canonicalMap.set(`${cat}::${key}`, dataObj);
  }
  const allRules = await knex('prediction_rules').select('id', 'category', 'rule_key', 'data_json');
  for (const row of allRules) {
    try {
      const parsed = JSON.parse(row.data_json || '{}');
      const canonical = canonicalMap.get(`${row.category}::${row.rule_key}`);
      const merged = canonical ? mergeMissingRuleFields(parsed, canonical) : false;
      const i18nUpdated = populateRuleI18n(row.category, parsed, row.rule_key);
      if (merged || i18nUpdated) {
        await knex('prediction_rules')
          .where({ id: row.id })
          .update({ data_json: JSON.stringify(parsed), updated_at: now });
      }
    } catch {}
  }

  // 4. CMS SSR/SEO Pages
  for (const p of (Array.isArray(CMS_PAGE_SEEDS) ? CMS_PAGE_SEEDS : [])) {
    await knex('cms_pages')
      .insert({
        slug: p.slug,
        route_path: p.routePath,
        tab_id: p.tabId || '',
        i18n_json: JSON.stringify(p.i18n || {}),
        updated_at: now,
      })
      .onConflict('slug')
      .ignore();
  }
};
