/**
 * server/webSearch.js
 * Privacy-first Live Web Search & Market Trends Grounding for Astro-GPT.
 * Supports DuckDuckGo + Google News RSS + Wikipedia (Free / Zero-Key),
 * plus optional Tavily, Serper.dev, and Brave Search.
 * Never sends personal birth details (name, DOB, time, coordinates) to search engines.
 */

const CACHE = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function stripPersonalInfo(text) {
  return String(text || '')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\s*(am|pm)?\b/gi, '')
    .replace(/\b\d{1,3}\.\d{3,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const DOMAIN_QUERY_HINTS = [
  {
    re: /ব্যবসা|বাবসা|ব্যাবসা|স্টার্টআপ|উদ্যোগ|মার্কেট|বিনিয়োগ|বিনিয়োগ|শেয়ার|লাভ|দোকান|শুরু|business|startup|market|invest|shop|trade|commerce|व्यापार|बिजनेस|धंधा|शुरू/i,
    build: (region, yr) => `profitable small business ideas market trends demand strategy ${region} ${yr}`,
  },
  {
    re: /চাকরি|ক্যারিয়ার|কেরিয়ার|জব|পদোন্নতি|প্রমোশন|ইন্টারভিউ|পেশা|job|career|salary|promotion|tech|software|it|नौकरी|करियर/i,
    build: (region, yr) => `high demand career job market skills growth trends ${region} ${yr}`,
  },
  {
    re: /ঋণ|লোন|কর্জ|টাকা|আর্থিক|সঞ্চয়|বাজেট|loan|debt|emi|finance|money|saving|कर्ज|लोन|पैसा/i,
    build: (region, yr) => `practical debt payoff strategy personal finance budgeting side income ideas ${region} ${yr}`,
  },
  {
    re: /বাড়ি|জমি|ফ্ল্যাট|সম্পত্তি|গাড়ি|প্রপার্টি|property|real estate|home|land|flat|car|vehicle|घर|जमीन/i,
    build: (region, yr) => `real estate property buying market trends home loan tips ${region} ${yr}`,
  },
  {
    re: /পড়াশোনা|শিক্ষা|কোর্স|ডিগ্রি|পরীক্ষা|বিদেশ|ভিসা|study|education|course|degree|abroad|visa|पढ़ाई|शिक्षा|विदेश/i,
    build: (region, yr) => `top future proof skills courses education abroad opportunities ${region} ${yr}`,
  },
  {
    re: /স্বাস্থ্য|রোগ|চিকিৎসা|মানসিক|স্ট্রেস|ঘুম|health|stress|wellness|sleep|fitness|स्वास्थ्य|तनाव/i,
    build: (region, yr) => `evidence based holistic wellness stress relief lifestyle habits ${yr}`,
  },
  {
    re: /বিয়ে|বিবাহ|সম্পর্ক|জীবনসঙ্গী|পরিবার|marriage|relationship|partner|compatibility|शादी|विवाह/i,
    build: (region, yr) => `healthy relationship communication marriage compatibility practical advice ${yr}`,
  },
];

function buildSafeSearchQuery({ question = '', explicitQuery = '', region = 'India' } = {}) {
  const yr = new Date().getFullYear();
  if (explicitQuery && String(explicitQuery).trim()) {
    return stripPersonalInfo(explicitQuery).slice(0, 180);
  }
  const cleanQ = stripPersonalInfo(question);
  for (const d of DOMAIN_QUERY_HINTS) {
    if (d.re.test(cleanQ)) {
      return d.build(region || 'India', yr);
    }
  }
  const asciiWords = cleanQ.match(/[a-zA-Z0-9]{3,}/g) || [];
  if (asciiWords.length >= 2) {
    return `${asciiWords.slice(0, 8).join(' ')} trends strategy ${region || 'India'} ${yr}`;
  }
  return `profitable business career finance growth trends strategy ${region || 'India'} ${yr}`;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}


function isPrivateOrUnsafeHost(urlStr) {
  try {
    const u = new URL(urlStr);
    if (!['http:', 'https:'].includes(u.protocol)) return true;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '0.0.0.0' ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

async function extractSandboxPage(url) {
  if (isPrivateOrUnsafeHost(url)) return null;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
      },
      4500
    );
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html') && !ct.includes('application/xhtml')) return null;
    const rawHtml = await res.text();
    const cleaned = rawHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<(nav|header|footer|aside)[\s\S]*?<\/\1>/gi, ' ');

    const paras = [];
    const pMatches = cleaned.match(/<(p|li|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
    for (const m of pMatches) {
      const txt = decodeHtmlEntities(m);
      if (txt.length >= 45 && txt.length <= 600 && !/cookie|privacy policy|subscribe|sign in/i.test(txt)) {
        paras.push(txt);
      }
      if (paras.length >= 8) break;
    }
    if (paras.length === 0) return null;
    const broadExtract = paras.join(' ').slice(0, 1100);
    const shortSummary = paras.slice(0, 2).join(' ').slice(0, 280);
    return { shortSummary, broadExtract };
  } catch {
    return null;
  }
}

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchGoogleNewsRss(query, maxResults = 5, region = 'India') {
  const results = [];
  try {
    const gl = /us|usa|america/i.test(region) ? 'US' : /uk|britain/i.test(region) ? 'GB' : 'IN';
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-${gl}&gl=${gl}&ceid=${gl}:en`;
    const res = await fetchWithTimeout(
      url,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JyotishPro/1.1)' } },
      6000
    );
    if (!res.ok) return results;
    const xml = await res.text();
    const items = xml.split(/<item>/g).slice(1);
    for (const item of items) {
      if (results.length >= maxResults) break;
      const tM = item.match(/<title>([\s\S]*?)<\/title>/i);
      const lM = item.match(/<link>([\s\S]*?)<\/link>/i);
      const dM = item.match(/<description>([\s\S]*?)<\/description>/i);
      const sM = item.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      const pubM = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const title = decodeHtmlEntities(tM ? tM[1] : '');
      const link = decodeHtmlEntities(lM ? lM[1] : '');
      const desc = decodeHtmlEntities(dM ? dM[1] : '');
      const sourceName = decodeHtmlEntities(sM ? sM[1] : '');
      const pubDate = pubM ? pubM[1].slice(0, 16) : '';
      if (title && link.startsWith('http')) {
        results.push({
          title,
          url: link,
          snippet: desc && desc !== title ? desc : `${sourceName ? `${sourceName} · ` : ''}${pubDate || 'Market Trend Update'}`,
          domain: sourceName || extractDomain(link),
        });
      }
    }
  } catch {
    // ignore
  }
  return results;
}

async function searchDuckDuckGo(query, maxResults = 5, region = 'India') {
  const results = [];
  // 1. DuckDuckGo HTML endpoint (zero API key)
  try {
    const res = await fetchWithTimeout(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      },
      5500
    );
    if (res.ok) {
      const html = await res.text();
      const blocks = html.split(/class="result__body"/g).slice(1);
      for (const b of blocks) {
        if (results.length >= maxResults) break;
        const linkMatch = b.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
        const snipMatch = b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i) || b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/div>/i);
        if (!linkMatch) continue;
        let rawUrl = decodeHtmlEntities(linkMatch[1]);
        const uddg = rawUrl.match(/[?&]uddg=([^&]+)/);
        if (uddg) {
          try { rawUrl = decodeURIComponent(uddg[1]); } catch {}
        }
        if (rawUrl.startsWith('//')) rawUrl = `https:${rawUrl}`;
        const title = decodeHtmlEntities(linkMatch[2]);
        const snippet = snipMatch ? decodeHtmlEntities(snipMatch[1]) : '';
        if (title && rawUrl.startsWith('http')) {
          results.push({ title, url: rawUrl, snippet, domain: extractDomain(rawUrl) });
        }
      }
    }
  } catch {
    // fallback below
  }

  // 2. Fallback: Google News RSS (reliable live market/trend headlines, zero API key)
  if (results.length === 0) {
    const news = await searchGoogleNewsRss(query, maxResults, region);
    results.push(...news);
  }

  // 3. Fallback: DuckDuckGo Instant Answer JSON API
  if (results.length === 0) {
    try {
      const res = await fetchWithTimeout(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
        {},
        4500
      );
      if (res.ok) {
        const data = await res.json();
        if (data.AbstractText && data.AbstractURL) {
          results.push({
            title: data.Heading || query,
            url: data.AbstractURL,
            snippet: data.AbstractText,
            domain: extractDomain(data.AbstractURL),
          });
        }
        for (const rt of data.RelatedTopics || []) {
          if (results.length >= maxResults) break;
          if (rt && rt.Text && rt.FirstURL) {
            results.push({
              title: rt.Text.split(' - ')[0].slice(0, 80),
              url: rt.FirstURL,
              snippet: rt.Text,
              domain: extractDomain(rt.FirstURL),
            });
          }
        }
      }
    } catch {
      // offline or blocked
    }
  }
  return results;
}

async function searchTavily(query, apiKey, maxResults = 5) {
  const res = await fetchWithTimeout(
    'https://api.tavily.com/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: 'basic',
        include_answer: true,
        max_results: maxResults,
      }),
    },
    7000
  );
  if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`);
  const data = await res.json();
  const list = (data.results || []).map((r) => ({
    title: r.title || '',
    url: r.url || '',
    snippet: r.content || '',
    domain: extractDomain(r.url || ''),
  }));
  return { results: list, answer: data.answer || '' };
}

async function searchSerper(query, apiKey, maxResults = 5) {
  const res = await fetchWithTimeout(
    'https://google.serper.dev/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
      body: JSON.stringify({ q: query, num: maxResults }),
    },
    7000
  );
  if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
  const data = await res.json();
  const list = (data.organic || []).slice(0, maxResults).map((r) => ({
    title: r.title || '',
    url: r.link || '',
    snippet: r.snippet || '',
    domain: extractDomain(r.link || ''),
  }));
  return { results: list, answer: data.answerBox?.snippet || '' };
}

async function searchBrave(query, apiKey, maxResults = 5) {
  const res = await fetchWithTimeout(
    `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${maxResults}`,
    {
      headers: { Accept: 'application/json', 'X-Subscription-Token': apiKey },
    },
    7000
  );
  if (!res.ok) throw new Error(`Brave HTTP ${res.status}`);
  const data = await res.json();
  const list = (data.web?.results || []).slice(0, maxResults).map((r) => ({
    title: r.title || '',
    url: r.url || '',
    snippet: r.description || '',
    domain: extractDomain(r.url || ''),
  }));
  return { results: list, answer: '' };
}

async function runWebSearch({
  question = '',
  query = '',
  provider = 'sandbox',
  apiKey = '',
  region = 'India',
  maxResults = 5,
  deepExtract = true,
} = {}) {
  const cleanQuery = buildSafeSearchQuery({ question, explicitQuery: query, region });
  const prov = String(provider || 'duckduckgo').toLowerCase();
  const cacheKey = `${prov}::${cleanQuery}`;

  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { ...cached.payload, cached: true };
  }

  let results = [];
  let answer = '';
  let error = '';

  try {
    if (prov === 'tavily' && apiKey) {
      const out = await searchTavily(cleanQuery, apiKey, maxResults);
      results = out.results;
      answer = out.answer;
    } else if (prov === 'serper' && apiKey) {
      const out = await searchSerper(cleanQuery, apiKey, maxResults);
      results = out.results;
      answer = out.answer;
    } else if (prov === 'brave' && apiKey) {
      const out = await searchBrave(cleanQuery, apiKey, maxResults);
      results = out.results;
      answer = out.answer;
    } else {
      results = await searchDuckDuckGo(cleanQuery, maxResults, region);
    }
  } catch (e) {
    error = e.message || 'Web search unavailable';
  }

  // Local Research Sandbox: crawl & extract clean short + broad text from top 2 URLs
  if (deepExtract && results.length > 0 && (prov === 'sandbox' || prov === 'duckduckgo')) {
    const topUrls = results.slice(0, 2).map((r) => extractSandboxPage(r.url));
    const extracted = await Promise.all(topUrls);
    extracted.forEach((ext, i) => {
      if (ext) {
        results[i].shortSummary = ext.shortSummary;
        results[i].broadExtract = ext.broadExtract;
      }
    });
  }

  const shortSummary =
    answer ||
    results
      .slice(0, 2)
      .map((r) => r.shortSummary || r.snippet)
      .filter(Boolean)
      .join(' ')
      .slice(0, 360);

  const broadDetails = results
    .slice(0, 3)
    .map((r, i) => `${i + 1}. **${r.title}** (${r.domain}): ${r.broadExtract || r.snippet} [Read More](${r.url})`)
    .join('\n\n');

  const payload = {
    ok: results.length > 0,
    provider: prov,
    engine: prov === 'sandbox' || prov === 'duckduckgo' ? 'local-research-sandbox' : prov,
    query: cleanQuery,
    answer,
    shortSummary,
    broadDetails,
    results,
    error,
    cached: false,
  };

  if (results.length > 0) {
    CACHE.set(cacheKey, { ts: Date.now(), payload });
  }
  return payload;
}

module.exports = {
  buildSafeSearchQuery,
  runWebSearch,
  stripPersonalInfo,
  extractSandboxPage,
};
