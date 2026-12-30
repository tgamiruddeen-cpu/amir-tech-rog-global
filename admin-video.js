/**
 * Pengawal Panel Update Video Kerja 1-Klik — AMIR TECH ROG GLOBAL
 * Mod Cloud Serta-Merta (Supabase Storage 50 MB + Edge Function `video-manager`).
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
let addMode = 'upload';
let replaceMode = 'upload';
let selectedUploadFile = null;
let selectedUploadPreviewUrl = '';
let replaceTargetIndex = -1;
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
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 3200);
}

function showAlert(kind, html) {
  const box = $('alertBox');
  if (!box) return;
  box.className = `alert-box is-${kind}`;
  box.innerHTML = html;
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      if (ev.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.round((ev.loaded / ev.total) * 100);
        onProgress(pct, ev.loaded, ev.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Muat naik gagal (HTTP ${xhr.status}). Sila cuba semula.`));
      }
    };

    xhr.onerror = () => reject(new Error('Ralat rangkaian semasa memuat naik video.'));
    xhr.onabort = () => reject(new Error('Muat naik dibatalkan.'));
    xhr.send(file);
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  ['add', 'manage', 'settings'].forEach((name) => {
    const panel = $(`panel-${name}`);
    if (panel) panel.hidden = name !== tabName;
  });
  if (tabName === 'manage') renderManageList();
}

function updateCountBadge() {
  const badge = $('videoCountBadge');
  if (!badge) return;
  const activeCount = state.videos.filter((v) => v.active !== false).length;
  badge.textContent = `${activeCount}/${state.videos.length}`;
}

function setAddMode(mode) {
  addMode = mode;
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mode === mode);
  });
  $('addUploadBox').hidden = mode !== 'upload';
  $('addLinkBox').hidden = mode !== 'link';
  $('publishNewBtn').textContent =
    mode === 'upload' ? '🚀 Muat Naik & Terbitkan Terus' : '🚀 Tambah & Terbitkan Terus';
}

function clearSelectedFile() {
  selectedUploadFile = null;
  if (selectedUploadPreviewUrl) {
    URL.revokeObjectURL(selectedUploadPreviewUrl);
    selectedUploadPreviewUrl = '';
  }
  $('videoFileInput').value = '';
  $('dropzoneTitle').textContent = 'Tekan untuk pilih video dari telefon / komputer';
  $('dropzoneMeta').textContent = 'Sokong fail .mp4, .webm, .mov · Maksimum 50 MB';
  $('uploadPreviewWrap').hidden = true;
  $('uploadPreviewVideo').removeAttribute('src');
  $('fileWarning').hidden = true;
}

function handleSelectedFile(file) {
  if (!file) return;
  if (selectedUploadPreviewUrl) {
    URL.revokeObjectURL(selectedUploadPreviewUrl);
    selectedUploadPreviewUrl = '';
  }
  selectedUploadFile = file;
  $('dropzoneTitle').textContent = file.name;
  $('dropzoneMeta').textContent = `Saiz fail: ${formatBytes(file.size)}`;

  const warn = $('fileWarning');
  if (file.size > MAX_CLOUD_VIDEO_BYTES) {
    warn.hidden = false;
    warn.textContent = `Saiz fail (${formatBytes(file.size)}) melebihi had 50 MB. Sila mampatkan video atau muat naik ke YouTube Shorts / TikTok dahulu, kemudian guna tab "Tampal Pautan".`;
  } else {
    warn.hidden = true;
  }

  selectedUploadPreviewUrl = URL.createObjectURL(file);
  $('uploadPreviewVideo').src = selectedUploadPreviewUrl;
  $('uploadPreviewWrap').hidden = false;
}

function updateLinkPreview(urlValue, badgeEl, previewEl = null) {
  const raw = String(urlValue || '').trim();
  if (!raw) {
    badgeEl.hidden = true;
    if (previewEl) {
      previewEl.hidden = true;
      previewEl.innerHTML = '';
    }
    return;
  }
  const parsed = parseVideoUrl(raw);
  badgeEl.hidden = false;
  if (!parsed.valid) {
    badgeEl.className = 'detected-badge is-bad';
    badgeEl.textContent = '✕ Pautan tidak sah. Gunakan https://...';
    if (previewEl) {
      previewEl.hidden = true;
      previewEl.innerHTML = '';
    }
    return;
  }
  badgeEl.className = 'detected-badge is-ok';
  badgeEl.textContent = `✅ ${parsed.label} dikesan${parsed.isShortLink ? ' (papar kad pautan terus)' : ''}`;

  if (!previewEl) return;
  if (parsed.embedUrl) {
    previewEl.hidden = false;
    previewEl.innerHTML = `<iframe src="${escapeHtml(parsed.embedUrl)}" title="Pratonton video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  } else if (parsed.sourceType === 'mp4') {
    previewEl.hidden = false;
    previewEl.innerHTML = `<video controls preload="metadata" playsinline src="${escapeHtml(parsed.normalizedUrl)}"></video>`;
  } else {
    previewEl.hidden = true;
    previewEl.innerHTML = '';
  }
}

async function handleAddVideoSubmit(e) {
  e.preventDefault();
  clearAlert();

  const title = $('newVideoTitle').value.trim();
  const badge = $('newVideoBadge').value.trim() || 'VIDEO KERJA';
  const description = $('newVideoDesc').value.trim();
  const putOnTop = $('newVideoOnTop').checked;

  if (!title) {
    showAlert('error', 'Sila isi <strong>Tajuk Video</strong>.');
    return;
  }

  const submitBtn = $('publishNewBtn');
  submitBtn.disabled = true;

  try {
    let finalUrl = '';
    let finalStoragePath = null;
    let finalSourceType = 'mp4';

    if (addMode === 'upload') {
      if (!selectedUploadFile) {
        throw new Error('Sila pilih fail video (.mp4 / .webm / .mov) dahulu.');
      }
      if (selectedUploadFile.size > MAX_CLOUD_VIDEO_BYTES) {
        throw new Error('Saiz fail melebihi had 50 MB. Guna pautan TikTok / YouTube Shorts.');
      }

      updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 8, 'Menyediakan ruang muat naik...');
      const signRes = await callVideoApi({
        action: 'create_upload_url',
        password: adminPassword,
        filename: selectedUploadFile.name,
        contentType: selectedUploadFile.type || getVideoMimeType(selectedUploadFile.name),
        fileSize: selectedUploadFile.size,
      });
      if (!signRes.ok) {
        throw new Error(signRes.data?.error || 'Gagal menyediakan muat naik.');
      }

      await uploadFileWithProgress(signRes.data.signedUrl, selectedUploadFile, (pct, loaded, total) => {
        const mapped = 12 + Math.round(pct * 0.72);
        updateProgress(
          'uploadProgressWrap',
          'uploadProgressFill',
          'uploadProgressText',
          true,
          mapped,
          `Memuat naik video: ${pct}% (${formatBytes(loaded)} / ${formatBytes(total)})`,
        );
      });

      finalUrl = signRes.data.publicUrl;
      finalStoragePath = signRes.data.storagePath;
      finalSourceType = 'mp4';
    } else {
      const parsed = parseVideoUrl($('videoUrlInput').value);
      if (!parsed.valid) {
        throw new Error('Pautan video tidak sah. Sila tampal URL penuh bermula dengan https://');
      }
      finalUrl = parsed.normalizedUrl;
      finalSourceType = parsed.sourceType;
      updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 55, 'Menyimpan pautan video...');
    }

    updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 90, 'Menerbitkan terus ke website...');
    const addRes = await callVideoApi({
      action: 'add_video',
      password: adminPassword,
      putOnTop,
      video: {
        title,
        badge,
        description,
        url: finalUrl,
        sourceType: finalSourceType,
        storagePath: finalStoragePath,
      },
    });
    if (!addRes.ok) {
      throw new Error(addRes.data?.error || 'Gagal menerbitkan video.');
    }

    state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: addRes.data.videos });
    clearPreviewCache();
    updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', true, 100, 'Siap — video sudah LIVE!');

    $('addVideoForm').reset();
    $('newVideoBadge').value = 'VIDEO KERJA';
    $('newVideoOnTop').checked = true;
    clearSelectedFile();
    updateLinkPreview('', $('detectedBadge'), $('linkPreviewWrap'));
    updateCountBadge();
    renderManageList();

    showAlert(
      'success',
      `✅ Berjaya! Video <strong>${escapeHtml(title)}</strong> sudah <strong>LIVE sekarang</strong> di <a href="https://amirtechrog.my/#galeri" target="_blank" rel="noopener noreferrer">amirtechrog.my/#galeri ↗</a>`
    );
    showToast('Video sudah LIVE di website!');
  } catch (err) {
    showAlert('error', `Ralat: ${escapeHtml(err.message || 'Gagal menerbitkan video.')}`);
  } finally {
    submitBtn.disabled = false;
    setTimeout(() => updateProgress('uploadProgressWrap', 'uploadProgressFill', 'uploadProgressText', false), 1400);
  }
}

function renderManageList() {
  updateCountBadge();
  const container = $('manageList');
  if (!container) return;

  if (!state.videos.length) {
    container.innerHTML = `<div class="card"><p class="muted">Tiada video dalam senarai. Buka tab <strong>➕ Tambah Video</strong> untuk menambah rakaman baharu.</p></div>`;
    return;
  }

  container.innerHTML = state.videos
    .map((v, idx) => {
      const parsed = parseVideoUrl(v.url);
      const num = String(idx + 1).padStart(2, '0');
      const thumbHtml =
        parsed.sourceType === 'mp4'
          ? `<video preload="metadata" muted playsinline src="${escapeHtml(parsed.normalizedUrl)}#t=0.5"></video>`
          : `<span class="mini-thumb-label">${escapeHtml(parsed.label)}</span>`;

      return `
        <article class="video-item ${v.active === false ? 'is-hidden' : ''}" data-idx="${idx}">
          <div class="video-item-head">
            <div class="video-slot-label">
              <span class="slot-num">${num}</span>
              <span class="source-pill">${escapeHtml(parsed.label)}</span>
              <label class="toggle-wrap">
                <input type="checkbox" data-field="active" ${v.active !== false ? 'checked' : ''} />
                Papar di Website
              </label>
            </div>
            <div class="video-item-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-action="up" ${idx === 0 ? 'disabled' : ''}>⬆ Naik</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="down" ${idx === state.videos.length - 1 ? 'disabled' : ''}>⬇ Turun</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="replace">🔄 Ganti Video</button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete">🗑️ Padam</button>
            </div>
          </div>

          <div class="video-item-body">
            <div class="mini-thumb">${thumbHtml}</div>
            <div>
              <div class="form-grid">
                <div class="field">
                  <label>Tajuk</label>
                  <input type="text" maxlength="100" data-field="title" value="${escapeHtml(v.title)}" />
                </div>
                <div class="field">
                  <label>Label Kecil</label>
                  <input type="text" maxlength="40" data-field="badge" value="${escapeHtml(v.badge)}" />
                </div>
                <div class="field field-full">
                  <label>Penerangan</label>
                  <textarea rows="2" maxlength="260" data-field="description">${escapeHtml(v.description)}</textarea>
                </div>
              </div>
              <div class="url-meta">Sumber: ${escapeHtml(v.url)}</div>
            </div>
          </div>
        </article>`;
    })
    .join('');

  container.querySelectorAll('.video-item').forEach((card) => {
    const idx = Number.parseInt(card.dataset.idx, 10);

    card.querySelectorAll('[data-field]').forEach((input) => {
      const field = input.dataset.field;
      const ev = input.type === 'checkbox' ? 'change' : 'input';
      input.addEventListener(ev, () => {
        if (field === 'active') {
          state.videos[idx].active = input.checked;
          card.classList.toggle('is-hidden', !input.checked);
          updateCountBadge();
        } else {
          state.videos[idx][field] = input.value;
        }
      });
    });

    card.querySelector('[data-action="up"]')?.addEventListener('click', () => {
      if (idx <= 0) return;
      const tmp = state.videos[idx - 1];
      state.videos[idx - 1] = state.videos[idx];
      state.videos[idx] = tmp;
      renderManageList();
    });

    card.querySelector('[data-action="down"]')?.addEventListener('click', () => {
      if (idx >= state.videos.length - 1) return;
      const tmp = state.videos[idx + 1];
      state.videos[idx + 1] = state.videos[idx];
      state.videos[idx] = tmp;
      renderManageList();
    });

    card.querySelector('[data-action="replace"]')?.addEventListener('click', () => {
      openReplaceModal(idx);
    });

    card.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      const target = state.videos[idx];
      if (!target) return;
      if (!confirm(`Padam video "${target.title}" daripada senarai?`)) return;
      state.videos.splice(idx, 1);
      renderManageList();
      showToast('Video dibuang dari draf — tekan Simpan & Terbitkan Semua');
    });
  });
}

function setReplaceMode(mode) {
  replaceMode = mode;
  document.querySelectorAll('[data-replace-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.replaceMode === mode);
  });
  $('replaceUploadBox').hidden = mode !== 'upload';
  $('replaceLinkBox').hidden = mode !== 'link';
  $('replaceError').hidden = true;
}

function openReplaceModal(idx) {
  replaceTargetIndex = idx;
  const item = state.videos[idx];
  if (!item) return;
  $('replaceSlotInfo').textContent = `Slot ${String(idx + 1).padStart(2, '0')} · ${item.title}`;
  $('replaceFileInput').value = '';
  $('replaceFileMeta').textContent = '';
  $('replaceUrlInput').value = '';
  $('replaceDetectedBadge').hidden = true;
  $('replaceError').hidden = true;
  updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', false);
  setReplaceMode('upload');
  $('replaceModal').hidden = false;
}

function closeReplaceModal() {
  replaceTargetIndex = -1;
  $('replaceModal').hidden = true;
}

async function handleConfirmReplace() {
  const errEl = $('replaceError');
  errEl.hidden = true;
  const item = state.videos[replaceTargetIndex];
  if (!item) return;

  const btn = $('confirmReplaceBtn');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    let nextUrl = '';
    let nextStoragePath = null;

    if (replaceMode === 'upload') {
      const file = $('replaceFileInput').files?.[0];
      if (!file) throw new Error('Sila pilih fail video baharu.');
      if (file.size > MAX_CLOUD_VIDEO_BYTES) {
        throw new Error(`Saiz fail (${formatBytes(file.size)}) melebihi 50 MB.`);
      }

      updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 10, 'Menyediakan muat naik...');
      const signRes = await callVideoApi({
        action: 'create_upload_url',
        password: adminPassword,
        filename: file.name,
        contentType: file.type || getVideoMimeType(file.name),
        fileSize: file.size,
      });
      if (!signRes.ok) throw new Error(signRes.data?.error || 'Gagal menyediakan muat naik.');

      await uploadFileWithProgress(signRes.data.signedUrl, file, (pct) => {
        updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 12 + Math.round(pct * 0.76), `Memuat naik: ${pct}%`);
      });

      nextUrl = signRes.data.publicUrl;
      nextStoragePath = signRes.data.storagePath;
    } else {
      const parsed = parseVideoUrl($('replaceUrlInput').value);
      if (!parsed.valid) throw new Error('Pautan baharu tidak sah.');
      nextUrl = parsed.normalizedUrl;
    }

    updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', true, 94, 'Mengemas kini website...');
    const repRes = await callVideoApi({
      action: 'replace_video',
      password: adminPassword,
      id: item.id,
      url: nextUrl,
      storagePath: nextStoragePath,
    });
    if (!repRes.ok) throw new Error(repRes.data?.error || 'Gagal mengganti video.');

    state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: repRes.data.videos });
    clearPreviewCache();
    closeReplaceModal();
    renderManageList();
    showAlert(
      'success',
      `✅ Sumber video untuk <strong>${escapeHtml(item.title)}</strong> berjaya diganti &amp; sudah LIVE sekarang!`
    );
    showToast('Video berjaya diganti!');
  } catch (err) {
    errEl.hidden = false;
    errEl.textContent = err.message || 'Gagal mengganti video.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Ganti & Terbitkan';
    updateProgress('replaceProgressWrap', 'replaceProgressFill', 'replaceProgressText', false);
  }
}

function saveLocalPreviewAndOpen() {
  try {
    localStorage.setItem(VIDEO_PREVIEW_STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('Tidak dapat simpan pratonton di pelayar ini');
    return;
  }
  window.open('./index.html#galeri', '_blank', 'noopener,noreferrer');
  showToast('Pratonton dibuka di tab baharu');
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
  showToast('Fail videos.json dimuat turun');
}

async function loginWithPassword(enteredPassword) {
  const res = await callVideoApi({ action: 'login', password: enteredPassword });
  if (!res.ok) {
    return { ok: false, error: res.data?.error || 'Kata laluan tidak betul. Cuba semula.' };
  }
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
  renderManageList();
  return { ok: true };
}

function bindEvents() {
  $('lockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = $('lockPassword').value.trim();
    const errEl = $('lockError');
    const btn = $('lockSubmitBtn');
    errEl.textContent = 'Mengesahkan kata laluan...';
    btn.disabled = true;

    try {
      const result = await loginWithPassword(val);
      if (result.ok) {
        errEl.textContent = '';
      } else {
        errEl.textContent = result.error;
        $('lockPassword').value = '';
        $('lockPassword').focus();
      }
    } catch {
      errEl.textContent = 'Gagal menyambung ke pelayan. Semak internet dan cuba semula.';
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

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setAddMode(btn.dataset.mode));
  });

  const dropzone = $('dropzone');
  const fileInput = $('videoFileInput');
  fileInput.addEventListener('change', () => handleSelectedFile(fileInput.files?.[0]));
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleSelectedFile(file);
  });
  $('clearFileBtn').addEventListener('click', clearSelectedFile);

  $('videoUrlInput').addEventListener('input', () => {
    updateLinkPreview($('videoUrlInput').value, $('detectedBadge'), $('linkPreviewWrap'));
  });

  $('addVideoForm').addEventListener('submit', handleAddVideoSubmit);

  $('publishAllBtn').addEventListener('click', async () => {
    clearAlert();
    const btn = $('publishAllBtn');
    btn.disabled = true;
    try {
      const res = await callVideoApi({
        action: 'save_all',
        password: adminPassword,
        videos: state.videos,
      });
      if (!res.ok) throw new Error(res.data?.error || 'Gagal menyimpan perubahan.');
      state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, { videos: res.data.videos });
      clearPreviewCache();
      renderManageList();
      showAlert(
        'success',
        '✅ Semua perubahan berjaya disimpan &amp; sudah <strong>LIVE sekarang</strong> di <a href="https://amirtechrog.my/#galeri" target="_blank" rel="noopener noreferrer">amirtechrog.my/#galeri ↗</a>.'
      );
      showToast('Berjaya diterbitkan!');
    } catch (err) {
      showAlert('error', `Ralat: ${escapeHtml(err.message)}`);
    } finally {
      btn.disabled = false;
    }
  });

  $('previewBtn').addEventListener('click', saveLocalPreviewAndOpen);
  $('topPreviewBtn').addEventListener('click', saveLocalPreviewAndOpen);
  $('downloadJsonBtn').addEventListener('click', downloadVideosJson);
  $('settingsDownloadBtn').addEventListener('click', downloadVideosJson);

  // Modal Ganti Video
  document.querySelectorAll('[data-replace-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setReplaceMode(btn.dataset.replaceMode));
  });
  $('replaceFileInput').addEventListener('change', () => {
    const f = $('replaceFileInput').files?.[0];
    $('replaceFileMeta').textContent = f ? `${f.name} · ${formatBytes(f.size)}` : '';
  });
  $('replaceUrlInput').addEventListener('input', () => {
    updateLinkPreview($('replaceUrlInput').value, $('replaceDetectedBadge'));
  });
  $('closeReplaceModal').addEventListener('click', closeReplaceModal);
  $('cancelReplaceBtn').addEventListener('click', closeReplaceModal);
  $('confirmReplaceBtn').addEventListener('click', handleConfirmReplace);

  // Uji sambungan cloud
  $('testCloudBtn').addEventListener('click', async () => {
    const el = $('cloudTestResult');
    el.className = 'inline-status';
    el.textContent = 'Menguji sambungan...';
    try {
      const res = await callVideoApi({ action: 'login', password: adminPassword });
      if (res.ok) {
        el.className = 'inline-status is-ok';
        el.textContent = `✅ Sambungan aktif! (${res.data.videos.length} rekod video di pelayan Cloud).`;
      } else {
        el.className = 'inline-status is-error';
        el.textContent = `✕ ${res.data?.error || 'Gagal menguji sambungan.'}`;
      }
    } catch {
      el.className = 'inline-status is-error';
      el.textContent = '✕ Ralat rangkaian semasa menguji sambungan.';
    }
  });

  // Tukar Kata Laluan Admin
  $('savePasswordBtn').addEventListener('click', async () => {
    const p1 = $('newPasswordInput').value.trim();
    const p2 = $('confirmPasswordInput').value.trim();
    const resEl = $('passwordResult');
    resEl.className = 'inline-status';

    if (p1.length < 4) {
      resEl.className = 'inline-status is-error';
      resEl.textContent = 'Kata laluan mesti sekurang-kurangnya 4 aksara.';
      return;
    }
    if (p1 !== p2) {
      resEl.className = 'inline-status is-error';
      resEl.textContent = 'Pengesahan kata laluan tidak sepadan.';
      return;
    }

    resEl.textContent = 'Menyimpan kata laluan baharu...';
    try {
      const res = await callVideoApi({
        action: 'change_password',
        password: adminPassword,
        newPassword: p1,
      });
      if (!res.ok) throw new Error(res.data?.error || 'Gagal menukar kata laluan.');
      adminPassword = p1;
      try {
        sessionStorage.setItem(VIDEO_ADMIN_PASS_SESSION_KEY, p1);
      } catch {
        // ignore
      }
      $('newPasswordInput').value = '';
      $('confirmPasswordInput').value = '';
      resEl.className = 'inline-status is-ok';
      resEl.textContent = '✅ Kata laluan baharu berjaya disimpan di pelayan!';
      showToast('Kata laluan dikemas kini!');
    } catch (err) {
      resEl.className = 'inline-status is-error';
      resEl.textContent = `✕ ${err.message}`;
    }
  });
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
    const result = await loginWithPassword(savedPass).catch(() => ({ ok: false }));
    if (!result.ok) {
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
