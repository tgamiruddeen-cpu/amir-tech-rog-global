/**
 * AMIR TECH Video Studio v3 — Aliran 3-Langkah Gaya TikTok
 * Disambungkan terus ke Supabase Cloud (`video-manager` Edge Function + Storage 50 MB).
 */
import {
  DEFAULT_VIDEOS_CONFIG,
  MAX_CLOUD_VIDEO_BYTES,
  VIDEO_ADMIN_PASS_SESSION_KEY,
  VIDEO_ADMIN_SESSION_KEY,
  VIDEO_PREVIEW_STORAGE_KEY,
  callVideoApi,
  escapeHtml,
  formatBytes,
  getVideoMimeType,
  mergeVideosConfig,
  parseVideoUrl,
} from './video-cms.js?v=2';

let state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, {});
let adminPassword = '';
let draftSource = null; // { kind: 'file', file, previewUrl } | { kind: 'link', url, parsed }
let draftTag = 'VIDEO KERJA';
let previewMuted = true;
let activeSheetIdx = -1;
let replaceTargetIdx = -1;
let replaceDraft = null; // { kind: 'file', file } | { kind: 'link', url }
let feedDirty = false;
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 3000);
}

function showAlert(kind, html) {
  const box = $('alertBox');
  if (!box) return;
  box.className = `alert-box is-${kind}`;
  box.innerHTML = html;
  box.hidden = false;
}

function clearAlert() {
  const box = $('alertBox');
  if (box) box.hidden = true;
}

function clearPreviewCache() {
  try {
    localStorage.removeItem(VIDEO_PREVIEW_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function updateProgress(wrapId, fillId, textId, show, pct = 0, text = '') {
  const wrap = $(wrapId);
  const fill = $(fillId);
  const label = $(textId);
  if (!wrap || !fill || !label) return;
  wrap.hidden = !show;
  fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  label.textContent = text;
}

function uploadFileWithProgress(signedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || getVideoMimeType(file.name));
    xhr.setRequestHeader('x-upsert', 'true');
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100), ev.loaded, ev.total);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Muat naik gagal (HTTP ${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error('Ralat rangkaian semasa memuat naik video.'));
    xhr.send(file);
  });
}

function switchView(viewName) {
  ['create', 'feed', 'settings'].forEach((name) => {
    const v = $(`view-${name}`);
    if (v) v.hidden = name !== viewName;
  });
  document.querySelectorAll('.bnav-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.nav === viewName);
  });
  clearAlert();
  if (viewName === 'feed') renderStudioFeed();
}

function showCreateStep(step) {
  $('stepPick').hidden = step !== 'pick';
  $('stepCompose').hidden = step !== 'compose';
  $('stepDone').hidden = step !== 'done';

  const order = ['pick', 'compose', 'done'];
  const curIdx = order.indexOf(step);
  document.querySelectorAll('[data-step-pill]').forEach((pill) => {
    const pIdx = order.indexOf(pill.dataset.stepPill);
    pill.classList.toggle('is-active', pIdx === curIdx);
    pill.classList.toggle('is-done', pIdx < curIdx);
  });
}

function revokeDraftPreview() {
  if (draftSource?.kind === 'file' && draftSource.previewUrl) {
    URL.revokeObjectURL(draftSource.previewUrl);
  }
  draftSource = null;
}

function updateLiveOverlay() {
  const title = $('composeTitle').value.trim();
  const desc = $('composeDesc').value.trim();
  $('ovTag').textContent = `#${draftTag}`;
  $('ovTitle').textContent = title || 'Tajuk video anda akan muncul di sini...';
  $('ovDesc').textContent = desc;
}

function enterComposeWithFile(file) {
  if (!file) return;
  revokeDraftPreview();
  const previewUrl = URL.createObjectURL(file);
  draftSource = { kind: 'file', file, previewUrl };

  const stage = $('phoneMediaStage');
  stage.innerHTML = `<video id="composePreviewVideo" playsinline autoplay loop ${previewMuted ? 'muted' : ''} src="${previewUrl}"></video>`;
  $('previewMuteBtn').hidden = false;
  $('previewMuteBtn').textContent = previewMuted ? '🔇' : '🔊';
  $('selectedMeta').textContent = `${file.name} · ${formatBytes(file.size)}`;

  const warn = $('fileSizeWarning');
  if (file.size > MAX_CLOUD_VIDEO_BYTES) {
    warn.hidden = false;
    warn.textContent = `Saiz fail (${formatBytes(file.size)}) melebihi 50 MB. Mampatkan dahulu atau guna pautan TikTok / YouTube Shorts.`;
    $('postNowBtn').disabled = true;
  } else {
    warn.hidden = true;
    $('postNowBtn').disabled = false;
  }

  updateLiveOverlay();
  showCreateStep('compose');
}

function enterComposeWithLink(rawUrl) {
  const parsed = parseVideoUrl(rawUrl);
  if (!parsed.valid) {
    showToast('Pautan tidak sah. Gunakan https://...');
    return;
  }
  revokeDraftPreview();
  draftSource = { kind: 'link', url: parsed.normalizedUrl, parsed };

  const stage = $('phoneMediaStage');
  if (parsed.embedUrl) {
    stage.innerHTML = `<iframe src="${escapeHtml(parsed.embedUrl)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    $('previewMuteBtn').hidden = true;
  } else if (parsed.sourceType === 'mp4') {
    stage.innerHTML = `<video id="composePreviewVideo" playsinline autoplay loop ${previewMuted ? 'muted' : ''} src="${escapeHtml(parsed.normalizedUrl)}"></video>`;
    $('previewMuteBtn').hidden = false;
  } else {
    stage.innerHTML = `<div class="phone-link-placeholder"><span style="font-size:2.4rem">🔗</span><strong>${escapeHtml(parsed.label)}</strong><small class="muted">Akan dibuka sebagai kad pautan terus</small></div>`;
    $('previewMuteBtn').hidden = true;
  }

  $('selectedMeta').textContent = `${parsed.label} dikesan`;
  $('fileSizeWarning').hidden = true;
  $('postNowBtn').disabled = false;

  updateLiveOverlay();
  showCreateStep('compose');
}

function resetCreateFlow() {
  revokeDraftPreview();
  $('pickGalleryInput').value = '';
  $('pickCameraInput').value = '';
  $('quickLinkInput').value = '';
  $('quickLinkBadge').hidden = true;
  $('useQuickLinkBtn').disabled = true;
  $('composeTitle').value = '';
  $('composeDesc').value = '';
  $('composeOnTop').checked = true;
  $('fileSizeWarning').hidden = true;
  $('postNowBtn').disabled = false;
  draftTag = 'VIDEO KERJA';
  document.querySelectorAll('#createTagChips .tag-chip').forEach((c) => {
    c.classList.toggle('is-active', c.dataset.tag === draftTag);
  });
  updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', false);
  showCreateStep('pick');
}

async function handlePostNow(e) {
  e.preventDefault();
  clearAlert();
  if (!draftSource) {
    showToast('Sila pilih video dahulu');
    showCreateStep('pick');
    return;
  }
  const title = $('composeTitle').value.trim();
  const description = $('composeDesc').value.trim();
  const putOnTop = $('composeOnTop').checked;
  if (!title) {
    showToast('Sila isi tajuk video');
    $('composeTitle').focus();
    return;
  }

  const btn = $('postNowBtn');
  btn.disabled = true;
  try {
    let finalUrl = '';
    let finalStoragePath = null;
    let finalSourceType = 'mp4';

    if (draftSource.kind === 'file') {
      const file = draftSource.file;
      if (file.size > MAX_CLOUD_VIDEO_BYTES) throw new Error('Saiz fail melebihi 50 MB.');

      updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 10, 'Menyediakan ruang muat naik...');
      const signRes = await callVideoApi({
        action: 'create_upload_url',
        password: adminPassword,
        filename: file.name,
        contentType: file.type || getVideoMimeType(file.name),
        fileSize: file.size,
      });
      if (!signRes.ok) throw new Error(signRes.data?.error || 'Gagal menyediakan muat naik.');

      await uploadFileWithProgress(signRes.data.signedUrl, file, (pct) => {
        updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 12 + Math.round(pct * 0.72), `Memuat naik: ${pct}%`);
      });
      finalUrl = signRes.data.publicUrl;
      finalStoragePath = signRes.data.storagePath;
      finalSourceType = 'mp4';
    } else {
      finalUrl = draftSource.url;
      finalSourceType = draftSource.parsed.sourceType;
      updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 60, 'Menyimpan pautan...');
    }

    updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 92, 'Menerbitkan ke website...');
    const addRes = await callVideoApi({
      action: 'add_video',
      password: adminPassword,
      putOnTop,
      video: {
        title,
        badge: draftTag,
        description,
        url: finalUrl,
        sourceType: finalSourceType,
        storagePath: finalStoragePath,
      },
    });
    if (!addRes.ok) throw new Error(addRes.data?.error || 'Gagal menerbitkan video.');

    state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: addRes.data.videos });
    clearPreviewCache();
    $('doneSummary').textContent = `"${title}" (#${draftTag}) sudah boleh dileret & ditonton terus oleh pelanggan di website!`;
    showCreateStep('done');
    showToast('Video sudah LIVE!');
  } catch (err) {
    showAlert('error', `Ralat: ${escapeHtml(err.message || 'Gagal menerbitkan video.')}`);
  } finally {
    btn.disabled = false;
    updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', false);
  }
}

/* =========================================================
   FEED PROFIL GAYA TIKTOK + BOTTOM SHEET EDIT
   ========================================================= */
function renderStudioFeed() {
  const activeCount = state.videos.filter((v) => v.active !== false).length;
  $('feedStats').textContent = `${activeCount} video aktif · ${state.videos.length} keseluruhan`;
  $('saveFeedOrderBtn').hidden = !feedDirty;

  const grid = $('studioReelGrid');
  if (!state.videos.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center"><p class="muted">Tiada video lagi. Tekan butang <strong>＋</strong> di bawah untuk post video pertama.</p></div>`;
    return;
  }

  grid.innerHTML = state.videos
    .map((v, idx) => {
      const parsed = parseVideoUrl(v.url);
      let media = '';
      if (parsed.sourceType === 'mp4') {
        media = `<video preload="metadata" muted playsinline src="${escapeHtml(parsed.normalizedUrl)}#t=0.5"></video>`;
      } else if (parsed.sourceType === 'youtube' && parsed.videoId) {
        media = `<img src="https://i.ytimg.com/vi/${encodeURIComponent(parsed.videoId)}/hqdefault.jpg" alt="${escapeHtml(v.title)}" loading="lazy" />`;
      } else {
        media = `<div class="tile-fallback"><span>${escapeHtml(parsed.label)}</span></div>`;
      }
      return `
        <button type="button" class="studio-reel-tile ${v.active === false ? 'is-hidden' : ''}" data-tile-idx="${idx}">
          ${media}
          <div class="tile-scrim"></div>
          <div class="tile-top">
            <span class="tile-rank">#${idx + 1}</span>
            ${v.active === false ? '<span class="tile-hidden-badge">TERSEMBUNYI</span>' : ''}
          </div>
          <div class="tile-bottom">
            <span class="tile-tag">#${escapeHtml(v.badge || 'VIDEO KERJA')}</span>
            <strong>${escapeHtml(v.title)}</strong>
          </div>
        </button>`;
    })
    .join('');

  grid.querySelectorAll('.studio-reel-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      openEditSheet(Number.parseInt(tile.dataset.tileIdx, 10));
    });
  });
}

function openEditSheet(idx) {
  activeSheetIdx = idx;
  const v = state.videos[idx];
  if (!v) return;
  $('sheetTitle').textContent = `Edit Video #${idx + 1}`;
  $('sheetTitleInput').value = v.title || '';
  $('sheetDescInput').value = v.description || '';
  $('sheetActiveInput').checked = v.active !== false;
  $('sheetPinTopBtn').disabled = idx === 0;
  $('sheetUpBtn').disabled = idx === 0;
  $('sheetDownBtn').disabled = idx === state.videos.length - 1;

  document.querySelectorAll('#sheetTagChips .tag-chip').forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.stag === (v.badge || 'VIDEO KERJA'));
  });
  $('editSheet').hidden = false;
}

function closeEditSheet() {
  activeSheetIdx = -1;
  $('editSheet').hidden = true;
}

async function saveAllVideos(toastMsg = 'Perubahan disimpan & LIVE!') {
  const res = await callVideoApi({
    action: 'save_all',
    password: adminPassword,
    videos: state.videos,
  });
  if (!res.ok) throw new Error(res.data?.error || 'Gagal menyimpan perubahan.');
  state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: res.data.videos });
  feedDirty = false;
  clearPreviewCache();
  renderStudioFeed();
  showToast(toastMsg);
}

/* =========================================================
   MODAL GANTI VIDEO
   ========================================================= */
function openReplaceModal(idx) {
  replaceTargetIdx = idx;
  replaceDraft = null;
  const v = state.videos[idx];
  if (!v) return;
  $('replaceSlotInfo').textContent = `Video #${idx + 1} · ${v.title}`;
  $('replaceFileInput').value = '';
  $('replaceFileMeta').textContent = '';
  $('replaceUrlInput').value = '';
  $('replaceLinkBox').hidden = true;
  $('replaceDetectedBadge').hidden = true;
  $('replaceError').hidden = true;
  updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', false);
  $('replaceModal').hidden = false;
}

function closeReplaceModal() {
  replaceTargetIdx = -1;
  replaceDraft = null;
  $('replaceModal').hidden = true;
}

async function confirmReplace() {
  const errEl = $('replaceError');
  errEl.hidden = true;
  const v = state.videos[replaceTargetIdx];
  if (!v) return;
  if (!replaceDraft) {
    errEl.hidden = false;
    errEl.textContent = 'Sila pilih fail video baharu atau tampal pautan.';
    return;
  }

  const btn = $('confirmReplaceBtn');
  btn.disabled = true;
  try {
    let nextUrl = '';
    let nextStoragePath = null;
    if (replaceDraft.kind === 'file') {
      const file = replaceDraft.file;
      if (file.size > MAX_CLOUD_VIDEO_BYTES) throw new Error('Saiz fail melebihi 50 MB.');
      updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 12, 'Menyediakan muat naik...');
      const signRes = await callVideoApi({
        action: 'create_upload_url',
        password: adminPassword,
        filename: file.name,
        contentType: file.type || getVideoMimeType(file.name),
        fileSize: file.size,
      });
      if (!signRes.ok) throw new Error(signRes.data?.error || 'Gagal menyediakan muat naik.');
      await uploadFileWithProgress(signRes.data.signedUrl, file, (pct) => {
        updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 15 + Math.round(pct * 0.72), `Memuat naik: ${pct}%`);
      });
      nextUrl = signRes.data.publicUrl;
      nextStoragePath = signRes.data.storagePath;
    } else {
      nextUrl = replaceDraft.url;
    }

    updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 95, 'Mengemas kini website...');
    const repRes = await callVideoApi({
      action: 'replace_video',
      password: adminPassword,
      id: v.id,
      url: nextUrl,
      storagePath: nextStoragePath,
    });
    if (!repRes.ok) throw new Error(repRes.data?.error || 'Gagal mengganti video.');
    state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: repRes.data.videos });
    clearPreviewCache();
    closeReplaceModal();
    closeEditSheet();
    renderStudioFeed();
    showToast('Sumber video berjaya diganti!');
  } catch (err) {
    errEl.hidden = false;
    errEl.textContent = err.message || 'Gagal mengganti video.';
  } finally {
    btn.disabled = false;
    updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', false);
  }
}

function downloadVideosJson() {
  const blob = new Blob(
    [JSON.stringify({ version: state.version, updatedAt: state.updatedAt, videos: state.videos }, null, 2) + '\n'],
    { type: 'application/json' },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'videos.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('videos.json dimuat turun');
}

async function loginWithPassword(enteredPassword) {
  const res = await callVideoApi({ action: 'login', password: enteredPassword });
  if (!res.ok) return { ok: false, error: res.data?.error || 'Kata laluan tidak betul. Cuba semula.' };
  adminPassword = enteredPassword;
  state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: res.data.videos });
  try {
    sessionStorage.setItem(VIDEO_ADMIN_SESSION_KEY, '1');
    sessionStorage.setItem(VIDEO_ADMIN_PASS_SESSION_KEY, enteredPassword);
  } catch {
    // ignore
  }
  $('lockGate').hidden = true;
  $('adminApp').hidden = false;
  switchView('create');
  return { ok: true };
}

function bindEvents() {
  // Login
  $('lockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = $('lockPassword').value.trim();
    const errEl = $('lockError');
    const btn = $('lockSubmitBtn');
    errEl.textContent = 'Mengesahkan...';
    btn.disabled = true;
    try {
      const r = await loginWithPassword(val);
      if (!r.ok) {
        errEl.textContent = r.error;
        $('lockPassword').value = '';
        $('lockPassword').focus();
      } else {
        errEl.textContent = '';
      }
    } catch {
      errEl.textContent = 'Gagal menyambung ke pelayan. Semak internet.';
    } finally {
      btn.disabled = false;
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    adminPassword = '';
    try {
      sessionStorage.removeItem(VIDEO_ADMIN_SESSION_KEY);
      sessionStorage.removeItem(VIDEO_ADMIN_PASS_SESSION_KEY);
    } catch {
      // ignore
    }
    $('adminApp').hidden = true;
    $('lockGate').hidden = false;
    $('lockPassword').value = '';
  });

  // Bottom nav
  document.querySelectorAll('.bnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.nav));
  });

  // Langkah 1: Pilih / Kamera / Link
  $('pickGalleryInput').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) enterComposeWithFile(f);
  });
  $('pickCameraInput').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) enterComposeWithFile(f);
  });
  $('toggleLinkBoxBtn').addEventListener('click', () => {
    const body = $('quickLinkBody');
    body.hidden = !body.hidden;
    if (!body.hidden) $('quickLinkInput').focus();
  });
  $('quickLinkInput').addEventListener('input', () => {
    const raw = $('quickLinkInput').value.trim();
    const badge = $('quickLinkBadge');
    const btn = $('useQuickLinkBtn');
    if (!raw) {
      badge.hidden = true;
      btn.disabled = true;
      return;
    }
    const parsed = parseVideoUrl(raw);
    badge.hidden = false;
    badge.className = `detected-badge ${parsed.valid ? 'is-ok' : 'is-bad'}`;
    badge.textContent = parsed.valid ? `✅ ${parsed.label} dikesan` : '✕ URL tidak sah';
    btn.disabled = !parsed.valid;
  });
  $('useQuickLinkBtn').addEventListener('click', () => {
    enterComposeWithLink($('quickLinkInput').value.trim());
  });

  // Langkah 2: Compose & Tag Pantas
  document.querySelectorAll('#createTagChips .tag-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      draftTag = chip.dataset.tag || 'VIDEO KERJA';
      document.querySelectorAll('#createTagChips .tag-chip').forEach((c) => {
        c.classList.toggle('is-active', c === chip);
      });
      updateLiveOverlay();
    });
  });
  $('composeTitle').addEventListener('input', updateLiveOverlay);
  $('composeDesc').addEventListener('input', updateLiveOverlay);
  $('changeSourceBtn').addEventListener('click', () => showCreateStep('pick'));
  $('backToPickBtn').addEventListener('click', () => showCreateStep('pick'));
  $('previewMuteBtn').addEventListener('click', () => {
    previewMuted = !previewMuted;
    const vid = $('composePreviewVideo');
    if (vid) vid.muted = previewMuted;
    $('previewMuteBtn').textContent = previewMuted ? '🔇' : '🔊';
  });
  $('stepCompose').addEventListener('submit', handlePostNow);

  // Langkah 3: Done
  $('postAnotherBtn').addEventListener('click', resetCreateFlow);
  $('goFeedBtn').addEventListener('click', () => {
    resetCreateFlow();
    switchView('feed');
  });

  // Feed actions
  $('previewBtn').addEventListener('click', () => {
    try {
      localStorage.setItem(VIDEO_PREVIEW_STORAGE_KEY, JSON.stringify(state));
      window.open('./index.html#galeri', '_blank', 'noopener,noreferrer');
    } catch {
      showToast('Gagal simpan pratonton');
    }
  });
  $('saveFeedOrderBtn').addEventListener('click', async () => {
    try {
      await saveAllVideos('Susunan baharu sudah LIVE!');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Bottom sheet edit
  $('closeSheetBtn').addEventListener('click', closeEditSheet);
  $('editSheet').addEventListener('click', (e) => {
    if (e.target === $('editSheet')) closeEditSheet();
  });
  document.querySelectorAll('#sheetTagChips .tag-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#sheetTagChips .tag-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    });
  });

  $('sheetPinTopBtn').addEventListener('click', async () => {
    if (activeSheetIdx <= 0) return;
    const [item] = state.videos.splice(activeSheetIdx, 1);
    state.videos.unshift(item);
    try {
      await saveAllVideos('Video dinaikkan ke #1 paling atas!');
      closeEditSheet();
    } catch (err) {
      showToast(err.message);
    }
  });

  $('sheetUpBtn').addEventListener('click', () => {
    if (activeSheetIdx <= 0) return;
    const tmp = state.videos[activeSheetIdx - 1];
    state.videos[activeSheetIdx - 1] = state.videos[activeSheetIdx];
    state.videos[activeSheetIdx] = tmp;
    activeSheetIdx -= 1;
    feedDirty = true;
    renderStudioFeed();
    openEditSheet(activeSheetIdx);
  });

  $('sheetDownBtn').addEventListener('click', () => {
    if (activeSheetIdx < 0 || activeSheetIdx >= state.videos.length - 1) return;
    const tmp = state.videos[activeSheetIdx + 1];
    state.videos[activeSheetIdx + 1] = state.videos[activeSheetIdx];
    state.videos[activeSheetIdx] = tmp;
    activeSheetIdx += 1;
    feedDirty = true;
    renderStudioFeed();
    openEditSheet(activeSheetIdx);
  });

  $('sheetReplaceBtn').addEventListener('click', () => {
    if (activeSheetIdx >= 0) openReplaceModal(activeSheetIdx);
  });

  $('sheetSaveBtn').addEventListener('click', async () => {
    const v = state.videos[activeSheetIdx];
    if (!v) return;
    v.title = $('sheetTitleInput').value.trim() || v.title;
    v.description = $('sheetDescInput').value.trim();
    v.active = $('sheetActiveInput').checked;
    const activeChip = document.querySelector('#sheetTagChips .tag-chip.is-active');
    if (activeChip) v.badge = activeChip.dataset.stag;

    const btn = $('sheetSaveBtn');
    btn.disabled = true;
    try {
      await saveAllVideos('Perubahan disimpan & LIVE!');
      closeEditSheet();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('sheetDeleteBtn').addEventListener('click', async () => {
    const v = state.videos[activeSheetIdx];
    if (!v) return;
    if (!confirm(`Padam video "${v.title}" daripada website?`)) return;
    state.videos.splice(activeSheetIdx, 1);
    try {
      await saveAllVideos('Video berjaya dipadam');
      closeEditSheet();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Replace modal
  $('closeReplaceModal').addEventListener('click', closeReplaceModal);
  $('replaceFileInput').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    replaceDraft = { kind: 'file', file: f };
    $('replaceFileMeta').textContent = `${f.name} · ${formatBytes(f.size)}`;
    $('replaceLinkBox').hidden = true;
  });
  $('replaceLinkToggle').addEventListener('click', () => {
    $('replaceLinkBox').hidden = !$('replaceLinkBox').hidden;
    if (!$('replaceLinkBox').hidden) $('replaceUrlInput').focus();
  });
  $('replaceUrlInput').addEventListener('input', () => {
    const raw = $('replaceUrlInput').value.trim();
    const badge = $('replaceDetectedBadge');
    const parsed = parseVideoUrl(raw);
    badge.hidden = !raw;
    badge.className = `detected-badge ${parsed.valid ? 'is-ok' : 'is-bad'}`;
    badge.textContent = parsed.valid ? `✅ ${parsed.label} dikesan` : '✕ URL tidak sah';
    if (parsed.valid) replaceDraft = { kind: 'link', url: parsed.normalizedUrl };
  });
  $('confirmReplaceBtn').addEventListener('click', confirmReplace);

  // Settings
  $('testCloudBtn').addEventListener('click', async () => {
    const el = $('cloudTestResult');
    el.className = 'inline-status';
    el.textContent = 'Menguji sambungan...';
    try {
      const res = await callVideoApi({ action: 'login', password: adminPassword });
      el.className = `inline-status ${res.ok ? 'is-ok' : 'is-error'}`;
      el.textContent = res.ok
        ? `✅ Sambungan aktif (${res.data.videos.length} video di Cloud).`
        : `✕ ${res.data?.error || 'Gagal.'}`;
    } catch {
      el.className = 'inline-status is-error';
      el.textContent = '✕ Ralat rangkaian.';
    }
  });

  $('savePasswordBtn').addEventListener('click', async () => {
    const p1 = $('newPasswordInput').value.trim();
    const p2 = $('confirmPasswordInput').value.trim();
    const el = $('passwordResult');
    if (p1.length < 4) {
      el.className = 'inline-status is-error';
      el.textContent = 'Minimum 4 aksara.';
      return;
    }
    if (p1 !== p2) {
      el.className = 'inline-status is-error';
      el.textContent = 'Kata laluan tidak sepadan.';
      return;
    }
    el.textContent = 'Menyimpan...';
    try {
      const res = await callVideoApi({ action: 'change_password', password: adminPassword, newPassword: p1 });
      if (!res.ok) throw new Error(res.data?.error || 'Gagal.');
      adminPassword = p1;
      try {
        sessionStorage.setItem(VIDEO_ADMIN_PASS_SESSION_KEY, p1);
      } catch {
        // ignore
      }
      $('newPasswordInput').value = '';
      $('confirmPasswordInput').value = '';
      el.className = 'inline-status is-ok';
      el.textContent = '✅ Kata laluan baharu disimpan!';
    } catch (err) {
      el.className = 'inline-status is-error';
      el.textContent = `✕ ${err.message}`;
    }
  });

  $('settingsDownloadBtn').addEventListener('click', downloadVideosJson);
}

async function init() {
  bindEvents();
  let savedPass = '';
  try {
    if (sessionStorage.getItem(VIDEO_ADMIN_SESSION_KEY) === '1') {
      savedPass = sessionStorage.getItem(VIDEO_ADMIN_PASS_SESSION_KEY) || '';
    }
  } catch {
    savedPass = '';
  }
  if (savedPass) {
    const r = await loginWithPassword(savedPass).catch(() => ({ ok: false }));
    if (!r.ok) {
      try {
        sessionStorage.removeItem(VIDEO_ADMIN_SESSION_KEY);
        sessionStorage.removeItem(VIDEO_ADMIN_PASS_SESSION_KEY);
      } catch {
        // ignore
      }
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
