/* =========================================================
   10. CLOUD SYNC (Google Sheets Web App v5.0)
   ========================================================= */
const CLOUD_TIMEOUT_MS = 120000;

// Cloud transport and revision-aware synchronization are in cloud-first.js.
let cloudSyncInFlight = false;
let syncUi = { status: '', text: '' };
function setCloudUiStatus(status, text) {
  const savedAt = typeof state !== 'undefined' && state.sheetConfig?.lastSyncAt;
  if (status === 'connected' && savedAt && text === 'محفوظ في السحابة')
    text = 'محفوظ ' + new Date(savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  syncUi = { status, text };
  const dot = document.getElementById('cloudDot');
  if (dot) { dot.className = 'cloud-dot ' + status; if (dot.parentElement) dot.parentElement.title = text; }
  const lbl = document.getElementById('cloudSyncStatusText'); if (lbl) lbl.textContent = text;
  const top = document.getElementById('cloudSyncLabel'); if (top) top.textContent = text || 'مزامنة';
  const banner = document.getElementById('cloudFirstStatus');
  if (banner) banner.textContent = text;
  // Keep the fixed banner out of the way during normal synchronization.
  // Errors remain visible so that failed saves and conflicts are not missed.
  const bannerContainer = document.getElementById('cloudStatusBanner');
  if (bannerContainer) bannerContainer.hidden = status !== 'error';
}
function refreshSyncIndicator() { if (typeof updateCloudStatus === 'function') updateCloudStatus(); }
async function fetchCloudJson(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLOUD_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw Error('HTTP ' + res.status);
    return JSON.parse(await res.text());
  } finally { clearTimeout(timer); }
}
async function cloudPush(silent = false) { return saveBusinessNow(silent); }
async function cloudPull(silent = false) { return reloadBusiness(silent); }
async function cloudTwoWaySync() { return saveBusinessNow(false); }

/* =========================================================
   11. ACCURATE FOCUS TIMERS (Date.now() + visibilitychange)
   ========================================================= */
const timers = {};
function formatMs(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function syncAllTimers() {
  const ids = Object.keys(timers);
  if (!ids.length) return;
  const now = Date.now();
  let doneAny = false;
  ids.forEach(id => {
    const tm = timers[id];
    if (!tm || !tm.running || !Number.isFinite(tm.endTime)) return;
    const rem = tm.endTime - now;
    const el = document.getElementById('timer-' + id);
    if (rem <= 0) {
      tm.remainingMs = 0;
      tm.running = false;
      tm.endTime = null;
      if (el) el.textContent = '00:00';
      doneAny = true;
    } else if (el) {
      el.textContent = formatMs(rem);
    }
  });
  if (doneAny) {
    if (typeof playSound === 'function') playSound('alarm');
    if (typeof triggerHaptic === 'function') triggerHaptic([40, 60, 40]);
    if (typeof showToast === 'function') showToast('⏰ انتهى وقت التركيز!');
    if (typeof renderRoadmap === 'function') renderRoadmap();
  }
}
setInterval(syncAllTimers, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAllTimers(); });
