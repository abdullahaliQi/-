/* =========================================================
   10. CLOUD SYNC (Google Sheets Web App v5.0)
   ========================================================= */
const CLOUD_TIMEOUT_MS = 20000;
let cloudSyncInFlight = false;

function setCloudUiStatus(status, text) {
  const dot = document.getElementById('cloudDot');
  if (dot) dot.className = 'cloud-dot ' + (status || '');
  const lbl = document.getElementById('cloudSyncStatusText');
  if (lbl && text) lbl.textContent = text;
}

async function fetchCloudJson(url, options = {}) {
  const hasAbort = typeof AbortController === 'function';
  const controller = hasAbort ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), CLOUD_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, controller ? { ...options, signal: controller.signal } : options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('استجابة غير صالحة من Google Apps Script — تحقق من رابط النشر والصلاحيات');
    }
    return data;
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('انتهت مهلة الاتصال بالخادم (تحقق من سرعة الإنترنت)');
    }
    throw err;
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

async function _execCloudPull(silent = false) {
  const cfg = state.sheetConfig || {};
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري السحب والدمج من Google Sheets...');
  try {
    const sep = cfg.url.includes('?') ? '&' : '?';
    const url = cfg.secret ? `${cfg.url}${sep}token=${encodeURIComponent(cfg.secret)}` : cfg.url;
    const data = await fetchCloudJson(url, { method: 'GET' });
    if (!data || !data.ok) throw new Error((data && data.error) || 'فشل السحب');
    if (data.state) {
      const stats = smartMergeState(data.state);
      state.sheetConfig.lastSyncAt = Date.now();
      saveState(false);
      if (typeof renderAll === 'function') renderAll();
      setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
      if (!silent) {
        if (typeof playSound === 'function') playSound('chime');
        showToast(`⬇️ تم السحب والدمج: +${stats.added} جديد، ${stats.updated} محدث`);
      }
    } else {
      setCloudUiStatus('connected', 'الجدول فارغ حالياً — جاهز للرفع');
      if (!silent) showToast('الجدول فارغ حالياً، يمكنك الرفع الآن');
    }
    return true;
  } catch (err) {
    const msg = (err && err.message) || 'خطأ غير معروف';
    setCloudUiStatus('error', 'خطأ في المزامنة: ' + msg);
    if (!silent) showToast('❌ فشل السحب: ' + msg);
    return false;
  }
}

async function _execCloudPush(silent = false) {
  const cfg = state.sheetConfig || {};
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري تحديث الملخص التنفيذي والأوراق في Google Sheets...');
  try {
    const data = await fetchCloudJson(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: cfg.secret || '', state: buildSanitizedSyncPayload() })
    });
    if (!data || !data.ok) throw new Error((data && data.error) || 'فشل الرفع');
    state.sheetConfig.lastSyncAt = Date.now();
    state.backupSnoozeUntil = 0;
    saveState(false);
    if (typeof renderBackupBanner === 'function') renderBackupBanner();
    setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
    if (!silent) {
      if (typeof playSound === 'function') playSound('chime');
      showToast('⬆️ تم تحديث Google Sheets والملخص التنفيذي بنجاح!');
    }
    return true;
  } catch (err) {
    const msg = (err && err.message) || 'خطأ غير معروف';
    setCloudUiStatus('error', 'خطأ في الرفع: ' + msg);
    if (!silent) showToast('❌ فشل الرفع: ' + msg);
    return false;
  }
}

async function cloudPull(silent = false) {
  if (cloudSyncInFlight) { if (!silent) showToast('⏳ توجد مزامنة قيد التنفيذ حالياً...'); return false; }
  cloudSyncInFlight = true;
  try { return await _execCloudPull(silent); }
  finally { cloudSyncInFlight = false; }
}

async function cloudPush(silent = false) {
  if (cloudSyncInFlight) { if (!silent) showToast('⏳ توجد مزامنة قيد التنفيذ حالياً...'); return false; }
  cloudSyncInFlight = true;
  try { return await _execCloudPush(silent); }
  finally { cloudSyncInFlight = false; }
}

async function cloudTwoWaySync() {
  if (!state.sheetConfig?.url) {
    // A quick sync must not silently change the current tab.
    showToast('للمزامنة: افتح المحفظة وأدخل رابط Google Apps Script أولاً');
    return;
  }
  if (cloudSyncInFlight) { showToast('⏳ توجد مزامنة قيد التنفيذ حالياً...'); return; }
  cloudSyncInFlight = true;
  try {
    const pulled = await _execCloudPull(false);
    if (pulled) await _execCloudPush(false);
  } finally {
    cloudSyncInFlight = false;
  }
}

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
