/* =========================================================
   18. INITIALIZATION (FAST DOMContentLoaded START)
   ========================================================= */
let dashboardInitialized = false;

// Isolate independent renderers so one failing feature cannot block navigation.
function renderAll() {
  const renderers = [
    ['renderNav', () => typeof renderNav === 'function' && renderNav()],
    ['applyThemeAndAudio', () => typeof applyThemeAndAudio === 'function' && applyThemeAndAudio()],
    ['renderStoreSelects', () => typeof renderStoreSelects === 'function' && renderStoreSelects()],
    ['applyAutoDeliveryFee', () => typeof applyAutoDeliveryFee === 'function' && applyAutoDeliveryFee()],
    ['renderBackupBanner', () => typeof renderBackupBanner === 'function' && renderBackupBanner()],
    ['renderQuotaMonitor', () => typeof renderQuotaMonitor === 'function' && renderQuotaMonitor()],
    ['renderCompass', () => typeof renderCompass === 'function' && renderCompass()],
    ['renderRoadmap', () => typeof renderRoadmap === 'function' && renderRoadmap()],
    ['renderOrders', () => typeof renderOrders === 'function' && renderOrders()],
    ['renderFollowupQueue', () => typeof renderFollowupQueue === 'function' && renderFollowupQueue()],
    ['renderTodayCommandBar', () => typeof renderTodayCommandBar === 'function' && renderTodayCommandBar()],
    ['renderObjections', () => typeof renderObjections === 'function' && renderObjections()],
    ['renderProspects', () => typeof renderProspects === 'function' && renderProspects()],
    ['renderWallet', () => typeof renderWallet === 'function' && renderWallet()],
    ['personalWorkspace', () => window.workspaceCloud?.refresh()],
    ['personalFollowups', () => window.followupCloud?.refresh()],
    ['personalJobs', () => window.jobsCloud?.refresh?.()]
  ];
  for (const [name, render] of renderers) {
    try { render(); } catch (error) { console.error('Dashboard renderer failed:', name, error); }
  }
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
