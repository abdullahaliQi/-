/* =========================================================
   12. NAVIGATION, THEME SWITCHER & SWIPE GESTURES
   ========================================================= */
const TABS = [
  { id: 'roadmap', label: 'خارطة الـ 10 أيام والأدلة', short: 'الخارطة', icon: '📅' },
  { id: 'orders', label: 'الطلبات والمستخرج الذكي', short: 'الطلبات', icon: '📦' },
  { id: 'leads', label: 'المترددون والصفحات', short: 'المترددون', icon: '⏳' },
  { id: 'wallet', label: 'المحفظة والتحليلات والمزامنة', short: 'المحفظة', icon: '💎' }
];

function getDueLeadsCount() {
  const now = Date.now();
  return activeItems(state.followUps).filter(l => (state.activeStoreId === 'all' || l.storeId === state.activeStoreId) && (now - l.createdAt) >= 24 * 3600000).length;
}

function renderNav() {
  const due = getDueLeadsCount();
  document.getElementById('desktopNav').innerHTML = TABS.map(t => `
    <button type="button" class="nav-pill ${activeTab === t.id ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}">
      <span>${t.icon}</span><span>${t.label}</span>
      ${t.id === 'leads' && due > 0 ? `<span class="badge-count">${due}</span>` : ''}
    </button>
  `).join('');
  document.getElementById('mobileNav').innerHTML = TABS.map(t => `
    <button type="button" class="mobile-nav-btn ${activeTab === t.id ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}">
      <span class="m-ico">${t.icon}</span><span>${t.short}</span>
      ${t.id === 'leads' && due > 0 ? `<span class="badge-count">${due}</span>` : ''}
    </button>
  `).join('');
}

function switchTab(id) {
  activeTab = id;
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById('tab-' + id)?.classList.remove('hidden');
  document.getElementById('fabMenu').classList.add('hidden');
  playSound('click');
  renderNav();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyThemeAndAudio() {
  document.documentElement.setAttribute('data-theme', state.theme || 'luxury');
  const cur = THEMES.find(t => t.id === state.theme) || THEMES[0];
  document.getElementById('themeCycleBtn').textContent = cur.label;
  document.getElementById('soundToggleBtn').textContent = state.soundEnabled ? '🔊' : '🔇';
  document.getElementById('hapticsCheck').checked = !!state.hapticsEnabled;
}

// Touch Swipe Gestures for Order & Hesitant Cards
let swipeState = null;
document.addEventListener('touchstart', e => {
  if (state.theme === 'lite') return;
  const card = e.target.closest('.swipe-inner');
  if (!card || e.target.closest('button, a, select, input')) return;
  const t = e.touches[0];
  swipeState = { card, startX: t.clientX, startY: t.clientY, dx: 0, locked: false };
  card.style.transition = 'none';
}, { passive: true });

document.addEventListener('touchmove', e => {
  if (!swipeState) return;
  const t = e.touches[0];
  const dx = t.clientX - swipeState.startX;
  const dy = t.clientY - swipeState.startY;
  if (!swipeState.locked) {
    if (Math.abs(dy) > Math.abs(dx)) { swipeState = null; return; }
    swipeState.locked = true;
  }
  swipeState.dx = Math.max(-130, Math.min(130, dx));
  swipeState.card.style.transform = `translate3d(${swipeState.dx}px, 0, 0)`;
}, { passive: true });

document.addEventListener('touchend', () => {
  if (!swipeState) return;
  const { card, dx } = swipeState;
  swipeState = null;
  card.style.transition = 'transform 0.25s var(--spring)';
  card.style.transform = 'translate3d(0, 0, 0)';

  if (Math.abs(dx) < 75) return;
  const kind = card.dataset.swipeKind;
  const id = card.dataset.id;

  if (kind === 'order') {
    const o = activeItems(state.orders).find(x => x.id === id);
    if (!o) return;
    if (dx > 75) {
      const nextStatusMap = {
        'بانتظار التأكيد': 'تم التثبيت',
        'تم التثبيت': 'قيد التوصيل',
        'قيد التوصيل': 'تم التوصيل'
      };
      const nextStatus = nextStatusMap[o.status];
      if (!nextStatus) {
        showToast(`ℹ️ الطلب بحالة «${o.status}» لا يُرقّى بالسحب`);
        return;
      }
      o.status = nextStatus;
      o.updatedAt = Date.now();
      syncOrderStockState(o, true);
      if (nextStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
      else playSound('click');
      triggerHaptic(25);
      saveState(); renderOrders(); renderWallet();
      showToast(`✅ تم تحديث حالة الطلب إلى: ${o.status}`);
    } else if (dx < -75) {
      state.followUps.unshift({ id: 'fq_' + Date.now(), name: o.customer, phone: o.phone, product: o.item, storeId: o.storeId, createdAt: Date.now(), updatedAt: Date.now(), deleted: false });
      playSound('click'); triggerHaptic(18);
      saveState(); renderFollowupQueue();
      showToast('⏳ تم نسخ الزبون لطابور المتابعة');
    }
  } else if (kind === 'lead' && dx > 75) {
    convertLeadToOrder(id);
  }
});

