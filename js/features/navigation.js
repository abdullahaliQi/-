/* =========================================================
   12. NAVIGATION, SVG ICONS, THEME SWITCHER & SWIPE (v4.5-perf)
   ========================================================= */
const NAV_SVG_ATTRS = 'class="nav-ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const TABS = [
  {
    id: 'today', label: 'يومي', short: 'يومي',
    icon: `<svg ${NAV_SVG_ATTRS}><path d="M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6"/></svg>`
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
    id: 'workspace', label: 'مساحة عملي', short: 'عملي',
    icon: `<svg ${NAV_SVG_ATTRS}><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2M3 10h18M10 10v3h4v-3"/></svg>`
  },
  { id: 'jobs', label: 'فرص العمل والتفاوض', short: 'الفرص', icon: `<svg ${NAV_SVG_ATTRS}><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 13h18"/></svg>` },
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
  lite: '#f4f6f9'
};

const navCache = {
  desktopEl: null,
  mobileEl: null,
  desktopBtns: null,
  mobileBtns: null,
  desktopBadgeHost: null,
  mobileBadgeHost: null,
  lastActiveTab: null,
  lastDue: null,
  panels: null
};

const navAnims = new WeakMap();
const dirtyTabRenderers = new Set();

const TAB_RENDERER_MAP = {
  roadmap: () => { if (typeof renderRoadmap === 'function') renderRoadmap(); },
  compass: () => { if (typeof renderCompass === 'function') renderCompass(); },
  orders: () => { if (typeof renderOrders === 'function') renderOrders(); },
  leadsQueue: () => { if (typeof renderFollowupQueue === 'function') renderFollowupQueue(); },
  wallet: () => { if (typeof renderWallet === 'function') renderWallet(); }
};

const RENDERER_OWNER_TAB = {
  roadmap: 'roadmap',
  compass: 'roadmap',
  orders: 'orders',
  leadsQueue: 'leads',
  wallet: 'wallet'
};

function navReducedMotion() {
  if (typeof prefersReducedMotion === 'function') return prefersReducedMotion();
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function scheduleTabRender(tabId, rendererKey) {
  if (activeTab === tabId) {
    dirtyTabRenderers.delete(rendererKey);
    TAB_RENDERER_MAP[rendererKey]?.();
  } else {
    dirtyTabRenderers.add(rendererKey);
  }
}

function flushDirtyForTab(tabId) {
  if (!dirtyTabRenderers.size) return;
  for (const key of Array.from(dirtyTabRenderers)) {
    if (RENDERER_OWNER_TAB[key] === tabId) {
      dirtyTabRenderers.delete(key);
      try { TAB_RENDERER_MAP[key]?.(); } catch (error) {
        console.error('Tab renderer failed:', key, error);
        dirtyTabRenderers.add(key);
      }
    }
  }
}

function clearDirtyTabRenderers() {
  dirtyTabRenderers.clear();
}

function getTabPanels() {
  if (!navCache.panels || !navCache.panels.length || !navCache.panels[0].isConnected) {
    navCache.panels = Array.from(document.querySelectorAll('.tab-panel'));
  }
  return navCache.panels;
}

function cancelNavAnim(el) {
  if (!el) return;
  const prev = navAnims.get(el);
  if (prev) {
    try { prev.cancel(); } catch { }
    navAnims.delete(el);
  }
}

function animatePanelIn(panel) {
  if (!panel || typeof panel.animate !== 'function') return;
  if ((state && state.theme === 'lite') || navReducedMotion()) return;
  cancelNavAnim(panel);
  const anim = panel.animate(
    [
      { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' }
    ],
    { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
  );
  navAnims.set(panel, anim);
  const clear = () => {
    if (navAnims.get(panel) === anim) navAnims.delete(panel);
  };
  anim.onfinish = clear;
  anim.oncancel = clear;
}

function hideFabMenuImmediate() {
  const fab = document.getElementById('fabMenu');
  if (!fab || fab.classList.contains('hidden')) return;
  if (typeof closeFabMenuAnimated === 'function') closeFabMenuAnimated();
  else fab.classList.add('hidden');
}

function smoothScrollTop() {
  const instant = (state && state.theme === 'lite') || navReducedMotion() || window.scrollY > window.innerHeight * 2.2;
  window.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
}

function getDueLeadsCount() {
  const list = state && state.followUps;
  if (!Array.isArray(list) || !list.length) return 0;
  const now = Date.now();
  const storeId = state.activeStoreId;
  const threshold = 24 * 3600000;
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    const l = list[i];
    if (!l || l.deleted) continue;
    if (storeId !== 'all' && l.storeId !== storeId) continue;
    if (Number.isFinite(l.createdAt) && (now - l.createdAt) >= threshold) count++;
  }
  return count;
}

function ensureNavBuilt() {
  const dNav = document.getElementById('desktopNav');
  const mNav = document.getElementById('mobileNav');

  if (dNav && (navCache.desktopEl !== dNav || !navCache.desktopBtns)) {
    dNav.innerHTML = TABS.map(t => `
      <button type="button" class="nav-pill" data-action="switch-tab" data-tab="${t.id}">
        ${t.icon}<span>${t.label}</span>
      </button>
    `).join('');
    navCache.desktopEl = dNav;
    navCache.desktopBtns = {};
    dNav.querySelectorAll('[data-tab]').forEach(btn => {
      navCache.desktopBtns[btn.dataset.tab] = btn;
    });
    navCache.desktopBadgeHost = navCache.desktopBtns.leads || null;
    navCache.lastActiveTab = null;
    navCache.lastDue = null;
  }

  if (mNav && (navCache.mobileEl !== mNav || !navCache.mobileBtns)) {
    mNav.innerHTML = TABS.map(t => `
      <button type="button" class="mobile-nav-btn" data-action="switch-tab" data-tab="${t.id}">
        <span class="m-ico-wrap">
          <span class="m-ico" aria-hidden="true">${t.icon}</span>
        </span>
        <span>${t.short}</span>
      </button>
    `).join('');
    navCache.mobileEl = mNav;
    navCache.mobileBtns = {};
    mNav.querySelectorAll('[data-tab]').forEach(btn => {
      navCache.mobileBtns[btn.dataset.tab] = btn;
    });
    navCache.mobileBadgeHost = navCache.mobileBtns.leads?.querySelector('.m-ico-wrap') || null;
    navCache.lastActiveTab = null;
    navCache.lastDue = null;
  }
}

function syncBadgeOnHost(host, due) {
  if (!host) return;
  let badge = host.querySelector('.badge-count');
  if (due > 0) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'badge-count';
      host.appendChild(badge);
    }
    const txt = String(due);
    if (badge.textContent !== txt) badge.textContent = txt;
    const aria = `${due} مستحق للمتابعة`;
    if (badge.getAttribute('aria-label') !== aria) badge.setAttribute('aria-label', aria);
  } else if (badge) {
    badge.remove();
  }
}

function renderNav() {
  ensureNavBuilt();
  const due = getDueLeadsCount();

  if (navCache.lastActiveTab !== activeTab) {
    for (let i = 0; i < TABS.length; i++) {
      const id = TABS[i].id;
      const isActive = id === activeTab;
      const dBtn = navCache.desktopBtns?.[id];
      const mBtn = navCache.mobileBtns?.[id];
      if (dBtn) {
        dBtn.classList.toggle('active', isActive);
        if (isActive) dBtn.setAttribute('aria-current', 'page');
        else dBtn.removeAttribute('aria-current');
      }
      if (mBtn) {
        mBtn.classList.toggle('active', isActive);
        if (isActive) mBtn.setAttribute('aria-current', 'page');
        else mBtn.removeAttribute('aria-current');
      }
    }
    navCache.lastActiveTab = activeTab;
  }

  if (navCache.lastDue !== due) {
    syncBadgeOnHost(navCache.desktopBadgeHost, due);
    syncBadgeOnHost(navCache.mobileBadgeHost, due);
    navCache.lastDue = due;
  }
}

function switchTab(id, options = {}) {
  const opts = options || {};
  const targetPanel = document.getElementById('tab-' + id);
  if (!targetPanel) return;

  hideFabMenuImmediate();
  const alreadyActive = activeTab === id && !targetPanel.classList.contains('hidden');
  activeTab = id;

  if (!opts.skipFlush) flushDirtyForTab(id);

  if (alreadyActive) {
    renderNav();
    if (!opts.skipScroll && window.scrollY > 12) smoothScrollTop();
    return;
  }

  const panels = getTabPanels();
  for (let i = 0; i < panels.length; i++) {
    const p = panels[i];
    if (p !== targetPanel && !p.classList.contains('hidden')) {
      cancelNavAnim(p);
      p.classList.add('hidden');
    }
  }

  targetPanel.classList.remove('hidden');
  animatePanelIn(targetPanel);
  renderNav();

  if (typeof playSound === 'function') playSound('click');
  if (!opts.skipScroll && window.scrollY > 12) smoothScrollTop();
}

function applyThemeAndAudio() {
  const activeTheme = (state && state.theme) || 'luxury';
  if (document.documentElement.getAttribute('data-theme') !== activeTheme) {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const nextColor = NAV_THEME_COLORS[activeTheme] || NAV_THEME_COLORS.luxury;
  if (metaTheme && metaTheme.getAttribute('content') !== nextColor) {
    metaTheme.setAttribute('content', nextColor);
  }
  const cur = THEMES.find(t => t.id === activeTheme) || THEMES[0];
  const cycleBtn = document.getElementById('themeCycleBtn');
  if (cycleBtn && cycleBtn.textContent !== cur.label) cycleBtn.textContent = cur.label;
  const soundBtn = document.getElementById('soundToggleBtn');
  const soundState = state && state.soundEnabled ? 'on' : 'off';
  if (soundBtn && soundBtn.dataset.sound !== soundState) {
    soundBtn.dataset.sound = soundState;
    soundBtn.innerHTML = `<svg ${NAV_SVG_ATTRS}><path d="M4 9v6h4l5 4V5L8 9z"/>${soundState === 'on' ? '<path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>' : '<path d="m16 9 6 6m0-6-6 6"/>'}</svg>`;
  }
  const hapticsEl = document.getElementById('hapticsCheck');
  const nextHaptics = !!(state && state.hapticsEnabled);
  if (hapticsEl && hapticsEl.checked !== nextHaptics) hapticsEl.checked = nextHaptics;
}

// Touch Swipe Gestures for Order & Hesitant Cards (rAF-batched + touchcancel-safe)
let swipeState = null;
let swipeRafId = null;
let swipeSuppressCard = null;
let swipeSuppressUntil = 0;

function flushSwipeTransform() {
  swipeRafId = null;
  if (!swipeState) return;
  swipeState.card.style.transform = `translate3d(${swipeState.dx}px, 0, 0)`;
}

function resetSwipeCard(card, animate = true) {
  if (!card) return;
  if (!animate || (state && state.theme === 'lite') || navReducedMotion()) {
    card.style.transition = '';
    card.style.transform = '';
    card.style.willChange = '';
    return;
  }
  card.style.transition = 'transform 0.24s var(--spring, cubic-bezier(0.22, 1, 0.36, 1))';
  card.style.transform = 'translate3d(0, 0, 0)';
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    card.removeEventListener('transitionend', cleanup);
    card.style.transition = '';
    card.style.transform = '';
    card.style.willChange = '';
  };
  card.addEventListener('transitionend', cleanup, { once: true });
  setTimeout(cleanup, 300);
}

function cancelActiveSwipe() {
  if (swipeRafId !== null) {
    cancelAnimationFrame(swipeRafId);
    swipeRafId = null;
  }
  if (!swipeState) return;
  const card = swipeState.card;
  swipeState = null;
  resetSwipeCard(card, true);
}

document.addEventListener('click', e => {
  if (swipeSuppressCard && Date.now() < swipeSuppressUntil && swipeSuppressCard.contains(e.target)) {
    e.stopPropagation();
    e.preventDefault();
    swipeSuppressCard = null;
  }
}, true);

document.addEventListener('touchstart', e => {
  if (!state || state.theme === 'lite' || e.touches.length !== 1) return;
  const card = e.target.closest('.swipe-inner');
  if (!card || e.target.closest('button, a, select, input, textarea, label')) return;
  const t = e.touches[0];
  swipeState = { card, startX: t.clientX, startY: t.clientY, dx: 0, locked: false };
  card.style.transition = 'none';
}, { passive: true });

document.addEventListener('touchmove', e => {
  if (!swipeState) return;
  if (e.touches.length !== 1) { cancelActiveSwipe(); return; }
  const t = e.touches[0];
  const dx = t.clientX - swipeState.startX;
  const dy = t.clientY - swipeState.startY;
  if (!swipeState.locked) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (Math.abs(dy) > Math.abs(dx)) {
      resetSwipeCard(swipeState.card, false);
      swipeState = null;
      return;
    }
    swipeState.locked = true;
    swipeState.card.style.willChange = 'transform';
  }
  swipeState.dx = Math.max(-130, Math.min(130, dx));
  if (swipeRafId === null) {
    swipeRafId = requestAnimationFrame(flushSwipeTransform);
  }
}, { passive: true });

document.addEventListener('touchcancel', cancelActiveSwipe, { passive: true });

document.addEventListener('touchend', () => {
  if (swipeRafId !== null) {
    cancelAnimationFrame(swipeRafId);
    swipeRafId = null;
  }
  if (!swipeState) return;
  const { card, dx, locked } = swipeState;
  swipeState = null;
  resetSwipeCard(card, true);

  if (locked && Math.abs(dx) >= 16) {
    swipeSuppressCard = card;
    swipeSuppressUntil = Date.now() + 220;
  }

  if (!locked || Math.abs(dx) < 75) return;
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
      if (!checkOrderStockChanges([{ order: o, deduct: true }])) return;
      o.status = nextStatus;
      o.updatedAt = Date.now();
      syncOrderStockState(o, true);
      if (nextStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
      else playSound('click');
      triggerHaptic(25);
      saveState();
      renderOrders();
      scheduleTabRender('wallet', 'wallet');
      showToast(`✅ تم تحديث حالة الطلب إلى: ${o.status}`);
    } else if (dx < -75) {
      const now = Date.now();
      const queued = activeItems(state.followUps).some(l => l.storeId === o.storeId && l.product === o.item &&
        (o.phone ? sanitizePhone(l.phone) === sanitizePhone(o.phone) : l.name === o.customer));
      if (queued) { showToast('ℹ️ الزبون موجود في طابور المتابعة'); return; }
      state.followUps.unshift({
        id: 'fq_' + now + '_' + Math.random().toString(36).slice(2, 6),
        name: o.customer,
        phone: o.phone,
        product: o.item,
        storeId: o.storeId,
        createdAt: now,
        updatedAt: now,
        deleted: false
      });
      playSound('click'); triggerHaptic(18);
      saveState();
      scheduleTabRender('leads', 'leadsQueue');
      renderNav();
      showToast('⏳ تم نسخ الزبون لطابور المتابعة');
    }
  } else if (kind === 'lead' && dx > 75) {
    convertLeadToOrder(id);
  }
}, { passive: true });
