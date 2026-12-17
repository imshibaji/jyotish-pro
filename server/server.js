// =====================================================================
//  server.js — Express routes and server startup
//  Run:  node server/server.js
// =====================================================================
const path = require('path');
const fs = require('fs');
const express = require('express');
const moment = require('moment-timezone');

const {
  swe, PORT, YEAR_MS, RASHI_NAMES, PAST_EVENT_TOPICS, TOPICS, DEATH_KW,
  DISCLAIMER, PREDICTION_DISCLAIMER, NO_TOPIC_HINT, KP_TOPICS, KP_NOTE,
} = require('./constants');
const { bn: BN_LOCALE, hi: HI_LOCALE } = require('./locales');
const BN_KW = BN_LOCALE.keywords;

const {
  toJD, computeChart, formatPos, dashaTimeline,
  natalReading, transitReading, dashaReading, fmtDate,
  parseInput, getLocationData, locationMeta, setTz, findWindows, detectTopics, answerTopic, parseMaritalStatus,
  chainAt, houseAnalysis, planetTable, detectYogas, transitFull,
  dashaOverview, currentChain, listLevel, lifeSummary,
} = require('./functions');
const kp = require('./kp');
const numerology = require('./numerology');
const matchmaking = require('./matchmaking');
const { computeRashiTransit } = require('./rashiTransit');
const { MCP_TOOLS, handleMcpRequest } = require('./mcp');
const { translatePayload, normalizeLang } = require('./i18n');
const { answerAstroGpt } = require('./astroKnowledge');
const { runWebSearch } = require('./webSearch');
const tutorialDb = require('./tutorialDb');
const selfScanner = require('./selfScanner');
const { sendSmtpMail } = require('./smtpMailer');
const { renderSsrHtml, renderPageSsrHtml, buildSitemapXml, buildLlmsTxt, loadBaseHtml } = require('./ssrTutorials');

function createApp(opts = {}) {
  const app = express();
  tutorialDb.ensureDb().catch((e) => console.error('SQLite init warning:', e.message));
  if (opts.allowCors) {
    app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-lang, Authorization, x-user-token');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      next();
    });
  }
  app.use(express.json({ limit: '10mb' }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/tutorials') || req.path.startsWith('/api/admin') || req.path.startsWith('/api/prediction-rules') || req.path.startsWith('/api/contact') || req.path.startsWith('/api/cms-pages') || req.path.startsWith('/api/site-settings') || req.path.startsWith('/api/report-bug') || req.path.startsWith('/api/auth') || req.path.startsWith('/api/track') || req.path.startsWith('/api/astro-gpt') || req.path.startsWith('/api/web-search') || req.path.startsWith('/api/ai')) {
      return next();
    }
    const lang = normalizeLang(req.headers['x-lang'] || req.query.lang || (req.body && req.body.lang));
    const origJson = res.json.bind(res);
    res.json = (body) => origJson(lang === 'en' ? body : translatePayload(body, lang));
    next();
  });

  // Translation tables (English -> Bengali / Hindi) shared with the UI: the UI always asks for English and translates it itself
  let SEED_TR_CACHE = null;
  const getSeedLabels = (langKey) => {
    if (!SEED_TR_CACHE) {
      try { SEED_TR_CACHE = require('./seedTranslations.json'); } catch { SEED_TR_CACHE = {}; }
    }
    return Object.entries(SEED_TR_CACHE)
      .filter(([, v]) => v && v[langKey])
      .map(([k, v]) => [k, v[langKey]]);
  };
  const buildI18nPack = () => {
    const pack = (l, pairs, langKey) => ({
      pairs,
      labels: [...l.TEXT_FROM_EN.labels, ...getSeedLabels(langKey)],
      templates: l.TEXT_FROM_EN.templates,
    });
    return {
      ver: Date.now(),
      customI18n: tutorialDb.getCustomI18n(),
      bn: pack(BN_LOCALE, BN_LOCALE.BN_FROM_EN, 'bn'),
      hi: pack(HI_LOCALE, HI_LOCALE.HI_FROM_EN, 'hi'),
      keywords: { bn: BN_LOCALE.keywords.kpTopics, hi: HI_LOCALE.keywords.kpTopics, death: [...(BN_LOCALE.keywords.death || []), ...(HI_LOCALE.keywords.death || [])] },
    };
  };
  app.get('/api/i18n.json', (req, res) => {
    res.json(buildI18nPack());
  });
  app.get('/api/i18n.js', (req, res) => {
    res.type('application/javascript').send('window.I18N_SERVER = ' + JSON.stringify(buildI18nPack()) + ';');
  });

  const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });

  // ---------------------------------------------------------------- GET /api/horoscope
  // ?city=Kolkata&date=1995-03-14&time=06:30:00  (defaults to current date/time if omitted)
  app.get('/api/horoscope', async (req, res) => {
    try {
      const src = {
        ...req.query,
        date: req.query.date || moment().format('YYYY-MM-DD'),
        time: req.query.time || moment().format('HH:mm:ss'),
      };
      const p = await parseInput(src);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;

      const jd = toJD(birth);
      const chart = computeChart(jd, loc.latitude, loc.longitude);
      const positions = { Lagna: formatPos(chart.lagnaLon, 1, "Forward") };
      for (const [n, b] of Object.entries(chart.bodies)) {
        positions[n] = formatPos(b.lon, b.speed, b.retro ? "Retrograde" : "Direct");
      }

      res.json({
        success: true,
        meta: {
          location: locationMeta(loc),
          resolvedCity: loc.name,
          coordinates: { lat: loc.latitude, lng: loc.longitude },
          timezone: loc.timezone,
          ayanamshaUsed: parseFloat(swe.get_ayanamsa_ut(jd).toFixed(4)),
          localTime: birth.format("YYYY-MM-DD HH:mm:ss"),
          utcTime: birth.clone().utc().format("YYYY-MM-DD HH:mm:ss"),
        },
        planetaryPositions: positions,
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- GET /api/prediction
  // ?city=Kolkata&date=1995-03-14&time=06:30:00[&on=2026-11-06]
  app.get('/api/prediction', async (req, res) => {
    try {
      const p = await parseInput(req.query);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;

      const now = req.query.on
        ? moment.tz(req.query.on, "YYYY-MM-DD", loc.timezone).hour(12)
        : moment.tz(loc.timezone);

      const natal = computeChart(toJD(birth), loc.latitude, loc.longitude);
      const transit = computeChart(toJD(now), loc.latitude, loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, birth);

      const natalR = natalReading(natal);
      const transitR = transitReading(natal, transit);
      const dashaR = dashaReading(natal, timeline, now.valueOf());

      const summary = [natalR.lines[0]];
      if (dashaR) {
        summary.push(`Currently running ${dashaR.mahadasha.planet} Mahadasha (${dashaR.mahadasha.from} – ${dashaR.mahadasha.to}) & ${dashaR.antardasha.planet} Antardasha (${dashaR.antardasha.from} – ${dashaR.antardasha.to}).`);
        summary.push(dashaR.mahadasha.meaning, dashaR.antardasha.meaning);
      }
      summary.push(`Transit summary: ${transitR.overall} (favorable planets ${transitR.favorableCount}).`);
      summary.push(...transitR.alerts);

      res.json({
        success: true,
        disclaimer: PREDICTION_DISCLAIMER,
        meta: {
          location: locationMeta(loc),
          city: loc.name, timezone: loc.timezone,
          birthLocal: birth.format("YYYY-MM-DD HH:mm:ss"),
          transitDate: now.format("YYYY-MM-DD HH:mm"),
          lagna: RASHI_NAMES[natal.lagnaIdx],
          moonRashi: RASHI_NAMES[natal.bodies.Chandra.rashiIdx],
          janmaNakshatra: `${timeline.nakshatra} (Pada ${timeline.nakshatraPada})`,
        },
        summary,
        natal: natalR,
        dasha: dashaR,
        transit: transitR,
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- GET|POST /api/ask
  // body/query: { city, date, time, gender, question }
  async function handleAsk(req, res) {
    try {
      const src = { ...req.query, ...(req.body || {}) };
      const p = await parseInput(src);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth, gender } = p;

      const now = moment.tz(loc.timezone);
      const natal = computeChart(toJD(birth), loc.latitude, loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, birth);
      const question = src.question || "";
      const status = parseMaritalStatus(src, question);
      const marriageMs = src.marriageDate
        ? moment.tz(src.marriageDate, "YYYY-MM-DD", loc.timezone).hour(12).valueOf() : null;
      const ctx = { natal, timeline, birthMs: birth.valueOf(), nowMs: now.valueOf(), gender, status, marriageMs };

      let topics;
      if (src.topics) {
        topics = String(src.topics) === "all" ? Object.keys(TOPICS)
          : String(src.topics).split(",").map(x => x.trim()).filter(k => TOPICS[k]);
      } else topics = detectTopics(question);
      if (src.marriageDate && !topics.includes("marriage")) topics.push("marriage");
      const notes = [];

      const deathKws = [...DEATH_KW, ...(BN_KW.death || []), ...(HI_LOCALE.keywords.death || [])];
      if (deathKws.some(k => question.toLowerCase().includes(k.toLowerCase()))) {
        notes.push("I do not make predictions regarding death or lifespan.");
      }
      if (status !== "unknown") notes.push(`Marital status: answered assuming ${status === "married" ? "married" : "unmarried"}.`);
      if (!gender && topics.includes("marriage")) {
        notes.push("Providing gender (male/female) allows more accurate selection of the marriage Karaka.");
      }

      const answers = topics.map(t => answerTopic(t, ctx));

      // Probable past events (always included regardless of question)
      const pastEvents = [];
      for (const key of PAST_EVENT_TOPICS) {
        if (key === "marriage" && status === "unmarried") continue;
        const cfg = TOPICS[key];
        const w = findWindows(cfg, natal, timeline, ctx.birthMs, ctx.nowMs, gender);
        if (w.past.length) {
          pastEvents.push({
            topic: key,
            label: cfg.pastLabel || `${cfg.label} (In Past)`,
            windows: w.past,
          });
        }
      }

      const dr = dashaReading(natal, timeline, ctx.nowMs);

      res.json({
        success: true,
        disclaimer: DISCLAIMER,
        meta: {
          location: locationMeta(loc),
          city: loc.name, timezone: loc.timezone,
          birthLocal: birth.format("YYYY-MM-DD HH:mm:ss"),
          lagna: RASHI_NAMES[natal.lagnaIdx],
          moonRashi: RASHI_NAMES[natal.bodies.Chandra.rashiIdx],
          today: now.format("YYYY-MM-DD"),
        },
        question,
        detectedTopics: topics,
        notes,
        answers: answers.length ? answers : undefined,
        hint: answers.length ? undefined : NO_TOPIC_HINT,
        pastEvents,
        currentPeriod: dr && {
          mahadasha: `${dr.mahadasha.planet} (${dr.mahadasha.from} – ${dr.mahadasha.to})`,
          antardasha: `${dr.antardasha.planet} (${dr.antardasha.from} – ${dr.antardasha.to})`,
        },
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  }

  app.get('/api/ask', handleAsk);
  app.post('/api/ask', handleAsk);

  // ---------------------------------------------------------------- POST /api/ai/models & /api/ai/chat (CORS-free AI Proxy)
  function normalizeAiBaseUrl(baseUrl) {
    return String(baseUrl || 'https://api.openai.com/v1')
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/(chat\/completions|models|messages)$/i, '');
  }

  app.post('/api/ai/models', async (req, res) => {
    try {
      const { baseUrl, apiKey, preset } = req.body || {};
      const cleanBase = normalizeAiBaseUrl(baseUrl);
      const key = String(apiKey || '').trim();
      const isAnthropic = preset === 'anthropic' || /anthropic\.com/i.test(cleanBase);

      const headers = { 'Content-Type': 'application/json' };
      if (isAnthropic) {
        if (key) headers['x-api-key'] = key;
        headers['anthropic-version'] = '2023-06-01';
      } else if (key) {
        headers.Authorization = `Bearer ${key}`;
      }

      const r = await fetch(`${cleanBase}/models`, { method: 'GET', headers });
      const data = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(data?.data)) {
        const models = Array.from(new Set(data.data.map((m) => m.id || m.name).filter(Boolean)));
        return res.json({ ok: true, live: true, models });
      }
      return res.json({
        ok: false,
        error: data?.error?.message || data?.message || `HTTP ${r.status}`,
      });
    } catch (e) {
      return res.json({ ok: false, error: e.message || 'Network error' });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { baseUrl, apiKey, model, preset, messages, temperature = 0.7 } = req.body || {};
      const cleanBase = normalizeAiBaseUrl(baseUrl);
      const key = String(apiKey || '').trim();
      const isAnthropic = preset === 'anthropic' || /anthropic\.com/i.test(cleanBase);
      const msgList = Array.isArray(messages) ? messages : [];

      if (isAnthropic) {
        const systemText = msgList.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
        const chatMsgs = msgList.filter((m) => m.role !== 'system').map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        }));
        const r = await fetch(`${cleanBase}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(key ? { 'x-api-key': key } : {}),
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: model || 'claude-3-7-sonnet-latest',
            max_tokens: 4096,
            ...(systemText ? { system: systemText } : {}),
            messages: chatMsgs,
          }),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          return res.json({ ok: false, error: data?.error?.message || data?.message || `HTTP ${r.status}` });
        }
        const blocks = Array.isArray(data?.content) ? data.content : [];
        const reasoning = blocks.filter((b) => b.type === 'thinking').map((b) => b.thinking || b.text || '').join('\n').trim();
        const content = blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n').trim();
        return res.json({ ok: true, content, reasoning, model: data?.model || model });
      }

      const chosenModel = String(model || 'gpt-4o-mini').trim();
      const isReasoningModel = /^(o1|o3|o4|gpt-5)/i.test(chosenModel);
      const bodyPayload = {
        model: chosenModel,
        messages: msgList,
        ...(isReasoningModel ? {} : { temperature }),
      };

      const r = await fetch(`${cleanBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        return res.json({ ok: false, error: data?.error?.message || data?.message || `HTTP ${r.status}` });
      }
      const msg = data?.choices?.[0]?.message || {};
      let content = msg.content || '';
      let reasoning = msg.reasoning_content || msg.reasoning || '';
      const tm = content.match(/<think>([\s\S]*?)<\/think>/i);
      if (tm) {
        reasoning = (reasoning ? reasoning + '\n' : '') + tm[1].trim();
        content = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      }
      return res.json({ ok: true, content, reasoning, model: data?.model || chosenModel });
    } catch (e) {
      return res.json({ ok: false, error: e.message || 'Network error' });
    }
  });

  // ---------------------------------------------------------------- GET|POST /api/astro-gpt
  async function handleAstroGpt(req, res) {
    try {
      const src = { ...req.query, ...(req.body || {}) };
      const p = await parseInput(src);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth, gender } = p;
      const now = moment.tz(loc.timezone);
      const natal = computeChart(toJD(birth), loc.latitude, loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, birth);
      const question = src.question || '';
      const lang = normalizeLang(src.lang || req.headers['x-lang'] || 'bn');
      const kpData = src.kp || null;
      const dbRules = await tutorialDb.getAllPredictionRules().catch(() => []);
      const gpt = answerAstroGpt({
        question,
        natal,
        timeline,
        birthMs: birth.valueOf(),
        nowMs: now.valueOf(),
        gender,
        kp: kpData,
        lang,
        dbRules,
      });
      res.json({
        success: true,
        engine: 'jyotish-kb',
        ...gpt,
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  }
  app.get('/api/astro-gpt', handleAstroGpt);
  app.post('/api/astro-gpt', handleAstroGpt);

  // ---------------------------------------------------------------- POST /api/web-search
  app.post('/api/web-search', async (req, res) => {
    try {
      const b = req.body || {};
      const out = await runWebSearch({
        question: b.question || '',
        query: b.query || '',
        provider: b.provider || 'duckduckgo',
        apiKey: b.apiKey || '',
        region: b.region || 'India',
        maxResults: Number(b.maxResults) || 5,
      });
      res.json({ success: true, ...out });
    } catch (e) {
      res.json({ success: false, ok: false, results: [], error: e.message });
    }
  });


  // ---------------------------------------------------------------- GET /api/life-report
  // Complete birth-to-present life analysis: 12 houses, planets, yogas, all dashas (5 levels), transits
  // ?city=Kolkata&date=1995-03-14&time=06:30:00&gender=male[&on=2026-11-07]
  app.get('/api/life-report', async (req, res) => {
    try {
      const p = await parseInput(req.query);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;

      const now = req.query.on
        ? moment.tz(req.query.on, "YYYY-MM-DD", loc.timezone).hour(12)
        : moment.tz(loc.timezone);
      const birthMs = birth.valueOf(), nowMs = now.valueOf();

      const natal = computeChart(toJD(birth), loc.latitude, loc.longitude);
      const transit = computeChart(toJD(now), loc.latitude, loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, birth);

      const houses = houseAnalysis(natal);
      const yogas = detectYogas(natal);
      const chain = currentChain(natal, timeline, nowMs);

      res.json({
        success: true,
        disclaimer: DISCLAIMER,
        meta: {
          location: locationMeta(loc),
          city: loc.name, timezone: loc.timezone,
          birthLocal: birth.format("YYYY-MM-DD HH:mm:ss"),
          asOf: now.format("YYYY-MM-DD"),
          lagna: RASHI_NAMES[natal.lagnaIdx],
          moonRashi: RASHI_NAMES[natal.bodies.Chandra.rashiIdx],
          ayanamshaUsed: parseFloat(swe.get_ayanamsa_ut(toJD(birth)).toFixed(4)),
        },
        summary: lifeSummary(natal, timeline, nowMs, houses, yogas, chain),
        planets: planetTable(natal),
        houses,
        yogas,
        currentDasha: chain,
        dashaTimeline: dashaOverview(natal, timeline, nowMs, birthMs),
        transits: transitFull(natal, transit, nowMs, birthMs),
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- GET /api/dasha
  // Any Dasha level: level=antar|pratyantar|sookshma|prana, from, to (YYYY-MM-DD)
  // ?city=..&date=..&time=..&level=sookshma&from=2026-11-01&to=2026-12-01
  app.get('/api/dasha', async (req, res) => {
    try {
      const p = await parseInput(req.query);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;
      const level = req.query.level || "pratyantar";
      const spanDays = { antar: 1095, pratyantar: 365, sookshma: 30, prana: 3 }[level];
      if (!spanDays) return fail(res, 400, "level must be antar, pratyantar, sookshma, or prana.");

      const from = req.query.from ? moment.tz(req.query.from, "YYYY-MM-DD", loc.timezone) : moment.tz(loc.timezone);
      const to = req.query.to ? moment.tz(req.query.to, "YYYY-MM-DD", loc.timezone).endOf("day") : from.clone().add(spanDays, "days");

      const natal = computeChart(toJD(birth), loc.latitude, loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, birth);
      const periods = listLevel(natal, timeline, level, from.valueOf(), to.valueOf(), 300);

      res.json({
        success: true,
        meta: { location: locationMeta(loc), level, from: from.format("YYYY-MM-DD"), to: to.format("YYYY-MM-DD"), count: periods.length, capped: periods.length >= 300 },
        periods,
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- KP (Krishnamurti Paddhati)
  // GET /api/kp?city=..&date=..&time=..[&ayanamsa=kp|kpnew|lahiri][&node=mean|true][&topics=all|marriage,career][&question=..]
  app.get('/api/kp', async (req, res) => {
    try {
      const p = await parseInput(req.query);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;
      const st = kp.kpSettings(req.query);
      const nowMs = req.query.on
        ? moment.tz(req.query.on, "YYYY-MM-DD", loc.timezone).hour(12).valueOf() : moment.tz(loc.timezone).valueOf();
      const question = req.query.question || "";
      const topics = req.query.topics
        ? (String(req.query.topics) === "all" ? "all" : String(req.query.topics).split(",").map(x => x.trim()).filter(k => KP_TOPICS[k]))
        : kp.detectKpTopics(question);
      const status = parseMaritalStatus(req.query, question);
      const marriageMs = req.query.marriageDate
        ? moment.tz(req.query.marriageDate, "YYYY-MM-DD", loc.timezone).hour(12).valueOf() : null;
      const rep = kp.kpReport({ loc, birth, st, topics, nowMs, marriageMs, status, question });
      const { meta, ...rest } = rep;
      res.json({
        success: true, disclaimer: KP_NOTE,
        meta: { location: locationMeta(loc), birthLocal: birth.format("YYYY-MM-DD HH:mm:ss"), today: moment.tz(nowMs, loc.timezone).format("YYYY-MM-DD"), ...meta },
        question, detectedTopics: Array.isArray(topics) ? topics : Object.keys(KP_TOPICS), ...rest,
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // KP Dasha drill-down at any level: level=antar|pratyantar|sookshma|prana, from, to
  app.get('/api/kp/dasha', async (req, res) => {
    try {
      const p = await parseInput(req.query);
      if (p.error) return fail(res, 400, p.error, p.ambiguous ? { ambiguous: true, candidates: p.candidates } : {});
      const { loc, birth } = p;
      const level = req.query.level || "pratyantar";
      const spanDays = { antar: 1095, pratyantar: 365, sookshma: 30, prana: 3 }[level];
      if (!spanDays) return fail(res, 400, "level must be antar, pratyantar, sookshma, or prana.");
      const from = req.query.from ? moment.tz(req.query.from, "YYYY-MM-DD", loc.timezone) : moment.tz(loc.timezone);
      const to = req.query.to ? moment.tz(req.query.to, "YYYY-MM-DD", loc.timezone).endOf("day") : from.clone().add(spanDays, "days");
      const periods = kp.kpDashaLevel({ loc, birth, st: kp.kpSettings(req.query), level, fromMs: from.valueOf(), toMs: to.valueOf() });
      res.json({ success: true, meta: { location: locationMeta(loc), level, count: periods.length, capped: periods.length >= 300 }, periods });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // KP Horary (Prashna chart): number=1..249, topic, place, [defaults to current time if date/time omitted]
  async function handleHorary(req, res) {
    try {
      const src = { ...req.query, ...(req.body || {}) };
      const number = parseInt(src.number, 10);
      if (!(number >= 1 && number <= 249)) return fail(res, 400, "number must be between 1 and 249.");
      const topicKey = KP_TOPICS[src.topic] ? src.topic : (kp.detectKpTopics(src.question || "")[0] || "marriage");
      const found = await getLocationData({ ...src });
      if (found.error) {
        return fail(res, 400, found.error, {
          ...(found.ambiguous ? { ambiguous: true } : {}),
          ...(found.candidates ? { candidates: found.candidates } : {}),
        });
      }
      const loc = found.loc;
      setTz(loc.timezone);
      let atMs = moment.tz(loc.timezone).valueOf();
      if (src.date) {
        const t = moment.tz(`${src.date} ${src.time || "12:00:00"}`, "YYYY-MM-DD HH:mm:ss", loc.timezone);
        if (!t.isValid()) return fail(res, 400, "Invalid date/time.");
        atMs = t.valueOf();
      }
      const out = kp.kpHorary({ number, topicKey, loc, atMs, st: kp.kpSettings(src) });
      res.json({ success: true, disclaimer: KP_NOTE, location: locationMeta(loc), topic: topicKey, ...out });
    } catch (e) {
      fail(res, 500, e.message);
    }
  }
  app.get('/api/kp/horary', handleHorary);
  app.post('/api/kp/horary', handleHorary);

  // 1-249 Sub-Division Table
  app.get('/api/kp/subtable', (req, res) => res.json({ success: true, rows: kp.subTablePublic() }));

  // ---------------------------------------------------------------- GET/POST /api/numerology
  function handleNumerology(req, res) {
    try {
      const src = req.method === 'POST' ? (req.body || {}) : (req.query || {});
      const report = numerology.computeNumerologyReport({
        date: src.date,
        gender: src.gender,
        name: src.name,
      });
      res.json({ success: true, ...report });
    } catch (e) {
      fail(res, 500, e.message);
    }
  }
  app.get('/api/numerology', handleNumerology);
  app.post('/api/numerology', handleNumerology);

  // ---------------------------------------------------------------- POST /api/numerology/match
  // Business-name, vehicle / phone / property number matching against the owner's numbers
  function handleNumerologyMatch(req, res) {
    try {
      const src = req.method === 'POST' ? (req.body || {}) : (req.query || {});
      const result = numerology.computeNumerologyMatch({
        date: src.date, gender: src.gender, name: src.name,
        businessNames: src.businessNames, vehicles: src.vehicles, phones: src.phones, properties: src.properties,
      });
      if (result.error) return fail(res, 400, result.error);
      res.json({ success: true, ...result });
    } catch (e) {
      fail(res, 500, e.message);
    }
  }
  app.get('/api/numerology/match', handleNumerologyMatch);
  app.post('/api/numerology/match', handleNumerologyMatch);

  // ---------------------------------------------------------------- POST /api/matchmaking
  app.post('/api/matchmaking', async (req, res) => {
    try {
      const { boy, girl } = req.body || {};
      if (!boy || !girl) return fail(res, 400, 'Please provide details for both boy and girl.');
      const out = await matchmaking.computeMatchmaking(boy, girl);
      if (out.error) return fail(res, 400, out.error, out.ambiguous ? { ambiguous: true, candidates: out.candidates } : {});
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });


  // ---------------------------------------------------------------- GET /api/rashi-transit
  app.get('/api/rashi-transit', (req, res) => {
    try {
      const data = computeRashiTransit(req.query || {});
      res.json({ success: true, ...data });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- MCP (HTTP JSON-RPC 2.0)
  app.get('/mcp', (_req, res) => {
    res.json({
      success: true,
      name: 'jyotish-astrology-mcp',
      protocolVersion: '2024-11-05',
      tools: MCP_TOOLS,
    });
  });
  app.post('/mcp', async (req, res) => {
    try {
      const out = await handleMcpRequest(req.body);
      if (!out) return res.sendStatus(204);
      res.json(out);
    } catch (e) {
      res.status(500).json({ jsonrpc: '2.0', id: null, error: { code: -32603, message: e.message } });
    }
  });

  // ---------------------------------------------------------------- GET /api/place
  // Searches places and returns matching candidates (for the desktop app's "Find" button)
  app.get('/api/place', async (req, res) => {
    try {
      const found = await getLocationData({ ...req.query });
      if (found.error && found.candidates) return res.json({ success: true, ambiguous: true, message: found.error, candidates: found.candidates });
      if (found.error) return fail(res, 404, found.error);
      res.json({ success: true, ambiguous: found.loc.ambiguous, location: locationMeta(found.loc), candidates: found.loc.candidates });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });


  // ---------------------------------------------------------------- Astrologer Contact Us (Code-only config)
  app.get('/api/contact-info', async (_req, res) => {
    const cfg = require('./contactConfig');
    const dbSite = (await tutorialDb.getSiteSettings().catch(() => null)) || {};
    const mergeI18n = (i18nObj, legacyStr, defVal) => {
      const base = typeof defVal === 'object' ? { ...defVal } : { bn: defVal || '', en: defVal || '', hi: defVal || '' };
      if (legacyStr && typeof legacyStr === 'string' && legacyStr.trim()) {
        base.bn = base.bn || legacyStr;
        base.en = base.en || legacyStr;
        base.hi = base.hi || legacyStr;
      }
      if (i18nObj && typeof i18nObj === 'object') {
        if (i18nObj.bn && i18nObj.bn.trim()) base.bn = i18nObj.bn.trim();
        if (i18nObj.en && i18nObj.en.trim()) base.en = i18nObj.en.trim();
        if (i18nObj.hi && i18nObj.hi.trim()) base.hi = i18nObj.hi.trim();
      }
      return base;
    };
    res.json({
      success: true,
      info: {
        astrologerName: mergeI18n(dbSite.astrologerNameI18n, dbSite.astrologerName, cfg.astrologerName),
        specialty: mergeI18n(dbSite.specialtyI18n, dbSite.specialty, cfg.specialty),
        phone: dbSite.phone || cfg.phone,
        email: dbSite.email || cfg.email,
        address: mergeI18n(dbSite.addressI18n, dbSite.address, cfg.address),
        chamberAddress: mergeI18n(dbSite.chamberAddressI18n, dbSite.chamberAddress, cfg.chamberAddress),
        chamberHours: mergeI18n(dbSite.chamberHoursI18n, dbSite.chamberHours, cfg.chamberHours),
      },
    });
  });

  app.post('/api/contact', async (req, res) => {
    try {
      const cfg = require('./contactConfig');
      const dbSite = (await tutorialDb.getSiteSettings().catch(() => null)) || {};
      const recipientEmail = dbSite.email || cfg.email;
      const { name, phone, email, topic, message, kundaliSummary } = req.body || {};
      if (!String(name || '').trim() || !String(message || '').trim()) {
        return res.status(400).json({ ok: false, message: 'Name and message are required.' });
      }
      const subject = `[Jyotish Pro Consultation] ${topic || 'Inquiry'} — ${name}`;
      const bodyText = [
        `Name: ${name}`,
        `Phone: ${phone || '—'}`,
        `Email: ${email || '—'}`,
        `Topic: ${topic || '—'}`,
        kundaliSummary ? `Kundali: ${kundaliSummary}` : '',
        '',
        `Message:`,
        message,
      ].filter(Boolean).join('\n');

      let emailed = false;
      let via = '';
      if (dbSite.smtpHost && dbSite.smtpPort && recipientEmail) {
        try {
          await sendSmtpMail({
            host: dbSite.smtpHost,
            port: Number(dbSite.smtpPort),
            secure: dbSite.smtpSecure || 'starttls',
            user: dbSite.smtpUser || '',
            pass: dbSite.smtpPass || '',
            from: dbSite.smtpFrom || dbSite.smtpUser || recipientEmail,
            to: recipientEmail,
            replyTo: email || undefined,
            subject,
            text: bodyText,
          });
          emailed = true;
          via = 'smtp';
        } catch (smtpErr) {
          console.error('SMTP contact mail failed:', smtpErr.message);
          emailed = false;
        }
      }
      if (!emailed && cfg.resendApiKey) {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.resendApiKey}`,
          },
          body: JSON.stringify({
            from: cfg.resendFrom,
            to: [recipientEmail],
            reply_to: email || undefined,
            subject,
            text: bodyText,
          }),
        });
        emailed = r.ok;
        if (emailed) via = 'resend';
      } else if (!emailed && cfg.webhookUrl) {
        const r = await fetch(cfg.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: recipientEmail, subject, name, phone, email, topic, message, kundaliSummary }),
        });
        emailed = r.ok;
        if (emailed) via = 'webhook';
      } else if (!emailed && cfg.useFormSubmit && recipientEmail) {
        try {
          const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              name,
              phone: phone || '—',
              email: email || recipientEmail,
              _subject: subject,
              topic: topic || 'Consultation',
              kundali: kundaliSummary || '—',
              message,
            }),
          });
          emailed = r.ok;
          if (emailed) via = 'formsubmit';
        } catch {
          emailed = false;
        }
      }

      const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      res.json({ ok: true, emailed, via, mailtoUrl });
    } catch (e) {
      res.status(500).json({ ok: false, message: e.message || String(e) });
    }
  });

  app.post('/api/report-bug', async (req, res) => {
    let saved = null;
    try {
      const { title, body, labels, category, comment, appVersion, platform } = req.body || {};
      const cat = category || (Array.isArray(labels) && labels[0]) || 'bug';
      // 1. Always save to SQLite database first before posting to GitHub Issues
      saved = await tutorialDb.createBugReport({
        title: String(title || 'Bug Report').slice(0, 200),
        category: String(cat),
        comment: String(comment || ''),
        body: String(body || ''),
        appVersion: String(appVersion || ''),
        platform: String(platform || ''),
      });

      // 2. Post to GitHub Issues if token is configured
      const bugCfg = require('./bugConfig');
      const token = (bugCfg && bugCfg.githubIssueToken) || process.env.JYOTISH_GITHUB_TOKEN || '';
      if (!token) {
        if (saved) {
          await tutorialDb.updateBugReport(saved.id, { githubStatus: 'manual_redirect' });
        }
        return res.json({ ok: false, noToken: true, savedToDb: Boolean(saved), bugId: saved ? saved.id : null });
      }
      const r = await fetch(`https://api.github.com/repos/${bugCfg.githubOwner}/${bugCfg.githubRepo}/issues`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/vnd.github+json',
          'User-Agent': 'JyotishPro-BugReporter',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: String(title || 'Bug Report').slice(0, 200),
          body: String(body || ''),
          labels: Array.isArray(labels) ? labels : [cat],
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        const errMsg = data.message || `HTTP ${r.status}`;
        if (saved) {
          await tutorialDb.updateBugReport(saved.id, { githubStatus: 'failed', githubError: errMsg });
        }
        return res.json({ ok: false, savedToDb: Boolean(saved), bugId: saved ? saved.id : null, error: errMsg });
      }
      if (saved) {
        await tutorialDb.updateBugReport(saved.id, {
          githubIssueNumber: data.number,
          githubIssueUrl: data.html_url || '',
          githubStatus: 'posted',
          githubError: '',
        });
      }
      res.json({ ok: true, savedToDb: Boolean(saved), bugId: saved ? saved.id : null, number: data.number, url: data.html_url });
    } catch (e) {
      if (saved) {
        await tutorialDb.updateBugReport(saved.id, { githubStatus: 'failed', githubError: e.message || String(e) }).catch(() => {});
      }
      res.json({ ok: false, savedToDb: Boolean(saved), bugId: saved ? saved.id : null, error: e.message || String(e) });
    }
  });


  // ---------------------------------------------------------------- Tutorial CMS (SQLite) & Admin Auth
  const requireAdmin = async (req, res, next) => {
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const admin = await tutorialDb.verifyAdminToken(token);
    if (!admin) return res.status(401).json({ success: false, message: 'Admin authentication required.' });
    req.admin = admin;
    next();
  };

  const requirePermission = (perm) => (req, res, next) => {
    const u = req.admin;
    if (!u) return res.status(401).json({ success: false, message: 'Admin authentication required.' });
    if (u.role === 'super_admin' || (u.permissions && u.permissions[perm])) return next();
    return res.status(403).json({ success: false, message: `Permission denied (${perm}).` });
  };

  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const session = await tutorialDb.loginAdmin(username, password);
      if (!session) return res.status(401).json({ success: false, message: 'Invalid username or password.' });
      const ipAddress = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
      await tutorialDb.recordTrackingEvent({
        deviceId: (req.body && req.body.deviceId) || 'admin-browser',
        platform: 'Admin Panel',
        userAgent: req.headers['user-agent'] || '',
        ipAddress,
        username: `${session.username} (${session.role === 'super_admin' ? 'Super Admin' : 'Sub-Admin'})`,
        eventType: 'admin_login',
        feature: 'admin_dashboard',
        details: { role: session.role },
      }).catch(() => {});
      res.json({ success: true, ...session });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/me', async (req, res) => {
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const admin = await tutorialDb.verifyAdminToken(token);
    if (!admin) return res.json({ success: false, authenticated: false });
    res.json({ success: true, authenticated: true, username: admin.username, role: admin.role, permissions: admin.permissions });
  });

  app.post('/api/admin/logout', async (req, res) => {
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    await tutorialDb.logoutAdmin(token);
    res.json({ success: true });
  });

  app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body || {};
      const out = await tutorialDb.changeAdminPassword(req.admin.username, currentPassword, newPassword);
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  // ---------------------------------------------------------------- Public User Registration & Auth
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { username, displayName, email, phone, password, deviceId, platform } = req.body || {};
      const out = await tutorialDb.registerAppUser({ username, displayName, email, phone, password, deviceId });
      const ipAddress = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
      await tutorialDb.recordTrackingEvent({
        deviceId: deviceId || 'web',
        platform: platform || '',
        userAgent: req.headers['user-agent'] || '',
        ipAddress,
        userId: out.user.id,
        username: out.user.username,
        eventType: 'user_register',
        feature: 'account',
        details: { email: out.user.email, phone: out.user.phone },
      }).catch(() => {});
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { identifier, password, deviceId, platform } = req.body || {};
      const out = await tutorialDb.loginAppUser({ identifier, password, deviceId });
      const ipAddress = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
      await tutorialDb.recordTrackingEvent({
        deviceId: deviceId || 'web',
        platform: platform || '',
        userAgent: req.headers['user-agent'] || '',
        ipAddress,
        userId: out.user.id,
        username: out.user.username,
        eventType: 'user_login',
        feature: 'account',
        details: { email: out.user.email },
      }).catch(() => {});
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 401, e.message);
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      const tok = String(req.headers['x-user-token'] || '').trim();
      const user = await tutorialDb.verifyAppUserToken(tok);
      if (!user) return res.status(401).json({ success: false, message: 'Not authenticated' });
      res.json({ success: true, user });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { identifier } = req.body || {};
      const { user, code } = await tutorialDb.createAppUserResetCode(identifier);
      const dbSite = (await tutorialDb.getSiteSettings().catch(() => null)) || {};
      let emailed = false;
      if (dbSite.smtpHost && dbSite.smtpPort && user.email) {
        try {
          await sendSmtpMail({
            host: dbSite.smtpHost,
            port: Number(dbSite.smtpPort),
            secure: dbSite.smtpSecure || 'starttls',
            user: dbSite.smtpUser || '',
            pass: dbSite.smtpPass || '',
            from: dbSite.smtpFrom || dbSite.smtpUser || dbSite.email || user.email,
            to: user.email,
            subject: 'Jyotish Pro — Password Reset Code',
            text: `Hello ${user.username},\n\nYour password reset verification code is: ${code}\nThis code is valid for 15 minutes.\n\nIf you did not request this, please ignore this email.`,
          });
          emailed = true;
        } catch (e) {
          console.error('Reset email failed:', e.message);
        }
      }
      res.json({
        success: true,
        emailed,
        adminContactEmail: dbSite.email || '',
      });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { identifier, code, newPassword } = req.body || {};
      const out = await tutorialDb.verifyAppUserResetCode(identifier, code, newPassword);
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    try {
      const tok = String(req.headers['x-user-token'] || '').trim();
      await tutorialDb.logoutAppUser(tok);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- Device, Profile & App Usage Tracking
  app.post('/api/track', async (req, res) => {
    try {
      const tok = String(req.headers['x-user-token'] || '').trim();
      const user = tok ? await tutorialDb.verifyAppUserToken(tok).catch(() => null) : null;
      const b = req.body || {};
      const ipAddress = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
      await tutorialDb.recordTrackingEvent({
        deviceId: b.deviceId || 'web',
        platform: b.platform || '',
        userAgent: req.headers['user-agent'] || '',
        ipAddress,
        userId: user ? user.id : null,
        username: user ? user.username : (b.username || ''),
        eventType: b.eventType || 'usage',
        feature: b.feature || '',
        profileName: b.profileName || '',
        birthDate: b.birthDate || '',
        birthTime: b.birthTime || '',
        birthPlace: b.birthPlace || '',
        viewType: b.viewType || '',
        tabId: b.tabId || '',
        details: b.details || {},
      });
      res.json({ success: true });
    } catch (e) {
      res.json({ success: false });
    }
  });

  // ---- AI Self-Testing & Bug Fix Scanner (Admin) ----
  app.post('/api/admin/scanner/scan', requireAdmin, async (req, res) => {
    try {
      const scopes = (req.body && req.body.scopes) || { db: true, i18n: true, modules: true };
      const projectRoot = path.resolve(__dirname, '..');
      const result = await selfScanner.runSystemScan({ scopes, tutorialDb, projectRoot });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || 'Scan failed' });
    }
  });

  app.post('/api/admin/scanner/apply-fix', requireAdmin, async (req, res) => {
    try {
      const { finding, approvedValue } = req.body || {};
      const projectRoot = path.resolve(__dirname, '..');
      const result = await selfScanner.applySingleFix({ finding, approvedValue, tutorialDb, projectRoot });
      if (!result.ok) return res.status(result.advisory ? 400 : 500).json({ success: false, ...result });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || 'Fix failed' });
    }
  });

  // ---- Persistent PDF Book Library (Admin) ----
  app.get('/api/admin/pdf-books', requireAdmin, async (_req, res) => {
    try {
      const books = await tutorialDb.listPdfBooks();
      res.json({ success: true, books });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/pdf-books/:id', requireAdmin, async (req, res) => {
    try {
      const book = await tutorialDb.getPdfBookById(req.params.id);
      if (!book) return fail(res, 404, 'PDF book not found');
      res.json({ success: true, book });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/pdf-books', requireAdmin, async (req, res) => {
    try {
      const saved = await tutorialDb.savePdfBook(req.body || {});
      res.json({ success: true, book: saved });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.delete('/api/admin/pdf-books/:id', requireAdmin, async (req, res) => {
    try {
      await tutorialDb.deletePdfBook(req.params.id);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/overview', requireAdmin, requirePermission('overview'), async (_req, res) => {
    try {
      const overview = await tutorialDb.getAdminOverviewStats();
      res.json({ success: true, overview });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/analytics', requireAdmin, requirePermission('analytics'), async (_req, res) => {
    try {
      const analytics = await tutorialDb.getAnalyticsDashboard();
      res.json({ success: true, analytics });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/analytics/device/:deviceId', requireAdmin, requirePermission('analytics'), async (req, res) => {
    try {
      const history = await tutorialDb.getDeviceHistory(decodeURIComponent(req.params.deviceId));
      if (!history) return fail(res, 404, 'Device not found');
      res.json({ success: true, history });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/admin/app-users/:id/password', requireAdmin, requirePermission('analytics'), async (req, res) => {
    try {
      const { newPassword } = req.body || {};
      const out = await tutorialDb.resetAppUserPassword(req.params.id, newPassword);
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.put('/api/admin/app-users/:id/toggle', requireAdmin, requirePermission('analytics'), async (req, res) => {
    try {
      const out = await tutorialDb.toggleAppUserActive(req.params.id, Boolean(req.body && req.body.isActive));
      res.json({ success: true, ...out });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/users', requireAdmin, requirePermission('users'), async (_req, res) => {
    try {
      const users = await tutorialDb.listSubUsers();
      res.json({ success: true, users });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/users', requireAdmin, requirePermission('users'), async (req, res) => {
    try {
      const user = await tutorialDb.createSubUser(req.body || {});
      res.json({ success: true, user });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.put('/api/admin/users/:id', requireAdmin, requirePermission('users'), async (req, res) => {
    try {
      const user = await tutorialDb.updateSubUser(req.params.id, req.body || {});
      if (!user) return fail(res, 404, 'User not found.');
      res.json({ success: true, user });
    } catch (e) {
      fail(res, 400, e.message);
    }
  });

  app.delete('/api/admin/users/:id', requireAdmin, requirePermission('users'), async (req, res) => {
    try {
      await tutorialDb.deleteSubUser(req.params.id);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/site-settings', async (_req, res) => {
    try {
      const raw = (await tutorialDb.getSiteSettings()) || {};
      const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, smtpFrom, ...publicSettings } = raw;
      res.json({
        success: true,
        settings: {
          ...publicSettings,
          smtpConfigured: Boolean(smtpHost && smtpPort),
        },
      });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/site-settings', requireAdmin, requirePermission('settings'), async (_req, res) => {
    try {
      const raw = (await tutorialDb.getSiteSettings()) || {};
      const masked = {
        ...raw,
        smtpPass: raw.smtpPass ? '••••••••' : '',
        hasSmtpPass: Boolean(raw.smtpPass),
      };
      res.json({ success: true, settings: masked });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/admin/site-settings', requireAdmin, requirePermission('settings'), async (req, res) => {
    try {
      const saved = await tutorialDb.saveSiteSettings(req.body || {});
      const masked = {
        ...saved,
        smtpPass: saved.smtpPass ? '••••••••' : '',
        hasSmtpPass: Boolean(saved.smtpPass),
      };
      res.json({ success: true, settings: masked });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/test-smtp', requireAdmin, requirePermission('settings'), async (req, res) => {
    try {
      const dbSite = (await tutorialDb.getSiteSettings().catch(() => null)) || {};
      const body = req.body || {};
      const host = body.smtpHost || dbSite.smtpHost || '';
      const port = Number(body.smtpPort || dbSite.smtpPort || 587);
      const secure = body.smtpSecure || dbSite.smtpSecure || 'starttls';
      const user = body.smtpUser !== undefined ? body.smtpUser : (dbSite.smtpUser || '');
      const pass = body.smtpPass && body.smtpPass !== '••••••••' ? body.smtpPass : (dbSite.smtpPass || '');
      const to = body.testTo || body.email || dbSite.email || user;
      const from = body.smtpFrom || dbSite.smtpFrom || user || to;

      await sendSmtpMail({
        host,
        port,
        secure,
        user,
        pass,
        from,
        to,
        subject: 'Jyotish Pro — SMTP Test Email',
        text: `SMTP connection verified successfully!\nHost: ${host}\nPort: ${port}\nSecurity: ${secure}\nTime: ${new Date().toISOString()}`,
      });
      res.json({ success: true, message: `Test email sent to ${to}` });
    } catch (e) {
      fail(res, 400, e.message || 'SMTP test failed');
    }
  });

  app.get('/api/admin/bug-reports', requireAdmin, requirePermission('bugs'), async (_req, res) => {
    try {
      const bugs = await tutorialDb.listBugReports();
      res.json({ success: true, bugs });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/admin/bug-reports/:id', requireAdmin, requirePermission('bugs'), async (req, res) => {
    try {
      const updated = await tutorialDb.updateBugReport(req.params.id, req.body || {});
      if (!updated) return fail(res, 404, 'Bug report not found');
      res.json({ success: true, bug: updated });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.delete('/api/admin/bug-reports/:id', requireAdmin, requirePermission('bugs'), async (req, res) => {
    try {
      await tutorialDb.deleteBugReport(req.params.id);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/pdf-settings', requireAdmin, async (_req, res) => {
    try {
      const settings = await tutorialDb.getPdfSettings();
      res.json({ success: true, settings });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/pdf-settings', requireAdmin, async (req, res) => {
    try {
      const saved = await tutorialDb.savePdfSettings(req.body || {});
      res.json({ success: true, settings: saved });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/admin/export', requireAdmin, async (_req, res) => {
    try {
      const bundle = await tutorialDb.exportAllCmsData();
      res.json({ success: true, ...bundle });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/import', requireAdmin, async (req, res) => {
    try {
      const imported = await tutorialDb.importAllCmsData(req.body || {});
      res.json({ success: true, imported });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/tutorials', async (_req, res) => {
    try {
      const modules = await tutorialDb.getAllTutorials();
      res.json({ success: true, modules });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/tutorials/modules', requireAdmin, async (req, res) => {
    try {
      const created = await tutorialDb.createModule(req.body || {});
      res.json({ success: true, module: created });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/tutorials/modules/:id', requireAdmin, async (req, res) => {
    try {
      const updated = await tutorialDb.updateModule(req.params.id, req.body || {});
      res.json({ success: true, module: updated });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.delete('/api/tutorials/modules/:id', requireAdmin, async (req, res) => {
    try {
      await tutorialDb.deleteModule(req.params.id);
      res.json({ success: true });
    } catch (e) {
      fail(res, e.status || 500, e.message);
    }
  });

  app.post('/api/tutorials/modules/reorder', requireAdmin, async (req, res) => {
    try {
      await tutorialDb.reorderModules((req.body && req.body.orderedIds) || []);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/tutorials/lessons', requireAdmin, async (req, res) => {
    try {
      const created = await tutorialDb.createLesson(req.body || {});
      res.json({ success: true, lesson: created });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/tutorials/lessons/:id', requireAdmin, async (req, res) => {
    try {
      const updated = await tutorialDb.updateLesson(req.params.id, req.body || {});
      res.json({ success: true, lesson: updated });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.delete('/api/tutorials/lessons/:id', requireAdmin, async (req, res) => {
    try {
      await tutorialDb.deleteLesson(req.params.id);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/tutorials/lessons/reorder', requireAdmin, async (req, res) => {
    try {
      const { moduleId, orderedIds } = req.body || {};
      await tutorialDb.reorderLessons(moduleId, orderedIds || []);
      res.json({ success: true });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  // ---------------------------------------------------------------- Live Prediction Rules (SQLite, Update-Only)
  app.get('/api/cms-pages', async (_req, res) => {
    try {
      const pages = await tutorialDb.getAllCmsPages();
      res.json({ success: true, pages });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/admin/cms-pages/:slug', requireAdmin, async (req, res) => {
    try {
      const updated = await tutorialDb.updateCmsPage(req.params.slug, req.body || {});
      if (!updated) return fail(res, 404, 'CMS page not found.');
      res.json({ success: true, page: updated });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.get('/api/prediction-rules', async (_req, res) => {
    try {
      const rules = await tutorialDb.getAllPredictionRules();
      res.json({ success: true, rules });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.post('/api/admin/prediction-rules/backfill', requireAdmin, async (_req, res) => {
    try {
      const { getKnex, seedSource } = require('./db');
      const db = getKnex();
      await db.seed.run({ seedSource });
      const rules = await tutorialDb.getAllPredictionRules();
      res.json({ success: true, rules });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.put('/api/prediction-rules/:id', requireAdmin, async (req, res) => {
    try {
      const updated = await tutorialDb.updatePredictionRule(req.params.id, req.body || {});
      if (!updated) return fail(res, 404, 'Prediction rule not found.');
      res.json({ success: true, rule: updated });
    } catch (e) {
      fail(res, 500, e.message);
    }
  });

  app.delete('/api/prediction-rules/:id', requireAdmin, (_req, res) => {
    fail(res, 403, 'System prediction data cannot be deleted; only updates are allowed.');
  });


  // ---------------------------------------------------------------- SEO SSR Routes (/tutorials, /sitemap.xml, /robots.txt)
  app.get('/robots.txt', (req, res) => {
    const origin = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        '',
        'User-agent: GPTBot',
        'Allow: /',
        'User-agent: OAI-SearchBot',
        'Allow: /',
        'User-agent: PerplexityBot',
        'Allow: /',
        'User-agent: ClaudeBot',
        'Allow: /',
        'User-agent: Google-Extended',
        'Allow: /',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        `# LLMs: ${origin}/llms.txt`,
      ].join('\n') + '\n'
    );
  });

  app.get(['/llms.txt', '/lm.txt', '/llms-full.txt'], async (req, res) => {
    try {
      const [cmsPages, modules] = await Promise.all([
        tutorialDb.getAllCmsPages(),
        Promise.resolve([]),
      ]);
      const origin = `${req.protocol}://${req.get('host')}`;
      const isFull = req.path === '/llms-full.txt';
      res.type('text/plain; charset=utf-8').send(buildLlmsTxt(origin, cmsPages, modules, isFull));
    } catch (e) {
      res.status(500).send(e.message);
    }
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const [modules, cmsPages] = await Promise.all([
        Promise.resolve([]),
        tutorialDb.getAllCmsPages(),
      ]);
      const origin = `${req.protocol}://${req.get('host')}`;
      res.type('application/xml').send(buildSitemapXml(origin, modules, cmsPages));
    } catch (e) {
      res.status(500).send(e.message);
    }
  });

  app.get(/^\/admin(\/.*)?$/, (_req, res, next) => {
    const baseHtml = loadBaseHtml(opts.staticDir);
    if (!baseHtml) return next();
    res.type('text/html; charset=utf-8').send(baseHtml);
  });
  const handlePageSsr = async (req, res, next) => {
    try {
      const baseHtml = loadBaseHtml(opts.staticDir);
      if (!baseHtml) return next();
      const allPages = await tutorialDb.getAllCmsPages();
      const clean = (req.path || '/').replace(/\/+$/, '') || '/';
      const page = allPages.find((p) => p.routePath === clean) || allPages[0];
      const origin = `${req.protocol}://${req.get('host')}`;
      const lang = normalizeLang(req.query.lang || 'bn');
      const html = renderPageSsrHtml({ origin, baseHtml, page, allPages, lang });
      res.type('text/html; charset=utf-8').send(html);
    } catch {
      next();
    }
  };
  app.get(['/', '/vedic/:tab', '/kp/:tab', '/numerology', '/numerology/:tab', '/matchmaking', '/transits', '/consultation', '/ai-astrologer'], handlePageSsr);

  app.get('/health', (_req, res) => {
    res.json({ ok: true, status: 'healthy', service: 'jyotish-web' });
  });

  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    const MIME_TYPES = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.woff2': 'font/woff2',
      '.woff': 'font/woff',
      '.ttf': 'font/ttf',
      '.webmanifest': 'application/manifest+json',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
    };
    app.use((req, res, next) => {
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api') ||
        req.path.startsWith('/mcp') ||
        req.path === '/health'
      ) {
        return next();
      }
      const cleanRel = decodeURIComponent(req.path === '/' ? '/index.html' : req.path).replace(/^\/+/, '');
      let filePath = path.resolve(opts.staticDir, cleanRel);
      const baseDir = path.resolve(opts.staticDir);
      if (!filePath.startsWith(baseDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(baseDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.readFile(filePath, (err, buf) => {
        if (err) return next(err);
        res.send(buf);
      });
    });
  }
  return app;
}

module.exports = { createApp };

if (require.main === module) {
  const distDir = path.join(__dirname, '..', 'dist');
  const staticDir = fs.existsSync(distDir) ? distDir : undefined;
  const allowCors = process.env.ALLOW_CORS !== 'false';
  const listenPort = Number(process.env.PORT) || PORT;
  const listenHost = process.env.HOST || '0.0.0.0';
  createApp({ staticDir, allowCors }).listen(listenPort, listenHost, () => {
    console.log(`Jyotish web & API server running at http://${listenHost}:${listenPort}`);
  });
}
