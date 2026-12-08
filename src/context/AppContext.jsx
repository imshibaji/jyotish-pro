import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getJSON, postJSON } from '../api/client';
import { TABS } from '../utils/constants';
import { pathForTab } from '../utils/routes';
import { makeChartCacheKey, readChartCache, writeChartCache } from '../utils/chartCache';
import { trackUsage } from '../utils/deviceTracker';
import { useI18n } from './I18nContext';
import { useTheme } from './ThemeContext';

const PKEY = 'jyotish.profiles';
const SIDEBAR_KEY = 'jyotish.sidebarOpen';
const MASK_NAMES_KEY = 'jyotish.maskNames';
const hasDesktopProfiles = Boolean(
  typeof window !== 'undefined' && window.desktop && window.desktop.loadProfiles && window.desktop.saveProfiles
);

const INITIAL_FORM = {
  name: '',
  gender: 'male',
  date: '',
  time: '',
  place: '',
  lat: '',
  lng: '',
  tz: '',
  status: '',
  marriageDate: '',
  pick: null,
};

const AppContext = createContext(null);

function loadLocalProfiles() {
  try {
    const data = JSON.parse(localStorage.getItem(PKEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const { tr, lang } = useI18n();
  const { dark, setDark } = useTheme();

  const [form, setForm] = useState(INITIAL_FORM);
  const [kpSettings, setKpSettings] = useState({ ayanamsa: 'kp', node: 'mean' });
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [offlinePopup, setOfflinePopup] = useState(null);
  const [onlineSyncToast, setOnlineSyncToast] = useState('');
  const [usingCachedData, setUsingCachedData] = useState(null);
  const [siteSettings, setSiteSettings] = useState({});
  const [cmsPages, setCmsPages] = useState([]);

  const refreshSiteSettings = useCallback(() => {
    fetch('/api/site-settings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.success && d.settings) setSiteSettings(d.settings);
      })
      .catch(() => {});
  }, []);

  const refreshCmsPages = useCallback(() => {
    fetch('/api/cms-pages', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.success && Array.isArray(d.pages)) setCmsPages(d.pages);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSiteSettings();
    refreshCmsPages();
    window.addEventListener('jyotish:site-settings-updated', refreshSiteSettings);
    window.addEventListener('jyotish:cms-pages-updated', refreshCmsPages);
    return () => {
      window.removeEventListener('jyotish:site-settings-updated', refreshSiteSettings);
      window.removeEventListener('jyotish:cms-pages-updated', refreshCmsPages);
    };
  }, [refreshSiteSettings, refreshCmsPages]);
  const dismissOfflinePopup = useCallback(() => setOfflinePopup(null), []);
  const [profiles, setProfiles] = useState(() => (hasDesktopProfiles ? [] : loadLocalProfiles()));

  const [life, setLife] = useState(null);
  const [pred, setPred] = useState(null);
  const [ask, setAsk] = useState(null);
  const [params, setParams] = useState(null);
  const [profileSnapshot, setProfileSnapshot] = useState(null);

  const [kp, setKp] = useState(null);
  const [kpLoading, setKpLoading] = useState(false);
  const [kpError, setKpError] = useState(null);
  const [kpHorary, setKpHorary] = useState(null);

  const [numero, setNumero] = useState(null);
  const [numeroLoading, setNumeroLoading] = useState(false);
  const [numeroError, setNumeroError] = useState(null);
  const [numeroMatchInputs, setNumeroMatchInputs] = useState({ biz: '', veh: '', phone: '', prop: '' });

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [placeTrigger, setPlaceTrigger] = useState(0);

  const [activeMode, setActiveMode] = useState('classic');
  const [activeTab, setActiveTab] = useState('chart');
  const [lastTabByMode, setLastTabByMode] = useState({
    classic: 'chart',
    kp: 'kp-chart',
    numero: 'numero-main',
    match: 'match-main',
  });
  const [chartMode, setChartMode] = useState('natal');
  const [activeVarga, setActiveVarga] = useState('D9');
  const [printMode, setPrintMode] = useState(null);
  const [showRashiExplorer, setShowRashiExplorer] = useState(false);
  const [tutorialModules, setTutorialModules] = useState(() => {
    if (typeof window !== 'undefined' && window.__SSR_TUTORIALS__ && Array.isArray(window.__SSR_TUTORIALS__.modules)) {
      return window.__SSR_TUTORIALS__.modules;
    }
    return [];
  });
  const [tutorialOpen, setTutorialOpen] = useState(() => {
    if (typeof window !== 'undefined' && /^\/tutorials(\/|$)/.test(window.location.pathname)) {
      return true;
    }
    return false;
  });
  const [tutorialSlug, setTutorialSlug] = useState(() => {
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/^\/tutorials\/([^/]+)/);
      if (m) return decodeURIComponent(m[1]);
      if (window.__SSR_TUTORIALS__ && window.__SSR_TUTORIALS__.activeSlug) {
        return window.__SSR_TUTORIALS__.activeSlug;
      }
    }
    return '';
  });

  const refreshTutorials = useCallback(async () => {
    try {
      const res = await fetch('/api/tutorials', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.modules)) {
        setTutorialModules(data.modules);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshTutorials();
    const onUpd = () => refreshTutorials();
    window.addEventListener('jyotish:tutorials-updated', onUpd);
    return () => window.removeEventListener('jyotish:tutorials-updated', onUpd);
  }, [refreshTutorials]);

  useEffect(() => {
    const onPop = () => {
      const p = window.location.pathname;
      const m = p.match(/^\/tutorials\/([^/]+)/);
      if (p === '/tutorials' || m) {
        setTutorialOpen(true);
        if (m) setTutorialSlug(decodeURIComponent(m[1]));
      } else {
        setTutorialOpen(false);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const tutorialBySlug = useMemo(() => {
    const map = {};
    for (const m of tutorialModules || []) {
      for (const l of (m && m.lessons) || []) {
        if (l && l.id) map[l.id] = l;
      }
    }
    return map;
  }, [tutorialModules]);

  const openTutorialSlug = useCallback((slug = '') => {
    if (slug) setTutorialSlug(slug);
    setTutorialOpen(true);
  }, []);

  const [sidebarOpen, setSidebarOpenState] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [maskNames, setMaskNamesState] = useState(() => {
    try {
      return localStorage.getItem(MASK_NAMES_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setMaskNames = useCallback((valOrUpdater) => {
    setMaskNamesState((prev) => {
      const next = typeof valOrUpdater === 'function' ? Boolean(valOrUpdater(prev)) : Boolean(valOrUpdater);
      try {
        localStorage.setItem(MASK_NAMES_KEY, String(next));
      } catch {}
      if (typeof window !== 'undefined' && window.desktop && window.desktop.saveSettings) {
        window.desktop.saveSettings({ maskNames: next }).catch(() => {});
      }
      return next;
    });
  }, []);

  const toggleMaskNames = useCallback(() => setMaskNames((v) => !v), [setMaskNames]);

  const maskName = useCallback(
    (raw, fallback = '') => {
      const s = String(raw || '').trim();
      if (!s) return fallback;
      if (!maskNames) return s;
      return s
        .split(/\s+/)
        .map((w) => {
          const chars = Array.from(w);
          return chars.length <= 1 ? '*' : `${chars[0]}${'*'.repeat(Math.min(4, Math.max(2, chars.length - 1)))}`;
        })
        .join(' ');
    },
    [maskNames]
  );

  const setSidebarOpen = useCallback((valOrUpdater) => {
    setSidebarOpenState((prev) => {
      const next = typeof valOrUpdater === 'function' ? Boolean(valOrUpdater(prev)) : Boolean(valOrUpdater);
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined' && window.desktop && window.desktop.saveSettings) {
        window.desktop.saveSettings({ sidebarOpen: next }).catch(() => {});
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.desktop && window.desktop.loadSettings) {
      window.desktop
        .loadSettings()
        .then((s) => {
          if (s && typeof s.maskNames === 'boolean') {
            setMaskNamesState(s.maskNames);
            try { localStorage.setItem(MASK_NAMES_KEY, String(s.maskNames)); } catch {}
          }
          if (s && typeof s.sidebarOpen === 'boolean') {
            setSidebarOpenState(s.sidebarOpen);
            try {
              localStorage.setItem(SIDEBAR_KEY, String(s.sidebarOpen));
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {});
    }
  }, []); // null | 'classic' | 'kp'

  const kpPromiseRef = useRef(null);
  const numeroPromiseRef = useRef(null);

  const refreshProfiles = useCallback(async () => {
    if (hasDesktopProfiles) {
      try {
        const disk = await window.desktop.loadProfiles();
        if (Array.isArray(disk) && disk.length > 0) {
          setProfiles(disk);
          return disk;
        }
        const local = loadLocalProfiles();
        if (local.length > 0) {
          const sliced = local.slice(0, 50);
          setProfiles(sliced);
          await window.desktop.saveProfiles(sliced);
          return sliced;
        }
        setProfiles([]);
        return [];
      } catch {
        return [];
      }
    }
    const local = loadLocalProfiles();
    setProfiles(local);
    return local;
  }, []);

  useEffect(() => {
    refreshProfiles();
  }, [refreshProfiles]);

  const persistProfiles = useCallback((nextList) => {
    const list = Array.isArray(nextList) ? nextList.slice(0, 50) : [];
    setProfiles(list);
    if (hasDesktopProfiles) {
      window.desktop.saveProfiles(list).catch(() => {});
    } else {
      try {
        localStorage.setItem(PKEY, JSON.stringify(list));
      } catch {
        // ignore
      }
    }
  }, []);

  const addProfile = useCallback(
    (entry) => {
      persistProfiles([entry, ...profiles]);
    },
    [profiles, persistProfiles]
  );

  const deleteProfile = useCallback(
    (id) => {
      persistProfiles(profiles.filter((x) => x.id !== id));
    },
    [profiles, persistProfiles]
  );

  const buildPlaceParams = useCallback((f) => {
    const lat = (f.lat || '').trim();
    const lng = (f.lng || '').trim();
    const tz = (f.tz || '').trim();
    if (lat && lng) return { lat, lng, tz, city: (f.place || '').trim() };
    if (f.pick) return { lat: f.pick.lat, lng: f.pick.lng, tz: f.pick.tz, city: f.pick.label };
    return { city: (f.place || '').trim() };
  }, []);

  const buildBaseParams = useCallback(
    (f) => {
      const time = f.time && f.time.length === 5 ? `${f.time}:00` : f.time;
      return { date: f.date, time, gender: f.gender, ...buildPlaceParams(f) };
    },
    [buildPlaceParams]
  );

  const resetKp = useCallback(() => {
    setKp(null);
    setKpHorary(null);
    setKpError(null);
    kpPromiseRef.current = null;
  }, []);

  const profilesRef = useRef(profiles);
  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  const compute = useCallback(
    async (overrideForm) => {
      const d = overrideForm || form;
      setFormError('');
      if (!d.date || !d.time || (!d.place && !(d.lat && d.lng))) {
        setFormError(tr('জন্ম তারিখ, সময় ও জন্মস্থান দিন।'));
        return;
      }

      const base = buildBaseParams(d);
      const cacheKey = makeChartCacheKey(d, lang);
      const cached = readChartCache(cacheKey);
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      setIsOnline(online);
      setParams(base);
      setProfileSnapshot(d);

      if (!online) {
        if (cached && cached.life) {
          setLife(cached.life);
          setPred(cached.pred || null);
          setAsk(cached.ask || null);
          setKp(cached.kp || null);
          setNumero(cached.numero || null);
          setUsingCachedData({
            asOf: cached.asOf || cached.life?.transits?.asOf || '',
            updatedAt: cached.updatedAt,
          });
          setOfflinePopup({
            message: tr('ইন্টারনেট কানেকশন নেই — গোচর আপডেট হবে না। সংরক্ষিত ক্যাশ থেকে শেষ ফলাফল দেখানো হচ্ছে।'),
            hasCache: true,
            asOf: cached.asOf || cached.life?.transits?.asOf || '',
          });
          setChartMode('natal');
          setShowRashiExplorer(false);
          return;
        }
        setOfflinePopup({
          message: tr('ইন্টারনেট কানেকশন নেই — গোচর আপডেট হবে না।'),
          hasCache: false,
          asOf: '',
        });
      }

      setLoading(true);
      try {
        const [lifeRes, predRes, askRes] = await Promise.all([
          getJSON('life-report', base),
          getJSON('prediction', base),
          postJSON('ask', { ...base, topics: 'all', status: d.status, marriageDate: d.marriageDate }),
        ]);
        const bad = [lifeRes, predRes, askRes].find((x) => !x.success);
        if (bad) {
          if (cached && cached.life) {
            setLife(cached.life);
            setPred(cached.pred || null);
            setAsk(cached.ask || null);
            setKp(cached.kp || null);
            setNumero(cached.numero || null);
            setUsingCachedData({
              asOf: cached.asOf || cached.life?.transits?.asOf || '',
              updatedAt: cached.updatedAt,
            });
            setOfflinePopup({
              message: tr('ইন্টারনেট কানেকশন নেই — গোচর আপডেট হবে না। সংরক্ষিত ক্যাশ থেকে শেষ ফলাফল দেখানো হচ্ছে।'),
              hasCache: true,
              asOf: cached.asOf || cached.life?.transits?.asOf || '',
            });
            return;
          }
          setFormError(tr(bad.message || 'গণনা করা যায়নি।'));
          if (bad.ambiguous || /Multiple places|একাধিক জায়গা/.test(bad.message || '')) {
            setPlaceTrigger((c) => c + 1);
          }
          return;
        }
        setLife(lifeRes);
        setPred(predRes);
        setAsk(askRes);
        setUsingCachedData(null);
        setOfflinePopup(null);
        trackUsage({
          eventType: 'chart_generated',
          feature: 'vedic',
          viewType: 'kundali',
          tabId: 'chart',
          profileName: d.name || d.place || 'Kundali',
          birthDate: d.date || '',
          birthTime: d.time || '',
          birthPlace: d.place || '',
        });
        writeChartCache(cacheKey, {
          asOf: lifeRes?.transits?.asOf || '',
          life: lifeRes,
          pred: predRes,
          ask: askRes,
        });

        // Auto-save birth profile if not already in saved charts
        const curProfiles = profilesRef.current || [];
        const locMeta = (lifeRes.meta && lifeRes.meta.location) || {};
        const normTime = d.time && d.time.length === 5 ? `${d.time}:00` : (d.time || '');
        const normName = (d.name || '').trim().toLowerCase();
        const normPlace = (d.place || locMeta.name || '').trim().toLowerCase();
        const alreadySaved = curProfiles.some((x) => {
          const xTime = x.time && x.time.length === 5 ? `${x.time}:00` : (x.time || '');
          const xName = (x.name || '').trim().toLowerCase();
          const xPlace = (x.place || '').trim().toLowerCase();
          return (
            x.date === d.date &&
            xTime === normTime &&
            xName === normName &&
            (xPlace === normPlace || (d.lat && x.lat === d.lat && x.lng === d.lng))
          );
        });
        if (!alreadySaved) {
          const displayName = (d.name || '').trim() || locMeta.name || 'জাতক';
          const entry = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            label: displayName,
            name: displayName,
            gender: d.gender || '',
            date: d.date,
            time: normTime,
            place:
              (d.place || '').trim() ||
              [locMeta.name, locMeta.state, locMeta.country].filter(Boolean).join(', '),
            lat: d.lat || (locMeta.lat != null ? String(locMeta.lat) : ''),
            lng: d.lng || (locMeta.lng != null ? String(locMeta.lng) : ''),
            tz: d.tz || locMeta.timezone || '',
            status: d.status || '',
            marriageDate: d.marriageDate || '',
          };
          persistProfiles([entry, ...curProfiles]);
        }

        resetKp();
        setNumero(null);
        setNumeroError(null);
        numeroPromiseRef.current = null;
        setChartMode('natal');
        setShowRashiExplorer(false);
      } catch (e) {
        if (cached && cached.life) {
          setLife(cached.life);
          setPred(cached.pred || null);
          setAsk(cached.ask || null);
          setKp(cached.kp || null);
          setNumero(cached.numero || null);
          setUsingCachedData({
            asOf: cached.asOf || cached.life?.transits?.asOf || '',
            updatedAt: cached.updatedAt,
          });
          setOfflinePopup({
            message: tr('ইন্টারনেট কানেকশন নেই — গোচর আপডেট হবে না। সংরক্ষিত ক্যাশ থেকে শেষ ফলাফল দেখানো হচ্ছে।'),
            hasCache: true,
            asOf: cached.asOf || cached.life?.transits?.asOf || '',
          });
        } else {
          setFormError(`${tr('সার্ভারের সাথে যোগাযোগ করা যায়নি: ')}${e.message}`);
        }
      } finally {
        setLoading(false);
      }
    },
    [form, buildBaseParams, persistProfiles, resetKp, tr, lang]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOffline = () => {
      setIsOnline(false);
      setOfflinePopup({
        message: tr('ইন্টারনেট কানেকশন নেই — গোচর আপডেট হবে না। সংরক্ষিত ক্যাশ থেকে ফলাফল দেখা যাবে।'),
        hasCache: Boolean(life),
        asOf: life?.transits?.asOf || '',
      });
    };
    const handleOnline = async () => {
      setIsOnline(true);
      setOfflinePopup(null);
      if (params && profileSnapshot) {
        try {
          const [lifeRes, predRes, askRes] = await Promise.all([
            getJSON('life-report', params),
            getJSON('prediction', params),
            postJSON('ask', {
              ...params,
              topics: 'all',
              status: profileSnapshot.status,
              marriageDate: profileSnapshot.marriageDate,
            }),
          ]);
          if (lifeRes && lifeRes.success) {
            setLife(lifeRes);
            setPred(predRes && predRes.success ? predRes : pred);
            setAsk(askRes && askRes.success ? askRes : ask);
            setUsingCachedData(null);
            const cacheKey = makeChartCacheKey(profileSnapshot, lang);
            writeChartCache(cacheKey, {
              asOf: lifeRes?.transits?.asOf || '',
              life: lifeRes,
              pred: predRes && predRes.success ? predRes : pred,
              ask: askRes && askRes.success ? askRes : ask,
            });
            if (kp) {
              getJSON('kp', {
                ...params,
                ...kpSettings,
                topics: 'all',
                status: profileSnapshot.status,
                marriageDate: profileSnapshot.marriageDate,
              })
                .then((kRes) => {
                  if (kRes && kRes.success) {
                    setKp(kRes);
                    writeChartCache(cacheKey, { kp: kRes });
                  }
                })
                .catch(() => {});
            }
            setOnlineSyncToast(tr('ইন্টারনেট সংযোগ ফিরে এসেছে — সার্ভার থেকে লেটেস্ট গোচর আপডেট নেওয়া হয়েছে ✓'));
            setTimeout(() => setOnlineSyncToast(''), 4500);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [params, profileSnapshot, life, pred, ask, kp, kpSettings, lang, tr]);

  useEffect(() => {
    const onRulesUpdated = async () => {
      try { localStorage.removeItem('jyotish.chartCache.v1'); } catch {}
      if (!params || !profileSnapshot) return;
      try {
        const [lifeRes, predRes, askRes] = await Promise.all([
          getJSON('life-report', params),
          getJSON('prediction', params),
          postJSON('ask', {
            ...params,
            topics: 'all',
            status: profileSnapshot.status,
            marriageDate: profileSnapshot.marriageDate,
          }),
        ]);
        if (lifeRes && lifeRes.success) setLife(lifeRes);
        if (predRes && predRes.success) setPred(predRes);
        if (askRes && askRes.success) setAsk(askRes);
        resetKp();
        setNumero(null);
        numeroPromiseRef.current = null;
      } catch {
        // ignore background refresh error
      }
    };
    window.addEventListener('jyotish:prediction-rules-updated', onRulesUpdated);
    return () => window.removeEventListener('jyotish:prediction-rules-updated', onRulesUpdated);
  }, [params, profileSnapshot, resetKp]);

  const ensureKp = useCallback(async () => {
    if (kp) return kp;
    if (kpPromiseRef.current) return kpPromiseRef.current;
    if (!params) return null;
    const p = profileSnapshot || {};
    const cacheKey = makeChartCacheKey(p, lang);
    const cached = readChartCache(cacheKey);
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!online && cached && cached.kp) {
      setKp(cached.kp);
      return cached.kp;
    }
    setKpLoading(true);
    setKpError(null);
    const promise = (async () => {
      try {
        const r = await getJSON('kp', {
          ...params,
          ...kpSettings,
          topics: 'all',
          status: p.status,
          marriageDate: p.marriageDate,
        });
        if (!r.success) throw new Error(r.message || 'KP গণনা করা যায়নি');
        setKp(r);
        writeChartCache(cacheKey, { kp: r });
        return r;
      } catch (e) {
        if (cached && cached.kp) {
          setKp(cached.kp);
          return cached.kp;
        }
        setKpError(e.message);
        throw e;
      } finally {
        setKpLoading(false);
        kpPromiseRef.current = null;
      }
    })();
    kpPromiseRef.current = promise;
    return promise;
  }, [kp, params, profileSnapshot, kpSettings, lang]);

  const ensureNumero = useCallback(async () => {
    if (numero) return numero;
    if (numeroPromiseRef.current) return numeroPromiseRef.current;
    const p = profileSnapshot || form;
    const cacheKey = makeChartCacheKey(p, lang);
    const cached = readChartCache(cacheKey);
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (!online && cached && cached.numero) {
      setNumero(cached.numero);
      return cached.numero;
    }
    setNumeroLoading(true);
    setNumeroError(null);
    const promise = (async () => {
      try {
        const r = await getJSON('numerology', {
          date: p.date,
          gender: p.gender,
          name: p.name,
        });
        if (!r || !r.success) throw new Error((r && r.message) || 'সংখ্যাতত্ত্বের ডেটা লোড করা যায়নি।');
        setNumero(r);
        writeChartCache(cacheKey, { numero: r });
        return r;
      } catch (e) {
        if (cached && cached.numero) {
          setNumero(cached.numero);
          return cached.numero;
        }
        setNumeroError(e.message);
        throw e;
      } finally {
        setNumeroLoading(false);
        numeroPromiseRef.current = null;
      }
    })();
    numeroPromiseRef.current = promise;
    return promise;
  }, [numero, profileSnapshot, form, lang]);

  const setTab = useCallback(
    (id, skipUrl = false) => {
      const entry = TABS.find(([tid]) => tid === id);
      const group = entry ? entry[2] : id.startsWith('kp-') ? 'kp' : 'classic';
      setActiveMode(group);
      setActiveTab(id);
      setLastTabByMode((prev) => ({ ...prev, [group]: id }));
      if (!skipUrl && typeof window !== 'undefined' && !/^\/(admin|tutorials)/.test(window.location.pathname)) {
        const nextPath = pathForTab(id);
        if (nextPath && window.location.pathname !== nextPath) {
          window.history.pushState({}, '', nextPath);
        }
      }
    },
    []
  );

  const setMode = useCallback(
    (mode) => {
      const validMode = mode === 'kp' || mode === 'numero' || mode === 'match' ? mode : 'classic';
      setActiveMode(validMode);
      const fallback =
        validMode === 'kp'
          ? 'kp-chart'
          : validMode === 'numero'
          ? 'numero-main'
          : validMode === 'match'
          ? 'match-main'
          : 'chart';
      const nextTab = lastTabByMode[validMode] || fallback;
      setActiveTab(nextTab);
      if (typeof window !== 'undefined' && !/^\/(admin|tutorials)/.test(window.location.pathname)) {
        const nextPath = pathForTab(nextTab);
        if (nextPath && window.location.pathname !== nextPath) {
          window.history.pushState({}, '', nextPath);
        }
      }
    },
    [lastTabByMode]
  );

  // Trigger lazy data fetch when switching to KP or Numero tabs
  useEffect(() => {
    if (!life) return;
    if (activeTab.startsWith('kp-') && !kp && !kpLoading && !kpError) {
      ensureKp().catch(() => {});
    } else if (
      (activeTab === 'numero-main' || activeTab === 'numero-name') &&
      !numero &&
      !numeroLoading &&
      !numeroError
    ) {
      ensureNumero().catch(() => {});
    }
  }, [activeTab, life, kp, kpLoading, kpError, numero, numeroLoading, numeroError, ensureKp, ensureNumero]);

  const makePdf = useCallback(
    async (mode) => {
      if (!life || !window.desktop || !window.desktop.savePdf) return;
      if (mode === 'kp') {
        try {
          await ensureKp();
        } catch (e) {
          alert(tr('KP তথ্য আনা যায়নি: ') + e.message);
          return;
        }
      }
      const wasDark = dark;
      const prevChartMode = chartMode;
      const detailsList = Array.from(document.querySelectorAll('details'));
      const openedStates = detailsList.map((d) => [d, d.open]);

      if (prevChartMode !== 'natal') setChartMode('natal');
      setPrintMode(mode);
      if (wasDark) setDark(false);
      document.body.classList.add('print-all', mode === 'kp' ? 'print-only-kp' : 'print-only-classic');
      detailsList.forEach((d) => {
        d.open = true;
      });

      await new Promise((r) => setTimeout(r, 300));
      try {
        const rawName = (profileSnapshot && profileSnapshot.name) || 'kundali';
        const safeName = rawName.replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '_');
        await window.desktop.savePdf(`${safeName}-${mode === 'kp' ? 'kp' : 'jyotish'}.pdf`);
      } finally {
        document.body.classList.remove('print-all', 'print-only-kp', 'print-only-classic');
        setPrintMode(null);
        if (wasDark) setDark(true);
        if (prevChartMode !== 'natal') setChartMode(prevChartMode);
        openedStates.forEach(([d, isOpen]) => {
          d.open = isOpen;
        });
      }
    },
    [life, ensureKp, dark, setDark, chartMode, profileSnapshot, tr]
  );

  // Compatibility hook for existing Electron UI tests (test/electron-test.js, test/electron-kp-test.js)
  useEffect(() => {
    window.__jyotish = {
      state: { life, pred, ask, params, kp, numero, activeMode, activeTab, chartMode, profile: profileSnapshot },
      compute: () => {
        const readVal = (id) => {
          const el = document.getElementById(id);
          return el ? el.value : '';
        };
        const nextForm = {
          ...form,
          name: readVal('name').trim(),
          gender: readVal('gender'),
          date: readVal('date'),
          time: readVal('time'),
          place: readVal('place').trim(),
          lat: readVal('lat').trim(),
          lng: readVal('lng').trim(),
          tz: readVal('tz').trim(),
          status: readVal('status'),
          marriageDate: readVal('marriageDate'),
        };
        setForm(nextForm);
        return compute(nextForm);
      },
      setTab,
      setMode,
      ensureKp,
      setPrintMode,
      fillForm: (p) => setForm((prev) => ({ ...prev, ...p })),
      makePdf,
    };
    window.KPUI = { ensure: () => ensureKp() };
  }, [life, pred, ask, params, kp, numero, activeMode, activeTab, chartMode, profileSnapshot, form, compute, setTab, setMode, ensureKp, makePdf]);

  return (
    <AppContext.Provider
      value={{
        form,
        setForm,
        kpSettings,
        setKpSettings,
        profiles,
        addProfile,
        deleteProfile,
        refreshProfiles,
        life,
        pred,
        ask,
        params,
        profileSnapshot,
        kp,
        kpLoading,
        kpError,
        ensureKp,
        resetKp,
        kpHorary,
        setKpHorary,
        numero,
        numeroLoading,
        numeroError,
        ensureNumero,
        numeroMatchInputs,
        setNumeroMatchInputs,
        loading,
        formError,
        setFormError,
        placeTrigger,
        activeMode,
        setMode,
        activeTab,
        setTab,
        chartMode,
        setChartMode,
        activeVarga,
        setActiveVarga,
        printMode,
        showRashiExplorer,
        setShowRashiExplorer,
        sidebarOpen,
        setSidebarOpen,
        maskNames,
        toggleMaskNames,
        maskName,
        tutorialModules,
        tutorialBySlug,
        refreshTutorials,
        tutorialOpen,
        setTutorialOpen,
        tutorialSlug,
        setTutorialSlug,
        openTutorialSlug,
        isOnline,
        offlinePopup,
        dismissOfflinePopup,
        onlineSyncToast,
        usingCachedData,
        siteSettings,
        refreshSiteSettings,
        cmsPages,
        compute,
        makePdf,
        buildPlaceParams,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
