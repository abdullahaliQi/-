/* =========================================================
   10. CLOUD SYNC (Google Sheets Web App v4.2)
   ========================================================= */
function setCloudUiStatus(status, text) {
  document.getElementById('cloudDot').className = 'cloud-dot ' + (status || '');
  if (text) document.getElementById('cloudSyncStatusText').textContent = text;
}

async function cloudPull(silent = false) {
  const cfg = state.sheetConfig;
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري السحب والدمج من Google Sheets...');
  try {
    const sep = cfg.url.includes('?') ? '&' : '?';
    const url = cfg.secret ? `${cfg.url}${sep}token=${encodeURIComponent(cfg.secret)}` : cfg.url;
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'فشل السحب');
    if (data.state) {
      const stats = smartMergeState(data.state);
      state.sheetConfig.lastSyncAt = Date.now();
      saveState(false); renderAll();
      setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
      if (!silent) { playSound('chime'); showToast(`⬇️ تم السحب والدمج: +${stats.added} جديد، ${stats.updated} محدث`); }
    } else {
      setCloudUiStatus('connected', 'الجدول فارغ حالياً — جاهز للرفع');
      if (!silent) showToast('الجدول فارغ حالياً، يمكنك الرفع الآن');
    }
    return true;
  } catch (err) {
    setCloudUiStatus('error', 'خطأ في المزامنة: ' + err.message);
    if (!silent) showToast('❌ فشل السحب: ' + err.message);
    return false;
  }
}

async function cloudPush(silent = false) {
  const cfg = state.sheetConfig;
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري تحديث الملخص التنفيذي والأوراق في Google Sheets...');
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: cfg.secret || '', state: buildSanitizedSyncPayload() })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'فشل الرفع');
    state.sheetConfig.lastSyncAt = Date.now();
    state.backupSnoozeUntil = 0;
    saveState(false); renderBackupBanner();
    setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
    if (!silent) { playSound('chime'); showToast('⬆️ تم تحديث Google Sheets والملخص التنفيذي بنجاح!'); }
    return true;
  } catch (err) {
    setCloudUiStatus('error', 'خطأ في الرفع: ' + err.message);
    if (!silent) showToast('❌ فشل الرفع: ' + err.message);
    return false;
  }
}

async function cloudTwoWaySync() {
  if (!state.sheetConfig.url) { switchTab('wallet'); showToast('أدخل رابط Google Apps Script في تبويب المحفظة أولاً'); return; }
  const pulled = await cloudPull(true);
  if (pulled) await cloudPush(false);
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
  const now = Date.now();
  let doneAny = false;
  Object.keys(timers).forEach(id => {
    const tm = timers[id];
    if (!tm.running) return;
    const rem = tm.endTime - now;
    const el = document.getElementById('timer-' + id);
    if (rem <= 0) { tm.remainingMs = 0; tm.running = false; tm.endTime = null; if (el) el.textContent = '00:00'; doneAny = true; }
    else if (el) el.textContent = formatMs(rem);
  });
  if (doneAny) { playSound('alarm'); triggerHaptic([40, 60, 40]); showToast('⏰ انتهى وقت التركيز!'); renderRoadmap(); }
}
setInterval(syncAllTimers, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAllTimers(); });

