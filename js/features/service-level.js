/* Shows only the sections the current service level needs. Sections are hidden, never removed:
   data, calculations and stock tracking keep working, and "show all" brings everything back. */
(() => {
  'use strict';
  const KEY = 'dashboard_show_all_sections';
  const RANK = { reply: 1, followup: 2, full: 3 };
  let showAll = false;
  try { showAll = localStorage.getItem(KEY) === '1'; } catch { }

  // A store without a chosen level gets everything. "All stores" takes the highest level.
  function storeLevel() {
    const stores = getActiveStores().filter(s => state.activeStoreId === 'all' || s.id === state.activeStoreId);
    return stores.reduce((best, s) => {
      const level = RANK[s.serviceLevel] ? s.serviceLevel : 'full';
      return !best || RANK[level] > RANK[best] ? level : best;
    }, '') || 'full';
  }

  window.currentServiceLevel = () => showAll ? 'full' : storeLevel();

  function apply() {
    const level = currentServiceLevel();
    document.body.dataset.level = level;
    if (level === 'reply' && activeTab === 'leads') switchTab('today');
    const toggle = document.getElementById('showAllSections');
    const note = document.getElementById('levelNote');
    if (!toggle) return;
    const limited = storeLevel() !== 'full';
    toggle.hidden = note.hidden = !limited;
    toggle.textContent = showAll ? 'العودة لأقسام مستوى الخدمة' : 'إظهار كل الأقسام';
    note.textContent = showAll ? 'كل الأقسام ظاهرة.' : 'بعض الأقسام مخفية حسب مستوى خدمة المتجر.';
  }

  ['click', 'change', 'submit'].forEach(type => document.addEventListener(type, () => setTimeout(apply, 80)));
  document.addEventListener('dashboard:rendered', apply);
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('showAllSections').addEventListener('click', () => {
      showAll = !showAll;
      try { localStorage.setItem(KEY, showAll ? '1' : '0'); } catch { }
      apply();
    });
    apply();
  });
})();
