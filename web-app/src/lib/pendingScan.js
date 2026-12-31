// Remembers the address from the free check while someone signs up, so their
// full report opens with it filled in. Kept in this browser for one day.
const KEY = 'rain_os_pending_scan';
const DAY_MS = 24 * 60 * 60 * 1000;

export function savePendingScan(url) {
  try { localStorage.setItem(KEY, JSON.stringify({ url, at: Date.now() })); } catch { /* storage blocked */ }
}

export function nextPathAfterAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.url && Date.now() - saved.at < DAY_MS) return `/url-scanner?url=${encodeURIComponent(saved.url)}`;
  } catch { /* storage blocked */ }
  return '/dashboard';
}

// The scanner has opened, so the address has done its job.
export function clearPendingScan() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
