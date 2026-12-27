import {
  WORKSHOP,
  PRIMARY_SYMPTOMS,
  TIMING_OPTIONS,
  SERVICE_HISTORY_OPTIONS,
  EXTRA_SIGNS,
  FAULT_CATALOG,
  HYBRID_EV_ADVISORY,
} from './data.js?v=7';

const PRIMARY_WEIGHTS = {
  kurang_sejuk: {
    gas_leak: 40,
    needs_flushing: 30,
    dirty_coil_filter: 25,
    compressor_wear: 18,
  },
  sejuk_jalan_panas_berhenti: {
    condenser_fan: 55,
    compressor_wear: 22,
    gas_leak: 16,
    needs_flushing: 12,
  },
  angin_panas: {
    magnetic_clutch: 38,
    gas_leak: 34,
    compressor_wear: 28,
    electrical_blend_door: 18,
  },
  sejuk_kejap_panas: {
    txv_icing: 42,
    magnetic_clutch: 30,
    condenser_fan: 20,
    needs_flushing: 14,
  },
  angin_perlahan: {
    blower_motor: 52,
    dirty_coil_filter: 38,
    txv_icing: 16,
  },
  sebelah_sejuk: {
    gas_leak: 42,
    electrical_blend_door: 40,
    txv_icing: 16,
  },
  bau_atau_air: {
    dirty_coil_filter: 42,
    clogged_drain: 40,
    gas_leak: 10,
  },
  bunyi_pelik: {
    compressor_wear: 42,
    magnetic_clutch: 32,
    blower_motor: 24,
    condenser_fan: 20,
  },
};

const TIMING_WEIGHTS = {
  waktu_jem: {
    condenser_fan: 28,
    compressor_wear: 12,
  },
  tengah_hari_panas: {
    needs_flushing: 14,
    gas_leak: 14,
    condenser_fan: 12,
    compressor_wear: 10,
  },
  lepas_lama_guna: {
    txv_icing: 25,
    magnetic_clutch: 18,
  },
  baru_hidup: {
    magnetic_clutch: 16,
    blower_motor: 14,
    electrical_blend_door: 12,
  },
  sepanjang_masa: {
    gas_leak: 12,
    compressor_wear: 10,
    dirty_coil_filter: 8,
  },
};

const HISTORY_WEIGHTS = {
  baru_tambah_gas_cepat_habis: {
    gas_leak: 45,
  },
  tak_pernah_lama: {
    needs_flushing: 24,
    dirty_coil_filter: 18,
    gas_leak: 10,
  },
  tiba_tiba: {
    magnetic_clutch: 22,
    electrical_blend_door: 18,
    condenser_fan: 16,
    blower_motor: 14,
  },
  baru_servis: {
    electrical_blend_door: 14,
    gas_leak: 14,
    txv_icing: 12,
  },
};

const EXTRA_SIGN_WEIGHTS = {
  bunyi_ketik_tak_jalan: {
    magnetic_clutch: 40,
    electrical_blend_door: 22,
    gas_leak: 12,
  },
  bunyi_kasar_dengung: {
    compressor_wear: 45,
    magnetic_clutch: 20,
    condenser_fan: 12,
  },
  bunyi_berdesis: {
    gas_leak: 35,
    txv_icing: 28,
  },
  bunyi_blower: {
    blower_motor: 48,
    dirty_coil_filter: 15,
  },
  bau_hapak: {
    dirty_coil_filter: 42,
    clogged_drain: 16,
  },
  bau_hangit_kimia: {
    magnetic_clutch: 32,
    compressor_wear: 28,
    electrical_blend_door: 20,
  },
  air_menitik: {
    clogged_drain: 55,
    txv_icing: 22,
    dirty_coil_filter: 14,
  },
  paip_berais: {
    txv_icing: 52,
    dirty_coil_filter: 18,
    gas_leak: 14,
  },
  enjin_panas: {
    condenser_fan: 55,
  },
  lampu_ac_berkelip: {
    electrical_blend_door: 42,
    magnetic_clutch: 26,
    compressor_wear: 20,
  },
};

const URGENCY_META = {
  critical: {
    level: 'critical',
    badge: 'KECEMASAN TINGGI',
    title: 'MATIKAN A/C SEGERA & SEMAK BENGKEL',
    advice: 'Terdapat tanda risiko tinggi (suhu enjin panas, bau hangit atau bunyi kasar kompressor). Elakkan terus memasang A/C supaya tidak merosakkan enjin, belt atau komponen lain.',
  },
  moderate: {
    level: 'moderate',
    badge: 'PERLU PERHATIAN',
    title: 'PERLU SEMAKAN DI BENGKEL SEGERA',
    advice: 'Kerosakan ini boleh bertambah teruk jika dibiarkan lama atau sekadar ditambah gas tanpa mencari punca. Tempah slot pemeriksaan fizikal di bengkel secepat mungkin.',
  },
  low: {
    level: 'low',
    badge: 'TAHAP RINGAN',
    title: 'SELAMAT DIPANDU · RANCANG SERVIS',
    advice: 'Secara umumnya masih selamat dipandu untuk perjalanan harian. Anda boleh merancang pemeriksaan & servis berkala di bengkel supaya kembali sejuk dan selesa.',
  },
};

function addWeights(scores, weightMap) {
  if (!weightMap) return;
  for (const [faultId, points] of Object.entries(weightMap)) {
    if (Object.prototype.hasOwnProperty.call(scores, faultId)) {
      scores[faultId] += points;
    }
  }
}

function normalizePercentages(topItems) {
  if (topItems.length === 0) return [];
  const total = topItems.reduce((sum, item) => sum + item.score, 0);
  if (total <= 0) return [];

  // Raw integer percentages using largest-remainder rounding
  const raw = topItems.map((item) => (item.score / total) * 100);
  const ints = raw.map((v) => Math.floor(v));
  let remainder = 100 - ints.reduce((sum, v) => sum + v, 0);

  const fracOrder = raw
    .map((v, idx) => ({ idx, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    ints[fracOrder[i % fracOrder.length].idx] += 1;
  }

  // Cap top cause at 82% so we never over-promise certainty before physical inspection
  const MAX_TOP = 82;
  if (ints.length >= 2 && ints[0] > MAX_TOP) {
    let excess = ints[0] - MAX_TOP;
    ints[0] = MAX_TOP;
    if (ints.length === 2) {
      ints[1] += excess;
    } else {
      const share2 = Math.ceil(excess * 0.6);
      const share3 = excess - share2;
      ints[1] += share2;
      ints[2] += share3;
    }
  }

  return topItems.map((item, idx) => ({
    ...FAULT_CATALOG[item.id],
    score: item.score,
    percentage: ints[idx],
  }));
}

function findLabel(list, id, fallback = '-') {
  const found = list.find((item) => item.id === id);
  return found ? found.label : fallback;
}

function uniqueStrings(items, limit) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function buildEstimatedCosts(topCauses) {
  const costs = [{ label: 'Pemeriksaan / Diagnosis', range: 'RM50' }];
  const seen = new Set(['Pemeriksaan / Diagnosis']);

  for (const cause of topCauses.slice(0, 2)) {
    for (const entry of cause.estimatedServices || []) {
      if (seen.has(entry.label)) continue;
      seen.add(entry.label);
      costs.push({ label: entry.label, range: entry.range });
      if (costs.length >= 6) return costs;
    }
  }
  return costs;
}

export function normalizeMalaysianPhone(rawPhone) {
  const cleaned = String(rawPhone || '')
    .trim()
    .replace(/[\s\-()]/g, '')
    .replace(/^\+/, '');
  if (!/^\d+$/.test(cleaned)) return '';
  let digits = cleaned;
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 12) {
    digits = `60${digits.slice(1)}`;
  }
  return digits.length >= 9 && digits.length <= 15 ? digits : '';
}

export function buildWhatsAppReport(result) {
  const carParts = [result.input.brand, result.input.model].filter(Boolean).join(' ').trim();
  const carLabel = carParts || 'Tidak dinyatakan';
  const yearLabel = result.input.year || 'Tidak dinyatakan';
  const typeLabel = result.input.vehicleType === 'hybrid_ev' ? 'Hybrid / EV' : 'Petrol / Diesel';
  const symptomLabel = findLabel(PRIMARY_SYMPTOMS, result.input.primarySymptom);
  const timingLabel = result.input.timing ? findLabel(TIMING_OPTIONS, result.input.timing) : 'Tidak dinyatakan';
  const historyLabel = result.input.serviceHistory ? findLabel(SERVICE_HISTORY_OPTIONS, result.input.serviceHistory) : 'Tidak dinyatakan';

  const activeSigns = (result.input.extraSigns || []).filter((id) => id !== 'tiada');
  const signsText = activeSigns.length > 0
    ? activeSigns.map((id) => findLabel(EXTRA_SIGNS, id, id)).join(', ')
    : 'Tiada tanda tambahan';

  const causesLines = result.topCauses
    .map((c, idx) => `${idx + 1}. ${c.title} (${c.percentage}%)`)
    .join('\n');

  const costLines = (result.estimatedCosts || [])
    .slice(0, 3)
    .map((item) => `• ${item.label}: ${item.range}`);

  const lines = [
    `Salam *${WORKSHOP.name}*, saya baru buat *Analisa Pantas Aircond* melalui aplikasi.`,
    '',
    `📋 *MAKLUMAT KENDERAAN & PELANGGAN*`,
    `• Jenama & Model: ${carLabel}`,
    `• Tahun: ${yearLabel}`,
    `• Jenis: ${typeLabel}`,
  ];

  if (result.input.customerName) {
    lines.push(`• Nama: ${result.input.customerName}`);
  }

  if (result.input.customerPhone) {
    lines.push(`• No. WhatsApp: ${result.input.customerPhone}`);
  }

  lines.push(
    '',
    `🔎 *MASALAH / SIMPTOM*`,
    `• Masalah: ${symptomLabel}`,
    `• Bila berlaku: ${timingLabel}`,
    `• Rekod servis: ${historyLabel}`,
    `• Tanda lain: ${signsText}`,
  );

  if (result.input.notes) {
    lines.push(`• Nota: ${result.input.notes}`);
  }

  lines.push(
    '',
    `📊 *KEPUTUSAN ANALISA AWAL*`,
    `• Tahap: *${result.urgency.badge}* — ${result.urgency.title}`,
    causesLines,
  );

  if (costLines.length > 0) {
    lines.push('', `💰 *ANGGARAN RUJUKAN AWAL*`, ...costLines);
  }

  if (result.input.vehicleType === 'hybrid_ev') {
    lines.push('', `⚡ _Kenderaan Hybrid/EV — mohon sahkan jenis gas & minyak khas._`);
  }

  lines.push('', 'Boleh saya tahu slot kosong untuk pemeriksaan di bengkel? Terima kasih.');

  const text = lines.join('\n');
  return {
    text,
    url: `https://wa.me/${WORKSHOP.whatsappNumber}?text=${encodeURIComponent(text)}`,
  };
}

export function analyzeAircond(rawInput = {}) {
  const primarySymptom = rawInput.primarySymptom;
  if (!primarySymptom || !Object.prototype.hasOwnProperty.call(PRIMARY_WEIGHTS, primarySymptom)) {
    throw new Error('Simptom utama tidak sah atau belum dipilih.');
  }

  const timing = rawInput.timing || '';
  const serviceHistory = rawInput.serviceHistory || '';
  const vehicleType = rawInput.vehicleType === 'hybrid_ev' ? 'hybrid_ev' : 'petrol_diesel';
  const extraSigns = Array.isArray(rawInput.extraSigns)
    ? rawInput.extraSigns.filter((s) => s && s !== 'tiada')
    : [];

  const brand = String(rawInput.brand || '').trim();
  const model = String(rawInput.model || '').trim();
  const year = String(rawInput.year || '').trim();
  const customerName = String(rawInput.customerName || '').trim();
  const customerPhone = String(rawInput.customerPhone || '').trim();
  const normalizedPhone = normalizeMalaysianPhone(customerPhone);
  const customerWhatsappUrl = normalizedPhone ? `https://wa.me/${normalizedPhone}` : '';
  const notes = String(rawInput.notes || '').trim();

  // Initialize scores
  const scores = {};
  for (const id of Object.keys(FAULT_CATALOG)) {
    scores[id] = 0;
  }

  addWeights(scores, PRIMARY_WEIGHTS[primarySymptom]);
  addWeights(scores, TIMING_WEIGHTS[timing]);
  addWeights(scores, HISTORY_WEIGHTS[serviceHistory]);
  for (const sign of extraSigns) {
    addWeights(scores, EXTRA_SIGN_WEIGHTS[sign]);
  }

  const ranked = Object.entries(scores)
    .map(([id, score]) => ({ id, score }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topCauses = normalizePercentages(ranked);
  const topFault = topCauses[0];

  // Determine urgency
  let urgencyLevel = 'low';
  const hasEnjinPanas = extraSigns.includes('enjin_panas');
  const hasBauHangit = extraSigns.includes('bau_hangit_kimia');
  const hasBunyiKasar = extraSigns.includes('bunyi_kasar_dengung');

  if (
    hasEnjinPanas ||
    hasBauHangit ||
    (hasBunyiKasar && topFault && (topFault.id === 'compressor_wear' || topFault.id === 'magnetic_clutch'))
  ) {
    urgencyLevel = 'critical';
  } else if (
    serviceHistory === 'baru_tambah_gas_cepat_habis' ||
    ['sejuk_jalan_panas_berhenti', 'angin_panas', 'sejuk_kejap_panas'].includes(primarySymptom) ||
    extraSigns.some((s) => ['lampu_ac_berkelip', 'paip_berais', 'bunyi_ketik_tak_jalan'].includes(s)) ||
    (topFault && topFault.baseUrgency === 'high')
  ) {
    urgencyLevel = 'moderate';
  }

  const urgency = URGENCY_META[urgencyLevel];

  // Build practical temporary tips
  const tipCandidates = [];
  if (hasEnjinPanas) {
    tipCandidates.push('MATIKAN A/C segera jika meter suhu enjin menghampiri garisan panas, dan berhenti di tempat selamat.');
  }
  if (hasBauHangit) {
    tipCandidates.push('MATIKAN suis A/C serta-merta apabila terhidu bau hangit atau kimia tajam untuk elakkan kerosakan litar atau belt.');
  }
  for (const cause of topCauses.slice(0, 2)) {
    tipCandidates.push(...(cause.tempTips || []));
  }
  tipCandidates.push('Elakkan tetapan suhu "LO" sepanjang masa — gunakan 22°C–24°C (jika ada kawalan digital) supaya sistem tidak terbeban.');
  const temporaryTips = uniqueStrings(tipCandidates, 4);

  // Build workshop inspection items
  const checkCandidates = [];
  for (const cause of topCauses.slice(0, 2)) {
    checkCandidates.push(...(cause.workshopChecks || []));
  }
  const workshopChecks = uniqueStrings(checkCandidates, 4);

  const estimatedCosts = buildEstimatedCosts(topCauses);
  const hybridEvAdvisory = vehicleType === 'hybrid_ev' ? HYBRID_EV_ADVISORY : null;

  const input = {
    primarySymptom,
    timing,
    serviceHistory,
    extraSigns,
    vehicleType,
    brand,
    model,
    year,
    customerName,
    customerPhone,
    notes,
  };

  const result = {
    id: `ac-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    input,
    urgency,
    topCauses,
    estimatedCosts,
    temporaryTips,
    workshopChecks,
    hybridEvAdvisory,
    customerWhatsappUrl,
    whatsappText: '',
    whatsappUrl: '',
  };

  const wa = buildWhatsAppReport(result);
  result.whatsappText = wa.text;
  result.whatsappUrl = wa.url;
  return result;
}

export function getWorkshopStatus(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }

  const weekday = partMap.weekday; // Sun, Mon, Tue, Wed, Thu, Fri, Sat
  const hour = Number(partMap.hour) % 24;
  const minute = Number(partMap.minute);
  const mins = hour * 60 + minute;

  const isOpenDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'].includes(weekday);

  if (!isOpenDay) {
    const dayLabel = weekday === 'Fri' ? 'Jumaat' : 'Sabtu';
    return {
      status: 'closed',
      label: `TUTUP (${dayLabel}) · Buka Ahad 10:00 AM`,
      shortLabel: `TUTUP · Buka Ahad 10AM`,
    };
  }

  // Sun–Thu operating hours: 10:00–13:00, break 13:00–14:00, open 14:00–18:00
  if (mins >= 600 && mins < 780) {
    return {
      status: 'open',
      label: 'BUKA SEKARANG · Tutup 6:00 PM',
      shortLabel: 'BUKA · Tutup 6PM',
    };
  }

  if (mins >= 780 && mins < 840) {
    return {
      status: 'break',
      label: 'WAKTU REHAT · Buka 2:00 PM',
      shortLabel: 'REHAT · Buka 2PM',
    };
  }

  if (mins >= 840 && mins < 1080) {
    return {
      status: 'open',
      label: 'BUKA SEKARANG · Tutup 6:00 PM',
      shortLabel: 'BUKA · Tutup 6PM',
    };
  }

  return {
    status: 'closed',
    label: 'TUTUP SEKARANG · Buka 10:00 AM',
    shortLabel: 'TUTUP · Buka 10AM',
  };
}
