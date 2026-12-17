// Singleton background job store for PDF Book generation.
// Persists live progress, thinking trace, pause/resume/stop flags, and completed
// book output across Admin tab switches and component unmount/remount cycles.

const INITIAL_STATE = {
  status: 'idle', // 'idle' | 'running' | 'paused' | 'stopped' | 'completed' | 'error'
  progressText: '',
  progressPct: 0,
  streamText: '',
  cacheStats: { hits: 0, generated: 0, savedTokens: 0 },
  thinkingSteps: [],
  thinkingStart: null,
  notice: '',
  generatedBook: null,
  bookTitle: '',
  nativeName: '',
};

let state = { ...INITIAL_STATE };
const listeners = new Set();

let cancelFlag = false;
let pauseFlag = false;
let abortController = null;
let pauseResolvers = [];

function emit() {
  const snapshot = { ...state };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function getPdfJobState() {
  return { ...state };
}

export function subscribePdfJob(listener) {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function updatePdfJob(patch) {
  state = { ...state, ...patch };
  emit();
}

export function startPdfJobSession(meta = {}) {
  cancelFlag = false;
  pauseFlag = false;
  pauseResolvers = [];
  abortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
  state = {
    ...INITIAL_STATE,
    status: 'running',
    thinkingStart: Date.now(),
    bookTitle: meta.bookTitle || '',
    nativeName: meta.nativeName || '',
  };
  emit();
  return abortController?.signal || null;
}

export function getPdfJobSignal() {
  return abortController?.signal || null;
}

export function isPdfJobCancelled() {
  return cancelFlag;
}

export function isPdfJobPaused() {
  return pauseFlag;
}

export function pausePdfJob() {
  if (state.status !== 'running') return;
  pauseFlag = true;
  state = {
    ...state,
    status: 'paused',
    notice: '⏸ প্রসেসটি পজ করা হয়েছে — এই মুহূর্তে কোনো টোকেন খরচ হচ্ছে না। যেকোনো সময় "চালু করুন (Resume)" চাপুন।',
  };
  emit();
}

export function resumePdfJob() {
  if (state.status !== 'paused' && !pauseFlag) return;
  pauseFlag = false;
  state = {
    ...state,
    status: 'running',
    notice: '▶ প্রসেসটি আবার চালু হয়েছে…',
  };
  const resolvers = pauseResolvers;
  pauseResolvers = [];
  resolvers.forEach((r) => r());
  emit();
}

export function stopPdfJob(customNotice) {
  cancelFlag = true;
  pauseFlag = false;
  try {
    abortController?.abort();
  } catch {
    // ignore abort errors
  }
  const resolvers = pauseResolvers;
  pauseResolvers = [];
  resolvers.forEach((r) => r());

  state = {
    ...state,
    status: 'stopped',
    progressText: '',
    progressPct: 0,
    thinkingSteps: (state.thinkingSteps || []).map((s) =>
      s.status === 'active'
        ? { ...s, status: 'error', detail: 'ব্যবহারকারী কর্তৃক প্রসেসটি থামানো হয়েছে' }
        : s
    ),
    notice:
      customNotice ||
      '⏹ PDF বুক তৈরির প্রসেস থামানো হয়েছে। সম্পন্ন পর্বগুলো ক্যাশে সেভ আছে—সেটিংস বদলে আবার জেনারেট করতে পারেন।',
  };
  emit();
}

export function finishPdfJob(generatedBook, noticeText) {
  cancelFlag = false;
  pauseFlag = false;
  abortController = null;
  state = {
    ...state,
    status: 'completed',
    progressText: '',
    progressPct: 100,
    generatedBook: generatedBook || state.generatedBook,
    notice: noticeText || state.notice,
  };
  emit();
}

export function clearGeneratedPdfBook() {
  state = {
    ...state,
    generatedBook: null,
    status: state.status === 'completed' ? 'idle' : state.status,
  };
  emit();
}

/**
 * Awaits while the job is paused; returns `false` if cancelled, `true` to continue.
 */
export async function waitIfPdfJobPausedOrStopped() {
  if (cancelFlag) return false;
  if (!pauseFlag) return true;
  await new Promise((resolve) => {
    pauseResolvers.push(resolve);
  });
  return !cancelFlag;
}
