// =====================================================================
//  src/data/tutorials.js — Step-by-Step Astrology Academy (BN, EN, HI)
//  Covers: Vedic (Parashari), KP Astrology, Numerology, Matchmaking
// =====================================================================

import { VARGA_TUTORIAL_MODULE } from './vargaTutorials';

export const TUTORIAL_MODULES = [
  {
    id: 'vedic',
    title: {
      bn: 'বৈদিক জ্যোতিষ (পরাশরী)',
      en: 'Vedic Astrology (Parashari)',
      hi: 'वैदिक ज्योतिष (पराशरी)',
    },
    lessons: [
      {
        id: 'vedic-rashis',
        step: 1,
        title: {
          bn: '১২ রাশি, তত্ত্ব ও অধিপতি গ্রহ',
          en: '12 Rashis, Elements & Planetary Lords',
          hi: '12 राशियाँ, तत्व और स्वामी ग्रह',
        },
        summary: {
          bn: 'রাশিচক্রের ৩৬০° ১২টি ভাগে বিভক্ত (প্রতিটি ৩০°)। রাশির স্বভাব ও অধিপতি জানা কুণ্ডলী পাঠের প্রথম ধাপ।',
          en: 'The 360° zodiac is divided into 12 signs of 30° each. Knowing each sign’s nature and lord is the foundation of chart reading.',
          hi: '360° का राशिचक्र 30°-30° के 12 भागों में बँटा है। प्रत्येक राशि के स्वभाव और स्वामी को जानना कुंडली पढ़ने का पहला चरण है।',
        },
        sections: [
          {
            heading: {
              bn: 'রাশি ও তাদের অধিপতি গ্রহ',
              en: 'Signs and Their Ruling Planets',
              hi: 'राशियाँ और उनके स्वामी ग्रह',
            },
            points: {
              bn: [
                '১. মেষ (মঙ্গল) · ২. বৃষ (শুক্র) · ৩. মিথুন (বুধ) · ৪. কর্কট (চন্দ্র)',
                '৫. সিংহ (সূর্য) · ৬. কন্যা (বুধ) · ৭. তুলা (শুক্র) · ৮. বৃশ্চিক (মঙ্গল)',
                '৯. ধনু (বৃহস্পতি) · ১০. মকর (শনি) · ১১. কুম্ভ (শনি) · ১২. মীন (বৃহস্পতি)',
              ],
              en: [
                '1. Aries/Mesh (Mars) · 2. Taurus/Vrish (Venus) · 3. Gemini/Mithun (Mercury) · 4. Cancer/Kark (Moon)',
                '5. Leo/Simh (Sun) · 6. Virgo/Kanya (Mercury) · 7. Libra/Tula (Venus) · 8. Scorpio/Vrishchik (Mars)',
                '9. Sagittarius/Dhanu (Jupiter) · 10. Capricorn/Makar (Saturn) · 11. Aquarius/Kumbh (Saturn) · 12. Pisces/Meen (Jupiter)',
              ],
              hi: [
                '1. मेष (मंगल) · 2. वृषभ (शुक्र) · 3. मिथुन (बुध) · 4. कर्क (चंद्र)',
                '5. सिंह (सूर्य) · 6. कन्या (बुध) · 7. तुला (शुक्र) · 8. वृश्चिक (मंगल)',
                '9. धनु (बृहस्पति) · 10. मकर (शनि) · 11. कुंभ (शनि) · 12. मीन (बृहस्पति)',
              ],
            },
          },
          {
            heading: {
              bn: 'তত্ত্ব ও স্বভাব অনুযায়ী বিভাগ',
              en: 'Classification by Element & Modality',
              hi: 'तत्व और स्वभाव के अनुसार विभाजन',
            },
            points: {
              bn: [
                'অগ্নি তত্ত্ব (মেষ, সিংহ, ধনু): উদ্যম, নেতৃত্ব ও উচ্চাকাঙ্ক্ষা।',
                'পৃথিবী তত্ত্ব (বৃষ, কন্যা, মকর): বাস্তববাদী, সঞ্চয় ও স্থায়িত্ব।',
                'বায়ু তত্ত্ব (মিথুন, তুলা, কুম্ভ): বুদ্ধি, যোগাযোগ ও সামাজিকতা।',
                'জল তত্ত্ব (কর্কট, বৃশ্চিক, মীন): আবেগ, অন্তর্দৃষ্টি ও সংবেদনশীলতা।',
              ],
              en: [
                'Fire Signs (Aries, Leo, Sagittarius): Drive, leadership, and ambition.',
                'Earth Signs (Taurus, Virgo, Capricorn): Practicality, wealth stability, and persistence.',
                'Air Signs (Gemini, Libra, Aquarius): Intellect, communication, and networking.',
                'Water Signs (Cancer, Scorpio, Pisces): Emotion, intuition, and empathy.',
              ],
              hi: [
                'अग्नि तत्व (मेष, सिंह, धनु): उत्साह, नेतृत्व और महत्वाकांक्षा।',
                'पृथ्वी तत्व (वृषभ, कन्या, मकर): व्यावहारिकता, संचय और स्थिरता।',
                'वायु तत्व (मिथुन, तुला, कुंभ): बुद्धि, संवाद और सामाजिकता।',
                'जल तत्व (कर्क, वृश्चिक, मीन): भावना, अंतर्ज्ञान और संवेदनशीलता।',
              ],
            },
          },
        ],
        practice: {
          bn: 'অ্যাপে আপনার জন্মকুণ্ডলী খুলুন এবং লগ্ন (১ম ভাব) ও চন্দ্র কোন রাশিতে আছে এবং তার অধিপতি কে তা মিলিয়ে দেখুন।',
          en: 'Open your birth chart in the app and check which sign holds your Lagna (1st house) and Moon, and who rules them.',
          hi: 'ऐप में अपनी जन्म कुंडली खोलें और देखें कि लग्न (1ला भाव) व चंद्र किस राशि में हैं और उनके स्वामी कौन हैं।',
        },
      },
      {
        id: 'vedic-planets',
        step: 2,
        title: {
          bn: '৯ গ্রহ, উচ্চ-নীচ ও কারকত্ব',
          en: '9 Planets, Exaltation, Debilitation & Significations',
          hi: '9 ग्रह, उच्च-नीच और कारकत्व',
        },
        summary: {
          bn: 'নবগ্রহের প্রকৃতি, তাদের শুভ-অশুভ অবস্থান এবং কোন গ্রহ জীবনের কোন বিষয়ের কারক তা বুঝুন।',
          en: 'Understand the 9 Vedic planets, their strong (exalted) vs weak (debilitated) signs, and what each planet signifies.',
          hi: 'नवग्रहों की प्रकृति, उनकी उच्च-नीच राशियाँ और जीवन के किस क्षेत्र का कारक कौन सा ग्रह है, यह समझें।',
        },
        sections: [
          {
            heading: {
              bn: 'গ্রহের মূল কারকত্ব',
              en: 'Core Significations of Each Planet',
              hi: 'प्रत्येक ग्रह के मुख्य कारकत्व',
            },
            points: {
              bn: [
                'সূর্য: আত্মা, পিতা, সরকারি ক্ষমতা, সম্মান। (উচ্চ: মেষ, নীচ: তুলা)',
                'চন্দ্র: মন, মাতা, আবেগ, জল ও ভ্রমণ। (উচ্চ: বৃষ, নীচ: বৃশ্চিক)',
                'মঙ্গল: সাহস, ভাইবোন, জমি-সম্পত্তি, শক্তি। (উচ্চ: মকর, নীচ: কর্কট)',
                'বুধ: বুদ্ধি, ব্যবসা, যোগাযোগ, গণিত। (উচ্চ: কন্যা, নীচ: মীন)',
                'বৃহস্পতি: জ্ঞান, ভাগ্য, সন্তান, অর্থ ও গুরু। (উচ্চ: কর্কট, নীচ: মকর)',
                'শুক্র: প্রেম, বিবাহ, বিলাসিতা, শিল্প। (উচ্চ: মীন, নীচ: কন্যা)',
                'শনি: কর্ম, পরিশ্রম, শৃঙ্খলা, দীর্ঘায়ু। (উচ্চ: তুলা, নীচ: মেষ)',
                'রাহু ও কেতু: ছায়া গ্রহ—রাহু আকস্মিক সাফল্য ও বিদেশ, কেতু আধ্যাত্মিকতা ও গবেষণা।',
              ],
              en: [
                'Sun (Surya): Soul, father, authority, government. (Exalted: Aries, Debilitated: Libra)',
                'Moon (Chandra): Mind, mother, emotions, travel. (Exalted: Taurus, Debilitated: Scorpio)',
                'Mars (Mangal): Courage, siblings, land, energy. (Exalted: Capricorn, Debilitated: Cancer)',
                'Mercury (Budha): Intellect, trade, speech, analytics. (Exalted: Virgo, Debilitated: Pisces)',
                'Jupiter (Guru): Wisdom, fortune, children, wealth. (Exalted: Cancer, Debilitated: Capricorn)',
                'Venus (Shukra): Love, marriage, luxury, arts. (Exalted: Pisces, Debilitated: Virgo)',
                'Saturn (Shani): Karma, discipline, longevity, service. (Exalted: Libra, Debilitated: Aries)',
                'Rahu & Ketu: Shadow nodes—Rahu brings sudden ambition/foreign ties; Ketu brings research/detachment.',
              ],
              hi: [
                'सूर्य: आत्मा, पिता, शासन, सम्मान। (उच्च: मेष, नीच: तुला)',
                'चंद्र: मन, माता, भावना, यात्रा। (उच्च: वृषभ, नीच: वृश्चिक)',
                'मंगल: साहस, भाई-बहन, भूमि, ऊर्जा। (उच्च: मकर, नीच: कर्क)',
                'बुध: बुद्धि, व्यापार, संवाद, गणित। (उच्च: कन्या, नीच: मीन)',
                'बृहस्पति: ज्ञान, भाग्य, संतान, धन। (उच्च: कर्क, नीच: मकर)',
                'शुक्र: प्रेम, विवाह, विलासिता, कला। (उच्च: मीन, नीच: कन्या)',
                'शनि: कर्म, परिश्रम, अनुशासन, आयु। (उच्च: तुला, नीच: मेष)',
                'राहु-केतु: छाया ग्रह—राहु आकस्मिक सफलता/विदेश और केतु अध्यात्म/शोध देता है।',
              ],
            },
          },
        ],
        practice: {
          bn: 'অ্যাপের "গ্রহ" ট্যাবে গিয়ে কোন গ্রহটি উচ্চ, স্বক্ষেত্র বা বক্রী অবস্থায় আছে তা পরীক্ষা করুন।',
          en: 'Go to the "Planets" tab in the app to see which planets are exalted, in own sign, or retrograde.',
          hi: 'ऐप के "ग्रह" टैब में जाकर देखें कि कौन से ग्रह उच्च, स्वक्षेत्र या वक्री स्थिति में हैं।',
        },
      },
      {
        id: 'vedic-houses',
        step: 3,
        title: {
          bn: '১২ ভাব ও ভাবের শ্রেণিবিভাগ',
          en: '12 Houses & House Categories',
          hi: '12 भाव और उनके प्रकार',
        },
        summary: {
          bn: '১ম থেকে ১২শ ভাব পর্যন্ত প্রতিটি ঘর জীবনের নির্দিষ্ট দিক নির্দেশ করে। কেন্দ্র ও ত্রিকোণ ভাব সবচেয়ে শুভ।',
          en: 'Houses 1 to 12 govern specific areas of life. Kendra and Trikona houses are the pillars of strength.',
          hi: '1 से 12 तक प्रत्येक भाव जीवन के विशेष क्षेत्र को दर्शाता है। केंद्र और त्रिकोण भाव सबसे शुभ माने जाते हैं।',
        },
        sections: [
          {
            heading: {
              bn: '১২টি ভাবের সংক্ষিপ্ত তালিকা',
              en: 'Overview of All 12 Houses',
              hi: 'सभी 12 भावों का संक्षिप्त परिचय',
            },
            points: {
              bn: [
                '১ম (লগ্ন): শরীর, ব্যক্তিত্ব · ২য়: ধন, পরিবার, বাণী · ৩য়: সাহস, ভাইবোন, ছোট ভ্রমণ',
                '৪র্থ: মাতা, গৃহ, যানবাহন, সুখ · ৫ম: বিদ্যা, সন্তান, প্রেম · ৬ষ্ঠ: রোগ, ঋণ, শত্রু, চাকরি',
                '৭ম: জীবনসঙ্গী, বিবাহ, অংশীদারি · ৮ম: আয়ু, গবেষণা, আকস্মিক ঘটনা · ৯ম: ভাগ্য, ধর্ম, উচ্চশিক্ষা',
                '১০ম: কর্ম, পদমর্যাদা, খ্যাতি · ১১শ: আয়, লাভ, বন্ধু · ১২শ: ব্যয়, বিদেশ যাত্রা, মোক্ষ',
              ],
              en: [
                '1st: Body, personality · 2nd: Wealth, family, speech · 3rd: Courage, siblings, short trips',
                '4th: Mother, home, vehicles, peace · 5th: Education, children, romance · 6th: Health, debt, service',
                '7th: Spouse, marriage, business partners · 8th: Longevity, research, sudden shifts · 9th: Luck, higher study',
                '10th: Career, status, karma · 11th: Income, gains, elder siblings · 12th: Expenses, foreign lands, liberation',
              ],
              hi: [
                '1ला: शरीर, व्यक्तित्व · 2रा: धन, परिवार, वाणी · 3रा: साहस, भाई-बहन, छोटी यात्रा',
                '4था: माता, घर, वाहन, सुख · 5वाँ: विद्या, संतान, प्रेम · 6ठा: रोग, ऋण, शत्रु, नौकरी',
                '7वाँ: जीवनसाथी, विवाह, साझेदारी · 8वाँ: आयु, शोध, आकस्मिक घटना · 9वाँ: भाग्य, धर्म, उच्च शिक्षा',
                '10वाँ: कर्म, पद, प्रतिष्ठा · 11वाँ: आय, लाभ, मित्र · 12वाँ: व्यय, विदेश यात्रा, मोक्ष',
              ],
            },
          },
          {
            heading: {
              bn: 'গুরুত্বপূর্ণ ভাব গোষ্ঠী',
              en: 'Key House Groups',
              hi: 'महत्वपूर्ण भाव समूह',
            },
            points: {
              bn: [
                'কেন্দ্র (১, ৪, ৭, ১০): জীবনের মূল স্তম্ভ ও কর্মক্ষমতা।',
                'ত্রিকোণ (১, ৫, ৯): ভাগ্য, বিদ্যা ও পূর্বপুণ্য (কেন্দ্র+ত্রিকোণ মিলে রাজযোগ হয়)।',
                'উপচয় (৩, ৬, ১০, ১১): সময়ের সাথে উন্নতি ও প্রতিযোগিতায় জয়।',
                'দুঃস্থান (৬, ৮, ১২): সংগ্রাম, পরীক্ষা ও আধ্যাত্মিক রূপান্তর।',
              ],
              en: [
                'Kendra (1, 4, 7, 10): Pillars of action and stability.',
                'Trikona (1, 5, 9): Luck, dharma, and merit (Kendra + Trikona link creates Rajayoga).',
                'Upachaya (3, 6, 10, 11): Houses that grow stronger with age and effort.',
                'Dusthana (6, 8, 12): Challenges, transformation, and foreign/spiritual growth.',
              ],
              hi: [
                'केंद्र (1, 4, 7, 10): जीवन के मुख्य स्तंभ।',
                'त्रिकोण (1, 5, 9): भाग्य और पुण्य (केंद्र+त्रिकोण संबंध से राजयोग बनता है)।',
                'उपचय (3, 6, 10, 11): समय और प्रयास के साथ वृद्धि देने वाले भाव।',
                'दुःस्थान (6, 8, 12): संघर्ष, परीक्षा और परिवर्तन।',
              ],
            },
          },
        ],
        practice: {
          bn: '"১২ ভাব" ও "অষ্টকবর্গ" ট্যাবে গিয়ে কোন ভাবের বিন্দু ২৮-এর বেশি (শক্তিশালী) তা দেখুন।',
          en: 'Check the "12 Houses" and "Ashtakavarga" tabs to find which houses score above 28 points.',
          hi: '"12 भाव" और "अष्टकवर्ग" टैब में देखें कि किन भावों में 28 से अधिक बिंदु हैं।',
        },
      },
      {
        id: 'vedic-nakshatra-yogas',
        step: 4,
        title: {
          bn: 'নক্ষত্র, গণ, যোগ, দোষ ও দশা-গোচর',
          en: 'Nakshatra, Gana, Yogas, Doshas & Dasha-Transit',
          hi: 'नक्षत्र, गण, योग, दोष और दशा-गोचर',
        },
        summary: {
          bn: '২৭ নক্ষত্র, গজকেশরী-পঞ্চমহাপুরুষ যোগ, মাঙ্গলিক/কালসর্প দোষ এবং বিংশোত্তরী দশা দিয়ে সময় নির্ণয়।',
          en: 'Learn the 27 Nakshatras, major Rajayogas, Manglik/Kaalsarpa Doshas, and how Dasha + Transit time events.',
          hi: '27 नक्षत्र, प्रमुख राजयोग, मांगलिक/कालसर्प दोष और दशा-गोचर से समय का आकलन करना सीखें।',
        },
        sections: [
          {
            heading: {
              bn: 'যোগ, দোষ ও সময় নির্ণয়ের সূত্র',
              en: 'Yogas, Doshas & Event Timing Formula',
              hi: 'योग, दोष और समय निर्धारण का सूत्र',
            },
            points: {
              bn: [
                'নক্ষত্র ও গণ: জন্মচন্দ্রের নক্ষত্র থেকে দেব, মনুষ্য বা রাক্ষস গণ এবং বিংশোত্তরী দশার শুরু নির্ধারিত হয়।',
                'গজকেশরী যোগ: চন্দ্র থেকে বৃহস্পতি কেন্দ্রে (১, ৪, ৭, ১০) থাকলে জ্ঞান ও সম্মান দেয়।',
                'মাঙ্গলিক দোষ: ১, ৪, ৭, ৮ বা ১২-এ মঙ্গল থাকলে বিবাহে মিলন বিচার জরুরি (বৃহস্পতির দৃষ্টি বা সম-দোষ থাকলে ভঙ্গ হয়)।',
                'সময় সূত্র: জন্মছকের প্রতিশ্রুতি × সক্রিয় মহাদশা/অন্তর্দশা × বৃহস্পতি-শনির গোচর = ঘটনার প্রকৃত সময়।',
              ],
              en: [
                'Nakshatra & Gana: Moon’s Nakshatra determines Deva/Manushya/Rakshasa Gana and starting Mahadasha.',
                'Gajakesari Yoga: Jupiter in Kendra (1, 4, 7, 10) from Moon gives wisdom and respect.',
                'Manglik Dosha: Mars in 1, 4, 7, 8, or 12 calls for careful marriage matching (often neutralized by Jupiter or mutual placement).',
                'Timing Rule: Chart Promise × Active Dasha/Antardasha × Jupiter-Saturn Transit = Actual Event Window.',
              ],
              hi: [
                'नक्षत्र और गण: जन्म चंद्र का नक्षत्र देव/मनुष्य/राक्षस गण और प्रारंभिक महादशा तय करता है।',
                'गजकेसरी योग: चंद्र से केंद्र (1, 4, 7, 10) में बृहस्पति ज्ञान व सम्मान देता है।',
                'मांगलिक दोष: 1, 4, 7, 8, 12 में मंगल होने पर मिलान आवश्यक है (कई स्थितियों में भंग हो जाता है)।',
                'समय सूत्र: कुंडली का वचन × सक्रिय दशा/अंतर्दशा × बृहस्पति-शनि गोचर = घटना का समय।',
              ],
            },
          },
        ],
        practice: {
          bn: '"দশা" ট্যাবে বর্তমান মহাদশা-অন্তর্দশা খুলুন এবং "গোচর" ট্যাবে বৃহস্পতি ও শনির বর্তমান অবস্থান দেখুন।',
          en: 'Open the "Dasha" tab to inspect your current period and compare with Jupiter/Saturn in the "Transit" tab.',
          hi: '"दशा" टैब में वर्तमान दशा देखें और "गोचर" टैब में बृहस्पति-शनि की स्थिति मिलाएँ।',
        },
      },
    ],
  },
  {
    id: 'kp',
    title: {
      bn: 'KP জ্যোতিষ (কৃষ্ণমূর্তি পদ্ধতি)',
      en: 'KP Astrology (Krishnamurti Paddhati)',
      hi: 'KP ज्योतिष (कृष्णमूर्ति पद्धति)',
    },
    lessons: [
      {
        id: 'kp-basics',
        step: 1,
        title: {
          bn: 'KP পদ্ধতি ও প্ল্যানেট-স্টার-সাব নীতি',
          en: 'KP Basics & the Planet–Star–Sub Rule',
          hi: 'KP मूल नियम और ग्रह–नक्षत्र–सब सिद्धांत',
        },
        summary: {
          bn: 'KP জ্যোতিষে প্রতিটি রাশি ও নক্ষত্রকে ৯টি সাব-ডিভিশনে ভাগ করা হয়। সাব-লর্ডই চূড়ান্ত ফলাফল নির্ধারণ করে।',
          en: 'KP divides each Nakshatra into 9 unequal Sub-divisions. The Sub-Lord is the final decision maker.',
          hi: 'KP में प्रत्येक नक्षत्र को 9 असमान सब-भागों में बाँटा जाता है। सब-लॉर्ड ही अंतिम परिणाम तय करता है।',
        },
        sections: [
          {
            heading: {
              bn: 'KP-এর সোনালি সূত্র (Golden Rule)',
              en: 'The Golden Rule of KP',
              hi: 'KP का स्वर्णिम नियम',
            },
            points: {
              bn: [
                '১. গ্রহ (Planet): কোন বিষয়ে বা কোন উৎস থেকে ফল আসবে তা দেখায়।',
                '২. নক্ষত্রপতি (Star-Lord): গ্রহটি বাস্তবে কোন ভাবের ফল দেবে তা নির্ধারণ করে।',
                '৩. সাব-লর্ড (Sub-Lord): সেই ফলটি হ্যাঁ হবে না না হবে (শুভ না অশুভ)—তা চূড়ান্ত করে।',
                'প্লাসিডাস কাস্প: সমান ৩০° ঘরের বদলে KP-তে অক্ষাংশ অনুযায়ী অসম কাস্প (Cusp) ব্যবহার হয়।',
              ],
              en: [
                '1. Planet: Indicates the source or nature of the result.',
                '2. Star-Lord (Nakshatra Lord): Delivers the actual houses signified.',
                '3. Sub-Lord: Decides the final quality—Yes (supportive) or No (denial/obstacle).',
                'Placidus Cusps: KP uses latitude-adjusted unequal house cusps rather than equal 30° houses.',
              ],
              hi: [
                '1. ग्रह: परिणाम के स्रोत को दर्शाता है।',
                '2. नक्षत्र स्वामी (Star-Lord): वास्तविक फल किन भावों का मिलेगा, यह तय करता है।',
                '3. सब-लॉर्ड (Sub-Lord): अंतिम निर्णय (हाँ या ना, शुभ या अशुभ) देता है।',
                'प्लैसिडस कस्प: KP में समान 30° भावों के बजाय अक्षांश आधारित कस्प उपयोग होते हैं।',
              ],
            },
          },
        ],
        practice: {
          bn: 'অ্যাপে "KP পদ্ধতি → KP চার্ট" ট্যাবে গিয়ে লগ্ন ও ৭ম কাস্পের স্টার-লর্ড এবং সাব-লর্ড দেখুন।',
          en: 'Open "KP System → KP Chart" and inspect the Star-Lord and Sub-Lord of the 1st and 7th cusps.',
          hi: '"KP पद्धति → KP चार्ट" में जाकर 1ले और 7वें कस्प के स्टार-लॉर्ड व सब-लॉर्ड देखें।',
        },
      },
      {
        id: 'kp-significators',
        step: 2,
        title: {
          bn: '৪-স্তরের সিগনিফিকেটর ও বিষয়ভিত্তিক নিয়ম',
          en: '4-Fold Significators & Topic House Groups',
          hi: '4-स्तरीय कारक और विषयवार भाव नियम',
        },
        summary: {
          bn: 'কোন গ্রহ কোন ভাবের সূচক তা ৪টি স্তরে বিচার হয় এবং প্রতিটি প্রশ্নের জন্য নির্দিষ্ট অনুকূল ও প্রতিকূল ভাব থাকে।',
          en: 'Significators are ranked in 4 levels of strength, and each life topic has specific favorable and opposing houses.',
          hi: 'ग्रह किन भावों के कारक हैं यह 4 स्तरों में देखा जाता है, और हर विषय के अनुकूल व प्रतिकूल भाव तय होते हैं।',
        },
        sections: [
          {
            heading: {
              bn: 'সিগনিফিকেটরের ৪টি স্তর (শক্তিশালী থেকে সাধারণ)',
              en: '4 Levels of Significators (Strongest to Weakest)',
              hi: 'कारकों के 4 स्तर (प्रबल से सामान्य)',
            },
            points: {
              bn: [
                '১ম স্তর: কোনো ভাবে স্থিত গ্রহের নক্ষত্রে থাকা গ্রহ (সবচেয়ে শক্তিশালী)।',
                '২য় স্তর: সেই ভাবে নিজে স্থিত গ্রহ।',
                '৩য় স্তর: ভাবপতির নক্ষত্রে থাকা গ্রহ।',
                '৪র্থ স্তর: নিজেই সেই ভাবের অধিপতি।',
              ],
              en: [
                'Level 1: Planet in the star of an occupant of that house (Strongest).',
                'Level 2: Planet occupying that house.',
                'Level 3: Planet in the star of the house owner.',
                'Level 4: Owner of that house.',
              ],
              hi: [
                'स्तर 1: किसी भाव में स्थित ग्रह के नक्षत्र में स्थित ग्रह (सबसे प्रबल)।',
                'स्तर 2: उस भाव में स्वयं स्थित ग्रह।',
                'स्तर 3: भावेश के नक्षत्र में स्थित ग्रह।',
                'स्तर 4: स्वयं उस भाव का स्वामी।',
              ],
            },
          },
          {
            heading: {
              bn: 'প্রধান বিষয়ের KP ভাব সংমিশ্রণ',
              en: 'Key KP House Combinations',
              hi: 'प्रमुख विषयों के KP भाव संयोजन',
            },
            points: {
              bn: [
                'বিবাহ: ২, ৭, ১১ (অনুকূল) | ১, ৬, ১০ (বাধা/বিচ্ছেদ)',
                'কর্ম ও চাকরি: ২, ৬, ১০, ১১ (অনুকূল) | ৫, ৮, ১২ (পরিবর্তন/চাপ)',
                'বিদেশ যাত্রা: ৩, ৯, ১২ (অনুকূল) | ২, ৪, ১১ (স্বদেশে থাকা)',
                'সন্তান: ২, ৫, ১১ (অনুকূল) | ১, ৪, ১০ (বিলম্ব)',
              ],
              en: [
                'Marriage: 2, 7, 11 (Supportive) | 1, 6, 10 (Delay/Separation)',
                'Career & Job: 2, 6, 10, 11 (Supportive) | 5, 8, 12 (Job change/Pressure)',
                'Foreign Travel: 3, 9, 12 (Supportive) | 2, 4, 11 (Home settlement)',
                'Children: 2, 5, 11 (Supportive) | 1, 4, 10 (Delay)',
              ],
              hi: [
                'विवाह: 2, 7, 11 (अनुकूल) | 1, 6, 10 (बाधा/अलगाव)',
                'करियर/नौकरी: 2, 6, 10, 11 (अनुकूल) | 5, 8, 12 (बदलाव/दबाव)',
                'विदेश यात्रा: 3, 9, 12 (अनुकूल) | 2, 4, 11 (स्वदेश निवास)',
                'संतान: 2, 5, 11 (अनुकूल) | 1, 4, 10 (विलंब)',
              ],
            },
          },
        ],
        practice: {
          bn: '"KP সিগনিফিকেটর" ও "KP ভবিষ্যৎফল" ট্যাবে গিয়ে কোন কোন বিষয় সবুজ (প্রতিশ্রুত) তা দেখুন।',
          en: 'Check "KP Significators" and "KP Prediction" to see which life topics are promised in green.',
          hi: '"KP कारक" और "KP भविष्यफल" टैब में देखें कि कौन से विषय हरे (शुभ) दिख रहे हैं।',
        },
      },
      {
        id: 'kp-horary',
        step: 3,
        title: {
          bn: 'KP হোরারি (১–২৪৯) ও রুলিং প্ল্যানেটস',
          en: 'KP Horary (1–249) & Ruling Planets',
          hi: 'KP होरेरी (1–249) और शासक ग्रह',
        },
        summary: {
          bn: 'জন্মসময় না থাকলেও ১ থেকে ২৪৯-এর মধ্যে যেকোনো নম্বর দিয়ে তাৎক্ষণিক প্রশ্ন-কুণ্ডলী বিচার করা যায়।',
          en: 'Even without birth details, any number from 1 to 249 generates an instant Horary chart for Yes/No answers.',
          hi: 'जन्म समय न होने पर भी 1 से 249 के बीच कोई भी संख्या चुनकर प्रश्न कुंडली से तुरंत उत्तर पाया जा सकता है।',
        },
        sections: [
          {
            heading: {
              bn: 'হোরারি বিচারের ধাপ',
              en: 'Steps to Judge a Horary Chart',
              hi: 'होरेरी कुंडली देखने के चरण',
            },
            points: {
              bn: [
                '১. মনে মনে স্পষ্ট প্রশ্ন ভেবে ১–২৪৯-এর মধ্যে একটি সংখ্যা বেছে নিন।',
                '২. প্রশ্নের বিষয় অনুযায়ী মূল কাস্প (যেমন বিবাহের জন্য ৭ম, চাকরির জন্য ৬ষ্ঠ/১০ম) দেখুন।',
                '৩. সেই কাস্পের সাব-লর্ড অনুকূল ভাবের সূচক হলে উত্তর "হ্যাঁ", এবং চলমান দশা-অন্তর রুলিং প্ল্যানেটের সাথে মিললে দ্রুত ফল মেলে।',
              ],
              en: [
                '1. Think clearly of one specific question and pick a number from 1 to 249.',
                '2. Check the primary cusp for that topic (e.g., 7th for marriage, 6th/10th for job).',
                '3. If that cusp’s Sub-Lord signifies favorable houses, the answer is Yes; Ruling Planets confirm timing.',
              ],
              hi: [
                '1. मन में एक स्पष्ट प्रश्न सोचें और 1 से 249 के बीच एक संख्या चुनें।',
                '2. विषय के अनुसार मुख्य कस्प (जैसे विवाह के लिए 7वाँ, नौकरी के लिए 6ठा/10वाँ) देखें।',
                '3. यदि उस कस्प का सब-लॉर्ड अनुकूल भावों का कारक है तो उत्तर हाँ होगा, और शासक ग्रह समय तय करते हैं।',
              ],
            },
          },
        ],
        practice: {
          bn: '"KP হোরারি" ট্যাবে গিয়ে যেকোনো একটি নম্বর (যেমন ১০৮) ও বিষয় বেছে নিয়ে ফলাফল পরীক্ষা করুন।',
          en: 'Open the "KP Horary" tab, enter a number like 108, choose a topic, and examine the verdict.',
          hi: '"KP होरेरी" टैब में 108 जैसी कोई संख्या और विषय चुनकर परिणाम देखें।',
        },
      },
    ],
  },
  {
    id: 'numerology',
    title: {
      bn: 'সংখ্যাতত্ত্ব (লু-শু ও বৈদিক)',
      en: 'Numerology (Lo Shu & Vedic)',
      hi: 'अंकज्योतिष (लो-शू और वैदिक)',
    },
    lessons: [
      {
        id: 'num-driver-conductor',
        step: 1,
        title: {
          bn: 'মূলাঙ্ক (Driver) ও ভাগ্যাঙ্ক (Conductor)',
          en: 'Root (Driver) & Destiny (Conductor) Numbers',
          hi: 'मूलांक (Driver) और भाग्यांक (Conductor)',
        },
        summary: {
          bn: 'জন্মদিনের তারিখ থেকে মূলাঙ্ক এবং সম্পূর্ণ জন্মতারিখের যোগফল থেকে ভাগ্যাঙ্ক নির্ণয় করা হয়।',
          en: 'Root number comes from your birth day; Destiny number comes from summing your full birth date.',
          hi: 'जन्म दिन से मूलांक और पूरी जन्म तिथि के योग से भाग्यांक निकाला जाता है।',
        },
        sections: [
          {
            heading: {
              bn: 'গণনা ও গ্রহ অধিপতি (১–৯)',
              en: 'Calculation & Planetary Rulers (1–9)',
              hi: 'गणना और ग्रह स्वामी (1–9)',
            },
            points: {
              bn: [
                'মূলাঙ্ক: শুধু দিনের সংখ্যা যোগ করে ১ অঙ্কে আনুন (যেমন ১৪ তারিখ → ১+৪ = ৫)।',
                'ভাগ্যাঙ্ক: দিন + মাস + বছর সব অঙ্ক যোগ করে ১ অঙ্কে আনুন।',
                '১ = সূর্য · ২ = চন্দ্র · ৩ = বৃহস্পতি · ৪ = রাহু · ৫ = বুধ · ৬ = শুক্র · ৭ = কেতু · ৮ = শনি · ৯ = মঙ্গল।',
              ],
              en: [
                'Root (Driver): Reduce only the birth day to a single digit (e.g., 14th → 1+4 = 5).',
                'Destiny (Conductor): Sum all digits of DD + MM + YYYY to a single digit.',
                '1 = Sun · 2 = Moon · 3 = Jupiter · 4 = Rahu · 5 = Mercury · 6 = Venus · 7 = Ketu · 8 = Saturn · 9 = Mars.',
              ],
              hi: [
                'मूलांक: केवल जन्म दिवस के अंकों को जोड़कर एक अंक बनाएँ (जैसे 14 → 1+4 = 5)।',
                'भाग्यांक: दिन + माह + वर्ष के सभी अंकों का कुल योग करें।',
                '1 = सूर्य · 2 = चंद्र · 3 = बृहस्पति · 4 = राहु · 5 = बुध · 6 = शुक्र · 7 = केतु · 8 = शनि · 9 = मंगल।',
              ],
            },
          },
        ],
        practice: {
          bn: '"সংখ্যাতত্ত্ব" ট্যাবে গিয়ে আপনার মূলাঙ্ক, ভাগ্যাঙ্ক ও কুয়া নম্বর (Kua) মিলিয়ে দেখুন।',
          en: 'Open the "Numerology" tab to view your Driver, Conductor, and Kua numbers.',
          hi: '"अंकज्योतिष" टैब में अपना मूलांक, भाग्यांक और कुआ नंबर देखें।',
        },
      },
      {
        id: 'num-loshu',
        step: 2,
        title: {
          bn: 'লু-শু গ্রিড, রাজযোগ ও নাম সংখ্যাতত্ত্ব',
          en: 'Lo Shu Grid, Rajyogs & Name Numerology',
          hi: 'लो-शू ग्रिड, राजयोग और नाम अंकज्योतिष',
        },
        summary: {
          bn: 'লু-শু গ্রিডের ৩×৩ ছকে সংখ্যাগুলোর উপস্থিতি মানসিক, আবেগীয় ও ব্যবহারিক শক্তি এবং রাজযোগ দেখায়।',
          en: 'The 3×3 Lo Shu Grid reveals your planes of strength, Rajyogs, and missing number remedies.',
          hi: '3×3 लो-शू ग्रिड आपकी मानसिक, भावनात्मक और व्यावहारिक शक्ति तथा राजयोग दर्शाता है।',
        },
        sections: [
          {
            heading: {
              bn: 'লু-শু গ্রিডের ছক ও রাজযোগ',
              en: 'Lo Shu Layout & Key Planes',
              hi: 'लो-शू ग्रिड की संरचना और राजयोग',
            },
            points: {
              bn: [
                'ছক: প্রথম সারি [৪, ৯, ২] (মানসিক) · দ্বিতীয় সারি [৩, ৫, ৭] (আবেগ) · তৃতীয় সারি [৮, ১, ৬] (ব্যবহারিক)।',
                'গোল্ডেন রাজযোগ (৪-৫-৬): প্রচুর সাফল্য, সৃজনশীলতা ও সম্পদ।',
                'সিলভার রাজযোগ (২-৫-৮): ভূমি, বাড়ি, স্থাবর সম্পত্তি ও ধৈর্য।',
                'নামাঙ্ক (Chaldean): নামের বানানের যোগফল মূলাঙ্ক/ভাগ্যাঙ্কের মিত্র সংখ্যায় রাখলে কর্ম ও ব্যবসায় উন্নতি হয়।',
              ],
              en: [
                'Layout: Top [4, 9, 2] (Mental) · Middle [3, 5, 7] (Emotional) · Bottom [8, 1, 6] (Practical).',
                'Golden Rajyog (4-5-6): Leadership, creativity, and strong material success.',
                'Silver Rajyog (2-5-8): Real estate, property, patience, and stability.',
                'Name Number (Chaldean): Aligning name/business spelling with friendly numbers boosts career & trade.',
              ],
              hi: [
                'संरचना: ऊपर [4, 9, 2] (मानसिक) · मध्य [3, 5, 7] (भावनात्मक) · नीचे [8, 1, 6] (व्यावहारिक)।',
                'गोल्डन राजयोग (4-5-6): नेतृत्व, रचनात्मकता और भौतिक सफलता।',
                'सिल्वर राजयोग (2-5-8): भूमि, संपत्ति और स्थिरता।',
                'नामांक (कैल्डियन): नाम/व्यवसाय की वर्तनी को मित्र अंकों के अनुकूल रखने से प्रगति होती है।',
              ],
            },
          },
        ],
        practice: {
          bn: '"ব্যবসা ও নম্বর মিলান" ট্যাবে আপনার ফোন নম্বর, গাড়ির নম্বর বা ব্যবসার নাম মিলিয়ে দেখুন।',
          en: 'Try the "Business & Number Match" tab to test your phone, vehicle, or business name compatibility.',
          hi: '"व्यवसाय व नंबर मिलान" टैब में अपना फ़ोन, वाहन या व्यवसाय का नाम मिलाकर देखें।',
        },
      },
    ],
  },
  {
    id: 'matchmaking',
    title: {
      bn: 'ম্যাচমেকিং (বিবাহ মিলন)',
      en: 'Matchmaking (Compatibility)',
      hi: 'विवाह मिलान (कुंडली मिलान)',
    },
    lessons: [
      {
        id: 'match-ashtakoota',
        step: 1,
        title: {
          bn: 'অষ্টকূট মিলন (৩৬ গুণ) ও দোষ বিচার',
          en: 'Ashtakoota (36 Gunas) & Dosha Checks',
          hi: 'अष्टकूट मिलान (36 गुण) और दोष विचार',
        },
        summary: {
          bn: 'পাত্র ও পাত্রীর চন্দ্ররাশি ও নক্ষত্র থেকে ৮টি কূটে মোট ৩৬ গুণের মিলন এবং নাদী, ভকূট ও মাঙ্গলিক দোষ বিচার।',
          en: 'Evaluate compatibility across 8 Kootas (36 points) from Moon signs/Nakshatras, plus Nadi, Bhakoot, and Manglik checks.',
          hi: 'वर और वधू की चंद्र राशि व नक्षत्र से 8 कूटों के 36 गुणों और नाड़ी, भकूट व मांगलिक दोष का विश्लेषण।',
        },
        sections: [
          {
            heading: {
              bn: '৮টি কূট ও তাদের সর্বোচ্চ নম্বর',
              en: 'The 8 Kootas & Point Breakdown',
              hi: '8 कूट और उनके अधिकतम अंक',
            },
            points: {
              bn: [
                '১. বর্ণ (১) · ২. বশ্য (২) · ৩. তারা (৩) · ৪. যোনি (৪)',
                '৫. গ্রহ মৈত্রী (৫) · ৬. গণ (৬) · ৭. ভকূট (৭) · ৮. নাদী (৮) — মোট ৩৬ গুণ।',
                '১৮-র নিচে হলে দুর্বল, ১৮–২৪ মাঝারি, ২৫–৩১ উত্তম এবং ৩২+ শ্রেষ্ঠ মিলন।',
                'নাদী (স্বাস্থ্য ও সন্তান) ও মাঙ্গলিক দোষ সম-দোষ বা শুভ দৃষ্টিতে ভঙ্গ হতে পারে—তাই শুধু ৩৬ গুণের বদলে ৭ম ভাব ও KP ৭ম সাব-লর্ডও দেখা জরুরি।',
              ],
              en: [
                '1. Varna (1) · 2. Vashya (2) · 3. Tara (3) · 4. Yoni (4)',
                '5. Graha Maitri (5) · 6. Gana (6) · 7. Bhakoot (7) · 8. Nadi (8) — Total 36 Gunas.',
                'Below 18: Weak · 18–24: Moderate · 25–31: Very Good · 32+: Excellent.',
                'Always combine Ashtakoota with 7th house strength, Manglik cancellation, KP 7th Sub-Lord, and Numerology.',
              ],
              hi: [
                '1. वर्ण (1) · 2. वश्य (2) · 3. तारा (3) · 4. योनि (4)',
                '5. ग्रह मैत्री (5) · 6. गण (6) · 7. भकूट (7) · 8. नाड़ी (8) — कुल 36 गुण।',
                '18 से कम: कमज़ोर · 18–24: मध्यम · 25–31: उत्तम · 32+: श्रेष्ठ।',
                'केवल गुण मिलान के बजाय 7वें भाव, मांगलिक भंग, KP 7वें सब-लॉर्ड और अंकज्योतिष को भी साथ देखें।',
              ],
            },
          },
        ],
        practice: {
          bn: '"ম্যাচমেকিং" মোডে গিয়ে পাত্র ও পাত্রীর জন্মতথ্য দিয়ে একসাথে ৩৬ গুণ, KP এবং সংখ্যাতত্ত্বের মিলন পরীক্ষা করুন।',
          en: 'Open the "Matchmaking" mode and enter both birth charts to see Vedic, KP, and Numerology scores together.',
          hi: '"मिलान" मोड में जाकर वर-वधू का विवरण भरें और वैदिक, KP व अंकज्योतिष मिलान एक साथ देखें।',
        },
      },
    ],
  },,
  VARGA_TUTORIAL_MODULE,
];
