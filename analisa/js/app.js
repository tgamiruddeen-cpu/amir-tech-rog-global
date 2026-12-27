import {
  WORKSHOP,
  PRIMARY_SYMPTOMS,
  TIMING_OPTIONS,
  SERVICE_HISTORY_OPTIONS,
  EXTRA_SIGNS,
  VEHICLE_BRANDS,
  VEHICLE_TYPES,
  REFERENCE_PRICING,
} from './data.js?v=7';
import {
  analyzeAircond,
  getWorkshopStatus,
  normalizeMalaysianPhone,
} from './engine.js?v=7';
import {
  getCachedAnalisaStats,
  initAnalisaCounter,
  trackAnalisaCompleted,
  saveAnalisaLead,
} from './analytics.js?v=7';

const STORAGE_HISTORY = 'amirtech_ac_history_v1';
const STORAGE_THEME = 'amirtech_ac_theme_v1';
const MAX_HISTORY = 20;

const state = {
  tab: 'analisa',
  view: 'welcome', // 'welcome' | 'wizard' | 'result'
  step: 1,
  form: createEmptyForm(),
  currentResult: null,
  history: loadHistory(),
  appStats: getCachedAnalisaStats(),
  deferredInstallPrompt: null,
  isStandalone: window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true,
};

function createEmptyForm() {
  return {
    primarySymptom: '',
    timing: '',
    serviceHistory: '',
    extraSigns: [],
    vehicleType: 'petrol_diesel',
    brand: '',
    model: '',
    year: '',
    customerName: '',
    customerPhone: '',
    notes: '',
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function iconSvg(name) {
  const icons = {
    thermometer: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"></path>',
    traffic: '<rect x="7" y="2" width="10" height="20" rx="4"></rect><circle cx="12" cy="7" r="1.5"></circle><circle cx="12" cy="12" r="1.5"></circle><circle cx="12" cy="17" r="1.5"></circle>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z"></path>',
    clock: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"></path><path d="M9.6 4.6A2 2 0 1 1 11 8H2"></path><path d="M12.6 19.4A2 2 0 1 0 14 16H2"></path>',
    split: '<path d="M16 3h5v5"></path><path d="M8 3H3v5"></path><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"></path><path d="m15 9 6-6"></path>',
    droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>',
    check: '<polyline points="20 6 9 17 4 12"></polyline>',
    arrowLeft: '<path d="m15 18-6-6 6-6"></path>',
    arrowRight: '<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path>',
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"></path>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>',
    map: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle>',
    nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>',
    globe: '<circle cx="12" cy="12" r="10"></circle><path d="M2 12h20"></path><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"></path>',
    clockAlt: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"></path>',
    info: '<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path>',
  };
  return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name] || icons.info}</svg>`;
}

// LocalStorage helpers
function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_HISTORY, JSON.stringify(state.history.slice(0, MAX_HISTORY)));
  } catch {
    // Ignore storage quota errors gracefully
  }
  updateHistoryBadge();
}

function addHistoryItem(result) {
  state.history = [result, ...state.history.filter((item) => item.id !== result.id)].slice(0, MAX_HISTORY);
  saveHistory();
}

function updateHistoryBadge() {
  const badge = document.getElementById('historyBadge');
  if (!badge) return;
  if (state.history.length > 0) {
    badge.textContent = String(state.history.length);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// Theme
function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_THEME);
  } catch {
    saved = null;
  }
  applyTheme(saved === 'light' ? 'light' : 'dark');
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (theme === 'light') {
    sun?.classList.add('hidden');
    moon?.classList.remove('hidden');
    metaTheme?.setAttribute('content', '#f3f8fc');
  } else {
    sun?.classList.remove('hidden');
    moon?.classList.add('hidden');
    metaTheme?.setAttribute('content', '#050a15');
  }
  try {
    localStorage.setItem(STORAGE_THEME, theme);
  } catch {
    // Ignore
  }
}

// Toast
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Workshop Status
function updateWorkshopStatusUI() {
  const status = getWorkshopStatus(new Date());
  const pill = document.getElementById('workshopStatusPill');
  const shortEl = document.getElementById('workshopStatusShort');
  if (pill) {
    pill.setAttribute('data-status', status.status);
    pill.setAttribute('title', status.label);
  }
  if (shortEl) {
    shortEl.textContent = status.shortLabel;
  }
  return status;
}

function formatStatVal(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '--';
  return value.toLocaleString('ms-MY');
}

function renderAnalisaStatsCardHtml() {
  const s = state.appStats;
  return `
    <div class="card stats-card" aria-label="Statistik Aplikasi Analisa Pantas">
      <h3 class="card-title">Statistik Aplikasi</h3>
      <div class="stats-grid">
        <div class="stat-tile">
          <span class="stat-val accent" data-stat="total_visits">${formatStatVal(s?.total_visits)}</span>
          <span class="stat-lbl">Pelawat App</span>
        </div>
        <div class="stat-tile">
          <span class="stat-val gold" data-stat="today_visits">${formatStatVal(s?.today_visits)}</span>
          <span class="stat-lbl">Hari Ini</span>
        </div>
        <div class="stat-tile">
          <span class="stat-val aurora" data-stat="total_analyses">${formatStatVal(s?.total_analyses)}</span>
          <span class="stat-lbl">Analisa Selesai</span>
        </div>
      </div>
      <p class="stats-note">Kiraan khusus untuk Aplikasi Analisa Pantas (asing daripada laman utama amirtechrog.my). Tiada alamat IP disimpan.</p>
    </div>
  `;
}

function updateStatsDom(stats) {
  if (!stats) return;
  state.appStats = stats;
  document.querySelectorAll('[data-stat]').forEach((el) => {
    const key = el.dataset.stat;
    if (Object.prototype.hasOwnProperty.call(stats, key)) {
      el.textContent = formatStatVal(stats[key]);
    }
  });
}

// Formats
function formatDateMy(iso) {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ms-MY', {
      timeZone: 'Asia/Kuala_Lumpur',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso;
  }
}

function getSymptomLabel(id) {
  return PRIMARY_SYMPTOMS.find((s) => s.id === id)?.label || id;
}

function isIosSafari() {
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  return isIos;
}

// Tab switching
function switchTab(tabName) {
  state.tab = tabName;
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  if (tabName === 'analisa') renderAnalisa();
  if (tabName === 'sejarah') renderSejarah();
  if (tabName === 'bengkel') renderBengkel();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Render: Tab 1 (Analisa)
function renderAnalisa() {
  const container = document.getElementById('analisaContainer');
  if (!container) return;

  if (state.view === 'welcome') {
    container.innerHTML = renderWelcomeHtml();
    bindWelcomeEvents(container);
  } else if (state.view === 'wizard') {
    container.innerHTML = renderWizardHtml();
    bindWizardEvents(container);
  } else if (state.view === 'result' && state.currentResult) {
    container.innerHTML = renderResultHtml(state.currentResult);
    bindResultEvents(container, state.currentResult);
    // Animate probability bars after frame paint
    requestAnimationFrame(() => {
      container.querySelectorAll('.bar-fill[data-pct]').forEach((bar) => {
        bar.style.width = `${bar.dataset.pct}%`;
      });
    });
  }
}

function renderWelcomeHtml() {
  const quickSymptoms = PRIMARY_SYMPTOMS.filter((s) => s.quickLabel);
  const showInstall = !state.isStandalone && (state.deferredInstallPrompt || isIosSafari() || true);

  return `
    <div class="card hero-card">
      <div class="hero-eyebrow">SEMAK AWAL · 4 LANGKAH MUDAH</div>
      <h1 class="hero-title">Kenal pasti punca <span class="grad">aircond kereta</span> sebelum ke bengkel</h1>
      <p class="hero-desc">Jawab 4 soalan mudah tanpa istilah teknikal. Dapatkan kemungkinan punca, tahap kecemasan & rujukan kos sebenar dari AMIR TECH ROG GLOBAL.</p>

      <div class="hero-meta">
        <div class="meta-box">
          <span class="meta-val">~45 saat</span>
          <span class="meta-lbl">Masa semakan</span>
        </div>
        <div class="meta-box">
          <span class="meta-val">Percuma</span>
          <span class="meta-lbl">Analisa awal</span>
        </div>
        <div class="meta-box">
          <span class="meta-val">1-Klik</span>
          <span class="meta-lbl">Hantar WhatsApp</span>
        </div>
      </div>

      <button id="startWizardBtn" type="button" class="btn btn-primary">
        <span>Mula Analisa Sekarang</span>
        ${iconSvg('arrowRight')}
      </button>
    </div>

    <div class="section-label">
      <span>Mula Pantas (1 Tekan)</span>
      <span>Terus ke Langkah 2</span>
    </div>
    <div class="chip-wrap">
      ${quickSymptoms
        .map(
          (s) => `<button type="button" class="chip-btn" data-quick="${escapeHtml(s.id)}">${escapeHtml(s.quickLabel)}</button>`
        )
        .join('')}
    </div>

    ${
      showInstall && !state.isStandalone
        ? `
      <div class="install-banner">
        <div class="install-info">
          <strong>Pasang Aplikasi di Telefon</strong>
          <span>Buka lebih pantas & boleh guna walaupun tiada internet</span>
        </div>
        <button id="installPwaBtn" type="button" class="install-btn install-led"><span class="led-dot" aria-hidden="true"></span><span>Pasang</span></button>
      </div>
    `
        : ''
    }

    ${renderAnalisaStatsCardHtml()}

    <div class="trust-note">
      <span class="info-icon">${iconSvg('info')}</span>
      <span>${escapeHtml(WORKSHOP.tagline)} Keputusan ini adalah saringan awal sebelum pemeriksaan tekanan & fizikal di bengkel.</span>
    </div>
  `;
}

function bindWelcomeEvents(container) {
  container.querySelector('#startWizardBtn')?.addEventListener('click', () => {
    state.form = createEmptyForm();
    state.step = 1;
    state.view = 'wizard';
    renderAnalisa();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  container.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.form = createEmptyForm();
      state.form.primarySymptom = btn.dataset.quick;
      state.step = 2;
      state.view = 'wizard';
      renderAnalisa();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  container.querySelector('#installPwaBtn')?.addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        showToast('Aplikasi sedang dipasang!');
      }
      state.deferredInstallPrompt = null;
      renderAnalisa();
      return;
    }
    if (isIosSafari()) {
      document.getElementById('iosModal')?.classList.remove('hidden');
      return;
    }
    showToast('Guna menu pelayar (⋮) → "Install app" / "Add to Home screen"');
  });
}

function renderWizardHtml() {
  const pct = (state.step / 4) * 100;
  let stepBody = '';

  if (state.step === 1) {
    stepBody = `
      <h2 class="wizard-heading">Apakah masalah utama aircond kereta anda?</h2>
      <p class="wizard-sub">Pilih satu simptom yang paling tepat dengan keadaan sekarang.</p>
      <div class="option-list">
        ${PRIMARY_SYMPTOMS.map((item) => {
          const active = state.form.primarySymptom === item.id;
          return `
            <button type="button" class="option-card ${active ? 'selected' : ''}" data-symptom="${escapeHtml(item.id)}">
              <span class="option-icon">${iconSvg(item.icon)}</span>
              <span class="option-body">
                <span class="option-title">${escapeHtml(item.label)}</span>
                <span class="option-desc">${escapeHtml(item.desc)}</span>
              </span>
              <span class="option-check">${active ? iconSvg('check') : ''}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="wizard-footer">
        <button id="nextBtn" type="button" class="btn btn-primary" ${state.form.primarySymptom ? '' : 'disabled'}>
          <span>Seterusnya</span>
          ${iconSvg('arrowRight')}
        </button>
      </div>
    `;
  } else if (state.step === 2) {
    stepBody = `
      <h2 class="wizard-heading">Bila masalah ini berlaku & sejarah servis?</h2>
      <p class="wizard-sub">Ini membantu kami bezakan antara gas bocor, kipas lemah atau sistem kotor.</p>

      <div class="wizard-group">
        <span class="group-label">A. Bila paling kerap terasa?</span>
        <div class="pill-grid">
          ${TIMING_OPTIONS.map((item) => {
            const active = state.form.timing === item.id;
            return `
              <button type="button" class="pill-option ${active ? 'selected' : ''}" data-timing="${escapeHtml(item.id)}">
                <span class="option-body">
                  <span class="option-title">${escapeHtml(item.label)}</span>
                  <span class="option-desc">${escapeHtml(item.desc)}</span>
                </span>
                <span class="option-check">${active ? iconSvg('check') : ''}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="wizard-group">
        <span class="group-label">B. Rekod servis terakhir <span class="group-hint">(pilihan)</span></span>
        <div class="pill-grid">
          ${SERVICE_HISTORY_OPTIONS.map((item) => {
            const active = state.form.serviceHistory === item.id;
            return `
              <button type="button" class="pill-option ${active ? 'selected' : ''}" data-history="${escapeHtml(item.id)}">
                <span class="option-body">
                  <span class="option-title">${escapeHtml(item.label)}</span>
                  <span class="option-desc">${escapeHtml(item.desc)}</span>
                </span>
                <span class="option-check">${active ? iconSvg('check') : ''}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="wizard-footer">
        <button id="nextBtn" type="button" class="btn btn-primary" ${state.form.timing ? '' : 'disabled'}>
          <span>Seterusnya</span>
          ${iconSvg('arrowRight')}
        </button>
      </div>
    `;
  } else if (state.step === 3) {
    stepBody = `
      <h2 class="wizard-heading">Ada tanda tambahan di bawah?</h2>
      <p class="wizard-sub">Boleh pilih lebih daripada satu. Jika tiada, pilih "Tiada tanda tambahan".</p>
      <div class="option-list">
        ${EXTRA_SIGNS.map((item) => {
          const active = state.form.extraSigns.includes(item.id);
          return `
            <button type="button" class="option-card ${active ? 'selected' : ''}" data-sign="${escapeHtml(item.id)}">
              <span class="option-body">
                <span class="option-title">${escapeHtml(item.label)}</span>
              </span>
              <span class="option-check square">${active ? iconSvg('check') : ''}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="wizard-footer">
        <button id="nextBtn" type="button" class="btn btn-primary">
          <span>Seterusnya</span>
          ${iconSvg('arrowRight')}
        </button>
      </div>
    `;
  } else if (state.step === 4) {
    stepBody = `
      <h2 class="wizard-heading">Maklumat ringkas kenderaan anda</h2>
      <p class="wizard-sub">Maklumat ini memudahkan pasukan AMIR TECH buat persediaan sebelum anda sampai.</p>

      <div class="wizard-group">
        <span class="group-label">Jenis Kenderaan</span>
        <div class="segmented">
          ${VEHICLE_TYPES.map((vt) => {
            const active = state.form.vehicleType === vt.id;
            return `
              <button type="button" class="seg-btn ${active ? 'selected' : ''}" data-vtype="${escapeHtml(vt.id)}">
                <strong>${escapeHtml(vt.label)}</strong>
                <span>${escapeHtml(vt.badge)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="wizard-group">
        <span class="group-label">Jenama Kereta <span class="group-hint">(pilihan)</span></span>
        <div class="chip-wrap">
          ${VEHICLE_BRANDS.map((brand) => {
            const active = state.form.brand === brand;
            return `<button type="button" class="chip-btn ${active ? 'active' : ''}" data-brand="${escapeHtml(brand)}">${escapeHtml(brand)}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="field-row">
        <div class="field">
          <label for="modelInput">Model Kereta *</label>
          <input id="modelInput" type="text" class="input" placeholder="Contoh: Myvi 1.5 / City / X50" value="${escapeHtml(state.form.model)}" autocomplete="off" required />
          <span id="modelError" class="field-error hidden"></span>
        </div>
        <div class="field">
          <label for="yearInput">Tahun *</label>
          <input id="yearInput" type="text" inputmode="numeric" maxlength="4" class="input" placeholder="Contoh: 2020" value="${escapeHtml(state.form.year)}" autocomplete="off" required />
          <span id="yearError" class="field-error hidden"></span>
        </div>
      </div>

      <div class="field">
        <label for="nameInput">Nama Anda <span class="group-hint">(pilihan)</span></label>
        <input id="nameInput" type="text" class="input" placeholder="Contoh: En. Amir" value="${escapeHtml(state.form.customerName)}" autocomplete="name" />
      </div>

      <div class="field">
        <label for="phoneInput">No. Telefon / WhatsApp Anda * <span class="group-hint">(untuk AMIR TECH hubungi semula di WhatsApp)</span></label>
        <input id="phoneInput" type="tel" inputmode="tel" class="input" placeholder="Contoh: 013-123 4567" value="${escapeHtml(state.form.customerPhone)}" autocomplete="tel" required />
        <span id="phoneError" class="field-error hidden"></span>
      </div>

      <div class="field">
        <label for="notesInput">Nota Tambahan <span class="group-hint">(pilihan)</span></label>
        <textarea id="notesInput" class="textarea" placeholder="Contoh: Dah tukar relay minggu lepas, tapi masih tak sejuk...">${escapeHtml(state.form.notes)}</textarea>
      </div>

      <div class="wizard-footer">
        <button id="submitAnalysisBtn" type="button" class="btn btn-whatsapp">
          ${iconSvg('whatsapp')}
          <span>Lihat Keputusan & Hantar WhatsApp →</span>
        </button>
        <p class="submit-hint">Keputusan analisa beserta model, tahun & masalah kereta anda akan terus dibuka dalam WhatsApp AMIR TECH (${escapeHtml(WORKSHOP.phoneDisplay)}).</p>
      </div>
    `;
  }

  return `
    <div class="wizard-top">
      <button id="wizardBackBtn" type="button" class="back-btn">
        ${iconSvg('arrowLeft')}
        <span>Kembali</span>
      </button>
      <span class="step-counter">LANGKAH ${state.step} / 4</span>
    </div>
    <div class="progress-track">
      <div class="progress-fill" style="width: ${pct}%"></div>
    </div>
    <div class="card">
      ${stepBody}
    </div>
  `;
}

function bindWizardEvents(container) {
  container.querySelector('#wizardBackBtn')?.addEventListener('click', () => {
    if (state.step === 1) {
      state.view = 'welcome';
    } else {
      state.step -= 1;
    }
    renderAnalisa();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  if (state.step === 1) {
    container.querySelectorAll('[data-symptom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.form.primarySymptom = btn.dataset.symptom;
        renderAnalisa();
      });
    });
    container.querySelector('#nextBtn')?.addEventListener('click', () => {
      if (!state.form.primarySymptom) return;
      state.step = 2;
      renderAnalisa();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } else if (state.step === 2) {
    container.querySelectorAll('[data-timing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.form.timing = btn.dataset.timing;
        renderAnalisa();
      });
    });
    container.querySelectorAll('[data-history]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.history;
        state.form.serviceHistory = state.form.serviceHistory === val ? '' : val;
        renderAnalisa();
      });
    });
    container.querySelector('#nextBtn')?.addEventListener('click', () => {
      if (!state.form.timing) return;
      state.step = 3;
      renderAnalisa();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } else if (state.step === 3) {
    container.querySelectorAll('[data-sign]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sign;
        if (id === 'tiada') {
          state.form.extraSigns = state.form.extraSigns.includes('tiada') ? [] : ['tiada'];
        } else {
          const filtered = state.form.extraSigns.filter((s) => s !== 'tiada');
          if (filtered.includes(id)) {
            state.form.extraSigns = filtered.filter((s) => s !== id);
          } else {
            state.form.extraSigns = [...filtered, id];
          }
        }
        renderAnalisa();
      });
    });
    container.querySelector('#nextBtn')?.addEventListener('click', () => {
      state.step = 4;
      renderAnalisa();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  } else if (state.step === 4) {
    container.querySelectorAll('[data-vtype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.form.vehicleType = btn.dataset.vtype;
        renderAnalisa();
      });
    });
    container.querySelectorAll('[data-brand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const brand = btn.dataset.brand;
        state.form.brand = state.form.brand === brand ? '' : brand;
        renderAnalisa();
      });
    });
    container.querySelector('#modelInput')?.addEventListener('input', (e) => {
      state.form.model = e.target.value;
      const errEl = container.querySelector('#modelError');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
      }
      e.target.classList.remove('invalid');
    });
    container.querySelector('#yearInput')?.addEventListener('input', (e) => {
      const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
      e.target.value = digits;
      state.form.year = digits;
      const errEl = container.querySelector('#yearError');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
      }
      e.target.classList.remove('invalid');
    });
    container.querySelector('#nameInput')?.addEventListener('input', (e) => {
      state.form.customerName = e.target.value;
    });
    container.querySelector('#phoneInput')?.addEventListener('input', (e) => {
      state.form.customerPhone = e.target.value;
      const errEl = container.querySelector('#phoneError');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
      }
      e.target.classList.remove('invalid');
    });
    container.querySelector('#notesInput')?.addEventListener('input', (e) => {
      state.form.notes = e.target.value;
    });
    container.querySelector('#submitAnalysisBtn')?.addEventListener('click', () => {
      let firstInvalid = null;

      if (state.form.model.trim().length < 2) {
        const modelInput = container.querySelector('#modelInput');
        const errEl = container.querySelector('#modelError');
        if (errEl) {
          errEl.textContent = 'Sila masukkan model kereta (contoh: Myvi 1.5)';
          errEl.classList.remove('hidden');
        }
        if (modelInput) {
          modelInput.classList.add('invalid');
          if (!firstInvalid) firstInvalid = modelInput;
        }
      }

      if (!/^(19[7-9]\d|20[0-3]\d)$/.test(state.form.year.trim())) {
        const yearInput = container.querySelector('#yearInput');
        const errEl = container.querySelector('#yearError');
        if (errEl) {
          errEl.textContent = 'Masukkan tahun sah (contoh: 2020)';
          errEl.classList.remove('hidden');
        }
        if (yearInput) {
          yearInput.classList.add('invalid');
          if (!firstInvalid) firstInvalid = yearInput;
        }
      }

      const normalized = normalizeMalaysianPhone(state.form.customerPhone);
      if (!normalized) {
        const phoneInput = container.querySelector('#phoneInput');
        const errEl = container.querySelector('#phoneError');
        if (errEl) {
          errEl.textContent = 'Sila masukkan nombor telefon / WhatsApp yang sah (contoh: 013-123 4567)';
          errEl.classList.remove('hidden');
        }
        if (phoneInput) {
          phoneInput.classList.add('invalid');
          if (!firstInvalid) firstInvalid = phoneInput;
        }
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      try {
        const result = analyzeAircond(state.form);
        state.currentResult = result;
        addHistoryItem(result);
        trackAnalisaCompleted(updateStatsDom);
        saveAnalisaLead(result);
        // Open WhatsApp synchronously inside click gesture so browsers allow it
        try {
          window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
        } catch {
          // User can still tap the prominent WhatsApp CTA on the Result screen
        }
        state.view = 'result';
        renderAnalisa();
        showToast('Membuka WhatsApp dengan laporan lengkap…');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        showToast(err.message || 'Sila lengkapkan pilihan simptom.');
      }
    });
  }
}

function renderResultHtml(result) {
  const carBase = [result.input.brand, result.input.model].filter(Boolean).join(' ').trim() || 'Kenderaan tidak dinyatakan';
  const carTitle = result.input.year ? `${carBase} (${result.input.year})` : carBase;
  const typeLabel = result.input.vehicleType === 'hybrid_ev' ? 'Hybrid / EV' : 'Petrol / Diesel';

  return `
    <div class="wizard-top">
      <button id="backHomeBtn" type="button" class="back-btn">
        ${iconSvg('arrowLeft')}
        <span>Laman Utama</span>
      </button>
      <span class="step-counter">LAPORAN AWAL</span>
    </div>

    <div class="urgency-banner" data-level="${escapeHtml(result.urgency.level)}">
      <span class="urgency-badge">${escapeHtml(result.urgency.badge)}</span>
      <h2 class="urgency-title">${escapeHtml(result.urgency.title)}</h2>
      <p class="urgency-advice">${escapeHtml(result.urgency.advice)}</p>
    </div>

    <div class="wa-ready-card">
      <strong>Laporan Lengkap Sedia Dihantar ke WhatsApp</strong>
      <p>Tekan butang di bawah jika WhatsApp tidak dibuka secara automatik — semua butiran kereta (${escapeHtml(carTitle)}), masalah & keputusan analisa sudah diisikan.</p>
      <a href="${escapeHtml(result.whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
        ${iconSvg('whatsapp')}
        <span>Hantar Laporan ke WhatsApp (${escapeHtml(WORKSHOP.phoneDisplay)}) ↗</span>
      </a>
    </div>

    ${
      result.hybridEvAdvisory
        ? `
      <div class="ev-callout">
        <strong>${escapeHtml(result.hybridEvAdvisory.title)}</strong>
        <p>${escapeHtml(result.hybridEvAdvisory.body)}</p>
      </div>
    `
        : ''
    }

    <div class="result-meta">
      <span class="meta-chip">${escapeHtml(carTitle)}</span>
      <span class="meta-chip">${escapeHtml(typeLabel)}</span>
      ${result.input.customerPhone ? `<span class="meta-chip">WhatsApp: ${escapeHtml(result.input.customerPhone)}</span>` : ''}
      <span class="meta-chip">${escapeHtml(formatDateMy(result.createdAt))}</span>
    </div>

    <div class="card">
      <h3 class="card-title">Kemungkinan Punca Kerosakan</h3>
      <p class="card-subtitle">Disusun berdasarkan simptom yang anda pilih — disahkan semula dengan pemeriksaan fizikal di bengkel.</p>
      ${result.topCauses
        .map(
          (cause, idx) => `
        <div class="cause-item ${idx === 0 ? 'primary' : ''}">
          <div class="cause-top">
            <div>
              <span class="cause-rank">${idx === 0 ? '★ Punca Utama' : `Kemungkinan #${idx + 1}`}</span>
              <h4 class="cause-title">${escapeHtml(cause.title)}</h4>
            </div>
            <span class="cause-pct">${cause.percentage}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" data-pct="${cause.percentage}"></div>
          </div>
          <p class="cause-explain">${escapeHtml(cause.plainExplanation)}</p>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="card">
      <h3 class="card-title">Rujukan Anggaran Kos (amirtechrog.my)</h3>
      <p class="card-subtitle">Anggaran awal mengikut jenis komponen yang berkaitan — bukan sebut harga muktamad.</p>
      <div class="price-list">
        ${result.estimatedCosts
          .map(
            (cost) => `
          <div class="price-row">
            <span class="price-label">${escapeHtml(cost.label)}</span>
            <span class="price-val">${escapeHtml(cost.range)}</span>
          </div>
        `
          )
          .join('')}
      </div>
      <p class="disclaimer">Harga sebenar disahkan selepas bacaan tekanan & pemeriksaan fizikal oleh bengkel. Sila tanya pihak bengkel mengenai terma jaminan kerja sebelum bersetuju.</p>
    </div>

    <div class="card">
      <h3 class="card-title">Tip Sementara Sebelum ke Bengkel</h3>
      <ul class="clean-list">
        ${result.temporaryTips
          .map(
            (tip, i) => `
          <li>
            <span class="bullet-dot warn">${i + 1}</span>
            <span>${escapeHtml(tip)}</span>
          </li>
        `
          )
          .join('')}
      </ul>
    </div>

    <div class="card">
      <h3 class="card-title">Apa yang AMIR TECH Akan Periksa</h3>
      <ul class="clean-list">
        ${result.workshopChecks
          .map(
            (check) => `
          <li>
            <span class="bullet-dot">${iconSvg('check')}</span>
            <span>${escapeHtml(check)}</span>
          </li>
        `
          )
          .join('')}
      </ul>
    </div>

    <div class="result-actions">
      <a href="${escapeHtml(result.whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">
        ${iconSvg('whatsapp')}
        <span>Hantar Laporan ke WhatsApp (${escapeHtml(WORKSHOP.phoneDisplay)})</span>
      </a>
      <button id="copyReportBtn" type="button" class="btn btn-secondary">
        ${iconSvg('copy')}
        <span>Salin Teks Laporan</span>
      </button>
      <div class="btn-row">
        <a href="${escapeHtml(WORKSHOP.wazeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
          ${iconSvg('nav')}
          <span>Waze</span>
        </a>
        <a href="${escapeHtml(WORKSHOP.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
          ${iconSvg('map')}
          <span>Google Maps</span>
        </a>
      </div>
      <button id="newAnalysisBtn" type="button" class="btn btn-ghost">Buat Analisa Baru</button>
    </div>
  `;
}

function bindResultEvents(container, result) {
  container.querySelector('#backHomeBtn')?.addEventListener('click', () => {
    state.view = 'welcome';
    renderAnalisa();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  container.querySelector('#newAnalysisBtn')?.addEventListener('click', () => {
    state.form = createEmptyForm();
    state.step = 1;
    state.view = 'wizard';
    renderAnalisa();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  container.querySelector('#copyReportBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(result.whatsappText);
      showToast('Laporan berjaya disalin!');
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = result.whatsappText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Laporan berjaya disalin!');
    }
  });
}

// Render: Tab 2 (Sejarah)
function renderSejarah() {
  const container = document.getElementById('sejarahContainer');
  if (!container) return;

  if (state.history.length === 0) {
    container.innerHTML = `
      <div class="card empty-state">
        <div class="option-icon" style="margin: 0 auto;">${iconSvg('clockAlt')}</div>
        <h3>Belum ada rekod analisa</h3>
        <p>Semua semakan yang anda buat akan disimpan di telefon ini supaya mudah ditunjukkan kepada pasukan AMIR TECH di bengkel.</p>
        <button id="emptyStartBtn" type="button" class="btn btn-primary btn-sm" style="max-width: 240px; margin: 0 auto;">Mula Analisa Pertama</button>
      </div>
    `;
    container.querySelector('#emptyStartBtn')?.addEventListener('click', () => {
      state.form = createEmptyForm();
      state.step = 1;
      state.view = 'wizard';
      switchTab('analisa');
    });
    return;
  }

  container.innerHTML = `
    <div class="history-header">
      <h2>Sejarah Analisa (${state.history.length})</h2>
      <button id="clearHistoryBtn" type="button" class="del-btn">Padam semua</button>
    </div>
    ${state.history
      .map((item) => {
        const carBase = [item.input.brand, item.input.model].filter(Boolean).join(' ').trim() || 'Kenderaan tidak dinyatakan';
        const carTitle = item.input.year ? `${carBase} (${item.input.year})` : carBase;
        const topCause = item.topCauses?.[0];
        return `
        <div class="history-card" role="button" tabindex="0" data-open-id="${escapeHtml(item.id)}">
          <div class="history-row">
            <span class="history-car">${escapeHtml(carTitle)}</span>
            <span class="history-date">${escapeHtml(formatDateMy(item.createdAt))}</span>
          </div>
          <span class="history-symptom">${escapeHtml(getSymptomLabel(item.input.primarySymptom))}</span>
          ${item.input.customerPhone ? `<span class="history-symptom">WhatsApp: ${escapeHtml(item.input.customerPhone)}</span>` : ''}
          ${topCause ? `<span class="history-cause">${escapeHtml(topCause.title)} (${topCause.percentage}%)</span>` : ''}
          <div class="history-footer">
            <span class="tag-sm" data-level="${escapeHtml(item.urgency.level)}">${escapeHtml(item.urgency.badge)}</span>
            <button type="button" class="del-btn" data-del-id="${escapeHtml(item.id)}">Padam</button>
          </div>
        </div>
      `;
      })
      .join('')}
  `;

  container.querySelector('#clearHistoryBtn')?.addEventListener('click', () => {
    if (!window.confirm('Padam semua rekod sejarah analisa dari telefon ini?')) return;
    state.history = [];
    saveHistory();
    renderSejarah();
    showToast('Semua sejarah dipadam');
  });

  container.querySelectorAll('[data-del-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.delId;
      state.history = state.history.filter((item) => item.id !== id);
      saveHistory();
      renderSejarah();
      showToast('Rekod dipadam');
    });
  });

  container.querySelectorAll('[data-open-id]').forEach((card) => {
    const open = () => {
      const found = state.history.find((item) => item.id === card.dataset.openId);
      if (!found) return;
      state.currentResult = found;
      state.view = 'result';
      switchTab('analisa');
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

// Render: Tab 3 (Bengkel)
function renderBengkel() {
  const container = document.getElementById('bengkelContainer');
  if (!container) return;

  const status = updateWorkshopStatusUI();
  const generalWaUrl = `https://wa.me/${WORKSHOP.whatsappNumber}?text=${encodeURIComponent(
    `Salam ${WORKSHOP.name}, saya ingin bertanya mengenai pemeriksaan aircond kereta.`
  )}`;

  container.innerHTML = `
    <div class="card">
      <div class="workshop-hero">
        <img src="./assets/amir-tech-logo.jpg" alt="Logo AMIR TECH ROG GLOBAL" class="workshop-logo" width="64" height="64" />
        <div>
          <h2>${escapeHtml(WORKSHOP.name)}</h2>
          <div class="workshop-ssm">SSM: ${escapeHtml(WORKSHOP.ssm)}</div>
        </div>
      </div>

      <p class="workshop-tagline">"${escapeHtml(WORKSHOP.tagline)}"</p>

      <div class="status-pill" data-status="${escapeHtml(status.status)}" style="margin-bottom: 12px;">
        <span class="status-dot"></span>
        <span>${escapeHtml(status.label)}</span>
      </div>

      <div class="info-row">
        <span class="info-icon">${iconSvg('clockAlt')}</span>
        <span>${escapeHtml(WORKSHOP.hoursSummary)}</span>
      </div>

      <div class="info-row">
        <span class="info-icon">${iconSvg('map')}</span>
        <span>${escapeHtml(WORKSHOP.address)}</span>
      </div>

      <div class="info-row">
        <span class="info-icon">${iconSvg('phone')}</span>
        <span>WhatsApp: <strong>${escapeHtml(WORKSHOP.phoneDisplay)}</strong></span>
      </div>

      <div class="action-grid">
        <a href="${escapeHtml(generalWaUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
          ${iconSvg('whatsapp')}
          <span>WhatsApp</span>
        </a>
        <a href="${escapeHtml(WORKSHOP.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
          ${iconSvg('globe')}
          <span>amirtechrog.my</span>
        </a>
        <a href="${escapeHtml(WORKSHOP.wazeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
          ${iconSvg('nav')}
          <span>Waze</span>
        </a>
        <a href="${escapeHtml(WORKSHOP.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
          ${iconSvg('map')}
          <span>Google Maps</span>
        </a>
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">Rujukan Harga Servis & Komponen</h3>
      <p class="card-subtitle">Sumber rujukan dari laman rasmi amirtechrog.my.</p>
      <div class="price-list">
        ${REFERENCE_PRICING.map(
          (row) => `
          <div class="price-row">
            <div>
              <span class="price-label">${escapeHtml(row.item)}</span>
              <span class="price-note">${escapeHtml(row.note)}</span>
            </div>
            <span class="price-val">${escapeHtml(row.price)}</span>
          </div>
        `
        ).join('')}
      </div>
      <p class="disclaimer">Harga muktamad dan terma jaminan kerja akan disahkan terus oleh pihak bengkel selepas pemeriksaan fizikal kenderaan anda.</p>
    </div>

    ${renderAnalisaStatsCardHtml()}
  `;
}

// Initialization
function init() {
  initTheme();
  updateWorkshopStatusUI();
  updateHistoryBadge();
  setInterval(updateWorkshopStatusUI, 60000);

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'light' ? 'dark' : 'light');
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('closeIosModal')?.addEventListener('click', () => {
    document.getElementById('iosModal')?.classList.add('hidden');
  });

  document.getElementById('iosModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'iosModal') {
      e.target.classList.add('hidden');
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    if (state.tab === 'analisa' && state.view === 'welcome') {
      renderAnalisa();
    }
  });

  window.addEventListener('appinstalled', () => {
    state.isStandalone = true;
    state.deferredInstallPrompt = null;
    showToast('AMIR TECH AC berjaya dipasang!');
    if (state.tab === 'analisa' && state.view === 'welcome') {
      renderAnalisa();
    }
  });

  // Register Service Worker using relative path (works inside subdirectories like /analisa/)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Silent fail on insecure origins / dev setups
      });
    });
  }

  renderAnalisa();
  initAnalisaCounter(updateStatsDom);
}

init();
