/**
 * Pengawal Panel Update Video Kerja 1-Klik — AMIR TECH ROG GLOBAL
 */
import {
  DEFAULT_VIDEOS_CONFIG,
  GITHUB_TOKEN_STORAGE_KEY,
  MAX_GITHUB_VIDEO_BYTES,
  REPO_BRANCH,
  REPO_NAME,
  REPO_OWNER,
  VIDEO_ADMIN_SESSION_KEY,
  VIDEO_PREVIEW_STORAGE_KEY,
  arrayBufferToBase64,
  encodeUtf8ToBase64,
  escapeHtml,
  formatBytes,
  getMalaysiaDateIso,
  getVideoMimeType,
  isManagedUploadedAsset,
  loadLiveVideosConfig,
  mergeVideosConfig,
  parseVideoUrl,
  sanitizeVideoFilename,
  verifyAdminPassword,
} from './video-cms.js?v=1';

let state = mergeVideosConfig(DEFAULT_VIDEOS_CONFIG, {});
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

function getSavedToken() {
  try {
    return (localStorage.getItem(GITHUB_TOKEN_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

function saveToken(token) {
  try {
    if (token) localStorage.setItem(GITHUB_TOKEN_STORAGE_KEY, token.trim());
    else localStorage.removeItem(GITHUB_TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function encodeRepoPath(repoPath) {
  return String(repoPath)
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function githubRequest(token, path, options = {}) {
  const url = `https://api.github.com${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {}),
    },
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { ok: res.ok, status: res.status, body };
}

async function githubTestConnection(token) {
  if (!token) return { ok: false, message: 'Sila tampal Token GitHub terlebih dahulu.' };
  const res = await githubRequest(token, `/repos/${REPO_OWNER}/${REPO_NAME}`);
  if (!res.ok) {
    if (res.status === 401) return { ok: false, message: 'Token tidak sah atau sudah tamat tempoh.' };
    if (res.status === 403) return { ok: false, message: 'Token tiada kebenaran akses ke repo ini.' };
    if (res.status === 404) return { ok: false, message: `Repo ${REPO_OWNER}/${REPO_NAME} tidak dijumpai.` };
    return { ok: false, message: `Ralat GitHub (${res.status}): ${res.body?.message || 'Cuba semula.'}` };
  }
  const canPush = res.body?.permissions?.push === true || res.body?.permissions?.admin === true;
  if (!canPush) {
    return {
      ok: false,
      message: 'Token disambungkan tetapi tiada izin menulis (Contents: Read and write).',
    };
  }
  return {
    ok: true,
    message: `Berjaya disambungkan ke ${REPO_OWNER}/${REPO_NAME} (branch ${REPO_BRANCH}).`,
  };
}

async function githubGetFileSha(token, repoPath) {
  const encoded = encodeRepoPath(repoPath);
  const res = await githubRequest(
    token,
    `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${encoded}?ref=${encodeURIComponent(REPO_BRANCH)}`
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Gagal semak fail ${repoPath} (${res.status}): ${res.body?.message || ''}`);
  }
  return res.body?.sha || null;
}

async function githubPutFile(token, repoPath, base64Content, message) {
  const encoded = encodeRepoPath(repoPath);
  const sha = await githubGetFileSha(token, repoPath);
  const payload = {
    message,
    content: base64Content,
    branch: REPO_BRANCH,
    ...(sha ? { sha } : {}),
  };
  const res = await githubRequest(
    token,
    `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${encoded}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal simpan ${repoPath} (${res.status}): ${res.body?.message || 'Sila semak token.'}`);
  }
  return res.body;
}

async function githubDeleteFile(token, repoPath, message) {
  if (!isManagedUploadedAsset(repoPath)) {
    throw new Error('Fail ini dilindungi dan tidak boleh dipadam secara automatik.');
  }
  const cleanPath = String(repoPath).replace(/^\.\//, '');
  const sha = await githubGetFileSha(token, cleanPath);
  if (!sha) return false;
  const encoded = encodeRepoPath(cleanPath);
  const res = await githubRequest(
    token,
    `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${encoded}`,
    {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sha, branch: REPO_BRANCH }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal padam ${cleanPath} (${res.status}): ${res.body?.message || ''}`);
  }
  return true;
}

async function publishVideosJson(token, commitMessage) {
  const nextConfig = {
    version: (Number(state.version) || 1) + 1,
    updatedAt: getMalaysiaDateIso(),
    adminPassword: state.adminPassword || 'amir5037',
    videos: state.videos,
  };
  const jsonText = JSON.stringify(nextConfig, null, 2) + '\n';
  await githubPutFile(token, 'videos.json', encodeUtf8ToBase64(jsonText), commitMessage);
  state = nextConfig;
  try {
    localStorage.removeItem(VIDEO_PREVIEW_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function updateProgress(show, pct = 0, text = '') {
  const wrap = $('uploadProgressWrap');
  const fill = $('uploadProgressFill');
  const label = $('uploadProgressText');
  if (!wrap || !fill || !label) return;
  wrap.hidden = !show;
  fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  label.textContent = text;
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

async function refreshGithubBanner() {
  const banner = $('githubStatusBanner');
  const title = $('githubStatusTitle');
  const desc = $('githubStatusDesc');
  const btn = $('openSettingsShortcut');
  const token = getSavedToken();

  if (!banner || !title || !desc || !btn) return;
  if (!token) {
    banner.className = 'status-banner is-warning';
    title.textContent = 'Token GitHub belum disambungkan';
    desc.textContent = 'Sambungkan Token GitHub sekali sahaja untuk aktifkan muat naik 1-klik terus dari telefon atau komputer.';
    btn.hidden = false;
    return;
  }

  const check = await githubTestConnection(token);
  if (check.ok) {
    banner.className = 'status-banner is-ok';
    title.textContent = 'Mod 1-Klik Live Aktif';
    desc.textContent = 'Setiap video baharu atau suntingan terus diterbitkan ke amirtechrog.my.';
    btn.hidden = true;
  } else {
    banner.className = 'status-banner is-warning';
    title.textContent = 'Sambungan GitHub perlu disemak';
    desc.textContent = check.message;
    btn.hidden = false;
  }
}

function requireTokenOrRedirect() {
  const token = getSavedToken();
  if (!token) {
    switchTab('settings');
    showAlert(
      'error',
      'Sila sambungkan <strong>Token GitHub</strong> terlebih dahulu di tab <strong>Tetapan</strong> (setup sekali sahaja).'
    );
    showToast('Token GitHub diperlukan');
    return '';
  }
  return token;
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
  $('dropzoneMeta').textContent = 'Sokong fail .mp4, .webm, .mov · Saiz disyorkan bawah 24 MB';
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
  if (file.size > MAX_GITHUB_VIDEO_BYTES) {
    warn.hidden = false;
    warn.textContent = `Saiz fail (${formatBytes(file.size)}) melebihi had 24 MB GitHub. Sila mampatkan video atau muat naik ke YouTube Shorts / TikTok dahulu, kemudian guna tab "Tampal Pautan".`;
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
  const token = requireTokenOrRedirect();
  if (!token) return;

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
    let finalSourceType = 'mp4';

    if (addMode === 'upload') {
      if (!selectedUploadFile) {
        throw new Error('Sila pilih fail video (.mp4 / .webm / .mov) dahulu.');
      }
      if (selectedUploadFile.size > MAX_GITHUB_VIDEO_BYTES) {
        throw new Error('Saiz fail melebihi had 24 MB. Guna pautan TikTok / YouTube Shorts.');
      }
      updateProgress(true, 18, 'Langkah 1/2: Menyediakan fail video...');
      const buf = await selectedUploadFile.arrayBuffer();
      const base64 = arrayBufferToBase64(buf);
      const repoPath = sanitizeVideoFilename(selectedUploadFile.name);

      updateProgress(true, 45, `Langkah 1/2: Memuat naik ${selectedUploadFile.name} ke GitHub...`);
      await githubPutFile(token, repoPath, base64, `chore: tambah video kerja ${title}`);
      finalUrl = `./${repoPath}`;
      finalSourceType = 'mp4';
    } else {
      const parsed = parseVideoUrl($('videoUrlInput').value);
      if (!parsed.valid) {
        throw new Error('Pautan video tidak sah. Sila tampal URL penuh bermula dengan https://');
      }
      finalUrl = parsed.normalizedUrl;
      finalSourceType = parsed.sourceType;
      updateProgress(true, 45, 'Langkah 1/2: Pautan video disahkan...');
    }

    const newItem = {
      id: `vid-${Date.now()}`,
      active: true,
      badge,
      title,
      description,
      sourceType: finalSourceType,
      url: finalUrl,
    };

    if (putOnTop) state.videos.unshift(newItem);
    else state.videos.push(newItem);

    updateProgress(true, 80, 'Langkah 2/2: Mengemas kini senarai video di website...');
    await publishVideosJson(token, `feat: kemas kini senarai video (${title})`);
    updateProgress(true, 100, 'Siap diterbitkan!');

    $('addVideoForm').reset();
    $('newVideoBadge').value = 'VIDEO KERJA';
    $('newVideoOnTop').checked = true;
    clearSelectedFile();
    updateLinkPreview('', $('detectedBadge'), $('linkPreviewWrap'));
    updateCountBadge();
    renderManageList();

    showAlert(
      'success',
      `✅ Video <strong>${escapeHtml(title)}</strong> berjaya diterbitkan! Tunggu 30–60 saat kemudian buka <a href="https://amirtechrog.my/#galeri" target="_blank" rel="noopener noreferrer">amirtechrog.my/#galeri ↗</a> dan tekan segar semula (refresh).`
    );
    showToast('Video berjaya diterbitkan!');
  } catch (err) {
    showAlert('error', `Ralat: ${escapeHtml(err.message || 'Gagal menerbitkan video.')}`);
  } finally {
    submitBtn.disabled = false;
    setTimeout(() => updateProgress(false), 1200);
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

    card.querySelector('[data-action="delete"]')?.addEventListener('click', async () => {
      const target = state.videos[idx];
      if (!target) return;
      if (!confirm(`Padam video "${target.title}" daripada senarai?`)) return;

      let alsoDeleteFile = false;
      if (isManagedUploadedAsset(target.url) && getSavedToken()) {
        alsoDeleteFile = confirm(
          'Video ini dimuat naik melalui Panel Video. Padam juga fail asalnya daripada GitHub supaya repo kekal kemas?'
        );
      }

      state.videos.splice(idx, 1);
      renderManageList();

      if (alsoDeleteFile) {
        try {
          await githubDeleteFile(getSavedToken(), target.url, `chore: padam fail video ${target.title}`);
          showToast('Fail video lama dipadam dari GitHub');
        } catch (err) {
          showAlert('error', `Senarai dikemas kini tetapi gagal padam fail asal: ${escapeHtml(err.message)}`);
        }
      } else {
        showToast('Video dibuang dari draf — tekan Simpan & Terbitkan Semua');
      }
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

  const token = requireTokenOrRedirect();
  if (!token) {
    closeReplaceModal();
    return;
  }

  const btn = $('confirmReplaceBtn');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    let nextUrl = '';
    let nextType = 'mp4';

    if (replaceMode === 'upload') {
      const file = $('replaceFileInput').files?.[0];
      if (!file) throw new Error('Sila pilih fail video baharu.');
      if (file.size > MAX_GITHUB_VIDEO_BYTES) {
        throw new Error(`Saiz fail (${formatBytes(file.size)}) melebihi 24 MB.`);
      }
      const buf = await file.arrayBuffer();
      const repoPath = sanitizeVideoFilename(file.name);
      await githubPutFile(token, repoPath, arrayBufferToBase64(buf), `chore: ganti video ${item.title}`);
      nextUrl = `./${repoPath}`;
      nextType = 'mp4';
    } else {
      const parsed = parseVideoUrl($('replaceUrlInput').value);
      if (!parsed.valid) throw new Error('Pautan baharu tidak sah.');
      nextUrl = parsed.normalizedUrl;
      nextType = parsed.sourceType;
    }

    item.url = nextUrl;
    item.sourceType = nextType;
    await publishVideosJson(token, `feat: ganti sumber video (${item.title})`);
    closeReplaceModal();
    renderManageList();
    showAlert(
      'success',
      `✅ Sumber video untuk <strong>${escapeHtml(item.title)}</strong> berjaya diganti dan diterbitkan!`
    );
    showToast('Video berjaya diganti!');
  } catch (err) {
    errEl.hidden = false;
    errEl.textContent = err.message || 'Gagal mengganti video.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Ganti & Terbitkan';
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
  const blob = new Blob([JSON.stringify(state, null, 2) + '\n'], { type: 'application/json' });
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

async function openAdminApp() {
  $('lockGate').hidden = true;
  $('adminApp').hidden = false;
  $('githubTokenInput').value = getSavedToken();
  renderManageList();
  await refreshGithubBanner();
}

function bindEvents() {
  // Skrin Kunci
  $('lockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('lockPassword').value;
    if (verifyAdminPassword(val, state.adminPassword)) {
      $('lockError').textContent = '';
      try {
        sessionStorage.setItem(VIDEO_ADMIN_SESSION_KEY, '1');
      } catch {
        // ignore
      }
      openAdminApp();
    } else {
      $('lockError').textContent = 'Kata laluan tidak betul. Cuba semula.';
      $('lockPassword').value = '';
      $('lockPassword').focus();
    }
  });

  $('logoutBtn').addEventListener('click', () => {
    try {
      sessionStorage.removeItem(VIDEO_ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    $('adminApp').hidden = true;
    $('lockGate').hidden = false;
    $('lockPassword').value = '';
  });

  // Tab navigasi
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  $('openSettingsShortcut').addEventListener('click', () => switchTab('settings'));

  // Mod Tambah Video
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

  // Urus Video
  $('publishAllBtn').addEventListener('click', async () => {
    clearAlert();
    const token = requireTokenOrRedirect();
    if (!token) return;
    const btn = $('publishAllBtn');
    btn.disabled = true;
    try {
      await publishVideosJson(token, 'feat: kemas kini susunan & maklumat video kerja');
      showAlert(
        'success',
        '✅ Semua perubahan berjaya diterbitkan ke GitHub! Tunggu ~30–60 saat dan refresh <a href="https://amirtechrog.my/#galeri" target="_blank" rel="noopener noreferrer">amirtechrog.my/#galeri ↗</a>.'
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

  // Tetapan Token GitHub
  $('toggleTokenBtn').addEventListener('click', () => {
    const inp = $('githubTokenInput');
    const isPwd = inp.type === 'password';
    inp.type = isPwd ? 'text' : 'password';
    $('toggleTokenBtn').textContent = isPwd ? 'Sembunyi' : 'Tunjuk';
  });

  $('saveTokenBtn').addEventListener('click', async () => {
    const token = $('githubTokenInput').value.trim();
    const resEl = $('tokenResult');
    resEl.className = 'inline-status';
    resEl.textContent = 'Menguji sambungan ke GitHub...';
    const check = await githubTestConnection(token);
    if (check.ok) {
      saveToken(token);
      resEl.className = 'inline-status is-ok';
      resEl.textContent = `✅ ${check.message}`;
      showToast('Token GitHub aktif!');
      await refreshGithubBanner();
    } else {
      resEl.className = 'inline-status is-error';
      resEl.textContent = `✕ ${check.message}`;
    }
  });

  $('clearTokenBtn').addEventListener('click', async () => {
    saveToken('');
    $('githubTokenInput').value = '';
    const resEl = $('tokenResult');
    resEl.className = 'inline-status';
    resEl.textContent = 'Token telah dipadam daripada peranti ini.';
    await refreshGithubBanner();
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

    const token = requireTokenOrRedirect();
    if (!token) return;

    resEl.textContent = 'Menyimpan kata laluan baharu...';
    try {
      state.adminPassword = p1;
      await publishVideosJson(token, 'chore: kemas kini kata laluan panel video');
      $('newPasswordInput').value = '';
      $('confirmPasswordInput').value = '';
      resEl.className = 'inline-status is-ok';
      resEl.textContent = '✅ Kata laluan baharu berjaya disimpan & diterbitkan.';
      showToast('Kata laluan dikemas kini!');
    } catch (err) {
      resEl.className = 'inline-status is-error';
      resEl.textContent = `✕ ${err.message}`;
    }
  });
}

async function init() {
  bindEvents();
  const { config } = await loadLiveVideosConfig({ preferPreview: false });
  state = config;

  let unlocked = false;
  try {
    unlocked = sessionStorage.getItem(VIDEO_ADMIN_SESSION_KEY) === '1';
  } catch {
    unlocked = false;
  }

  if (unlocked) {
    await openAdminApp();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
