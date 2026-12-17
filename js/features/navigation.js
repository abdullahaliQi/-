/* =========================================================
   12. NAVIGATION, SVG ICONS, THEME SWITCHER & SWIPE (v4.4)
   ========================================================= */
const NAV_SVG_ATTRS = 'class="nav-ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const TABS = [
  {
    id: 'roadmap',
    label: 'خارطة الـ 10 أيام والأدلة',
    short: 'الخارطة',
    icon: `<svg ${NAV_SVG_ATTRS}><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>`
  },
  {
    id: 'orders',
    label: 'الطلبات والمستخرج الذكي',
    short: 'الطلبات',
    icon: `<svg ${NAV_SVG_ATTRS}><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`
  },
  {
    id: 'leads',
    label: 'المترددون والصفحات',
    short: 'المترددون',
    icon: `<svg ${NAV_SVG_ATTRS}><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`
  },
  {
    id: 'wallet',
    label: 'المحفظة والتحليلات والمزامنة',
    short: 'المحفظة',
    icon: `<svg ${NAV_SVG_ATTRS}><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M12 21 8.5 9 11 3"/><path d="M12 21l3.5-12L13 3"/></svg>`
  }
];

const NAV_THEME_COLORS = {
  luxury: '#030712',
  daylight: '#f1f5f9',
  lite: '#070d19'
};

function getDueLeadsCount() {
  const now = Date.now();
  return activeItems(state.followUps).filter(l => (state.activeStoreId === 'all' || l.storeId === state.activeStoreId) && (now - l.createdAt) >= 24 * 3600000).length;
}

function renderNav() {
  const due = getDueLeadsCount();
  document.getElementById('desktopNav').innerHTML = TABS.map(t => {
    const isActive = activeTab === t.id;
    const badge = t.id === 'leads' && due > 0
      ? `<span class="badge-count" aria-label="${due} مستحق للمتابعة">${due}</span>`
      : '';
    return `
    <button type="button" class="nav-pill ${isActive ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}"${isActive ? ' aria-current="page"' : ''}>
      ${t.icon}<span>${t.label}</span>${badge}
    </button>
  `;
  }).join('');
  document.getElementById('mobileNav').innerHTML = TABS.map(t => {
    const isActive = activeTab === t.id;
    const badge = t.id === 'leads' && due > 0
      ? `<span class="badge-count" aria-label="${due} مستحق للمتابعة">${due}</span>`
      : '';
    return `
    <button type="button" class="mobile-nav-btn ${isActive ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}"${isActive ? ' aria-current="page"' : ''}>
      <span class="m-ico-wrap">
        <span class="m-ico" aria-hidden="true">${t.icon}</span>${badge}
      </span>
      <span>${t.short}</span>
    </button>
  `;
  }).join('');
}

function switchTab(id) {
  activeTab = id;
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById('tab-' + id)?.classList.remove('hidden');
  document.getElementById('fabMenu').classList.add('hidden');
  playSound('click');
  renderNav();
  window.scrollTo({ top: 0, behavior: state.theme === 'lite' ? 'auto' : 'smooth' });
}

function applyThemeAndAudio() {
  const activeTheme = state.theme || 'luxury';
  document.documentElement.setAttribute('data-theme', activeTheme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', NAV_THEME_COLORS[activeTheme] || NAV_THEME_COLORS.luxury);
  const cur = THEMES.find(t => t.id === activeTheme) || THEMES[0];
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
