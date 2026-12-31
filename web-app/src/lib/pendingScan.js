// Remembers what someone was doing when they went to sign up: the address from
// the free check, or the plan they asked for. Kept in this browser for one day.
const KEY = 'rain_os_pending_scan';
const DAY_MS = 24 * 60 * 60 * 1000;

export function savePendingScan(url) {
  try { localStorage.setItem(KEY, JSON.stringify({ url, at: Date.now() })); } catch { /* storage blocked */ }
}

export function savePendingPlan(plan) {
  try { localStorage.setItem(KEY, JSON.stringify({ plan: plan.toLowerCase(), at: Date.now() })); } catch { /* storage blocked */ }
}

export function nextPathAfterAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!saved || Date.now() - saved.at >= DAY_MS) return '/dashboard';
    if (['pro', 'business'].includes(saved.plan)) return `/upgrade?early=${saved.plan}`;
    if (saved.url) return `/url-scanner?url=${encodeURIComponent(saved.url)}`;
  } catch { /* storage blocked */ }
  return '/dashboard';
}

// The page they were headed for has opened.
export function clearPendingScan() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
