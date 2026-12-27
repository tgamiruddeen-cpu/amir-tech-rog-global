import { ANALYTICS_CONFIG } from './data.js';

const SESSION_KEY = 'amirtech_analisa_visit_counted';
const CACHE_KEY = 'amirtech_analisa_stats_cache_v1';

function normalizeStats(data) {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') return null;
  return {
    total_visits: Number(row.total_visits ?? 0),
    today_visits: Number(row.today_visits ?? 0),
    total_analyses: Number(row.total_analyses ?? 0),
    today_analyses: Number(row.today_analyses ?? 0),
  };
}

export function getCachedAnalisaStats() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return normalizeStats(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveCachedStats(stats) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

async function callRpc(rpcName) {
  const { supabaseUrl, publishableKey } = ANALYTICS_CONFIG;
  if (!supabaseUrl || !publishableKey) return null;

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publishableKey,
    },
    body: '{}',
  });

  if (!response.ok) {
    throw new Error(`Supabase RPC ${rpcName} failed: ${response.status}`);
  }

  const data = await response.json();
  return normalizeStats(data);
}

export async function initAnalisaCounter(onUpdate) {
  try {
    let alreadyCounted = false;
    try {
      alreadyCounted = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      alreadyCounted = false;
    }

    const rpcName = alreadyCounted ? 'get_analisa_stats' : 'record_analisa_visit';
    const stats = await callRpc(rpcName);
    if (!stats) return null;

    if (!alreadyCounted) {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore
      }
    }

    saveCachedStats(stats);
    if (typeof onUpdate === 'function') onUpdate(stats);
    return stats;
  } catch {
    return null;
  }
}

export async function trackAnalisaCompleted(onUpdate) {
  try {
    const stats = await callRpc('record_analisa_submission');
    if (!stats) return null;
    saveCachedStats(stats);
    if (typeof onUpdate === 'function') onUpdate(stats);
    return stats;
  } catch {
    return null;
  }
}
