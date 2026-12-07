// =====================================================================
//  src/data/vargaTutorials.js — Complete D-1 to D-60 Chart Study (BN/EN/HI)
// =====================================================================

function makeChartLesson(step, id, title, summary, howAndWhat, goodSigns, badSigns, practice) {
  return {
    id: `varga-${id.toLowerCase()}`,
    step,
    title,
    summary,
    sections: [
      {
        heading: {
          bn: 'চার্টের গঠন ও কী দেখা হয়',
          en: 'How It Is Formed & What Is Seen',
          hi: 'चार्ट का निर्माण और क्या देखा जाता है',
        },
        points: howAndWhat,
      },
      {
        heading: {
          bn: 'ভালো (শুভ) লক্ষণ ও মন্দ (দুর্বল) লক্ষণ',
          en: 'Good (Strong) vs Challenging (Weak) Signs',
          hi: 'शुभ (मज़बूत) और अशुभ (कमज़ोर) लक्षण',
        },
        points: {
          bn: [`ভালো লক্ষণ: ${goodSigns.bn}`, `মন্দ লক্ষণ: ${badSigns.bn}`],
          en: [`Good signs: ${goodSigns.en}`, `Challenging signs: ${badSigns.en}`],
          hi: [`शुभ लक्षण: ${goodSigns.hi}`, `अशुभ लक्षण: ${badSigns.hi}`],
        },
      },
    ],
    practice,
  };
}

export const VARGA_TUTORIAL_MODULE = {
  id: 'vargas',
  title: {
    bn: 'বর্গ চার্ট স্টাডি (D-1 থেকে D-60)',
    en: 'Divisional Charts (D-1 to D-60)',
    hi: 'वर्ग कुंडली अध्ययन (D-1 से D-60)',
  },
  lessons: [
    makeChartLesson(
      1, 'D1',
      { bn: 'D-1 · রাশি কুণ্ডলী (লগ্ন চার্ট)', en: 'D-1 · Rashi (Birth Lagna Chart)', hi: 'D-1 · राशि कुंडली (लग्न चार्ट)' },
      { bn: 'মূল জন্মকুণ্ডলী—শরীর, ব্যক্তিত্ব, পরিবেশ ও জীবনের সামগ্রিক ভিত্তি।', en: 'The root birth chart showing body, personality, environment, and overall life promise.', hi: 'मुख्य जन्म कुंडली—शरीर, व्यक्तित्व, परिवेश और जीवन की समग्र नींव।' },
      {
        bn: ['প্রতিটি রাশি ৩০° নিয়ে গঠিত; এটি সমগ্র কুণ্ডলীর মূল মানচিত্র।', 'শরীর, স্বাস্থ্য, মানসিকতা, সম্পর্ক, কর্ম ও ভাগ্যের মূল প্রতিশ্রুতি এখান থেকেই শুরু হয়।'],
        en: ['Uses full 30° signs as the primary map of the sky at birth.', 'Shows physical body, personality, environment, and the baseline promise of all 12 houses.'],
        hi: ['प्रत्येक राशि 30° की होती है; यह पूरे जीवन का मुख्य मानचित्र है।', 'शरीर, स्वास्थ्य, स्वभाव, संबंध और कर्म का आधार यहीं से देखा जाता है।'],
      },
      { bn: 'লগ্নপতি কেন্দ্রে বা ত্রিকোণে শক্তিশালী, শুভ গ্রহ কেন্দ্রে ও ত্রিকোণপতিরা যুক্ত থাকলে।', en: 'Strong Lagna lord in Kendra/Trikona, benefics in angles, and active Rajayogas.', hi: 'लग्नेश केंद्र/त्रिकोण में बली हो, शुभ ग्रह केंद्र में हों और राजयोग बनें।' },
      { bn: 'লগ্নপতি ৬, ৮ বা ১২-এ দুর্বল, অস্ত বা নীচস্থ হলে এবং শুভ দৃষ্টির অভাব থাকলে।', en: 'Lagna lord debilitated/combust in 6/8/12 with heavy malefic afflictions.', hi: 'लग्नेश नीच/अस्त होकर 6, 8, 12 में हो और पाप प्रभाव में हो।' },
      { bn: '"কুণ্ডলী" ট্যাবে আপনার D-1 চার্ট ও লগ্নপতি অবস্থান দেখুন।', en: 'Inspect your D-1 chart and Lagna lord in the "Chart" tab.', hi: '"कुंडली" टैब में अपना D-1 चार्ट और लग्नेश देखें।' }
    ),
    makeChartLesson(
      2, 'D2',
      { bn: 'D-2 · হোরা চার্ট (সম্পদ ও অর্থ)', en: 'D-2 · Hora Chart (Wealth & Finance)', hi: 'D-2 · होरा चार्ट (धन और संचय)' },
      { bn: 'প্রতিটি রাশিকে ২ ভাগে (১৫° করে) ভাগ করে সূর্য ও চন্দ্র হোরায় অর্থ-সঞ্চয় বিচার।', en: 'Divides each 30° sign into two 15° halves (Sun & Moon Hora) to judge wealth.', hi: 'प्रत्येक राशि को 15°-15° के दो भागों (सूर्य व चंद्र होरा) में बाँटकर धन देखा जाता है।' },
      {
        bn: ['বিষম রাশির প্রথম ১৫° সূর্য হোরা (সিংহ), পরের ১৫° চন্দ্র হোরা (কর্কট); সম রাশিতে বিপরীত।', 'অর্থ উপার্জনের ক্ষমতা, সঞ্চয়, পারিবারিক সম্পদ ও আর্থিক স্থিতিশীলতা দেখা হয়।'],
        en: ['Odd signs: first 15° Sun Hora (Leo), next 15° Moon Hora (Cancer); reversed in even signs.', 'Reveals earning style, savings capacity, and financial stability.'],
        hi: ['विषम राशि के पहले 15° सूर्य होरा (सिंह), बाद के चंद्र होरा (कर्क); सम राशि में विपरीत।', 'धन अर्जन, बचत और आर्थिक स्थिरता देखी जाती है।'],
      },
      { bn: 'পুরুষ ও শক্তিশালী গ্রহ (সূর্য, মঙ্গল, বৃহস্পতি) সূর্য হোরায় এবং সৌম্য গ্রহ (চন্দ্র, শুক্র) চন্দ্র হোরায় থাকলে।', en: 'Sun/Mars/Jupiter in Sun Hora and Moon/Venus in Moon Hora, with strong 2nd/11th lords.', hi: 'सूर्य/मंगल/गुरु सूर्य होरा में और चंद्र/शुक्र चंद्र होरा में तथा धनेश बली हों।' },
      { bn: 'ধনপতি ও বৃহস্পতি অশুভভাবে পীড়িত হলে বা বেশিরভাগ গ্রহ প্রতিকূল হোরায় থাকলে।', en: 'Afflicted 2nd/11th lords or Jupiter weakened in hostile Hora.', hi: 'धनेश या बृहस्पति पीड़ित हों तो खर्च अधिक और बचत कम होती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-2 হোরা চার্টে বৃহস্পতি ও ২য় পতির অবস্থান দেখুন।', en: 'Open "Divisional Charts" and select D-2 Hora to check Jupiter and 2nd lord.', hi: '"वर्ग कुंडली" में D-2 होरा चुनकर गुरु और द्वितीयेश देखें।' }
    ),
    makeChartLesson(
      3, 'D3',
      { bn: 'D-3 · দ্রেক্কাণ (সাহস ও ভাইবোন)', en: 'D-3 · Drekkana (Courage & Siblings)', hi: 'D-3 · द्रेक्काण (साहस व भाई-बहन)' },
      { bn: 'প্রতিটি রাশিকে ৩ ভাগে (১০° করে) ভাগ করে সহোদর সুখ, উদ্যম ও পরাক্রম বিচার।', en: 'Divides each sign into three 10° parts to judge courage, effort, and siblings.', hi: 'प्रत्येक राशि के 10°-10° के तीन भागों से पराक्रम, प्रयास और भाई-बहन देखे जाते हैं।' },
      {
        bn: ['০°–১০° নিজ রাশি, ১০°–২০° পঞ্চম রাশি, ২০°–৩০° নবম রাশি ধরে গঠিত।', 'ভাইবোনের সাথে সম্পর্ক, ঝুঁকি নেওয়ার সাহস, হাত-বাহু ও নিজস্ব উদ্যোগ দেখা হয়।'],
        en: ['0°–10° same sign, 10°–20° 5th from it, 20°–30° 9th from it.', 'Shows relationship with siblings, willpower, initiative, and self-made efforts.'],
        hi: ['0°–10° स्वराशि, 10°–20° पाँचवीं राशि, 20°–30° नौवीं राशि होती है।', 'भाई-बहन से संबंध, साहस, भुजा बल और स्वयं का पराक्रम देखा जाता है।'],
      },
      { bn: 'D-3 লগ্নপতি ও মঙ্গল শক্তিশালী, ৩য় ভাবে শুভ গ্রহ থাকলে দারুণ উদ্যম ও ভ্রাতৃসুখ দেয়।', en: 'Strong D-3 Lagna lord, Mars, and benefics in the 3rd house bring courage and sibling harmony.', hi: 'D-3 लग्नेश और मंगल बली हों तथा 3रे भाव में शुभ ग्रह हों तो साहस व सहयोग मिलता है।' },
      { bn: 'মঙ্গল ও ৩য় পতি ৬/৮/১২-এ পীড়িত হলে ভাইবোনের সাথে মতভেদ বা উদ্যমের অভাব হতে পারে।', en: 'Afflicted Mars or 3rd lord in 6/8/12 causes sibling friction or hesitation.', hi: 'मंगल या तृतीयेश 6/8/12 में पीड़ित हों तो भाई-बहनों से तनाव या हिचक रहती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-3 দ্রেক্কাণ খুলে মঙ্গল ও ৩য় ভাব পরীক্ষা করুন।', en: 'Check Mars and the 3rd house in D-3 Drekkana under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-3 द्रेक्काण खोलकर मंगल और तीसरा भाव देखें।' }
    ),
    makeChartLesson(
      4, 'D4',
      { bn: 'D-4 · চতুর্থাংশ (বাড়ি, জমি ও সুখ)', en: 'D-4 · Chaturthamsha (Property & Fortune)', hi: 'D-4 · चतुर्थांश (भूमि, भवन व सुख)' },
      { bn: 'প্রতিটি রাশিকে ৪ ভাগে (৭°৩০′ করে) ভাগ করে স্থাবর সম্পত্তি, গৃহসুখ ও বাসস্থান বিচার।', en: 'Divides each sign into four 7.5° quarters to examine real estate, home, and fixed assets.', hi: 'प्रत्येक राशि को 7.5° के 4 भागों में बाँटकर भूमि, मकान व सुख देखा जाता है।' },
      {
        bn: ['কেন্দ্র ও চতুর্থ ভাবের গভীর বিশ্লেষণ—ভূমি, বাড়ি, ফ্ল্যাট, পৈতৃক সম্পত্তি ও মানসিক শান্তি।', 'বিদেশে স্থায়ী বসবাস বা জন্মস্থান পরিবর্তনের যোগও D-4 থেকে দেখা হয়।'],
        en: ['Four quarters (1st, 4th, 7th, 10th from the sign) reveal fixed assets, home, and inner peace.', 'Also shows whether one settles at home or in foreign lands.'],
        hi: ['प्रत्येक 7.5° पर 1, 4, 7, 10वीं राशि से अचल संपत्ति, घर और सुख देखा जाता है।', 'विदेश में बसने या जन्मस्थान बदलने के योग भी यहीं से दिखते हैं।'],
      },
      { bn: 'D-4-এ ৪র্থ পতি, চন্দ্র ও মঙ্গল স্বক্ষেত্র/উচ্চ বা কেন্দ্রে থাকলে একাধিক সম্পত্তি যোগ হয়।', en: 'Strong 4th lord, Moon, and Mars in D-4 angles indicate multiple properties and comfort.', hi: 'D-4 में चतुर्थेश, चंद्र और मंगल केंद्र/स्वराशि में हों तो उत्तम संपत्ति सुख मिलता है।' },
      { bn: '৪র্থ ভাব ও শনি-রাহু পীড়িত হলে বাড়ি কেনা বা সম্পত্তি রক্ষায় বিলম্ব ও আইনি জটিলতা আসে।', en: 'Malefics afflicting the 4th house in D-4 delay property ownership or peace at home.', hi: 'D-4 के 4थे भाव में पाप प्रभाव होने पर मकान मिलने में देरी या विवाद हो सकता है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-4 চার্ট খুলে ৪র্থ ভাব ও মঙ্গল/শুক্রের অবস্থান দেখুন।', en: 'Inspect the 4th house, Mars, and Venus in D-4 under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-4 चार्ट खोलकर चौथा भाव व मंगल-शुक्र देखें।' }
    ),
    makeChartLesson(
      5, 'D5',
      { bn: 'D-5 · পঞ্চমাংশ (ক্ষমতা, নাম-যশ ও পূর্বপুণ্য)', en: 'D-5 · Panchamsha (Fame, Authority & Merit)', hi: 'D-5 · पंचमांश (यश, अधिकार व पूर्वपुण्य)' },
      { bn: 'প্রতিটি রাশিকে ৫ ভাগে (৬° করে) ভাগ করে সুনাম, আধ্যাত্মিক পুণ্য ও প্রভাব-প্রতিপত্তি বিচার।', en: 'Divides each sign into five 6° parts to judge fame, followers, and spiritual merit.', hi: 'प्रत्येक राशि को 6°-6° के 5 भागों में बाँटकर यश, प्रभाव और पूर्वपुण्य देखा जाता है।' },
      {
        bn: ['পঞ্চম ভাবের সূক্ষ্ম রূপ—বুদ্ধিমত্তা, মন্ত্রশক্তি, রাজনৈতিক/সামাজিক প্রভাব ও জনসমর্থন।', 'সন্তান ও সৃজনশীল কাজের গভীর সম্ভাবনাও এখানে প্রতিফলিত হয়।'],
        en: ['Refines the 5th house: intelligence, mantra power, followers, and public recognition.', 'Highlights past-life merit supporting authority and creative influence.'],
        hi: ['पंचम भाव का सूक्ष्म रूप—बुद्धि, मंत्र शक्ति, जनसमर्थन और प्रतिष्ठा दर्शाता है।', 'पूर्वजन्म के पुण्य से मिलने वाला सम्मान यहाँ से देखा जाता है।'],
      },
      { bn: 'D-5-এ সূর্য, বৃহস্পতি ও ৫ম পতি কেন্দ্রে বা ত্রিকোণে থাকলে প্রচুর খ্যাতি ও নেতৃত্ব আসে।', en: 'Sun, Jupiter, and 5th lord well-placed in D-5 confer leadership and lasting fame.', hi: 'D-5 में सूर्य, गुरु और पंचमेश केंद्र/त्रिकोण में हों तो यश और अधिकार मिलता है।' },
      { bn: '৫ম ভাব পীড়িত বা রাহু-শনি দ্বারা আক্রান্ত হলে খ্যাতি লাভে বাধা বা ভুল সিদ্ধান্ত হতে পারে।', en: 'Afflicted 5th house or weak Jupiter reduces recognition and clarity.', hi: 'पंचम भाव पीड़ित होने पर मान-सम्मान में कमी या निर्णय में भ्रम आ सकता है।' },
      { bn: 'D-1 ও D-9-এর ৫ম পতি ও বৃহস্পতির শক্তির সাথে D-5 ধারণা মিলিয়ে নিন।', en: 'Compare your D-1 5th lord and Jupiter strength alongside your D-9 chart.', hi: 'अपनी कुंडली में पंचमेश और बृहस्पति के बल को D-1 व D-9 से मिलाएँ।' }
    ),
    makeChartLesson(
      6, 'D6',
      { bn: 'D-6 · ষষ্ঠাংশ (স্বাস্থ্য, ঋণ ও শত্রু)', en: 'D-6 · Shashthamsha (Health, Debts & Enemies)', hi: 'D-6 · षष्ठांश (रोग, ऋण व शत्रु)' },
      { bn: 'প্রতিটি রাশিকে ৬ ভাগে (৫° করে) ভাগ করে রোগ-প্রতিরোধ, ঋণ ও প্রতিযোগিতা বিচার।', en: 'Divides each sign into six 5° parts to analyze health, litigation, and competition.', hi: 'प्रत्येक राशि के 5°-5° के 6 भागों से रोग, ऋण, विवाद और प्रतिस्पर्धा देखी जाती है।' },
      {
        bn: ['বিষম রাশির জন্য মেষ থেকে এবং সম রাশির জন্য তুলা থেকে গণনা হয়।', 'দীর্ঘমেয়াদী রোগের প্রবণতা, মামলা-মোকদ্দমা, ঋণ শোধের ক্ষমতা ও প্রতিযোগিতায় জয় দেখা হয়।'],
        en: ['Counts from Aries for odd signs and Libra for even signs in 5° steps.', 'Reveals chronic health vulnerabilities, legal battles, debt recovery, and resilience.'],
        hi: ['विषम राशि में मेष से और सम राशि में तुला से 5°-5° पर गणना होती है।', 'रोग प्रतिरोधक क्षमता, मुकदमे, कर्ज और शत्रुओं पर विजय देखी जाती है।'],
      },
      { bn: 'D-6 লগ্নপতি শক্তিশালী এবং ৬ষ্ঠ পতি দুর্বল বা ৮ম/১২শ-এ থাকলে রোগ ও শত্রু পরাজিত হয়।', en: 'Strong D-6 Lagna lord and well-placed 6th house give victory over illness and rivals.', hi: 'D-6 लग्नेश बली हो तो रोग, ऋण और शत्रुओं पर आसानी से विजय मिलती है।' },
      { bn: 'লগ্নে বা ৬ষ্ঠে মঙ্গল-রাহু-শনির তীব্র পীড়ন থাকলে স্বাস্থ্য ও ঋণ নিয়ে সতর্ক থাকতে হয়।', en: 'Heavy malefics in D-6 Lagna or 6th house warn of recurring health or debt stress.', hi: 'लग्न या 6ठे भाव में मंगल-राहु-शनि का अशुभ प्रभाव रोग या ऋण बढ़ा सकता है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-6 চার্ট খুলে লগ্ন ও ৬ষ্ঠ ভাব পরীক্ষা করুন।', en: 'Open D-6 in "Divisional Charts" to inspect the Lagna and 6th house.', hi: '"वर्ग कुंडली" में D-6 चार्ट खोलकर लग्न और छठा भाव देखें।' }
    ),
    makeChartLesson(
      7, 'D7',
      { bn: 'D-7 · সপ্তমাংশ (সন্তান ও বংশ)', en: 'D-7 · Saptamsha (Children & Progeny)', hi: 'D-7 · सप्तांश (संतान और वंश)' },
      { bn: 'প্রতিটি রাশিকে ৭ ভাগে (৪°১৭′ করে) ভাগ করে সন্তানসুখ ও সৃজনশীল সৃষ্টিশীলতা বিচার।', en: 'Divides each sign into 7 parts (~4.28° each) to judge children and creative legacy.', hi: 'प्रत्येक राशि को 7 भागों में बाँटकर संतान सुख और रचनात्मकता देखी जाती है।' },
      {
        bn: ['বিষম রাশিতে নিজ রাশি থেকে এবং সম রাশিতে ৭ম রাশি থেকে গণনা শুরু হয়।', 'সন্তান লাভ, সন্তানের স্বাস্থ্য, শিক্ষা ও ভবিষ্যৎ উন্নতি এখান থেকে দেখা হয়।'],
        en: ['Starts from the same sign in odd signs and from the 7th sign in even signs.', 'Indicates fertility, timing of children, and children’s well-being and growth.'],
        hi: ['विषम राशि में स्वराशि से और सम राशि में 7वीं राशि से गणना होती है।', 'संतान प्राप्ति, संतान का स्वास्थ्य और उनकी उन्नति देखी जाती है।'],
      },
      { bn: 'D-7 লগ্নপতি, ৫ম পতি ও বৃহস্পতি শুভ স্থানে থাকলে সুস্থ ও সুপ্রতিষ্ঠিত সন্তান লাভ হয়।', en: 'Strong D-7 Lagna lord, 5th lord, and Jupiter bring happy and successful children.', hi: 'D-7 लग्नेश, पंचमेश और बृहस्पति शुभ हों तो संतान सुख व उन्नति उत्तम रहती है।' },
      { bn: '৫ম ভাব বা বৃহস্পতি শনি/রাহু দ্বারা পীড়িত হলে সন্তান লাভে বিলম্ব হতে পারে।', en: 'Afflicted 5th house or Jupiter in D-7 can cause delays or worry regarding progeny.', hi: 'पंचम भाव या गुरु पर शनि-राहु की पीड़ा होने पर संतान सुख में विलंब हो सकता है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-7 সপ্তমাংশ চার্টে ৫ম ভাব ও বৃহস্পতি দেখুন।', en: 'Inspect the 5th house and Jupiter in D-7 Saptamsha under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-7 सप्तांश खोलकर पंचम भाव व बृहस्पति देखें।' }
    ),
    makeChartLesson(
      8, 'D8',
      { bn: 'D-8 · অষ্টমাংশ (আয়ু, হঠাৎ পরিবর্তন ও গূঢ় বিদ্যা)', en: 'D-8 · Ashtamsha (Longevity & Sudden Events)', hi: 'D-8 · अष्टमांश (आयु, आकस्मिक घटना व गूढ़ विद्या)' },
      { bn: 'প্রতিটি রাশিকে ৮ ভাগে (৩°৪৫′ করে) ভাগ করে আকস্মিক উত্থান-পতন, উত্তরাধিকার ও গবেষণা বিচার।', en: 'Divides each sign into 8 parts (3.75° each) to judge sudden events, inheritance, and longevity.', hi: 'प्रत्येक राशि के 3.75° के 8 भागों से आयु, अचानक परिवर्तन और पैतृक धन देखा जाता है।' },
      {
        bn: ['চর রাশিতে মেষ, স্থির রাশিতে ধনু এবং দ্বিস্বভাব রাশিতে সিংহ থেকে গণনা হয়।', 'অপ্রত্যাশিত অর্থপ্রাপ্তি, উত্তরাধিকার, জ্যোতিষ/গবেষণা ও সংকট মোকাবিলার শক্তি দেখা হয়।'],
        en: ['Counts from Aries (movable), Sagittarius (fixed), or Leo (dual).', 'Shows sudden gains/losses, inheritance, occult/research ability, and crisis resilience.'],
        hi: ['चर राशि में मेष, स्थिर में धनु और द्विस्वभाव में सिंह से गणना होती है।', 'अचानक लाभ-हानि, विरासत, शोध/ज्योतिष और संकट से उबरने की शक्ति दिखती है।'],
      },
      { bn: 'D-8 লগ্নপতি ও ৮ম পতি শুভ ও শক্তিশালী হলে হঠাৎ বড় সুযোগ ও দীর্ঘায়ু মেলে।', en: 'Strong D-8 Lagna lord and well-placed 8th lord give longevity and sudden breakthroughs.', hi: 'D-8 लग्नेश और अष्टमेश बली हों तो लंबी आयु और आकस्मिक उन्नति मिलती है।' },
      { bn: '৮মে অশুভ গ্রহ ও রাহু-মঙ্গল থাকলে আকস্মিক দুর্ঘটনা বা আর্থিক ঝুঁকি এড়িয়ে চলা উচিত।', en: 'Malefic Mars/Rahu in D-8 1st or 8th warns against reckless financial or physical risks.', hi: 'लग्न या 8वें भाव में मंगल-राहु का प्रभाव हो तो अचानक जोखिम से बचना चाहिए।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-8 অষ্টমাংশ চার্টে ৮ম পতি ও শনির অবস্থান দেখুন।', en: 'Open D-8 Ashtamsha in "Divisional Charts" to inspect the 8th lord and Saturn.', hi: '"वर्ग कुंडली" में D-8 अष्टमांश खोलकर अष्टमेश व शनि देखें।' }
    ),
    makeChartLesson(
      9, 'D9',
      { bn: 'D-9 · নবমাংশ (বিবাহ, ভাগ্য ও গ্রহের প্রকৃত বল)', en: 'D-9 · Navamsha (Marriage, Dharma & True Strength)', hi: 'D-9 · नवमांश (विवाह, भाग्य व ग्रह का वास्तविक बल)' },
      { bn: 'বৈদিক জ্যোতিষের সবচেয়ে গুরুত্বপূর্ণ বর্গ—প্রতিটি রাশি ৯ ভাগে (৩°২০′) বিভক্ত।', en: 'The most vital divisional chart in Vedic astrology—each sign split into 9 parts (3°20′).', hi: 'वैदिक ज्योतिष का सबसे महत्वपूर्ण वर्ग—प्रत्येक राशि 3°20′ के 9 भागों में बँटी होती है।' },
      {
        bn: ['D-1 হলো বীজ বা গাছ, আর D-9 হলো তার ফল—কোনো গ্রহ D-1-এ ভালো হয়ে D-9-এ নীচস্থ হলে পূর্ণ ফল দেয় না।', 'দাম্পত্য জীবন, জীবনসঙ্গীর স্বভাব, ভাগ্যের পরিপক্বতা (৩৬ বছরের পর) ও ধর্ম দেখা হয়।'],
        en: ['D-1 is the tree and D-9 is the fruit—a planet strong in D-1 but debilitated in D-9 loses potency.', 'Judges marriage quality, spouse traits, dharma, and maturity of fortune.'],
        hi: ['D-1 वृक्ष है और D-9 उसका फल—D-1 में बली ग्रह यदि D-9 में नीच हो तो पूर्ण फल नहीं देता।', 'विवाह सुख, जीवनसाथी का स्वभाव और भाग्य की परिपक्वता देखी जाती है।'],
      },
      { bn: 'বর্গোত্তম গ্রহ (D-1 ও D-9-এ একই রাশি), শক্তিশালী ৭ম পতি ও শুক্র-বৃহস্পতি শুভ স্থানে থাকলে।', en: 'Vargottama planets (same sign in D-1 & D-9), strong 7th lord, and well-placed Venus/Jupiter.', hi: 'वर्गोत्तम ग्रह (D-1 व D-9 में समान राशि), बली सप्तमेश और शुभ शुक्र-बृहस्पति।' },
      { bn: 'D-9 লগ্ন বা ৭ম ভাবে পাপ গ্রহ, বা D-1-এর রাজযোগকারী গ্রহ D-9-এ নীচস্থ হলে।', en: 'Afflicted 7th house in D-9 or key D-1 planets falling debilitated in D-9.', hi: 'D-9 के 7वें भाव में पाप प्रभाव या मुख्य ग्रहों का D-9 में नीच होना।' },
      { bn: '"বর্গ কুণ্ডলী" বা "কুণ্ডলী" ট্যাবে D-9 নবমাংশ ও বর্গোত্তম গ্রহগুলো মিলিয়ে দেখুন।', en: 'Check D-9 Navamsha and Vargottama planets in the "Divisional Charts" tab.', hi: '"वर्ग कुंडली" टैब में D-9 नवमांश और वर्गोत्तम ग्रह देखें।' }
    ),
    makeChartLesson(
      10, 'D10',
      { bn: 'D-10 · দশমাংশ (কর্মজীবন, পদ ও খ্যাতি)', en: 'D-10 · Dashamsha (Career, Status & Karma)', hi: 'D-10 · दशमांश (करियर, पद व प्रतिष्ठा)' },
      { bn: 'প্রতিটি রাশিকে ১০ ভাগে (৩° করে) ভাগ করে পেশা, পদোন্নতি ও সামাজিক সম্মান বিচার।', en: 'Divides each sign into 10 parts (3° each) to examine profession, rank, and achievements.', hi: 'प्रत्येक राशि को 3°-3° के 10 भागों में बाँटकर करियर, पदोन्नति व यश देखा जाता है।' },
      {
        bn: ['বিষম রাশিতে নিজ রাশি থেকে এবং সম রাশিতে ৯ম রাশি থেকে গণনা হয়।', 'চাকরি না ব্যবসা, উচ্চপদ, কর্মক্ষেত্রে স্থায়িত্ব এবং পেশাগত সাফল্য বিচার করা হয়।'],
        en: ['Starts from the same sign in odd signs and 9th sign in even signs.', 'Shows job vs business suitability, promotions, authority, and workplace success.'],
        hi: ['विषम राशि में स्वराशि से और सम राशि में 9वीं राशि से गणना होती है।', 'नौकरी या व्यापार, उच्च पद और कार्यक्षेत्र की सफलता देखी जाती है।'],
      },
      { bn: 'D-10 লগ্নপতি ও ১০ম পতি কেন্দ্রে/ত্রিকোণে, আর সূর্য-শনি-বুধ শক্তিশালী থাকলে শীর্ষ সাফল্য মেলে।', en: 'Strong D-10 Lagna/10th lords with Sun, Saturn, or Mercury in angles bring career peaks.', hi: 'D-10 लग्नेश और दशमेश केंद्र/त्रिकोण में हों तथा सूर्य-शनि बली हों तो उच्च सफलता मिलती है।' },
      { bn: '১০ম পতি ৬/৮/১২-এ দুর্বল হলে কর্মক্ষেত্রে ঘনঘন পরিবর্তন বা স্বীকৃতির অভাব হতে পারে।', en: 'Weak 10th lord in 6/8/12 causes frequent job shifts or delayed recognition.', hi: 'दशमेश 6/8/12 में दुर्बल हो तो करियर में बार-बार बदलाव या संघर्ष होता है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-10 দশমাংশ খুলে ১০ম ও ৬ষ্ঠ ভাবের তুলনা করুন।', en: 'Open D-10 Dashamsha to compare the 10th (status) and 6th (service) houses.', hi: '"वर्ग कुंडली" में D-10 दशमांश खोलकर 10वें व 6ठे भाव की तुलना करें।' }
    ),
    makeChartLesson(
      11, 'D11',
      { bn: 'D-11 · রুদ্রাংশ / একাদশাংশ (আয় ও আকস্মিক লাভ)', en: 'D-11 · Rudramsha / Ekadashamsha (Gains & Fulfillment)', hi: 'D-11 · रुद्रांश / एकादशांश (आय व मनोकामना पूर्ति)' },
      { bn: 'প্রতিটি রাশিকে ১১ ভাগে (২°৪৩′ করে) ভাগ করে আর্থিক লাভ, বিনিয়োগ ও ইচ্ছাপূরণ বিচার।', en: 'Divides each sign into 11 parts to examine financial gains, windfalls, and desire fulfillment.', hi: 'प्रत्येक राशि को 11 भागों में बाँटकर आर्थिक लाभ, निवेश व इच्छा पूर्ति देखी जाती है।' },
      {
        bn: ['১১শ ভাবের সূক্ষ্ম চার্ট—উপার্জনের উৎস, শেয়ার/বিনিয়োগ লাভ ও উচ্চাশা পূরণ দেখায়।', 'সংকট বা বিরোধিতার মাঝেও কীভাবে লাভ আসবে তা D-11 নির্দেশ করে।'],
        en: ['Refines the 11th house: income streams, investments, and fulfillment of ambitions.', 'Shows how gains materialize even through competitive environments.'],
        hi: ['11वें भाव का सूक्ष्म चार्ट—आय के स्रोत, निवेश लाभ और महत्वाकांक्षा पूर्ति दर्शाता है।', 'प्रतिस्पर्धा में भी लाभ कैसे मिलेगा, यह D-11 से देखा जाता है।'],
      },
      { bn: '১১শ পতি ও বৃহস্পতি/শুক্র শুভ স্থানে থাকলে একাধিক উৎস থেকে আয় আসে।', en: 'Strong 11th lord with Jupiter/Venus in D-11 creates multiple income streams.', hi: 'D-11 में एकादशेश और गुरु/शुक्र शुभ हों तो कई स्रोतों से आय होती है।' },
      { bn: '১১শ ভাব পীড়িত বা রাহু-শনি দ্বন্দ্ব থাকলে ঝুঁকিপূর্ণ বিনিয়োগ এড়িয়ে চলাই ভালো।', en: 'Afflicted 11th house advises avoiding speculative or impulsive investments.', hi: '11वाँ भाव पीड़ित हो तो सट्टे या जोखिम भरे निवेश से बचना चाहिए।' },
      { bn: 'D-1-এর ১১শ পতি এবং বৃহস্পতির অবস্থান মিলিয়ে আয়ের উৎস বিশ্লেষণ করুন।', en: 'Cross-check your D-1 11th lord and Jupiter to assess income stability.', hi: 'आय की स्थिरता के लिए D-1 के एकादशेश और बृहस्पति का बल देखें।' }
    ),
    makeChartLesson(
      12, 'D12',
      { bn: 'D-12 · দ্বাদশাংশ (পিতামাতা ও বংশগতি)', en: 'D-12 · Dwadashamsha (Parents & Ancestry)', hi: 'D-12 · द्वादशांश (माता-पिता व वंश)' },
      { bn: 'প্রতিটি রাশিকে ১২ ভাগে (২°৩০′ করে) ভাগ করে মাতা-পিতার স্বাস্থ্য, সম্পর্ক ও বংশধারা বিচার।', en: 'Divides each sign into twelve 2.5° parts to study parents, lineage, and ancestral blessings.', hi: 'प्रत्येक राशि को 2.5° के 12 भागों में बाँटकर माता-पिता व वंश परंपरा देखी जाती है।' },
      {
        bn: ['নিজ রাশি থেকে পরপর ১২টি রাশিতে বিন্যস্ত হয়।', 'সূর্য ও ৯ম/১০ম ভাব থেকে পিতা এবং চন্দ্র ও ৪র্থ ভাব থেকে মাতার অবস্থা দেখা হয়।'],
        en: ['Progresses sequentially across all 12 signs from the natal sign.', 'Sun/9th house reflects father; Moon/4th house reflects mother and ancestral roots.'],
        hi: ['स्वराशि से क्रमशः 12 राशियों में विभाजित होता है।', 'सूर्य व 9वें भाव से पिता तथा चंद्र व 4थे भाव से माता की स्थिति देखी जाती है।'],
      },
      { bn: 'সূর্য, চন্দ্র, ৪র্থ পতি ও ৯ম পতি D-12-এ শুভ অবস্থানে থাকলে পিতামাতার আশীর্বাদ ও সুখ মেলে।', en: 'Well-placed Sun, Moon, 4th, and 9th lords in D-12 bring parental support and harmony.', hi: 'D-12 में सूर्य, चंद्र, चतुर्थेश व नवमेश शुभ हों तो माता-पिता का सुख व आशीर्वाद मिलता है।' },
      { bn: 'সূর্য বা চন্দ্র শনি-রাহু দ্বারা পীড়িত হলে পিতামাতার স্বাস্থ্যের প্রতি বাড়তি যত্ন নেওয়া উচিত।', en: 'Afflictions to Sun or Moon in D-12 call for extra attention to parents’ health.', hi: 'सूर्य या चंद्र शनि-राहु से पीड़ित हों तो माता-पिता के स्वास्थ्य का विशेष ध्यान रखें।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-12 দ্বাদশাংশ খুলে সূর্য ও চন্দ্রের অবস্থান দেখুন।', en: 'Check Sun and Moon in D-12 Dwadashamsha under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-12 द्वादशांश खोलकर सूर्य और चंद्र देखें।' }
    ),
    makeChartLesson(
      13, 'D16',
      { bn: 'D-16 · ষোড়শাংশ (যানবাহন ও বিলাসিতা)', en: 'D-16 · Shodashamsha (Vehicles & Luxuries)', hi: 'D-16 · षोडशांश (वाहन व विलासिता)' },
      { bn: 'প্রতিটি রাশিকে ১৬ ভাগে (১°৫২′ করে) ভাগ করে গাড়ি, আধুনিক সুখ-স্বাচ্ছন্দ্য ও ভোগ-বিলাস বিচার।', en: 'Divides each sign into 16 parts to evaluate vehicles, comforts, and mental happiness.', hi: 'प्रत्येक राशि को 16 भागों में बाँटकर वाहन, सुख-सुविधा व भोग-विलास देखा जाता है।' },
      {
        bn: ['চর রাশিতে মেষ, স্থির রাশিতে সিংহ ও দ্বিস্বভাব রাশিতে ধনু থেকে গণনা হয়।', 'গাড়ি-যানবাহন কেনা, ভ্রমণ-সুখ এবং বিলাসবহুল জীবনযাপনের মান বিচার করা হয়।'],
        en: ['Starts from Aries (movable), Leo (fixed), or Sagittarius (dual).', 'Judges vehicle ownership, travel comfort, and lifestyle luxuries.'],
        hi: ['चर में मेष, स्थिर में सिंह और द्विस्वभाव में धनु से गणना होती है।', 'वाहन सुख, आरामदायक जीवन और विलासिता का स्तर देखा जाता है।'],
      },
      { bn: 'D-16-এ শুক্র ও ৪র্থ পতি কেন্দ্রে/উচ্চ থাকলে দামি যানবাহন ও স্বাচ্ছন্দ্যপূর্ণ জীবন দেয়।', en: 'Strong Venus and 4th lord in D-16 confer fine vehicles and material comfort.', hi: 'D-16 में शुक्र और चतुर्थेश बली हों तो उत्तम वाहन व सुख-सुविधा मिलती है।' },
      { bn: 'মঙ্গল-শনি-রাহু ৪র্থে বা শুক্র পীড়িত হলে গাড়ি চালনায় সতর্কতা ও রক্ষণাবেক্ষণে ব্যয় বাড়ে।', en: 'Afflicted Venus or 4th house advises careful driving and higher vehicle upkeep.', hi: 'शुक्र या 4था भाव पीड़ित हो तो वाहन चलाते समय सावधानी रखनी चाहिए।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-16 ষোড়শাংশ খুলে শুক্র ও ৪র্থ ভাব দেখুন।', en: 'Inspect Venus and the 4th house in D-16 Shodashamsha.', hi: '"वर्ग कुंडली" में D-16 षोडशांश खोलकर शुक्र व चौथा भाव देखें।' }
    ),
    makeChartLesson(
      14, 'D20',
      { bn: 'D-20 · বিংশাংশ (আধ্যাত্মিকতা ও সাধনা)', en: 'D-20 · Vimshamsha (Spirituality & Devotion)', hi: 'D-20 · विंशांश (अध्यात्म व साधना)' },
      { bn: 'প্রতিটি রাশিকে ২০ ভাগে (১°৩০′ করে) ভাগ করে ধর্মীয় অনুরাগ, পূজা, ধ্যান ও ইষ্টদেবতা বিচার।', en: 'Divides each sign into twenty 1.5° parts to study spiritual path, meditation, and devotion.', hi: 'प्रत्येक राशि के 1.5° के 20 भागों से आध्यात्मिक उन्नति, भक्ति व ध्यान देखा जाता है।' },
      {
        bn: ['চর রাশিতে মেষ, স্থির রাশিতে ধনু ও দ্বিস্বভাব রাশিতে সিংহ থেকে গণনা শুরু হয়।', 'ইষ্টদেবতার প্রতি ভক্তি, যোগ-ধ্যান, তীর্থযাত্রা ও মানসিক প্রশান্তি এখান থেকে দেখা হয়।'],
        en: ['Counts from Aries (movable), Sagittarius (fixed), or Leo (dual).', 'Reveals personal deity (Ishta Devata), meditation depth, and spiritual growth.'],
        hi: ['चर में मेष, स्थिर में धनु और द्विस्वभाव में सिंह से गणना होती है।', 'इष्टदेव के प्रति भक्ति, योग-ध्यान और आध्यात्मिक शांति देखी जाती है।'],
      },
      { bn: 'বৃহস্পতি, কেতু ও ৯ম/৫ম পতি D-20-এ শক্তিশালী হলে গভীর আধ্যাত্মিক উপলব্ধি আসে।', en: 'Strong Jupiter, Ketu, and 5th/9th lords in D-20 bring deep spiritual clarity.', hi: 'D-20 में गुरु, केतु व नवमेश बली हों तो गहन आध्यात्मिक अनुभूति होती है।' },
      { bn: 'লগ্ন বা ৯ম ভাব পীড়িত হলে আধ্যাত্মিক অনুশীলনে অস্থিরতা বা ভ্রান্তি আসতে পারে।', en: 'Afflicted 9th house may bring doubts or inconsistency in spiritual practice.', hi: '9वाँ भाव पीड़ित होने पर साधना में भटकाव या अस्थिरता आ सकती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-20 বিংশাংশ খুলে বৃহস্পতি ও কেতু দেখুন।', en: 'Open D-20 Vimshamsha to inspect Jupiter, Ketu, and the 9th house.', hi: '"वर्ग कुंडली" में D-20 विंशांश खोलकर गुरु और केतु देखें।' }
    ),
    makeChartLesson(
      15, 'D24',
      { bn: 'D-24 · চতুর্বিংশাংশ (শিক্ষা ও উচ্চজ্ঞান)', en: 'D-24 · Chaturvimshamsha (Education & Learning)', hi: 'D-24 · चतुर्विंशांश (शिक्षा व उच्च ज्ञान)' },
      { bn: 'প্রতিটি রাশিকে ২৪ ভাগে (১°১৫′ করে) ভাগ করে প্রাতিষ্ঠানিক বিদ্যা, ডিগ্রি ও গবেষণা বিচার।', en: 'Divides each sign into twenty-four 1.25° parts to judge academics, degrees, and wisdom.', hi: 'प्रत्येक राशि को 1.25° के 24 भागों में बाँटकर शिक्षा, डिग्री और ज्ञान देखा जाता है।' },
      {
        bn: ['বিষম রাশিতে সিংহ থেকে এবং সম রাশিতে কর্কট থেকে গণনা শুরু হয়।', 'স্কুল-কলেজের সাফল্য, উচ্চশিক্ষা, প্রযুক্তিগত দক্ষতা ও বিদ্যাচর্চা দেখা হয়।'],
        en: ['Starts from Leo for odd signs and Cancer for even signs.', 'Indicates academic degrees, research aptitude, and mastery of skills.'],
        hi: ['विषम में सिंह से और सम में कर्क से गणना होती है।', 'उच्च शिक्षा, डिग्रियाँ, शोध और बौद्धिक दक्षता देखी जाती है।'],
      },
      { bn: 'D-24-এ বুধ, বৃহস্পতি ও ৪র্থ/৫ম/৯ম পতি শুভ হলে উচ্চতর ডিগ্রি ও পাণ্ডিত্য লাভ হয়।', en: 'Strong Mercury, Jupiter, and 4th/5th/9th lords in D-24 bring academic excellence.', hi: 'D-24 में बुध, गुरु व पंचमेश बली हों तो उच्च शिक्षा व विद्वत्ता मिलती है।' },
      { bn: 'বুধ বা ৪র্থ ভাব অশুভ হলে পড়াশোনায় মনোযোগের ঘাটতি বা বিঘ্ন দেখা দিতে পারে।', en: 'Afflicted Mercury or 4th house can cause study breaks or distraction.', hi: 'बुध या 4था भाव पीड़ित हो तो पढ़ाई में बाधा या एकाग्रता की कमी हो सकती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-24 চার্ট খুলে বুধ ও বৃহস্পতি পরীক্ষা করুন।', en: 'Check Mercury and Jupiter in D-24 under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-24 चार्ट खोलकर बुध और गुरु देखें।' }
    ),
    makeChartLesson(
      16, 'D27',
      { bn: 'D-27 · ভাম্শ / সপ্তবিংশাংশ (দৈহিক ও মানসিক বল)', en: 'D-27 · Saptavimshamsha (Physical & Mental Strength)', hi: 'D-27 · सप्तविंशांश (शारीरिक व मानसिक बल)' },
      { bn: '২৭টি নক্ষত্র অনুযায়ী প্রতিটি রাশিকে ২৭ ভাগে ভাগ করে প্রাণশক্তি ও সহনশীলতা বিচার।', en: 'Divides each sign into 27 parts (matching 27 Nakshatras) to measure vitality and stamina.', hi: '27 नक्षत्रों के अनुरूप प्रत्येक राशि को 27 भागों में बाँटकर शारीरिक व मानसिक बल देखा जाता है।' },
      {
        bn: ['তত্ত্ব অনুযায়ী মেষ, কর্কট, তুলা বা মকর থেকে গণনা শুরু হয়।', 'শরীরের রোগ-প্রতিরোধ ক্ষমতা, মানসিক দৃঢ়তা ও চাপ সহ্য করার শক্তি দেখা হয়।'],
        en: ['Starts from Aries, Cancer, Libra, or Capricorn based on sign element.', 'Shows physical stamina, immunity, and mental resilience under stress.'],
        hi: ['तत्व के अनुसार मेष, कर्क, तुला या मकर से गणना होती है।', 'शारीरिक ऊर्जा, सहनशक्ति और मानसिक दृढ़ता देखी जाती है।'],
      },
      { bn: 'D-27-এ লগ্নপতি, সূর্য ও মঙ্গল শক্তিশালী হলে অদম্য কর্মশক্তি ও সুস্বাস্থ্য মেলে।', en: 'Strong Lagna lord, Sun, and Mars in D-27 grant high stamina and resilience.', hi: 'D-27 में लग्नेश, सूर्य व मंगल बली हों तो अद्भुत ऊर्जा और स्वास्थ्य मिलता है।' },
      { bn: 'লগ্ন বা চন্দ্র দুর্বল হলে মানসিক ক্লান্তি বা দ্রুত অবসাদ আসতে পারে।', en: 'Weak Lagna or Moon in D-27 indicates quicker fatigue and need for rest.', hi: 'लग्न या चंद्र कमजोर हो तो जल्दी थकान या मानसिक तनाव हो सकता है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-27 চার্ট খুলে সূর্য ও চন্দ্রের বল দেখুন।', en: 'Inspect Sun and Moon strength in D-27 under "Divisional Charts".', hi: '"वर्ग कुंडली" में D-27 चार्ट खोलकर सूर्य और चंद्र का बल देखें।' }
    ),
    makeChartLesson(
      17, 'D30',
      { bn: 'D-30 · ত্রিংশাংশ (বাধা, অরিষ্ট ও চারিত্রিক পরীক্ষা)', en: 'D-30 · Trimshamsha (Obstacles & Character)', hi: 'D-30 · त्रिंशांश (बाधाएँ, अरिष्ट व चरित्र)' },
      { bn: 'প্রতিটি রাশিকে ৩০° অনুযায়ী ৫টি গ্রহ-সীমায় ভাগ করে সংকট, অশুভ প্রভাব ও চরিত্র বিচার।', en: 'Uses planetary degree slabs within 30° to reveal hidden pitfalls, crises, and moral strength.', hi: '30° को 5 ग्रह-भागों में बाँटकर जीवन की बाधाएँ, संकट और चारित्रिक बल देखा जाता है।' },
      {
        bn: ['বিষম রাশিতে মঙ্গল(৫°), শনি(৫°), বৃহস্পতি(৮°), বুধ(৭°), শুক্র(৫°); সম রাশিতে বিপরীত।', 'কঠিন পরিস্থিতি থেকে রক্ষা পাওয়ার ক্ষমতা, অভ্যাস ও মানসিক শুদ্ধতা দেখা হয়।'],
        en: ['Odd signs use Mars(5°), Saturn(5°), Jupiter(8°), Mercury(7°), Venus(5°); reversed in even signs.', 'Shows hidden vulnerabilities, habits, and ability to overcome adversity.'],
        hi: ['विषम में मंगल(5°), शनि(5°), गुरु(8°), बुध(7°), शुक्र(5°); सम में विपरीत क्रम।', 'संकट से रक्षा, आदतें और नैतिक मजबूती देखी जाती है।'],
      },
      { bn: 'বৃহস্পতি ও শুভ গ্রহগুলো D-30-এ শক্তিশালী হলে বিপদ থেকে অলৌকিক রক্ষা মেলে।', en: 'Strong Jupiter and benefics in D-30 protect against misfortunes and temptations.', hi: 'D-30 में बृहस्पति और शुभ ग्रह बली हों तो बड़े संकट से रक्षा होती है।' },
      { bn: 'লগ্ন ও চন্দ্র ৬/৮/১২-এ পীড়িত হলে গোপন শত্রু, বদঅভ্যাস বা দুশ্চিন্তা থেকে সতর্ক থাকতে হয়।', en: 'Afflicted Lagna/Moon in D-30 warns against stress, carelessness, or hidden troubles.', hi: 'लग्न या चंद्र पीड़ित हो तो गुप्त चिंता या लापरवाही से सावधान रहना चाहिए।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-30 ত্রিংশাংশ খুলে বৃহস্পতির অবস্থান দেখুন।', en: 'Check Jupiter’s protective placement in D-30 Trimshamsha.', hi: '"वर्ग कुंडली" में D-30 त्रिंशांश खोलकर बृहस्पति की स्थिति देखें।' }
    ),
    makeChartLesson(
      18, 'D40',
      { bn: 'D-40 · খবেদাংশ (মাতৃকুল ও সূক্ষ্ম শুভ-অশুভ সংস্কার)', en: 'D-40 · Khavedamsha (Maternal Legacy & Auspiciousness)', hi: 'D-40 · खवेदांश (मातृपक्ष व सूक्ष्म शुभ-अशुभ)' },
      { bn: 'প্রতিটি রাশিকে ৪০ ভাগে (০°৪৫′ করে) ভাগ করে মাতৃপক্ষের প্রভাব ও সূক্ষ্ম কর্মফল বিচার।', en: 'Divides each sign into 40 parts (0.75° each) to inspect maternal lineage and subtle karma.', hi: 'प्रत्येक राशि को 0.75° के 40 भागों में बाँटकर मातृकुल व सूक्ष्म कर्म देखे जाते हैं।' },
      {
        bn: ['বিষম রাশিতে মেষ থেকে ও সম রাশিতে তুলা থেকে গণনা শুরু হয়।', 'মাতৃকুলের আশীর্বাদ, মানসিক প্রবণতা ও জীবনের সূক্ষ্ম সুখ-দুঃখ নির্দেশ করে।'],
        en: ['Starts from Aries in odd signs and Libra in even signs.', 'Reflects maternal heritage, emotional tendencies, and subtle auspiciousness.'],
        hi: ['विषम में मेष से और सम में तुला से गणना होती है।', 'मातृपक्ष का प्रभाव, सूक्ष्म संस्कार और मानसिक संतुलन देखा जाता है।'],
      },
      { bn: 'D-40-এ চন্দ্র ও লগ্নপতি কেন্দ্র বা ত্রিকোণে থাকলে মানসিক প্রশান্তি ও শুভ সংস্কার থাকে।', en: 'Strong Moon and Lagna lord in D-40 angles bring inner grace and good fortune.', hi: 'D-40 में चंद्र व लग्नेश केंद्र/त्रिकोण में हों तो शुभ संस्कार व शांति मिलती है।' },
      { bn: 'চন্দ্র ও ৪র্থ ভাব পীড়িত হলে অহেতুক মানসিক অস্থিরতা দেখা দিতে পারে।', en: 'Afflicted Moon in D-40 may create subtle emotional restlessness.', hi: 'चंद्र पीड़ित होने पर अकारण मानसिक बेचैनी हो सकती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-40 খবেদাংশ খুলে চন্দ্রের অবস্থান দেখুন।', en: 'Open D-40 Khavedamsha to inspect the Moon’s placement.', hi: '"वर्ग कुंडली" में D-40 खवेदांश खोलकर चंद्र की स्थिति देखें।' }
    ),
    makeChartLesson(
      19, 'D45',
      { bn: 'D-45 · অক্ষবেদাংশ (পিতৃকুল ও নৈতিক চরিত্র)', en: 'D-45 · Akshavedamsha (Paternal Legacy & Ethics)', hi: 'D-45 · अक्षवेदांश (पितृपक्ष व नैतिक चरित्र)' },
      { bn: 'প্রতিটি রাশিকে ৪৫ ভাগে (০°৪০′ করে) ভাগ করে পিতৃপক্ষের সংস্কার, নৈতিকতা ও আচরণ বিচার।', en: 'Divides each sign into 45 parts to examine paternal lineage, ethics, and overall conduct.', hi: 'प्रत्येक राशि को 45 भागों में बाँटकर पितृकुल, नैतिकता और आचरण देखा जाता है।' },
      {
        bn: ['চর রাশিতে মেষ, স্থির রাশিতে সিংহ ও দ্বিস্বভাব রাশিতে ধনু থেকে গণনা হয়।', 'পিতৃকুলের সুনাম, সততা, নৈতিক মান ও জীবনের সামগ্রিক গুণমান দেখা হয়।'],
        en: ['Counts from Aries (movable), Leo (fixed), or Sagittarius (dual).', 'Shows paternal heritage, integrity, moral values, and overall quality of life.'],
        hi: ['चर में मेष, स्थिर में सिंह और द्विस्वभाव में धनु से गणना होती है।', 'पितृपक्ष का प्रभाव, सत्यनिष्ठा और जीवन की गुणवत्ता देखी जाती है।'],
      },
      { bn: 'D-45-এ সূর্য, বৃহস্পতি ও ৯ম পতি শক্তিশালী হলে উচ্চ নৈতিকতা ও সম্মান লাভ হয়।', en: 'Strong Sun, Jupiter, and 9th lord in D-45 indicate integrity and high respect.', hi: 'D-45 में सूर्य, गुरु व नवमेश बली हों तो उच्च नैतिकता और सम्मान मिलता है।' },
      { bn: 'সূর্য বা ৯ম ভাব পীড়িত হলে নীতিগত দ্বন্দ্ব এড়িয়ে চলা জরুরি।', en: 'Afflicted Sun/9th in D-45 advises staying grounded in ethical discipline.', hi: 'सूर्य या 9वाँ भाव पीड़ित हो तो नैतिक अनुशासन बनाए रखना आवश्यक है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-45 অক্ষবেদাংশ খুলে সূর্য ও বৃহস্পতি দেখুন।', en: 'Inspect Sun and Jupiter in D-45 Akshavedamsha.', hi: '"वर्ग कुंडली" में D-45 अक्षवेदांश खोलकर सूर्य और गुरु देखें।' }
    ),
    makeChartLesson(
      20, 'D60',
      { bn: 'D-60 · ষষ্ট্যংশ (পূর্বজন্ম ও চূড়ান্ত কর্মফল)', en: 'D-60 · Shashtiamsha (Past-Life Karma & Final Verdict)', hi: 'D-60 · षष्ट्यंश (पूर्वजन्म व अंतिम कर्मफल)' },
      { bn: 'ষোড়শবর্গের সবচেয়ে সূক্ষ্ম চার্ট—প্রতিটি রাশি ৬০ ভাগে (০°৩০′ করে) বিভক্ত।', en: 'The finest divisional chart—each sign split into 60 parts (0.5° each) for root karma.', hi: 'षोडशवर्ग का सबसे सूक्ष्म चार्ट—प्रत्येक राशि 0.5° के 60 भागों में बँटी होती है।' },
      {
        bn: ['পরাশর মুনির মতে সব বর্গের মধ্যে D-60 সবচেয়ে সূক্ষ্ম; এটি জন্মসময়ের ২ মিনিটের পরিবর্তনেও বদলে যায়।', 'পূর্বজন্মের সঞ্চিত কর্মফল, যমজ সন্তানের ভাগ্যের পার্থক্য এবং D-1-এর গ্রহের চূড়ান্ত ক্ষমতা নির্ণয় করে।'],
        en: ['Sage Parashara places highest weight on D-60; it shifts every ~2 minutes of birth time.', 'Reveals accumulated past-life karma, differentiates twins, and seals final planetary results.'],
        hi: ['महर्षि पराशर के अनुसार D-60 सर्वाधिक सूक्ष्म है; जन्म समय में 2 मिनट के अंतर से बदल जाता है।', 'पूर्वजन्म के संचित कर्म, जुड़वा बच्चों में अंतर और ग्रह का अंतिम फल तय करता है।'],
      },
      { bn: 'লগ্নপতি ও রাজযোগকারী গ্রহগুলো D-60-এ নিজ/উচ্চ/মিত্র রাশিতে ও শুভ অংশে (যেমন দেবাংশ, অমৃতাংশ) থাকলে।', en: 'Key planets placed in own/exalted signs and auspicious Shashtiamsha deities in D-60.', hi: 'मुख्य ग्रह D-60 में स्व/उच्च राशि और शुभ षष्ट्यंश में हों तो असाधारण सफलता मिलती है।' },
      { bn: 'D-1-এ শক্তিশালী কোনো গ্রহ D-60-এ নীচস্থ বা ক্রূর ষষ্ট্যংশে গেলে ফলাফল প্রত্যাশার চেয়ে কম হতে পারে।', en: 'A planet strong in D-1 but debilitated in D-60 may deliver muted or delayed results.', hi: 'D-1 में बली ग्रह यदि D-60 में नीच या क्रूर भाग में हो तो फल में कमी आ सकती है।' },
      { bn: '"বর্গ কুণ্ডলী" ট্যাবে D-60 ষষ্ট্যংশ খুলে D-1-এর মূল গ্রহগুলোর অবস্থান যাচাই করুন।', en: 'Open D-60 Shashtiamsha in "Divisional Charts" to verify your key D-1 planets.', hi: '"वर्ग कुंडली" में D-60 षष्ट्यंश खोलकर मुख्य ग्रहों की स्थिति जाँचें।' }
    ),
  ],
};
