/**
 * Galeri Video Kerja Gaya TikTok — AMIR TECH ROG GLOBAL
 * Grid menegak 9:16 + Penapis Tag + Pemain Skrin Penuh Leret Atas/Bawah (Swipe).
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

const WHATSAPP_NUMBER = '60133133519';

let allActiveVideos = [];
let selectedFilter = 'ALL';
let currentPlaylist = [];
let currentSlideIndex = 0;
let playerObserver = null;
let globalMuted = false;

function buildWhatsappUrl(videoTitle) {
  const text = `Assalamualaikum AMIR TECH ROG GLOBAL. Saya baru tonton video kerja "${videoTitle}" di website dan ingin bertanya tentang servis aircond kereta.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function getYoutubeThumbUrl(videoId) {
  if (!videoId) return '';
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

function buildReelCardHtml(video, indexInList) {
  const num = String(indexInList + 1).padStart(2, '0');
  const safeBadge = escapeHtml(video.badge || 'VIDEO KERJA');
  const safeTitle = escapeHtml(video.title || 'Video Kerja Bengkel');
  const safeDesc = escapeHtml(video.description || '');
  const parsed = parseVideoUrl(video.url);

  let mediaHtml = '';
  if (parsed.valid && parsed.sourceType === 'mp4') {
    const srcAttr = escapeHtml(parsed.normalizedUrl);
    const mime = getVideoMimeType(parsed.normalizedUrl);
    mediaHtml = `<video class="reel-thumb-video" preload="none" muted playsinline data-lazy-src="${srcAttr}#t=0.6" data-lazy-mime="${mime}"></video>`;
  } else if (parsed.valid && parsed.sourceType === 'youtube' && parsed.videoId) {
    const thumb = escapeHtml(getYoutubeThumbUrl(parsed.videoId));
    mediaHtml = `<img class="reel-thumb-img" src="${thumb}" alt="${safeTitle}" loading="lazy" decoding="async" /><span class="reel-platform-pill">YouTube</span>`;
  } else {
    const label = escapeHtml(parsed.label || 'Video');
    mediaHtml = `<div class="reel-thumb-fallback"><span class="reel-platform-pill">${label}</span><span class="reel-fallback-icon" aria-hidden="true">🎬</span></div>`;
  }

  return `
    <article class="video-card reel-card is-in" role="button" tabindex="0" data-reel-index="${indexInList}" aria-label="Tonton video ${safeTitle}">
      ${mediaHtml}
      <div class="reel-scrim" aria-hidden="true"></div>
      <div class="reel-top">
        <span class="reel-tag">#${safeBadge}</span>
        <span class="reel-num">${num}</span>
      </div>
      <span class="reel-play-pill" aria-hidden="true">▶</span>
      <div class="reel-bottom">
        <h3>${safeTitle}</h3>
        ${safeDesc ? `<p>${safeDesc}</p>` : ''}
      </div>
    </article>`;
}

function renderFilterBar(videos) {
  const galeri = document.getElementById('galeri');
  const grid = document.getElementById('videoGrid') || galeri?.querySelector('.video-grid');
  if (!galeri || !grid) return;

  const uniqueBadges = [...new Set(videos.map((v) => String(v.badge || 'VIDEO KERJA').trim()).filter(Boolean))];
  let bar = document.getElementById('videoFilterBar');

  if (uniqueBadges.length <= 1) {
    if (bar) bar.remove();
    selectedFilter = 'ALL';
    return;
  }

  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'videoFilterBar';
    bar.className = 'video-filter-bar';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', 'Tapis kategori video kerja');
    grid.parentNode.insertBefore(bar, grid);
  }

  const chips = [
    { key: 'ALL', label: `Semua (${videos.length})` },
    ...uniqueBadges.map((b) => ({
      key: b,
      label: `#${b} (${videos.filter((v) => String(v.badge || 'VIDEO KERJA').trim() === b).length})`,
    })),
  ];

  bar.innerHTML = chips
    .map(
      (c) =>
        `<button type="button" class="video-filter-chip ${selectedFilter === c.key ? 'is-active' : ''}" role="tab" aria-selected="${selectedFilter === c.key}" data-filter="${escapeHtml(c.key)}">${escapeHtml(c.label)}</button>`
    )
    .join('');

  bar.querySelectorAll('.video-filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedFilter = btn.dataset.filter || 'ALL';
      renderFilterBar(allActiveVideos);
      renderGridCards();
    });
  });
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
      <a href="./admin-video.html">Kembali ke Studio Video</a>
      <button type="button" id="exitVideoPreviewBtn">Tutup Pratonton</button>
    </div>`;

  const grid = document.getElementById('videoGrid') || galeriSection.querySelector('.video-grid');
  if (grid && grid.parentNode) {
    grid.parentNode.insertBefore(banner, grid);
  }

  document.getElementById('exitVideoPreviewBtn')?.addEventListener('click', async () => {
    try {
      localStorage.removeItem(VIDEO_PREVIEW_STORAGE_KEY);
    } catch {
      // ignore
    }
    await renderVideoGallery();
  });
}

function renderGridCards() {
  const grid = document.getElementById('videoGrid') || document.querySelector('#galeri .video-grid');
  if (!grid) return;

  grid.classList.add('reel-grid-mode');
  const oldCards = grid.querySelectorAll('.video-card:not(.featured-video-card)');
  oldCards.forEach((el) => el.remove());

  const filtered =
    selectedFilter === 'ALL'
      ? allActiveVideos
      : allActiveVideos.filter((v) => String(v.badge || 'VIDEO KERJA').trim() === selectedFilter);

  if (!filtered.length) {
    const empty = document.createElement('article');
    empty.className = 'video-card is-in video-empty-card';
    empty.innerHTML = `<div class="video-copy"><span>GALERI VIDEO</span><h3>Tiada video buat masa ini</h3><p>Tekan butang <strong>＋ Post Video</strong> untuk memuat naik rakaman kerja pertama anda.</p></div>`;
    grid.appendChild(empty);
    return;
  }

  grid.insertAdjacentHTML('beforeend', filtered.map((v, idx) => buildReelCardHtml(v, idx)).join('\n'));

  // Lazy-load metadata video hanya apabila kad masuk menghampiri skrin telefon
  const lazyVideos = grid.querySelectorAll('video[data-lazy-src]');
  const hydrateVideo = (vid) => {
    const src = vid.dataset.lazySrc;
    if (!src || vid.dataset.hydrated === '1') return;
    vid.dataset.hydrated = '1';
    const source = document.createElement('source');
    source.src = src;
    source.type = vid.dataset.lazyMime || 'video/mp4';
    vid.appendChild(source);
    vid.preload = 'metadata';
    vid.load();
  };
  if ('IntersectionObserver' in window) {
    const vIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            hydrateVideo(entry.target);
            vIo.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '140px 0px' }
    );
    lazyVideos.forEach((v) => vIo.observe(v));
  } else {
    lazyVideos.forEach(hydrateVideo);
  }

  grid.querySelectorAll('.reel-card').forEach((card) => {
    const open = () => {
      const idx = Number.parseInt(card.dataset.reelIndex, 10) || 0;
      openTikTokPlayer(filtered, idx);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
}

export async function renderVideoGallery() {
  const grid = document.getElementById('videoGrid') || document.querySelector('#galeri .video-grid');
  if (!grid) return;

  const { config, hasLocalPreview } = await loadLiveVideosConfig({ preferPreview: true });
  renderPreviewBanner(hasLocalPreview);

  allActiveVideos = config.videos.filter((v) => v && v.active !== false);
  renderFilterBar(allActiveVideos);
  renderGridCards();
}

/* =========================================================
   PEMAIN SKRIN PENUH LERET MENEGAK GAYA TIKTOK
   ========================================================= */
function ensurePlayerModal() {
  let modal = document.getElementById('tiktokPlayerModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'tiktokPlayerModal';
  modal.className = 'tt-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Pemain Video Gaya TikTok');
  modal.innerHTML = `
    <div class="tt-topbar">
      <span class="tt-counter" id="ttCounter">1 / 1</span>
      <button type="button" class="tt-close-btn" id="ttCloseBtn" aria-label="Tutup pemain">✕ Tutup</button>
    </div>
    <div class="tt-feed" id="ttFeed"></div>
    <div class="tt-toast" id="ttToast" aria-live="polite"></div>`;
  document.body.appendChild(modal);

  document.getElementById('ttCloseBtn').addEventListener('click', closeTikTokPlayer);
  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeTikTokPlayer();
    if (e.key === 'ArrowDown') scrollToSlide(currentSlideIndex + 1);
    if (e.key === 'ArrowUp') scrollToSlide(currentSlideIndex - 1);
  });

  return modal;
}

function showPlayerToast(msg) {
  const el = document.getElementById('ttToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-show');
  window.setTimeout(() => el.classList.remove('is-show'), 2000);
}

function scrollToSlide(idx) {
  const feed = document.getElementById('ttFeed');
  if (!feed || !currentPlaylist.length) return;
  const clamped = Math.max(0, Math.min(currentPlaylist.length - 1, idx));
  const target = feed.querySelector(`.tt-slide[data-slide-idx="${clamped}"]`);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateMuteButtons() {
  document.querySelectorAll('#ttFeed [data-tt-mute]').forEach((btn) => {
    btn.textContent = globalMuted ? '🔇' : '🔊';
    btn.setAttribute('aria-label', globalMuted ? 'Pasang bunyi' : 'Senyapkan bunyi');
  });
  document.querySelectorAll('#ttFeed video.tt-video').forEach((v) => {
    v.muted = globalMuted;
  });
}

function activateSlide(idx) {
  currentSlideIndex = idx;
  const counter = document.getElementById('ttCounter');
  if (counter) counter.textContent = `${idx + 1} / ${currentPlaylist.length}`;

  document.querySelectorAll('#ttFeed .tt-slide').forEach((slide) => {
    const sIdx = Number.parseInt(slide.dataset.slideIdx, 10);
    const isActive = sIdx === idx;
    const isNear = Math.abs(sIdx - idx) <= 1;

    const vid = slide.querySelector('video.tt-video');
    if (vid) {
      vid.muted = globalMuted;
      if (isActive) {
        vid.play().catch(() => {
          // Autoplay mungkin disekat jika belum senyap
          globalMuted = true;
          vid.muted = true;
          updateMuteButtons();
          vid.play().catch(() => {});
        });
      } else {
        vid.pause();
      }
    }

    const iframe = slide.querySelector('iframe.tt-iframe');
    if (iframe) {
      const dataSrc = iframe.dataset.src || '';
      if (isActive && iframe.getAttribute('src') !== dataSrc) {
        iframe.setAttribute('src', dataSrc);
      } else if (!isNear && iframe.getAttribute('src')) {
        iframe.removeAttribute('src');
      }
    }
  });
}

function openTikTokPlayer(videos, startIndex = 0) {
  if (!videos || !videos.length) return;
  currentPlaylist = videos;
  currentSlideIndex = Math.max(0, Math.min(videos.length - 1, startIndex));

  const modal = ensurePlayerModal();
  const feed = document.getElementById('ttFeed');
  if (!feed) return;

  feed.innerHTML = videos
    .map((v, idx) => {
      const parsed = parseVideoUrl(v.url);
      const safeTitle = escapeHtml(v.title || 'Video Kerja Bengkel');
      const safeBadge = escapeHtml(v.badge || 'VIDEO KERJA');
      const safeDesc = escapeHtml(v.description || '');
      const waHref = escapeHtml(buildWhatsappUrl(v.title || 'Video Kerja Bengkel'));

      let media = '';
      if (parsed.valid && parsed.sourceType === 'mp4') {
        const mime = getVideoMimeType(parsed.normalizedUrl);
        media = `
          <video class="tt-video" playsinline loop preload="metadata" ${globalMuted ? 'muted' : ''}>
            <source src="${escapeHtml(parsed.normalizedUrl)}" type="${mime}">
          </video>
          <span class="tt-pause-indicator" aria-hidden="true">❚❚</span>`;
      } else if (parsed.valid && parsed.embedUrl) {
        media = `<iframe class="tt-iframe" data-src="${escapeHtml(parsed.embedUrl)}" title="${safeTitle}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      } else {
        media = `
          <div class="tt-external-card">
            <span class="reel-platform-pill">${escapeHtml(parsed.label || 'Video')}</span>
            <h3>${safeTitle}</h3>
            <p>${safeDesc || 'Tonton rakaman penuh terus di platform asal.'}</p>
            <a class="btn gold" href="${escapeHtml(parsed.normalizedUrl || '#galeri')}" target="_blank" rel="noopener noreferrer">Tonton Video ↗</a>
          </div>`;
      }

      const showMute = parsed.valid && parsed.sourceType === 'mp4';

      return `
        <div class="tt-slide" data-slide-idx="${idx}">
          <div class="tt-stage">${media}</div>
          <div class="tt-caption">
            <span class="tt-handle">@amirtechrog.my · <b>#${safeBadge}</b></span>
            <h3>${safeTitle}</h3>
            ${safeDesc ? `<p>${safeDesc}</p>` : ''}
          </div>
          <div class="tt-rail" aria-label="Tindakan pantas video">
            <img src="./assets/amir-tech-logo.jpg" alt="AMIR TECH" class="tt-avatar" />
            ${
              showMute
                ? `<button type="button" class="tt-action-btn" data-tt-mute aria-label="Togol bunyi">${globalMuted ? '🔇' : '🔊'}</button>`
                : ''
            }
            <a class="tt-action-btn is-wa" href="${waHref}" target="_blank" rel="noopener noreferrer" aria-label="Tanya servis ini di WhatsApp">
              <span>💬</span>
              <small>WhatsApp</small>
            </a>
            <button type="button" class="tt-action-btn" data-tt-share="${escapeHtml(v.title || 'Video Kerja')}" aria-label="Kongsi video">
              <span>🔗</span>
              <small>Kongsi</small>
            </button>
            <button type="button" class="tt-action-btn is-nav" data-tt-prev ${idx === 0 ? 'disabled' : ''} aria-label="Video sebelum">⬆</button>
            <button type="button" class="tt-action-btn is-nav" data-tt-next ${idx === videos.length - 1 ? 'disabled' : ''} aria-label="Video seterusnya">⬇</button>
          </div>
        </div>`;
    })
    .join('');

  // Interaksi tap main/jeda pada video MP4
  feed.querySelectorAll('.tt-slide').forEach((slide) => {
    const vid = slide.querySelector('video.tt-video');
    const indicator = slide.querySelector('.tt-pause-indicator');
    if (vid) {
      vid.addEventListener('click', () => {
        if (vid.paused) {
          vid.play().catch(() => {});
          indicator?.classList.remove('is-show');
        } else {
          vid.pause();
          indicator?.classList.add('is-show');
        }
      });
    }

    slide.querySelector('[data-tt-mute]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      globalMuted = !globalMuted;
      updateMuteButtons();
    });

    slide.querySelector('[data-tt-share]')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const title = e.currentTarget.dataset.ttShare || 'AMIR TECH ROG GLOBAL';
      const url = 'https://amirtechrog.my/#galeri';
      if (navigator.share) {
        try {
          await navigator.share({ title, text: `Tonton video kerja "${title}" di AMIR TECH ROG GLOBAL`, url });
          return;
        } catch {
          // Batal kongsi
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        showPlayerToast('Pautan disalin!');
      } catch {
        showPlayerToast(url);
      }
    });

    slide.querySelector('[data-tt-prev]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollToSlide(currentSlideIndex - 1);
    });

    slide.querySelector('[data-tt-next]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollToSlide(currentSlideIndex + 1);
    });
  });

  modal.hidden = false;
  document.body.style.overflow = 'hidden';

  if (playerObserver) playerObserver.disconnect();
  playerObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          const idx = Number.parseInt(entry.target.dataset.slideIdx, 10);
          if (Number.isFinite(idx)) activateSlide(idx);
        }
      });
    },
    { root: feed, threshold: [0.6] }
  );
  feed.querySelectorAll('.tt-slide').forEach((s) => playerObserver.observe(s));

  const target = feed.querySelector(`.tt-slide[data-slide-idx="${currentSlideIndex}"]`);
  if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
  activateSlide(currentSlideIndex);
}

function closeTikTokPlayer() {
  const modal = document.getElementById('tiktokPlayerModal');
  if (!modal) return;
  if (playerObserver) {
    playerObserver.disconnect();
    playerObserver = null;
  }
  modal.querySelectorAll('video.tt-video').forEach((v) => v.pause());
  modal.querySelectorAll('iframe.tt-iframe').forEach((f) => f.removeAttribute('src'));
  modal.hidden = true;
  document.body.style.overflow = '';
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
  await renderVideoGallery();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
