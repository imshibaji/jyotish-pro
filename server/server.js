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
const tutorialDb = require('./tutorialDb');
const { renderSsrHtml, buildSitemapXml, loadBaseHtml } = require('./ssrTutorials');

function createApp(opts = {}) {
  const app = express();
  tutorialDb.ensureDb().catch((e) => console.error('SQLite init warning:', e.message));
  if (opts.allowCors) {
    app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-lang, Authorization');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      next();
    });
  }
  app.use(express.json({ limit: '10mb' }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/tutorials') || req.path.startsWith('/api/admin') || req.path.startsWith('/api/prediction-rules') || req.path.startsWith('/api/contact')) {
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
  app.get('/api/contact-info', (_req, res) => {
    const cfg = require('./contactConfig');
    res.json({
      success: true,
      info: {
        astrologerName: cfg.astrologerName,
        specialty: cfg.specialty,
        phone: cfg.phone,
        email: cfg.email,
        address: cfg.address,
        chamberAddress: cfg.chamberAddress,
        chamberHours: cfg.chamberHours,
      },
    });
  });

  app.post('/api/contact', async (req, res) => {
    try {
      const cfg = require('./contactConfig');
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
      if (cfg.resendApiKey) {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.resendApiKey}`,
          },
          body: JSON.stringify({
            from: cfg.resendFrom,
            to: [cfg.email],
            reply_to: email || undefined,
            subject,
            text: bodyText,
          }),
        });
        emailed = r.ok;
      } else if (cfg.webhookUrl) {
        const r = await fetch(cfg.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: cfg.email, subject, name, phone, email, topic, message, kundaliSummary }),
        });
        emailed = r.ok;
      } else if (cfg.useFormSubmit && cfg.email) {
        try {
          const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(cfg.email)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              name,
              phone: phone || '—',
              email: email || cfg.email,
              _subject: subject,
              topic: topic || 'Consultation',
              kundali: kundaliSummary || '—',
              message,
            }),
          });
          emailed = r.ok;
        } catch {
          emailed = false;
        }
      }

      const mailtoUrl = `mailto:${encodeURIComponent(cfg.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      res.json({ ok: true, emailed, mailtoUrl });
    } catch (e) {
      res.status(500).json({ ok: false, message: e.message || String(e) });
    }
  });

  app.post('/api/report-bug', async (req, res) => {
    try {
      const bugCfg = require('./bugConfig');
      const token = (bugCfg && bugCfg.githubIssueToken) || process.env.JYOTISH_GITHUB_TOKEN || '';
      if (!token) return res.json({ ok: false, noToken: true });
      const { title, body, labels } = req.body || {};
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
          labels: Array.isArray(labels) ? labels : ['bug'],
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) return res.json({ ok: false, error: data.message || `HTTP ${r.status}` });
      res.json({ ok: true, number: data.number, url: data.html_url });
    } catch (e) {
      res.json({ ok: false, error: e.message || String(e) });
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

  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const session = await tutorialDb.loginAdmin(username, password);
      if (!session) return res.status(401).json({ success: false, message: 'Invalid username or password.' });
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
    res.json({ success: true, authenticated: true, username: admin.username });
  });

  app.post('/api/admin/logout', async (req, res) => {
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    await tutorialDb.logoutAdmin(token);
    res.json({ success: true });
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
  app.get('/api/prediction-rules', async (_req, res) => {
    try {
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
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const modules = await tutorialDb.getAllTutorials();
      const origin = `${req.protocol}://${req.get('host')}`;
      res.type('application/xml').send(buildSitemapXml(origin, modules));
    } catch (e) {
      res.status(500).send(e.message);
    }
  });

  const handleTutorialSsr = async (req, res, next) => {
    try {
      const baseHtml = loadBaseHtml(opts.staticDir);
      if (!baseHtml) return next();
      const modules = await tutorialDb.getAllTutorials();
      const slug = req.params.slug || '';
      let activeLesson = null;
      if (slug) {
        for (const m of modules) {
          const found = (m.lessons || []).find((l) => l.id === slug);
          if (found) { activeLesson = found; break; }
        }
      }
      const lang = normalizeLang(req.query.lang || 'bn');
      const origin = `${req.protocol}://${req.get('host')}`;
      const html = renderSsrHtml({
        baseHtml,
        modules,
        activeLesson,
        lang,
        origin,
        reqPath: req.path,
      });
      res.type('text/html; charset=utf-8').send(html);
    } catch {
      next();
    }
  };
  app.get(/^\/admin(\/.*)?$/, (_req, res, next) => {
    const baseHtml = loadBaseHtml(opts.staticDir);
    if (!baseHtml) return next();
    res.type('text/html; charset=utf-8').send(baseHtml);
  });
  app.get('/tutorials', handleTutorialSsr);
  app.get('/tutorials/:slug', handleTutorialSsr);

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
