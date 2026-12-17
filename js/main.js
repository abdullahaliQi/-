/* =========================================================
   18. INITIALIZATION
   ========================================================= */
function renderAll() {
  applyThemeAndAudio();
  renderStoreSelects();
  applyAutoDeliveryFee();
  renderBackupBanner();
  renderQuotaMonitor();
  renderNav();
  renderCompass();
  renderRoadmap();
  renderOrders();
  renderFollowupQueue();
  renderObjections();
  renderProspects();
  renderWallet();
}

window.onload = function () {
  const govOpts = IRAQ_GOVS.map(g => `<option value="${g.name}">${g.name}</option>`).join('');
  document.getElementById('ordGov').innerHTML = govOpts;
  document.getElementById('stLocalGov').innerHTML = govOpts;
  const today = getLocalDateStr();
  document.getElementById('ordDate').value = today;
  document.getElementById('incDate').value = today;
  const expD = document.getElementById('expDate'); if (expD) expD.value = today;
  renderAll();
  switchTab(activeTab);
};
