/**
 * Pemapar Galeri Video Dinamik & Gerbang Kata Laluan Panel Video (Supabase Cloud)
 * Laman Utama: https://amirtechrog.my/#galeri
 */
import {
  VIDEO_ADMIN_PASS_SESSION_KEY,
  VIDEO_ADMIN_SESSION_KEY,
  VIDEO_PREVIEW_STORAGE_KEY,
  callVideoApi,
  escapeHtml,
  getVideoMimeType,
  loadLiveVideosConfig,
  parseVideoUrl,
  verifyAdminPassword,
} from './video-cms.js?v=2';

function buildVideoCardHtml(video, displayIndex) {
  const num = String(displayIndex + 1).padStart(2, '0');
  const safeBadge = escapeHtml(video.badge || 'VIDEO KERJA');
  const safeTitle = escapeHtml(video.title || 'Video Kerja Bengkel');
  const safeDesc = escapeHtml(video.description || '');
  const parsed = parseVideoUrl(video.url);

  let mediaHtml = '';

  if (parsed.valid && parsed.sourceType === 'mp4') {
    const srcAttr = escapeHtml(parsed.normalizedUrl);
    const mime = getVideoMimeType(parsed.normalizedUrl);
    mediaHtml = `<video controls preload="metadata" playsinline><source src="${srcAttr}#t=0.6" type="${mime}">Pelayar anda tidak menyokong video.</video>`;
  } else if (parsed.valid && parsed.embedUrl) {
    const isTikTok = parsed.sourceType === 'tiktok';
    const wrapClass = isTikTok ? 'video-embed-wrap is-tiktok' : 'video-embed-wrap';
    mediaHtml = `<div class="${wrapClass}"><iframe class="video-embed-frame" src="${escapeHtml(parsed.embedUrl)}" title="${safeTitle}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  } else {
    const label = escapeHtml(parsed.label || 'Pautan Video');
    const href = escapeHtml(parsed.normalizedUrl || '#galeri');
    mediaHtml = `
      <div class="video-link-card">
        <span class="video-link-badge">${label}</span>
        <div class="video-link-icon" aria-hidden="true">▶</div>
        <p>Tonton rakaman penuh terus di platform asal.</p>
        <a class="btn gold" href="${href}" target="_blank" rel="noopener noreferrer">Tonton Video ↗</a>
      </div>`;
  }

  return `<article class="video-card is-in">${mediaHtml}<div class="video-copy"><span>${num} · ${safeBadge}</span><h3>${safeTitle}</h3><p>${safeDesc}</p></div></article>`;
}

function renderPreviewBanner(show) {
  const galeriSection = document.getElementById('galeri');
  if (!galeriSection) return;
  const existing = document.getElementById('videoPreviewBanner');

  if (!show) {
    if (existing) existing.remove();
    return;
  }
  if (existing) return;

  const banner = document.createElement('div');
  banner.id = 'videoPreviewBanner';
  banner.className = 'video-preview-banner';
  banner.innerHTML = `
    <span><strong>Mod Pratonton Owner aktif</strong> — perubahan ini hanya kelihatan di peranti anda sebelum diterbitkan.</span>
    <div class="video-preview-actions">
      <a href="./admin-video.html">Kembali ke Panel Video</a>
      <button type="button" id="exitVideoPreviewBtn">Tutup Pratonton</button>
    </div>`;

  const grid = document.getElementById('videoGrid') || galeriSection.querySelector('.video-grid');
  if (grid && grid.parentNode) {
    grid.parentNode.insertBefore(banner, grid);
  } else {
    galeriSection.prepend(banner);
  }

  const exitBtn = document.getElementById('exitVideoPreviewBtn');
  if (exitBtn) {
    exitBtn.addEventListener('click', async () => {
      try {
        localStorage.removeItem(VIDEO_PREVIEW_STORAGE_KEY);
      } catch {
        // ignore
      }
      await renderVideoGallery();
    });
  }
}

export async function renderVideoGallery() {
  const grid = document.getElementById('videoGrid') || document.querySelector('#galeri .video-grid');
  if (!grid) return;

  const { config, hasLocalPreview } = await loadLiveVideosConfig({ preferPreview: true });
  renderPreviewBanner(hasLocalPreview);

  // Kekalkan kad Animasi Sinematik 4K Three.js di bahagian paling atas
  const oldCards = grid.querySelectorAll('.video-card:not(.featured-video-card)');
  oldCards.forEach((el) => el.remove());

  const activeVideos = config.videos.filter((v) => v && v.active !== false);
  if (!activeVideos.length) {
    const empty = document.createElement('article');
    empty.className = 'video-card is-in video-empty-card';
    empty.innerHTML = `<div class="video-copy"><span>GALERI VIDEO</span><h3>Tiada video aktif buat masa ini</h3><p>Tambah rakaman kerja baharu melalui butang <strong>Update video kerja</strong>.</p></div>`;
    grid.appendChild(empty);
    return;
  }

  const html = activeVideos.map((v, idx) => buildVideoCardHtml(v, idx)).join('\n');
  grid.insertAdjacentHTML('beforeend', html);
}

function setupVideoGate() {
  const openBtn = document.getElementById('openProtectedVideoFolder');
  const backdrop = document.getElementById('videoGateBackdrop');
  const form = document.getElementById('videoGateForm');
  const input = document.getElementById('videoGatePassword');
  const message = document.getElementById('videoGateMessage');
  const cancel = document.getElementById('videoGateCancel');
  if (!openBtn || !backdrop || !form || !input || !message || !cancel) return;

  if (form.dataset.cmsBound === '1') return;
  form.dataset.cmsBound = '1';

  const showGate = () => {
    backdrop.hidden = false;
    backdrop.classList.add('is-open');
    input.value = '';
    message.textContent = '';
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => input.focus(), 50);
  };

  const closeGate = () => {
    backdrop.classList.remove('is-open');
    backdrop.hidden = true;
    document.body.style.overflow = '';
    openBtn.focus();
  };

  openBtn.addEventListener('click', showGate);
  cancel.addEventListener('click', closeGate);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeGate();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) closeGate();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entered = input.value.trim();
    if (!entered) return;

    message.textContent = 'Mengesahkan kata laluan...';
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await callVideoApi({ action: 'login', password: entered });
      if (res.ok) {
        try {
          sessionStorage.setItem(VIDEO_ADMIN_SESSION_KEY, '1');
          sessionStorage.setItem(VIDEO_ADMIN_PASS_SESSION_KEY, entered);
        } catch {
          // ignore
        }
        window.location.href = './admin-video.html';
        return;
      }
      message.textContent = res.data?.error || 'Kata laluan tidak betul. Cuba semula.';
      input.value = '';
      input.focus();
    } catch {
      // Fallback jika sambungan internet putus sementara
      if (verifyAdminPassword(entered, 'amir5037')) {
        try {
          sessionStorage.setItem(VIDEO_ADMIN_SESSION_KEY, '1');
          sessionStorage.setItem(VIDEO_ADMIN_PASS_SESSION_KEY, entered);
        } catch {
          // ignore
        }
        window.location.href = './admin-video.html';
      } else {
        message.textContent = 'Kata laluan tidak betul atau sambungan internet lemah.';
        input.value = '';
        input.focus();
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

async function init() {
  setupVideoGate();
  await renderVideoGallery();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
