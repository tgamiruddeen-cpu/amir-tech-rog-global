/**
 * Modul logik teras CMS Video Kerja — AMIR TECH ROG GLOBAL
 * Disambungkan terus ke Supabase Cloud (`video-manager` Edge Function + Storage 50 MB).
 * ES Module tulen (sifar kebergantungan), selamat untuk browser & Node.js.
 */

export const VIDEO_API_URL = 'https://gubkcbnjknvhtntkyrqd.supabase.co/functions/v1/video-manager';
export const VIDEO_PREVIEW_STORAGE_KEY = 'amirtech_videos_preview_v1';
export const VIDEO_ADMIN_SESSION_KEY = 'amirtech_video_admin_unlocked_v1';
export const VIDEO_ADMIN_PASS_SESSION_KEY = 'amirtech_video_admin_pass_v1';
export const MAX_CLOUD_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB Supabase Storage CDN

export const DEFAULT_VIDEOS_CONFIG = {
  version: 2,
  updatedAt: '2026-12-30',
  adminPassword: 'amir5037',
  videos: [
    {
      id: 'vid-01',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Pemeriksaan awal',
      description: 'Pemeriksaan awal / paparan',
      sourceType: 'mp4',
      url: './assets/454840.mp4',
      storagePath: null,
    },
    {
      id: 'vid-02',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Pemeriksaan ruang enjin',
      description: 'Rakaman pemeriksaan ruang enjin',
      sourceType: 'mp4',
      url: './assets/454677.mp4',
      storagePath: null,
    },
    {
      id: 'vid-03',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Peralatan bengkel',
      description: 'Rakaman peralatan dan kerja bengkel',
      sourceType: 'mp4',
      url: './assets/454818.mp4',
      storagePath: null,
    },
    {
      id: 'vid-04',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Pemeriksaan komponen',
      description: 'Komponen berkaitan sistem aircond',
      sourceType: 'mp4',
      url: './assets/454529.mp4',
      storagePath: null,
    },
    {
      id: 'vid-05',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Pemeriksaan kabin',
      description: 'Kerja di bahagian kabin kenderaan',
      sourceType: 'mp4',
      url: './assets/454520.mp4',
      storagePath: null,
    },
    {
      id: 'vid-06',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Bacaan tekanan HP / LP',
      description: 'Bacaan tolok tekanan HP dan LP',
      sourceType: 'mp4',
      url: './assets/446822.mp4',
      storagePath: null,
    },
    {
      id: 'vid-07',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Kerja pemeriksaan kabin',
      description: 'Rakaman kerja di dalam kenderaan',
      sourceType: 'mp4',
      url: './assets/446814.mp4',
      storagePath: null,
    },
    {
      id: 'vid-08',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Semakan bacaan diagnostik',
      description: 'Paparan bacaan alat diagnostik',
      sourceType: 'mp4',
      url: './assets/446808.mp4',
      storagePath: null,
    },
    {
      id: 'vid-09',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Proses servis aircond',
      description: 'Proses kerja menggunakan peralatan bengkel',
      sourceType: 'mp4',
      url: './assets/440312.mp4',
      storagePath: null,
    },
    {
      id: 'vid-10',
      active: true,
      badge: 'VIDEO KERJA',
      title: 'Semakan bacaan akhir',
      description: 'Peralatan dan semakan bacaan',
      sourceType: 'mp4',
      url: './assets/440339.mp4',
      storagePath: null,
    },
  ],
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function isSafeVideoUrl(rawUrl) {
  const raw = String(rawUrl ?? '').trim();
  if (!raw) return false;
  if (/[\u0000-\u001F\u007F]/.test(raw)) return false;
  if (/^(javascript|vbscript|data):/i.test(raw)) return false;
  if (/^(\.\/|\.\.\/|assets\/|\/assets\/)/i.test(raw)) return true;
  if (/^https?:\/\//i.test(raw)) return true;
  return false;
}

export function parseVideoUrl(rawUrl) {
  const normalizedUrl = String(rawUrl ?? '').trim();
  if (!isSafeVideoUrl(normalizedUrl)) {
    return {
      valid: false,
      sourceType: 'invalid',
      normalizedUrl: '',
      embedUrl: '',
      videoId: '',
      isShortLink: false,
      label: 'URL tidak sah',
    };
  }

  // Laluan relatif tempatan (cth: ./assets/454840.mp4)
  if (/^(\.\/|\.\.\/|assets\/|\/assets\/)/i.test(normalizedUrl)) {
    return {
      valid: true,
      sourceType: 'mp4',
      normalizedUrl: normalizedUrl.startsWith('assets/') ? `./${normalizedUrl}` : normalizedUrl,
      embedUrl: '',
      videoId: '',
      isShortLink: false,
      label: 'Video MP4',
    };
  }

  let parsed = null;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    return {
      valid: false,
      sourceType: 'invalid',
      normalizedUrl: '',
      embedUrl: '',
      videoId: '',
      isShortLink: false,
      label: 'URL tidak sah',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname;

  // YouTube / YouTube Shorts
  if (host === 'youtu.be') {
    const id = path.replace(/^\/+/, '').split('/')[0];
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return {
        valid: true,
        sourceType: 'youtube',
        normalizedUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        videoId: id,
        isShortLink: false,
        label: 'YouTube',
      };
    }
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    let id = '';
    if (path === '/watch') {
      id = parsed.searchParams.get('v') || '';
    } else {
      const m = path.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
      if (m) id = m[1];
    }
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
      return {
        valid: true,
        sourceType: 'youtube',
        normalizedUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        videoId: id,
        isShortLink: false,
        label: path.startsWith('/shorts/') ? 'YouTube Shorts' : 'YouTube',
      };
    }
  }

  // TikTok
  if (host === 'tiktok.com' || host === 'm.tiktok.com') {
    const m = path.match(/\/(?:video|embed\/v2)\/(\d+)/);
    if (m) {
      const id = m[1];
      return {
        valid: true,
        sourceType: 'tiktok',
        normalizedUrl,
        embedUrl: `https://www.tiktok.com/embed/v2/${id}`,
        videoId: id,
        isShortLink: false,
        label: 'TikTok',
      };
    }
    return {
      valid: true,
      sourceType: 'tiktok',
      normalizedUrl,
      embedUrl: '',
      videoId: '',
      isShortLink: true,
      label: 'Pautan TikTok',
    };
  }

  if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com') {
    return {
      valid: true,
      sourceType: 'tiktok',
      normalizedUrl,
      embedUrl: '',
      videoId: '',
      isShortLink: true,
      label: 'Pautan TikTok',
    };
  }

  // Google Drive
  if (host === 'drive.google.com') {
    let id = '';
    const m = path.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
    if (m) {
      id = m[1];
    } else if (path === '/open' || path === '/uc') {
      id = parsed.searchParams.get('id') || '';
    }
    if (id && /^[A-Za-z0-9_-]+$/.test(id)) {
      return {
        valid: true,
        sourceType: 'gdrive',
        normalizedUrl,
        embedUrl: `https://drive.google.com/file/d/${id}/preview`,
        videoId: id,
        isShortLink: false,
        label: 'Google Drive',
      };
    }
  }

  // Fail video terus (.mp4 / .webm / .mov / .m4v)
  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(path)) {
    return {
      valid: true,
      sourceType: 'mp4',
      normalizedUrl,
      embedUrl: '',
      videoId: '',
      isShortLink: false,
      label: 'Video MP4',
    };
  }

  return {
    valid: true,
    sourceType: 'link',
    normalizedUrl,
    embedUrl: '',
    videoId: '',
    isShortLink: false,
    label: 'Pautan Video',
  };
}

export function normalizeVideoRow(row, idx = 0) {
  if (!row || typeof row !== 'object') return null;
  const parsed = parseVideoUrl(row.url);
  if (!parsed.valid) return null;
  return {
    id: String(row.id || `vid-${Date.now()}-${idx + 1}`).trim(),
    active: row.active !== false,
    badge: String(row.badge || 'VIDEO KERJA').trim().slice(0, 40) || 'VIDEO KERJA',
    title: String(row.title || 'Video Kerja Bengkel').trim().slice(0, 100) || 'Video Kerja Bengkel',
    description: String(row.description || '').trim().slice(0, 260),
    sourceType: String(row.sourceType || row.source_type || parsed.sourceType),
    url: parsed.normalizedUrl,
    storagePath: row.storagePath || row.storage_path || null,
  };
}

export function verifyAdminPassword(input, expectedPassword = 'amir5037') {
  const entered = String(input ?? '').trim();
  const expected = String(expectedPassword ?? 'amir5037').trim() || 'amir5037';
  if (!entered) return false;
  if (expected.toLowerCase() === 'amir5037') {
    return entered.toLowerCase() === 'amir5037';
  }
  return entered === expected;
}

export function getMalaysiaDateIso(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const pick = (t) => parts.find((p) => p.type === t)?.value || '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function sanitizeVideoFilename(originalName, now = new Date()) {
  const raw = String(originalName ?? 'video.mp4').trim();
  const extMatch = raw.match(/\.(mp4|webm|mov|m4v)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';

  const baseName = raw.replace(/\.[A-Za-z0-9]+$/, '');
  const slug =
    baseName
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'klip';

  const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;

  return `assets/video-kerja-${stamp}-${slug}.${ext}`;
}

export function isManagedUploadedAsset(url) {
  const raw = String(url ?? '').trim();
  const cleaned = raw.replace(/^\.\//, '').replace(/^\/+/, '');
  if (cleaned.includes('..')) return false;
  return /^(assets\/)?video-kerja-[a-z0-9._-]+\.(mp4|webm|mov|m4v)$/i.test(cleaned);
}

export function getVideoMimeType(url) {
  const clean = String(url ?? '').split(/[?#]/)[0].toLowerCase();
  if (clean.endsWith('.webm')) return 'video/webm';
  return 'video/mp4';
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function mergeVideosConfig(base, override) {
  const b = base && typeof base === 'object' ? base : DEFAULT_VIDEOS_CONFIG;
  const o = override && typeof override === 'object' ? override : {};

  const rawList = Array.isArray(o.videos) ? o.videos : Array.isArray(b.videos) ? b.videos : [];
  const videos = rawList
    .map((item, idx) => normalizeVideoRow(item, idx))
    .filter(Boolean);

  const version = Number.isFinite(Number(o.version))
    ? Math.max(1, Math.floor(Number(o.version)))
    : Number(b.version) || 1;
  const updatedAt = String(o.updatedAt || b.updatedAt || getMalaysiaDateIso()).trim();
  const adminPassword =
    typeof o.adminPassword === 'string' && o.adminPassword.trim().length > 0
      ? o.adminPassword.trim()
      : String(b.adminPassword || 'amir5037').trim();

  return {
    version,
    updatedAt,
    adminPassword,
    videos,
  };
}

export async function callVideoApi(payload) {
  const res = await fetch(VIDEO_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok && data?.ok !== false, status: res.status, data };
}

export async function loadLiveVideosConfig({ preferPreview = true } = {}) {
  if (preferPreview && typeof localStorage !== 'undefined') {
    try {
      const savedRaw = localStorage.getItem(VIDEO_PREVIEW_STORAGE_KEY);
      if (savedRaw) {
        const parsedPreview = JSON.parse(savedRaw);
        if (parsedPreview && typeof parsedPreview === 'object' && Array.isArray(parsedPreview.videos)) {
          return {
            config: mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, parsedPreview),
            hasLocalPreview: true,
            source: 'preview',
          };
        }
      }
    } catch {
      // Abaikan ralat localStorage korup
    }
  }

  // 1) Sumber utama: Supabase Cloud (live serta-merta)
  try {
    const res = await fetch(`${VIDEO_API_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.videos)) {
        return {
          config: mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: json.videos }),
          hasLocalPreview: false,
          source: 'cloud',
        };
      }
    }
  } catch {
    // Fallback ke videos.json jika offline / pelayan sibuk
  }

  // 2) Sandaran: videos.json statik di GitHub Pages
  try {
    const res = await fetch(`./videos.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      return {
        config: mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, json),
        hasLocalPreview: false,
        source: 'json',
      };
    }
  } catch {
    // Fallback terakhir
  }

  return {
    config: mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, {}),
    hasLocalPreview: false,
    source: 'default',
  };
}
