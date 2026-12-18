/* =========================================================
   18. INITIALIZATION (FAST DOMContentLoaded START)
   ========================================================= */
let dashboardInitialized = false;

function renderAll() {
  if (typeof applyThemeAndAudio === 'function') applyThemeAndAudio();
  if (typeof renderStoreSelects === 'function') renderStoreSelects();
  if (typeof applyAutoDeliveryFee === 'function') applyAutoDeliveryFee();
  if (typeof renderBackupBanner === 'function') renderBackupBanner();
  if (typeof renderQuotaMonitor === 'function') renderQuotaMonitor();
  if (typeof renderNav === 'function') renderNav();
  if (typeof renderCompass === 'function') renderCompass();
  if (typeof renderRoadmap === 'function') renderRoadmap();
  if (typeof renderOrders === 'function') renderOrders();
  if (typeof renderFollowupQueue === 'function') renderFollowupQueue();
  if (typeof renderTodayCommandBar === 'function') renderTodayCommandBar();
  if (typeof renderObjections === 'function') renderObjections();
  if (typeof renderProspects === 'function') renderProspects();
  if (typeof renderWallet === 'function') renderWallet();
}

function initDashboard() {
  if (dashboardInitialized) return;
  dashboardInitialized = true;
  const govOpts = IRAQ_GOVS.map(g => `<option value="${g.name}">${g.name}</option>`).join('');
  const ordGov = document.getElementById('ordGov'); if (ordGov) ordGov.innerHTML = govOpts;
  const stLocalGov = document.getElementById('stLocalGov'); if (stLocalGov) stLocalGov.innerHTML = govOpts;
  const today = getLocalDateStr();
  const ordDate = document.getElementById('ordDate'); if (ordDate) ordDate.value = today;
  const incDate = document.getElementById('incDate'); if (incDate) incDate.value = today;
  const expDate = document.getElementById('expDate'); if (expDate) expDate.value = today;
  renderAll();
  if (typeof switchTab === 'function') switchTab(activeTab);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboard, { once: true });
} else {
  initDashboard();
}
