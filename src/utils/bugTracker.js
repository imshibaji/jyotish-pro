import { APP_META } from '../config/appMeta';

const BUG_LOG_KEY = 'jyotish.bugLog.v1';
const MAX_LOGS = 15;

export function getCapturedBugs() {
  try {
    const list = JSON.parse(localStorage.getItem(BUG_LOG_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function clearCapturedBugs() {
  try {
    localStorage.removeItem(BUG_LOG_KEY);
    window.dispatchEvent(new Event('jyotish:bug-captured'));
  } catch {
    // ignore
  }
}

export function captureBug(source, errOrMsg, extra = {}) {
  const message =
    (errOrMsg && (errOrMsg.message || String(errOrMsg))) || 'Unknown error';
  const stack = (errOrMsg && errOrMsg.stack) || '';
  const entry = {
    id: `bug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ts: new Date().toISOString(),
    source: source || 'renderer',
    version: APP_META.version,
    message: String(message).slice(0, 500),
    stack: String(stack).slice(0, 2000),
    ...extra,
  };

  try {
    const existing = getCapturedBugs();
    const next = [entry, ...existing].slice(0, MAX_LOGS);
    localStorage.setItem(BUG_LOG_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('jyotish:bug-captured', { detail: entry }));
  } catch {
    // ignore
  }
  return entry;
}

let initialized = false;
export function initBugTracker() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('error', (event) => {
    captureBug('window.error', event.error || event.message, {
      file: event.filename,
      line: event.lineno,
      col: event.colno,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    captureBug('unhandledrejection', event.reason || 'Unhandled Promise Rejection');
  });

  if (window.desktop && window.desktop.onBugCaptured) {
    window.desktop.onBugCaptured((payload) => {
      if (payload) {
        captureBug(payload.source || 'main-process', payload.message || 'Main process error', {
          stack: payload.stack || '',
        });
      }
    });
  }
}

export function buildGithubIssueMarkdown({
  title,
  category,
  comment,
  includeDiagnostics,
  sysInfo,
  bugs,
}) {
  const lines = [
    `### Bug Report (${category || 'Bug'})`,
    '',
    `**Summary:** ${title || 'Issue reported from Jyotish Pro'}`,
    '',
    '### User Comment / Steps to Reproduce',
    comment && comment.trim() ? comment.trim() : '_No additional comment provided._',
    '',
  ];

  if (includeDiagnostics) {
    lines.push('### Environment & Diagnostics');
    lines.push(`- **App Version:** v${sysInfo?.version || APP_META.version}`);
    lines.push(`- **Platform / OS:** ${sysInfo?.platform || navigator.platform} (${sysInfo?.arch || 'unknown'})`);
    lines.push(`- **OS Release:** ${sysInfo?.osRelease || navigator.userAgent}`);
    lines.push(`- **Mode:** ${sysInfo?.isDesktop ? 'Electron Desktop' : 'Web Browser'}`);
    lines.push('');

    if (Array.isArray(bugs) && bugs.length > 0) {
      lines.push('### Recent Captured Errors');
      bugs.slice(0, 3).forEach((b, idx) => {
        lines.push(`${idx + 1}. **[${b.source}]** (${b.ts}): \`${b.message}\``);
        if (b.stack) {
          lines.push('```');
          lines.push(b.stack.slice(0, 600));
          lines.push('```');
        }
      });
    }
  }

  return lines.join('\n');
}
