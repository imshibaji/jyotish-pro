#!/usr/bin/env node
// =====================================================================
//  server/mcp.js — Model Context Protocol (MCP) Server for Jyotish
//  Supports stdio (JSON-RPC 2.0) for Claude Desktop / Cursor / VS Code
//  and exports handleMcpRequest() for HTTP /mcp integration.
// =====================================================================
const readline = require('readline');
const moment = require('moment-timezone');
const {
  toJD,
  computeChart,
  formatPos,
  dashaTimeline,
  parseInput,
  locationMeta,
  houseAnalysis,
  planetTable,
  detectYogas,
  transitFull,
  dashaOverview,
  currentChain,
  lifeSummary,
  detectTopics,
  answerTopic,
  parseMaritalStatus,
} = require('./functions');
const { TOPICS, KP_TOPICS } = require('./constants');
const kp = require('./kp');
const numerology = require('./numerology');
const matchmaking = require('./matchmaking');
const { computeRashiTransit } = require('./rashiTransit');
const { translatePayload, normalizeLang } = require('./i18n');
const { runWebSearch } = require('./webSearch');

const MCP_TOOLS = [
  {
    name: 'get_horoscope',
    description: 'Compute Vedic planetary positions, Ascendant (Lagna), and Nakshatra for a birth date, time, and city.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'Birth city (e.g. Kolkata)' },
        date: { type: 'string', description: 'Birth date YYYY-MM-DD' },
        time: { type: 'string', description: 'Birth time HH:MM:SS' },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['city', 'date', 'time'],
    },
  },
  {
    name: 'get_life_report',
    description: 'Generate complete Parashari Vedic astrology report: planets, 12 houses, yogas, Vimshottari Dasha, and transits.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        gender: { type: 'string', enum: ['male', 'female', ''] },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['city', 'date', 'time'],
    },
  },
  {
    name: 'ask_vedic_astrology',
    description: 'Answer a specific Vedic astrology question (marriage, career, children, health, foreign travel, parents, etc.) with timing windows.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        question: { type: 'string', description: 'Question in English, Bengali, or Hindi' },
        gender: { type: 'string' },
        status: { type: 'string', enum: ['unmarried', 'married', ''] },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['city', 'date', 'time', 'question'],
    },
  },
  {
    name: 'get_kp_report',
    description: 'Compute KP (Krishnamurti Paddhati) cusps, Sub-Lords, Significators, Promise table, Dasha, and Ruling Planets.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        ayanamsa: { type: 'string', enum: ['kp', 'kpnew', 'lahiri'], default: 'kp' },
        node: { type: 'string', enum: ['mean', 'true'], default: 'mean' },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['city', 'date', 'time'],
    },
  },
  {
    name: 'get_kp_horary',
    description: 'Answer a KP Horary (Prashna) question using a number between 1 and 249.',
    inputSchema: {
      type: 'object',
      properties: {
        number: { type: 'number', minimum: 1, maximum: 249 },
        topic: { type: 'string', enum: Object.keys(KP_TOPICS) },
        city: { type: 'string', default: 'Kolkata' },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['number'],
    },
  },
  {
    name: 'get_numerology',
    description: 'Compute Lo Shu Grid, Vedic Numerology, Mulank, Bhagyank, Kua number, and Name Numerology.',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Birth date YYYY-MM-DD' },
        name: { type: 'string' },
        gender: { type: 'string', enum: ['male', 'female', ''] },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['date'],
    },
  },
  {
    name: 'get_matchmaking',
    description: 'Compute Vedic Ashtakoota (36 Gunas), KP compatibility, and Numerology matchmaking for boy and girl.',
    inputSchema: {
      type: 'object',
      properties: {
        boy: { type: 'object', properties: { name: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' }, place: { type: 'string' } }, required: ['date', 'time', 'place'] },
        girl: { type: 'object', properties: { name: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' }, place: { type: 'string' } }, required: ['date', 'time', 'place'] },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
      required: ['boy', 'girl'],
    },
  },
  {
    name: 'get_rashi_transit',
    description: 'Get instant 12-Rashi Parashari & KP live transit analysis and multi-month forecast without birth details.',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Optional YYYY-MM-DD' },
        range: { type: 'string', enum: ['1m', '3m', '6m', '1y'], default: '6m' },
        city: { type: 'string', default: 'Kolkata' },
        lang: { type: 'string', enum: ['en', 'bn', 'hi'], default: 'en' },
      },
    },
  },
  {
    name: 'web_research_sandbox',
    description: 'Search the web inside the local privacy-first research sandbox and return short summaries, broad extracted details, and Read More source links.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query or topic' },
        region: { type: 'string', default: 'India' },
        maxResults: { type: 'number', default: 5 },
      },
      required: ['query'],
    },
  },
];

async function executeMcpTool(name, args = {}) {
  const lang = normalizeLang(args.lang || 'en');
  const wrap = (obj) => (lang === 'en' ? obj : translatePayload(obj, lang));

  switch (name) {
    case 'get_horoscope': {
      const p = await parseInput(args);
      if (p.error) return wrap({ success: false, message: p.error });
      const jd = toJD(p.birth);
      const chart = computeChart(jd, p.loc.latitude, p.loc.longitude);
      const positions = { Lagna: formatPos(chart.lagnaLon, 1, 'Forward') };
      for (const [n, b] of Object.entries(chart.bodies)) {
        positions[n] = formatPos(b.lon, b.speed, b.retro ? 'Retrograde' : 'Direct');
      }
      return wrap({ success: true, location: locationMeta(p.loc), planetaryPositions: positions });
    }
    case 'get_life_report': {
      const p = await parseInput(args);
      if (p.error) return wrap({ success: false, message: p.error });
      const now = moment.tz(p.loc.timezone);
      const natal = computeChart(toJD(p.birth), p.loc.latitude, p.loc.longitude);
      const transit = computeChart(toJD(now), p.loc.latitude, p.loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, p.birth);
      const houses = houseAnalysis(natal);
      const yogas = detectYogas(natal);
      const nowMs = now.valueOf();
      const birthMs = p.birth.valueOf();
      return wrap({
        success: true,
        summary: lifeSummary(natal, houses, yogas, timeline, nowMs),
        planets: planetTable(natal),
        houses,
        yogas,
        currentDasha: currentChain(natal, timeline, nowMs),
        dashaTimeline: dashaOverview(natal, timeline, nowMs, birthMs),
        transits: transitFull(natal, transit, nowMs, birthMs),
      });
    }
    case 'ask_vedic_astrology': {
      const p = await parseInput(args);
      if (p.error) return wrap({ success: false, message: p.error });
      const now = moment.tz(p.loc.timezone);
      const natal = computeChart(toJD(p.birth), p.loc.latitude, p.loc.longitude);
      const timeline = dashaTimeline(natal.bodies.Chandra.lon, p.birth);
      const status = parseMaritalStatus({ status: args.status }, args.question || '');
      const topics = detectTopics(args.question || '');
      const list = topics.length ? topics : Object.keys(TOPICS);
      const ctx = {
        natal,
        timeline,
        birthMs: p.birth.valueOf(),
        nowMs: now.valueOf(),
        gender: (args.gender || '').toLowerCase(),
        status,
        marriageMs: null,
      };
      return wrap({ success: true, detectedTopics: topics, answers: list.map((k) => answerTopic(k, ctx)) });
    }
    case 'get_kp_report': {
      const p = await parseInput(args);
      if (p.error) return wrap({ success: false, message: p.error });
      const st = kp.kpSettings({ ayanamsa: args.ayanamsa, node: args.node });
      const out = kp.kpReport({
        loc: p.loc,
        birth: p.birth,
        st,
        topics: 'all',
        nowMs: moment.tz(p.loc.timezone).valueOf(),
      });
      return wrap({ success: true, ...out });
    }
    case 'get_kp_horary': {
      const p = await parseInput({ city: args.city || 'Kolkata', date: moment().format('YYYY-MM-DD'), time: moment().format('HH:mm:ss') });
      if (p.error) return wrap({ success: false, message: p.error });
      const st = kp.kpSettings({});
      const num = Math.max(1, Math.min(249, Number(args.number) || 1));
      const topicKey = KP_TOPICS[args.topic] ? args.topic : 'marriage';
      const out = kp.kpHorary({ number: num, topicKey, loc: p.loc, atMs: moment.tz(p.loc.timezone).valueOf(), st });
      return wrap({ success: true, ...out });
    }
    case 'get_numerology': {
      return wrap({ success: true, ...numerology.computeNumerologyReport(args) });
    }
    case 'get_matchmaking': {
      const out = await matchmaking.computeMatchmaking(args.boy, args.girl);
      return wrap({ success: !out.error, ...out });
    }
    case 'get_rashi_transit': {
      return wrap({ success: true, ...computeRashiTransit(args) });
    }
    case 'web_research_sandbox':
      return runWebSearch({ query: args.query, region: args.region || 'India', provider: 'sandbox', maxResults: args.maxResults || 5, deepExtract: true });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleMcpRequest(req) {
  const { id, method, params } = req || {};
  // Notifications (no id) must not receive a JSON-RPC response
  if (id === undefined || id === null && String(method || '').startsWith('notifications/')) {
    return null;
  }
  if (method === 'notifications/initialized' || String(method || '').startsWith('notifications/')) {
    return null;
  }

  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

  try {
    switch (method) {
      case 'initialize':
        return ok({
          protocolVersion: (params && params.protocolVersion) || '2024-11-05',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'jyotish-astrology-mcp', version: '1.1.55' },
        });
      case 'ping':
        return ok({});
      case 'tools/list':
        return ok({ tools: MCP_TOOLS });
      case 'resources/list':
        return ok({ resources: [] });
      case 'prompts/list':
        return ok({ prompts: [] });
      case 'tools/call': {
        const data = await executeMcpTool(params && params.name, (params && params.arguments) || {});
        return ok({
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          isError: data && data.success === false ? true : false,
        });
      }
      default:
        return err(-32601, `Method not found: ${method}`);
    }
  } catch (e) {
    return err(-32603, e.message || String(e));
  }
}

// Run stdio transport when invoked directly (`node server/mcp.js` or `ELECTRON_RUN_AS_NODE=1 Jyotish server/mcp.js`)
if (require.main === module) {
  // Never let any accidental console.log corrupt stdout JSON-RPC framing
  console.log = (...args) => console.error(...args);
  process.stdin.resume();

  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const res = await handleMcpRequest(msg);
      if (res) process.stdout.write(JSON.stringify(res) + '\n');
    } catch (e) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: e.message } }) + '\n'
      );
    }
  });
}

module.exports = { MCP_TOOLS, handleMcpRequest, executeMcpTool };
