import { apiUrl } from '../api/client';
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { DICT, localizeName, translateText } from '../utils/i18n';

const LKEY = 'jyotish.lang';
const I18nContext = createContext(null);

function getInitialLang() {
  try {
    const saved = localStorage.getItem(LKEY);
    if (saved && DICT[saved]) return saved;
  } catch {
    // ignore
  }
  return 'en';
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(getInitialLang);
  const [serverPack, setServerPack] = useState(() => window.I18N_SERVER || null);

  useEffect(() => {
    document.documentElement.lang = lang;
    const titles = {
      en: 'Jyotish — Vedic Kundali & Predictions',
      bn: 'জ্যোতিষ — বৈদিক কুণ্ডলী ও ভবিষ্যৎফল',
      hi: 'ज्योतिष — वैदिक कुंडली एवं भविष्यफल',
    };
    document.title = titles[lang] || titles.en;
    const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleMeta) {
      appleMeta.setAttribute('content', lang === 'bn' ? 'জ্যোতিষ' : lang === 'hi' ? 'ज्योतिष' : 'Jyotish');
    }
  }, [lang, serverPack]);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('i18n.json'))
      .then((r) => (r.ok && String(r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
      .then((data) => {
        if (active && data) {
          window.I18N_SERVER = data;
          setServerPack(data);
        }
      })
      .catch(() => {});

    if (window.desktop && window.desktop.loadSettings) {
      window.desktop
        .loadSettings()
        .then((s) => {
          if (active && s && s.lang && DICT[s.lang]) {
            setLangState(s.lang);
            try {
              localStorage.setItem(LKEY, s.lang);
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    }

    const onRulesUpdated = () => {
      fetch(apiUrl('i18n.json'))
        .then((r) => (r.ok && String(r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
        .then((data) => {
          if (active && data) {
            window.I18N_SERVER = data;
            setServerPack(data);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('jyotish:prediction-rules-updated', onRulesUpdated);

    return () => {
      active = false;
      window.removeEventListener('jyotish:prediction-rules-updated', onRulesUpdated);
    };
  }, []);

  const setLang = useCallback((next) => {
    const l = DICT[next] ? next : 'en';
    setLangState(l);
    try {
      localStorage.setItem(LKEY, l);
    } catch {
      // ignore
    }
    if (window.desktop && window.desktop.saveSettings) {
      window.desktop.saveSettings({ lang: l }).catch(() => {});
    }
  }, []);

  const t = useCallback(
    (key) => (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key,
    [lang]
  );

  const tabLabel = useCallback(
    (id, fallback) => (DICT[lang] && DICT[lang].tabs && DICT[lang].tabs[id]) || fallback || id,
    [lang]
  );

  const tr = useCallback(
    (str) => translateText(str, lang, serverPack),
    [lang, serverPack]
  );

  const bn = useCallback(
    (str) => localizeName(str, lang),
    [lang]
  );

  const pick = useCallback(
    (bnText, enText, hiText) => {
      if (lang === 'bn') return bnText;
      if (lang === 'hi' && hiText !== undefined) return hiText;
      return enText;
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, t, tabLabel, tr, bn, pick, serverPack }),
    [lang, setLang, t, tabLabel, tr, bn, pick, serverPack]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
