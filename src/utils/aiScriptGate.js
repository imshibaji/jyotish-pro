// src/utils/aiScriptGate.js
// Token-Optimized Global Script Gate & Paragraph-Level Editor Rewriter pipeline for JyotishPro.
// Enforces pure Bengali ('bn') / Hindi ('hi') output across all AI chats, Q&A, and PDF books
// using: (1) compact system directive, (2) zero-token local glossary pre-pass, and
// (3) paragraph-level selective rewriting (only impure paragraphs are sent to the LLM).

const BN_RANGE = /[\u0980-\u09FF]/g;
const HI_RANGE = /[\u0900-\u097F]/g;
const LATIN_RANGE = /[A-Za-z]/g;

// Foreign scripts that should never leak into Bengali or Hindi prose
const STRAY_FOR_BN = /[\u0400-\u04FF\u0900-\u097F\u0B80-\u0BFF\u10A0-\u10FF\u0600-\u06FF\u4E00-\u9FFF]+/g;
const STRAY_FOR_HI = /[\u0400-\u04FF\u0980-\u09FF\u0B80-\u0BFF\u10A0-\u10FF\u0600-\u06FF\u4E00-\u9FFF]+/g;

const REASONING_CUE_RE =
  /\b(the user wants me to|let me carefully analyze|let me recount|let me recheck|let me double[- ]?check|wait,\s|hmm,\s|actually,\s+let me|that's not right|i should (?:write|make sure|ensure|avoid)|requirements:|my plan:|checking the astrological|check the lordship|let's verify|as an ai)\b/i;

const DRAFT_MARKERS = [
  /(?:^|\n)\s*(?:Let me (?:now )?(?:draft|write)(?: the (?:full |complete |final )?(?:content|text|section|chapter|answer|response|bengali|hindi)(?: (?:draft|text|version))?)?|Now let me (?:draft|write)|Final (?:Bengali|Hindi )?draft|Here is the (?:full |complete |final )?(?:Bengali |Hindi )?(?:draft|content|text|section|answer|response))\s*:\s*/gi,
];

// Compact 1-line directives to minimize per-call prompt tokens
const STRICT_DIRECTIVES = {
  bn: '\n[LANG:bn] উত্তরটি কেবল বিশুদ্ধ বাংলা লিপিতে লিখুন; ইংরেজি ভাবনা, <think> ট্যাগ বা অন্য লিপি নিষিদ্ধ (সংখ্যা/Markdown/URL বাদে)।',
  hi: '\n[LANG:hi] उत्तर केवल शुद्ध देवनागरी हिन्दी में लिखें; अंग्रेज़ी सोच, <think> टैग या अन्य लिपि वर्जित है (संख्या/Markdown/URL छोड़कर)।',
};

// Zero-token local glossary replacements for common English words that slip into bn/hi output
const LOCAL_GLOSSARY_BN = [
  [/\bBirth\s+Nakshatra\b/gi, 'জন্মনক্ষত্র'],
  [/\bMoon\s+sign\b/gi, 'চন্দ্ররাশি'],
  [/\bAscendant\s+lord\b/gi, 'লগ্নপতি'],
  [/\bcareer\s+growth\b/gi, 'কর্মোন্নতি'],
  [/\bfinancial\s+stability\b/gi, 'আর্থিক স্থিতিশীলতা'],
  [/\bmental\s+peace\b/gi, 'মানসিক শান্তি'],
  [/\bown\s+or\s+exalted\b/gi, 'স্বক্ষেত্র বা উচ্চস্থ'],
  [/\bwell-placed\b/gi, 'শুভ অবস্থানে'],
  [/\bModerately\s+Good\b/gi, 'মাঝারি-শুভ'],
  [/\bModerately\b/gi, 'মাঝারিভাবে'],
  [/\bMahadasha\b/gi, 'মহাদশা'],
  [/\bAntardasha\b/gi, 'অন্তর্দশা'],
  [/\bPratyantardasha\b/gi, 'প্রত্যন্তরদশা'],
  [/\bNakshatra\b/gi, 'নক্ষত্র'],
  [/\bAscendant\b/gi, 'লগ্ন'],
  [/\bdusthana\b/gi, 'দুঃস্থান'],
  [/\bretrograde\b/gi, 'বক্রী'],
  [/\bexalted\b/gi, 'উচ্চস্থ'],
  [/\bdebilitated\b/gi, 'নীচস্থ'],
  [/\bpersonality\b/gi, 'ব্যক্তিত্ব'],
  [/\brenown\b/gi, 'খ্যাতি'],
  [/\bstability\b/gi, 'স্থিতিশীলতা'],
  [/\bdiscipline\b/gi, 'শৃঙ্খলা'],
  [/\bmarriage\b/gi, 'বিবাহ'],
  [/\bcareer\b/gi, 'কর্মজীবন'],
  [/\bbusiness\b/gi, 'ব্যবসা'],
  [/\bhealth\b/gi, 'স্বাস্থ্য'],
  [/\bwealth\b/gi, 'সম্পদ'],
  [/\bincome\b/gi, 'আয়'],
  [/\bfamily\b/gi, 'পরিবার'],
  [/\bfather\b/gi, 'বাবা'],
  [/\bmother\b/gi, 'মা'],
  [/\bfriends\b/gi, 'বন্ধু'],
  [/\bsiblings\b/gi, 'ভাইবোন'],
  [/\brelatives\b/gi, 'আত্মীয়স্বজন'],
  [/\bspouse\b/gi, 'জীবনসঙ্গী'],
  [/\bremedies\b/gi, 'প্রতিকার'],
  [/\bremedy\b/gi, 'প্রতিকার'],
  [/\bMantra\b/gi, 'মন্ত্র'],
  [/\bDaan\b/gi, 'দান'],
  [/\bPractice\b/gi, 'অনুশীলন'],
  [/\bhouses\b/gi, 'ভাব'],
  [/\bhouse\b/gi, 'ভাব'],
  [/\bsign\b/gi, 'রাশি'],
  [/\blord\b/gi, 'অধিপতি'],
  [/\bPada\b/gi, 'পাদ'],
  [/\bDharma\b/g, 'ধর্ম'],
  [/\bArtha\b/g, 'অর্থ'],
  [/\bKama\b/g, 'কাম'],
  [/\bMoksha\b/g, 'মোক্ষ'],
  [/\bVrishchik\b/g, 'বৃশ্চিক'],
  [/\bMithun\b/g, 'মিথুন'],
  [/\bVrish\b/g, 'বৃষ'],
  [/\bKanya\b/g, 'কন্যা'],
  [/\bKumbh\b/g, 'কুম্ভ'],
  [/\bMakar\b/g, 'মকর'],
  [/\bDhanu\b/g, 'ধনু'],
  [/\bMesh\b/g, 'মেষ'],
  [/\bKark\b/g, 'কর্কট'],
  [/\bSimh\b/g, 'সিংহ'],
  [/\bTula\b/g, 'তুলা'],
  [/\bMeen\b/g, 'মীন'],
  [/\bChandra\b/g, 'চন্দ্র'],
  [/\bMangal\b/g, 'মঙ্গল'],
  [/\bShukra\b/g, 'শুক্র'],
  [/\bBudha\b/g, 'বুধ'],
  [/\bSurya\b/g, 'সূর্য'],
  [/\bShani\b/g, 'শনি'],
  [/\bGuru\b/g, 'বৃহস্পতি'],
  [/\bRahu\b/g, 'রাহু'],
  [/\bKetu\b/g, 'কেতু'],
];

const LOCAL_GLOSSARY_HI = [
  [/\bBirth\s+Nakshatra\b/gi, 'जन्म नक्षत्र'],
  [/\bMoon\s+sign\b/gi, 'चंद्र राशि'],
  [/\bAscendant\s+lord\b/gi, 'लग्नेश'],
  [/\bcareer\s+growth\b/gi, 'करियर उन्नति'],
  [/\bfinancial\s+stability\b/gi, 'आर्थिक स्थिरता'],
  [/\bmental\s+peace\b/gi, 'मानसिक शांति'],
  [/\bModerately\s+Good\b/gi, 'मध्यम-शुभ'],
  [/\bModerately\b/gi, 'मध्यम रूप से'],
  [/\bMahadasha\b/gi, 'महादशा'],
  [/\bAntardasha\b/gi, 'अंतर्दशा'],
  [/\bNakshatra\b/gi, 'नक्षत्र'],
  [/\bAscendant\b/gi, 'लग्न'],
  [/\bdusthana\b/gi, 'दुःस्थान'],
  [/\bretrograde\b/gi, 'वक्री'],
  [/\bexalted\b/gi, 'उच्च'],
  [/\bdebilitated\b/gi, 'नीच'],
  [/\bmarriage\b/gi, 'विवाह'],
  [/\bcareer\b/gi, 'करियर'],
  [/\bbusiness\b/gi, 'व्यापार'],
  [/\bhealth\b/gi, 'स्वास्थ्य'],
  [/\bwealth\b/gi, 'धन'],
  [/\bincome\b/gi, 'आय'],
  [/\bfamily\b/gi, 'परिवार'],
  [/\bremedies\b/gi, 'उपाय'],
  [/\bremedy\b/gi, 'उपाय'],
  [/\bMantra\b/gi, 'मंत्र'],
  [/\bDaan\b/gi, 'दान'],
  [/\bPractice\b/gi, 'अभ्यास'],
  [/\bhouses\b/gi, 'भाव'],
  [/\bhouse\b/gi, 'भाव'],
  [/\bsign\b/gi, 'राशि'],
  [/\blord\b/gi, 'स्वामी'],
  [/\bPada\b/gi, 'पद'],
];

/**
 * Determine target language ('bn' | 'hi' | 'en') from meta, system prompt, or last user message.
 */
export function detectTargetLang(messages = [], meta = {}) {
  const explicit = String(meta?.targetLang || '').trim().toLowerCase();
  if (explicit === 'bn' || explicit === 'hi' || explicit === 'en') return explicit;

  const list = Array.isArray(messages) ? messages : [];
  const sysText = list
    .filter((m) => m && m.role === 'system')
    .map((m) => String(m.content || ''))
    .join('\n');

  if (/(?:only in|strictly in|respond in|write in|answer in|language\s*:)\s*(?:pure\s+|natural\s+|clean\s+)?bengali|বাংলায় উত্তর|বাংলা ভাষায়/i.test(sysText)) {
    return 'bn';
  }
  if (/(?:only in|strictly in|respond in|write in|answer in|language\s*:)\s*(?:pure\s+|natural\s+|clean\s+)?hindi|हिन्दी में उत्तर|हिंदी में|हिन्दी भाषा/i.test(sysText)) {
    return 'hi';
  }
  if (/(?:only in|strictly in|respond in|write in|answer in|language\s*:)\s*english/i.test(sysText)) {
    return 'en';
  }

  const lastUser = [...list].reverse().find((m) => m && m.role === 'user');
  const uText = String(lastUser?.content || '');
  const bnCount = (uText.match(BN_RANGE) || []).length;
  const hiCount = (uText.match(HI_RANGE) || []).length;
  const enCount = (uText.match(LATIN_RANGE) || []).length;

  if (bnCount >= 4 && bnCount >= hiCount && bnCount >= enCount * 0.25) return 'bn';
  if (hiCount >= 4 && hiCount > bnCount && hiCount >= enCount * 0.25) return 'hi';

  const sBn = (sysText.match(BN_RANGE) || []).length;
  const sHi = (sysText.match(HI_RANGE) || []).length;
  if (sBn >= 15 && sBn > sHi) return 'bn';
  if (sHi >= 15 && sHi > sBn) return 'hi';

  return 'en';
}

/**
 * Append a compact strict single-script instruction to the system prompt for 'bn' or 'hi' calls.
 */
export function injectStrictScriptDirective(messages = [], targetLang = 'en') {
  const directive = STRICT_DIRECTIVES[targetLang];
  if (!directive || !Array.isArray(messages) || messages.length === 0) return messages;

  const cloned = messages.map((m) => ({ ...m }));
  const sysIdx = cloned.findIndex((m) => m && m.role === 'system');
  if (sysIdx >= 0) {
    const cur = String(cloned[sysIdx].content || '');
    if (!cur.includes('[LANG:bn]') && !cur.includes('[LANG:hi]')) {
      cloned[sysIdx].content = `${cur}${directive}`;
    }
    return cloned;
  }
  return [{ role: 'system', content: directive.trim() }, ...cloned];
}

/**
 * Apply zero-token local dictionary replacements while preserving URLs and inline code.
 */
export function applyLocalGlossary(text, targetLang = 'en') {
  const rules = targetLang === 'bn' ? LOCAL_GLOSSARY_BN : targetLang === 'hi' ? LOCAL_GLOSSARY_HI : null;
  if (!rules || !text) return text;

  const saved = [];
  const mask = (t) =>
    t
      .replace(/```[\s\S]*?```/g, (m) => `\u0000LG${saved.push(m) - 1}\u0000`)
      .replace(/`[^`\n]+`/g, (m) => `\u0000LG${saved.push(m) - 1}\u0000`)
      .replace(/https?:\/\/[^\s)]+/g, (m) => `\u0000LG${saved.push(m) - 1}\u0000`);
  const unmask = (t) => t.replace(/\u0000LG(\d+)\u0000/g, (_, i) => saved[Number(i)] || '');

  let s = mask(String(text));
  for (const [re, rep] of rules) {
    s = s.replace(re, rep);
  }
  return unmask(s);
}

/**
 * Strip <think>/reasoning tags, leaked English chain-of-thought preambles, stray foreign scripts,
 * and apply zero-token local glossary fixes.
 */
export function stripThinkingAndLeakage(raw, targetLang = 'en') {
  let s = String(raw || '').replace(/\r\n?/g, '\n');
  if (!s) return s;

  s = s.replace(/<(think|thinking|reasoning|thought)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<(think|thinking|reasoning|thought)\b[^>]*>[\s\S]*$/gi, '');

  if (targetLang === 'bn' || targetLang === 'hi') {
    const targetRe = targetLang === 'bn' ? BN_RANGE : HI_RANGE;

    let lastAfterMarker = null;
    for (const re of DRAFT_MARKERS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(s)) !== null) {
        const tail = s.slice(m.index + m[0].length).trim();
        const tCount = (tail.match(targetRe) || []).length;
        if (tCount >= 40) lastAfterMarker = tail;
      }
    }
    if (lastAfterMarker) s = lastAfterMarker;

    const keptParas = [];
    for (const para of s.split(/\n{2,}/)) {
      const pt = para.trim();
      if (!pt) continue;
      const tChars = (pt.match(targetRe) || []).length;
      const enChars = (pt.match(LATIN_RANGE) || []).length;
      if (REASONING_CUE_RE.test(pt) && enChars > tChars * 0.4) continue;
      if (enChars >= 45 && tChars < 8 && !/^\|/.test(pt) && !/^https?:\/\//.test(pt)) continue;
      keptParas.push(para);
    }
    s = keptParas.join('\n\n');

    const saved = [];
    const mask = (text) =>
      text
        .replace(/`[^`\n]+`/g, (m) => `\u0000SG${saved.push(m) - 1}\u0000`)
        .replace(/https?:\/\/[^\s)]+/g, (m) => `\u0000SG${saved.push(m) - 1}\u0000`);
    const unmask = (text) => text.replace(/\u0000SG(\d+)\u0000/g, (_, i) => saved[Number(i)] || '');

    s = mask(s);
    s = s.replace(targetLang === 'bn' ? STRAY_FOR_BN : STRAY_FOR_HI, '');
    s = unmask(s);

    // Zero-token local dictionary pass reduces rewrite triggers dramatically
    s = applyLocalGlossary(s, targetLang);
  }

  return s.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Evaluate how strictly a text matches the target language script.
 */
export function evaluateScriptPurity(text, targetLang = 'en', minRatio = 0.88) {
  const s = String(text || '');
  if (targetLang !== 'bn' && targetLang !== 'hi') {
    return { ok: true, ratio: 1, targetCount: s.length, foreignCount: 0, hasReasoningLeak: false };
  }

  const prose = s
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/https?:\/\/[^\s)]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  const targetRe = targetLang === 'bn' ? BN_RANGE : HI_RANGE;
  const otherIndicRe = targetLang === 'bn' ? HI_RANGE : BN_RANGE;

  const targetCount = (prose.match(targetRe) || []).length;
  const latinCount = (prose.match(LATIN_RANGE) || []).length;
  const otherIndicCount = (prose.match(otherIndicRe) || []).length;
  const strayCount = (prose.match(/[\u0400-\u04FF\u0B80-\u0BFF\u10A0-\u10FF\u0600-\u06FF\u4E00-\u9FFF]/g) || []).length;

  const foreignCount = latinCount + otherIndicCount + strayCount;
  const totalLetters = targetCount + foreignCount;
  const ratio = totalLetters > 0 ? targetCount / totalLetters : 1;
  const hasReasoningLeak = REASONING_CUE_RE.test(prose);

  const ok = !hasReasoningLeak && (totalLetters < 20 ? foreignCount <= 2 : ratio >= minRatio);

  return {
    ok,
    ratio: Number(ratio.toFixed(3)),
    targetCount,
    foreignCount,
    hasReasoningLeak,
  };
}

/**
 * Extract only the paragraphs that fail script purity so the LLM rewrites a fraction of the text.
 */
export function extractImpureParagraphs(text, targetLang, minRatio = 0.88) {
  const paragraphs = String(text || '').split(/\n{2,}/);
  const impure = [];
  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    if (!p.trim()) continue;
    const chk = evaluateScriptPurity(p, targetLang, minRatio);
    if (!chk.ok && chk.foreignCount >= 4) {
      impure.push({ index: i, text: p, check: chk });
    }
  }
  return { paragraphs, impure };
}

/**
 * Build compact rewrite messages for ONLY the impure paragraphs using <<<P_idx>>> markers.
 */
export function buildSelectiveRewriteMessages(impureItems, targetLang) {
  const packed = impureItems
    .map((item) => `<<<P_${item.index}>>>\n${item.text}`)
    .join('\n\n');

  if (targetLang === 'hi') {
    return [
      {
        role: 'system',
        content:
          'प्रत्येक <<<P_n>>> खंड का अर्थ, संख्याएँ, Markdown और ज्योतिष तथ्य सुरक्षित रखते हुए केवल शुद्ध देवनागरी हिन्दी में पुनः लिखें। <<<P_n>>> टैग वैसे ही रखें।',
      },
      { role: 'user', content: packed },
    ];
  }
  return [
    {
      role: 'system',
      content:
        'প্রতিটি <<<P_n>>> অংশের অর্থ, সংখ্যা, Markdown ও জ্যোতিষ তথ্য অপরিবর্তিত রেখে কেবল বিশুদ্ধ বাংলা লিপিতে পুনর্লিখন করুন। <<<P_n>>> ট্যাগ হুবহু রাখুন।',
    },
    { role: 'user', content: packed },
  ];
}

/**
 * Parse rewritten <<<P_n>>> blocks and merge them back into original paragraphs where purity improves.
 */
export function mergeRewrittenParagraphs(originalParagraphs, impureItems, rewrittenRaw, targetLang, minRatio = 0.88) {
  const out = [...originalParagraphs];
  const raw = stripThinkingAndLeakage(rewrittenRaw, targetLang);
  const markerRe = /<<<P_(\d+)>>>\s*([\s\S]*?)(?=<<<P_\d+>>>|$)/g;
  const parsed = new Map();
  let m;
  while ((m = markerRe.exec(raw)) !== null) {
    parsed.set(Number(m[1]), m[2].trim());
  }

  let replaced = 0;
  for (const item of impureItems) {
    const candidate = parsed.size > 0
      ? parsed.get(item.index)
      : (impureItems.length === 1 ? raw.trim() : null);
    if (!candidate) continue;
    const candClean = applyLocalGlossary(candidate, targetLang);
    const candCheck = evaluateScriptPurity(candClean, targetLang, minRatio);
    if (
      candClean.length >= Math.min(12, item.text.length * 0.35) &&
      (candCheck.ratio > item.check.ratio || (candCheck.ok && !item.check.ok))
    ) {
      out[item.index] = candClean;
      replaced++;
    }
  }
  return { text: out.join('\n\n'), replaced };
}
