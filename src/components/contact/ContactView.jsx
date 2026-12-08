import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useApp } from '../../context/AppContext';
import { MUTED } from '../../utils/constants';

const FALLBACK_INFO = {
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
  phone: '+91 98300 00000',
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
};

export default function ContactView({ onExit }) {
  const { lang, tr, bn } = useI18n();
  const { life, profileSnapshot } = useApp();
  const l = lang === 'bn' || lang === 'hi' ? lang : 'en';

  const [info, setInfo] = useState(FALLBACK_INFO);
  const [name, setName] = useState((profileSnapshot && profileSnapshot.name) || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('জন্মকুণ্ডলী বিশ্লেষণ');
  const [message, setMessage] = useState('');
  const [attachKundali, setAttachKundali] = useState(Boolean(life));
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const load = () => {
      fetch('/api/contact-info', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && d.success && d.info) setInfo(d.info);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener('jyotish:site-settings-updated', load);
    return () => window.removeEventListener('jyotish:site-settings-updated', load);
  }, []);

  const pickVal = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[l] || obj.en || obj.bn || '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || (!phone.trim() && !email.trim()) || !message.trim()) {
      setStatus({ ok: false, text: tr('দয়া করে নাম, ফোন বা ইমেইল এবং আপনার বার্তা লিখুন।') });
      return;
    }

    setSending(true);
    try {
      let kundaliSummary = '';
      if (attachKundali && life && life.meta) {
        const m = life.meta;
        kundaliSummary = `Birth: ${m.birthLocal} | Place: ${m.location?.name || ''} | Lagna: ${m.lagna} | Moon: ${m.moonRashi}`;
      }
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          topic: tr(topic),
          message: message.trim(),
          kundaliSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.message || 'Send failed');
      }
      setStatus({
        ok: true,
        text: data.emailed
          ? tr('আপনার বার্তা সফলভাবে জ্যোতিষীর ইমেইলে পাঠানো হয়েছে।')
          : tr('আপনার বার্তা সংরক্ষিত হয়েছে। ইমেইল অ্যাপ দিয়ে পাঠাতে নিচের বাটনে ক্লিক করুন।'),
        mailtoUrl: data.mailtoUrl || '',
      });
      setMessage('');
    } catch (err) {
      setStatus({ ok: false, text: err.message || tr('বার্তা পাঠানো যায়নি।') });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="no-print mx-auto w-full max-w-[1200px] flex-1 p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-stone-900 dark:text-white">
            {tr('জ্যোতিষী পরামর্শ ও যোগাযোগ (Contact Us)')}
          </h2>
          <p className={`text-xs ${MUTED}`}>
            {tr('ব্যক্তিগত কুণ্ডলী বিচার, বিবাহ, কর্ম, বাস্তু বা অ্যাপয়েন্টমেন্টের জন্য সরাসরি যোগাযোগ করুন।')}
          </p>
        </div>
        <button type="button" onClick={onExit} className="btn-ghost px-3 py-1.5 text-xs">
          ← {tr('ফিরুন')}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {/* LEFT: ASTROLOGER DETAILS */}
        <div className="card space-y-4">
          <div className="border-b border-stone-200 pb-3 dark:border-slate-700">
            <div className="text-lg font-bold text-saffron-700 dark:text-saffron-400">
              {pickVal(info.astrologerName)}
            </div>
            <div className={`mt-0.5 text-xs ${MUTED}`}>{pickVal(info.specialty)}</div>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className={`text-xs font-semibold ${MUTED}`}>{tr('ফোন নম্বর')}</dt>
              <dd className="mt-0.5 font-semibold">
                <a href={`tel:${String(info.phone || '').replace(/\s+/g, '')}`} className="text-saffron-700 hover:underline dark:text-saffron-400">
                  {info.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className={`text-xs font-semibold ${MUTED}`}>{tr('ইমেইল আইডি')}</dt>
              <dd className="mt-0.5 font-semibold">
                <a href={`mailto:${info.email}`} className="text-saffron-700 hover:underline dark:text-saffron-400">
                  {info.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className={`text-xs font-semibold ${MUTED}`}>{tr('ঠিকানা (Address)')}</dt>
              <dd className="mt-0.5 leading-relaxed text-stone-800 dark:text-slate-200">
                {pickVal(info.address)}
              </dd>
            </div>
            <div>
              <dt className={`text-xs font-semibold ${MUTED}`}>{tr('চেম্বার ঠিকানা (Chamber Address)')}</dt>
              <dd className="mt-0.5 leading-relaxed text-stone-800 dark:text-slate-200">
                {pickVal(info.chamberAddress)}
              </dd>
            </div>
            {info.chamberHours && (
              <div>
                <dt className={`text-xs font-semibold ${MUTED}`}>{tr('চেম্বারের সময়')}</dt>
                <dd className="mt-0.5 leading-relaxed text-stone-800 dark:text-slate-200">
                  {pickVal(info.chamberHours)}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* RIGHT: QUICK CONTACT FORM */}
        <form onSubmit={handleSubmit} className="card space-y-3">
          <h3 className="card-title mb-1!">{tr('কুইক কন্টাক্ট ফর্ম (সরাসরি মেইল পাঠান)')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{tr('আপনার নাম')}</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('পুরো নাম লিখুন')}
                required
              />
            </div>
            <div>
              <label className="label">{tr('ফোন / হোয়াটসঅ্যাপ')}</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{tr('ইমেইল')}</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="label">{tr('পরামর্শের বিষয়')}</label>
              <select className="input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="জন্মকুণ্ডলী বিশ্লেষণ">{tr('জন্মকুণ্ডলী বিশ্লেষণ')}</option>
                <option value="বিবাহ ও ম্যাচমেকিং">{tr('বিবাহ ও ম্যাচমেকিং')}</option>
                <option value="কর্ম, চাকরি ও ব্যবসা">{tr('কর্ম, চাকরি ও ব্যবসা')}</option>
                <option value="শিক্ষা ও ক্যারিয়ার">{tr('শিক্ষা ও ক্যারিয়ার')}</option>
                <option value="বাস্তু ও প্রতিকার">{tr('বাস্তু ও প্রতিকার')}</option>
                <option value="অ্যাপয়েন্টমেন্ট বুকিং">{tr('অ্যাপয়েন্টমেন্ট বুকিং')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">{tr('আপনার প্রশ্ন বা বার্তা')}</label>
            <textarea
              rows={4}
              className="input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={tr('আপনার সমস্যা বা পরামর্শের বিষয় বিস্তারিত লিখুন…')}
              required
            />
          </div>

          {life && life.meta && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={attachKundali}
                onChange={(e) => setAttachKundali(e.target.checked)}
              />
              <span>
                {tr('বর্তমান খোলা কুণ্ডলীর সংক্ষিপ্ত তথ্য যুক্ত করুন')} ({bn(life.meta.lagna)} · {life.meta.birthLocal})
              </span>
            </label>
          )}

          {status && (
            <div
              className={`rounded-xl border p-3 text-xs font-semibold ${
                status.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              <div>{status.text}</div>
              {status.mailtoUrl && (
                <a
                  href={status.mailtoUrl}
                  className="mt-2 inline-block rounded-lg bg-saffron-600 px-3 py-1.5 text-white no-underline hover:bg-saffron-700"
                >
                  ✉ {tr('ইমেইল অ্যাপে পাঠান')}
                </a>
              )}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button type="submit" disabled={sending} className="btn-primary px-5 py-2 text-xs">
              {sending ? tr('পাঠানো হচ্ছে…') : tr('বার্তা পাঠান')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
