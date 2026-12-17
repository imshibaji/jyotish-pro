import React from 'react';

function renderInline(text, keyPrefix = 'in') {
  if (!text) return null;
  // Tokenize: links [t](u), inline code `c`, bold **b**, italic *i*
  const tokens = [];
  const re = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m;
  let idx = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) tokens.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('[')) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) {
        tokens.push(
          <a
            key={`${keyPrefix}-${idx++}`}
            href={lm[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-saffron-600 underline hover:text-saffron-700 dark:text-saffron-400"
          >
            {lm[1]}
          </a>
        );
      } else {
        tokens.push(tok);
      }
    } else if (tok.startsWith('`')) {
      tokens.push(
        <code
          key={`${keyPrefix}-${idx++}`}
          className="rounded bg-stone-200/80 px-1.5 py-0.5 font-mono text-[12px] text-stone-900 dark:bg-slate-700 dark:text-slate-100"
        >
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith('**')) {
      tokens.push(
        <strong key={`${keyPrefix}-${idx++}`} className="font-bold text-stone-900 dark:text-white">
          {renderInline(tok.slice(2, -2), `${keyPrefix}-b-${idx}`)}
        </strong>
      );
    } else if (tok.startsWith('*')) {
      tokens.push(
        <em key={`${keyPrefix}-${idx++}`} className="italic">
          {renderInline(tok.slice(1, -1), `${keyPrefix}-i-${idx}`)}
        </em>
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) tokens.push(text.slice(last));
  return tokens;
}

export default function MarkdownView({ content, text }) {
  const source = content ?? text;
  if (!source) return null;
  const lines = String(source).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push(
        <div key={`code-${i}`} className="my-2 overflow-hidden rounded-xl border border-stone-200 dark:border-slate-700">
          {lang && (
            <div className="bg-stone-200/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-600 dark:bg-slate-800 dark:text-slate-300">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto bg-slate-950 p-3 font-mono text-xs text-emerald-300">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Markdown table
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:-]+\|/.test(lines[i + 1])) {
      const parseRow = (r) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(line);
      i += 2; // skip header & separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-700">
          <table className="min-w-full divide-y divide-stone-200 text-xs dark:divide-slate-700">
            <thead className="bg-stone-100 dark:bg-slate-800">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 text-left font-bold text-stone-800 dark:text-slate-100">
                    {renderInline(h, `th-${i}-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-3 py-1.5 text-stone-700 dark:text-slate-200">
                      {renderInline(cell, `td-${i}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const lvl = hm[1].length;
      const cls =
        lvl === 1
          ? 'mt-3 mb-1.5 text-lg font-extrabold text-stone-900 dark:text-white'
          : lvl === 2
          ? 'mt-3 mb-1 text-base font-bold text-stone-900 dark:text-white'
          : 'mt-2 mb-1 text-sm font-bold text-saffron-700 dark:text-saffron-400';
      blocks.push(
        <div key={`h-${i}`} className={cls}>
          {renderInline(hm[2], `h-${i}`)}
        </div>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push(<hr key={`hr-${i}`} className="my-3 border-stone-200 dark:border-slate-700" />);
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        qLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 border-l-4 border-saffron-500 bg-saffron-50/50 py-1.5 pl-3 pr-2 text-xs italic text-stone-700 dark:bg-saffron-950/20 dark:text-slate-300"
        >
          {qLines.map((ql, qi) => (
            <div key={qi}>{renderInline(ql, `bq-${i}-${qi}`)}</div>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, `ul-${i}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, `ol-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('> ') &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      pLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-1.5 text-sm leading-relaxed">
        {renderInline(pLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <div className="space-y-0.5">{blocks}</div>;
}
