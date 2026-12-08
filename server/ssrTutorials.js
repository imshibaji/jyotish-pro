// =====================================================================
//  server/ssrTutorials.js — SEO-Friendly SSR Renderer + Sitemap/Robots
// =====================================================================
const fs = require('fs');
const path = require('path');

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pickText(obj, lang = 'bn') {
  if (!obj || typeof obj !== 'object') return String(obj || '');
  return obj[lang] || obj.en || obj.bn || obj.hi || '';
}

function renderSsrHtml({ baseHtml, modules, activeLesson, lang = 'bn', origin = '', reqPath = '/tutorials' }) {
  const titleText = activeLesson
    ? `${pickText(activeLesson.title, lang)} — Jyotish Pro`
    : lang === 'bn'
      ? 'জ্যোতিষ শিক্ষা একাডেমি — বৈদিক, KP, সংখ্যাতত্ত্ব ও বর্গ চার্ট টিউটোরিয়াল | Jyotish Pro'
      : lang === 'hi'
        ? 'ज्योतिष शिक्षण अकादमी — वैदिक, KP, अंकज्योतिष व वर्ग कुंडली | Jyotish Pro'
        : 'Jyotish Learning Academy — Vedic, KP, Numerology & Divisional Charts | Jyotish Pro';

  const descText = activeLesson
    ? pickText(activeLesson.summary, lang)
    : lang === 'bn'
      ? 'বৈদিক জ্যোতিষ, কেপি পদ্ধতি, সংখ্যাতত্ত্ব, ম্যাচমেকিং এবং D-1 থেকে D-60 বর্গ চার্ট শেখার সম্পূর্ণ বাংলা, ইংরেজি ও হিন্দি টিউটোরিয়াল।'
      : 'Step-by-step Vedic Astrology, KP System, Numerology, Matchmaking, and D-1 to D-60 Divisional Charts tutorial.';

  const canonicalUrl = `${origin}${reqPath}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': activeLesson ? 'Article' : 'CollectionPage',
    headline: titleText,
    description: descText,
    url: canonicalUrl,
    inLanguage: lang,
    publisher: {
      '@type': 'Organization',
      name: 'Jyotish Pro',
    },
  };

  // Pre-render semantic crawlable HTML inside #root
  const navHtml = modules
    .map((m) => {
      const items = (m.lessons || [])
        .map(
          (les) =>
            `<li><a href="/tutorials/${escHtml(les.id)}">${escHtml(pickText(les.title, lang))}</a></li>`
        )
        .join('');
      return `<div><h3>${escHtml(pickText(m.title, lang))}</h3><ul>${items}</ul></div>`;
    })
    .join('');

  const lessonHtml = activeLesson
    ? `<article>
        <h1>${escHtml(pickText(activeLesson.title, lang))}</h1>
        <p>${escHtml(pickText(activeLesson.summary, lang))}</p>
        ${(activeLesson.sections || [])
          .map(
            (sec) => `<section>
              <h2>${escHtml(pickText(sec.heading, lang))}</h2>
              <ul>${(pickText(sec.points, lang) || [])
                .map((pt) => `<li>${escHtml(pt)}</li>`)
                .join('')}</ul>
            </section>`
          )
          .join('')}
      </article>`
    : `<section><h1>${escHtml(titleText)}</h1><p>${escHtml(descText)}</p></section>`;

  const ssrMarkup = `<div class="ssr-tutorial-shell" style="max-width:1200px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
    <nav aria-label="Tutorial Navigation">${navHtml}</nav>
    <main>${lessonHtml}</main>
  </div>`;

  const seoHead = `
  <meta name="description" content="${escHtml(descText)}" />
  <link rel="canonical" href="${escHtml(canonicalUrl)}" />
  <meta property="og:type" content="${activeLesson ? 'article' : 'website'}" />
  <meta property="og:title" content="${escHtml(titleText)}" />
  <meta property="og:description" content="${escHtml(descText)}" />
  <meta property="og:url" content="${escHtml(canonicalUrl)}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escHtml(titleText)}" />
  <meta name="twitter:description" content="${escHtml(descText)}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script>window.__SSR_TUTORIALS__=${JSON.stringify({ modules, activeSlug: activeLesson ? activeLesson.id : null }).replace(/</g, '\\u003c')};</script>`;

  let html = baseHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escHtml(titleText)}</title>`);
  html = html.replace('</head>', () => `${seoHead}\n</head>`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${ssrMarkup}</div>`);
  return html;
}

function buildSitemapXml(origin, modules) {
  const urls = [`${origin}/`, `${origin}/tutorials`];
  for (const m of modules || []) {
    for (const l of m.lessons || []) {
      urls.push(`${origin}/tutorials/${l.id}`);
    }
  }
  const items = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escHtml(u)}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

function loadBaseHtml(staticDir) {
  if (!staticDir) return null;
  const idx = path.join(staticDir, 'index.html');
  if (!fs.existsSync(idx)) return null;
  return fs
    .readFileSync(idx, 'utf8')
    .replace(/(href|src)="\.\//g, '$1="/');
}

module.exports = { renderSsrHtml, buildSitemapXml, loadBaseHtml };
