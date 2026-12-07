export function parseVideoEmbed(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) return null;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();

    // YouTube: watch?v=..., youtu.be/..., /shorts/..., /live/..., /embed/...
    let ytId = '';
    if (host === 'youtu.be') {
      ytId = u.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') {
        ytId = u.searchParams.get('v') || '';
      } else {
        const parts = u.pathname.split('/').filter(Boolean);
        if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
          ytId = parts[1] || '';
        }
      }
    }
    if (ytId) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(ytId)}`,
        originalUrl: url,
      };
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      const vId = parts.find((p) => /^\d+$/.test(p));
      if (vId) {
        return {
          provider: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${vId}`,
          originalUrl: url,
        };
      }
    }

    // Direct video file URL (.mp4, .webm, .ogg)
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u.pathname)) {
      return {
        provider: 'video',
        embedUrl: url,
        originalUrl: url,
      };
    }

    // Other third-party link (e.g. Google Drive /embed or /preview, Loom, etc.)
    if (/\/(embed|preview)\b/i.test(u.pathname)) {
      return {
        provider: 'iframe',
        embedUrl: url,
        originalUrl: url,
      };
    }

    return {
      provider: 'external',
      embedUrl: '',
      originalUrl: url,
    };
  } catch {
    return null;
  }
}
