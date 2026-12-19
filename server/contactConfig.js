// =====================================================================
//  server/contactConfig.js — Code-Only Astrologer Contact & Mail Config
//  Edit these details directly in code (no UI panel).
// =====================================================================

module.exports = {
  // Public Astrologer Details (shown in "জ্যোতিষী পরামর্শ / Contact Us")
  astrologerName: {
    bn: 'আচার্য শিবাজী দেবনাথ',
    en: 'Acharya Shibaji Debnath',
    hi: 'आचार्य शिवाजी देबनाथ',
  },
  specialty: {
    bn: 'বৈদিক জ্যোতিষ, কেপি (KP) পদ্ধতি, সংখ্যাতত্ত্ব ও বাস্তু পরামর্শদাতা',
    en: 'Vedic Astrology, KP System, Numerology & Vastu Consultant',
    hi: 'वैदिक ज्योतिष, KP पद्धति, अंकज्योतिष एवं वास्तु परामर्शदाता',
  },
  phone: '+91 89810 09499',
  email: 'imshibaji@gmail.com',
  address: {
    bn: 'কলকাতা, পশ্চিমবঙ্গ, ভারত',
    en: 'Kolkata, West Bengal, India',
    hi: 'कोलकाता, पश्चिम बंगाल, भारत',
  },
  chamberAddress: {
    bn: 'সল্টলেক সেক্টর-১, কলকাতা – ৭০০০৬৪ (অ্যাপয়েন্টমেন্ট সাপেক্ষে)',
    en: 'Salt Lake Sector-I, Kolkata – 700064 (By Appointment)',
    hi: 'सॉल्ट लेक सेक्टर-I, कोलकाता – 700064 (अपॉइंटमेंट द्वारा)',
  },
  chamberHours: {
    bn: 'সোম – শনি: সকাল ১০:০০ – দুপুর ১:০০ ও বিকাল ৫:০০ – রাত ৮:০০',
    en: 'Mon – Sat: 10:00 AM – 1:00 PM & 5:00 PM – 8:00 PM',
    hi: 'सोम – शनि: सुबह 10:00 – दोपहर 1:00 और शाम 5:00 – रात 8:00',
  },

  // Mail Delivery Settings (Code / Env only — zero UI)
  // 1) Optional Resend API key for guaranteed transactional delivery
  resendApiKey: process.env.JYOTISH_RESEND_API_KEY || '',
  resendFrom: process.env.JYOTISH_RESEND_FROM || 'Jyotish Pro <onboarding@resend.dev>',
  // 2) Optional custom webhook URL (e.g. Formspree, Make, n8n, custom mailer)
  webhookUrl: process.env.JYOTISH_CONTACT_WEBHOOK || '',
  // 3) Default FormSubmit relay to `email` above (works without API key)
  useFormSubmit: true,
};
