/* Store-owner portal — Phase 3. The browser receives only this store's data. */
(() => {
  'use strict';
  const API_URL = String(window.STORE_PORTAL_API_URL || '').trim();
  const SESSION_KEY = 'store_portal_session_v1';
  // Backend login hashing is tuned for Apps Script; keep a generous client timeout.
  const API_TIMEOUT_MS = 30000;
  const ORDER_STATUSES = ['بانتظار التأكيد', 'تم التثبيت', 'قيد التوصيل', 'تم التوصيل', 'راجع'];
  const INQUIRY_STATUSES = ['جديد', 'تم التواصل', 'بانتظار الرد', 'متابعة لاحقاً', 'مغلق'];
  const state = { sessionToken: '', dashboard: null, activeTab: 'orders', busy: false };
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const money = value => Math.round(Number(value) || 0).toLocaleString('en-US') + ' د.ع';
  const dateText = value => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('ar-IQ', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  function setText(id, value) { const el = $(id); if (el) el.textContent = value; }
  function setStatus(message, error = false) {
    const el = $('globalStatus'); if (el) { el.textContent = message || ''; el.classList.toggle('is-error', !!error); }
  }
  function toast(message, error = false) {
    const el = $('toast'); if (!el) return;
    el.textContent = message; el.classList.toggle('is-error', !!error); el.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, 3200);
  }
  function validApiUrl() { return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(API_URL); }
  async function api(action, payload = {}) {
    if (!validApiUrl()) throw new Error('رابط بوابة Apps Script غير مضبوط. حدّث js/data/store-portal-config.js أولاً.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const response = await fetch(API_URL, {
        method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, ...payload }), signal: controller.signal
      });
      if (!response.ok) throw new Error('تعذر الاتصال بالخادم (' + response.status + ').');
      const result = await response.json();
      if (!result || !result.ok) {
        if (result?.auth === false) clearSession();
        throw new Error(result?.error || 'تعذر تنفيذ العملية.');
      }
      return result;
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('استغرق الخادم وقتاً أطول من المتوقع ولم تصل الاستجابة خلال 30 ثانية. أعد المحاولة بعد التأكد من اتصال الإنترنت.');
      throw error;
    } finally { clearTimeout(timer); }
  }
  function showLogin(message = '') {
    $('loginView').hidden = false; $('portalView').hidden = true;
    if (message) { setText('loginStatus', message); $('loginStatus').classList.add('is-error'); }
  }
  function showPortal() { $('loginView').hidden = true; $('portalView').hidden = false; }
  function clearSession() {
    state.sessionToken = '';
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    state.dashboard = null;
    showLogin('انتهت جلسة الدخول. يرجى تسجيل الدخول مجدداً.');
  }
  function sessionToken() {
    if (state.sessionToken) return state.sessionToken;
    try { return sessionStorage.getItem(SESSION_KEY) || ''; } catch (_) { return ''; }
  }
  function saveSession(token) {
    state.sessionToken = token;
    try { sessionStorage.setItem(SESSION_KEY, token); } catch (_) {}
  }
  async function login(event) {
    event.preventDefault();
    if (state.busy) return;
    const username = $('usernameInput').value.trim();
    const password = $('passwordInput').value;
    const button = $('loginButton'); button.disabled = true;
    $('loginStatus').classList.remove('is-error'); setText('loginStatus', 'جارٍ التحقق من بيانات الحساب…');
    state.busy = true;
    try {
      const result = await api('storePortal.login', { username, password });
      if (!result.sessionToken || !result.dashboard) throw new Error('استجابة تسجيل الدخول غير مكتملة.');
      saveSession(result.sessionToken); $('passwordInput').value = '';
      state.dashboard = result.dashboard; showPortal(); renderAll();
    } catch (error) {
      setText('loginStatus', error.message || 'تعذر تسجيل الدخول.'); $('loginStatus').classList.add('is-error');
    } finally { state.busy = false; button.disabled = false; }
  }
  async function logout() {
    const token = sessionToken();
    try { if (token) await api('storePortal.logout', { sessionToken: token }); } catch (_) {}
    state.sessionToken = ''; state.dashboard = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
    $('loginForm').reset(); showLogin('تم تسجيل الخروج.');
  }
  async function refresh({ silent = false } = {}) {
    const token = sessionToken();
    if (!token) return showLogin();
    if (state.busy) return;
    state.busy = true;
    if (!silent) setStatus('جارٍ تحديث بيانات المتجر…');
    try {
      const result = await api('storePortal.dashboard', { sessionToken: token });
      state.sessionToken = token; state.dashboard = result; showPortal(); renderAll();
      if (!silent) toast('تم تحديث بيانات المتجر.');
    } catch (error) {
      if (/جلسة|الحساب|المتجر غير نشط/.test(error.message)) clearSession();
      else if (state.dashboard) {
        showPortal();
        setStatus('تعذر التحديث: ' + (error.message || 'خطأ غير متوقع'), true);
      } else {
        showLogin('تعذر استرجاع جلسة المتجر: ' + (error.message || 'تحقق من الاتصال ثم سجّل الدخول مجدداً.'));
      }
    } finally { state.busy = false; }
  }
  function renderSummary() {
    const d = state.dashboard; if (!d) return;
    const cards = [
      ['إجمالي الطلبات', d.summary.orders, 'طلبات المتجر'],
      ['بانتظار التأكيد', d.summary.pendingOrders, 'تحتاج متابعة'],
      ['الاستفسارات', d.summary.inquiries, 'سجل الاستفسارات'],
      ['منتجات المخزون', d.summary.products, 'منتجات مسجلة'],
      ['مخزون منخفض', d.summary.lowStock, 'تحتاج مراجعة']
    ];
    $('summaryGrid').innerHTML = cards.map((item, index) => `<article class="summary-card"><span class="summary-index">0${index + 1}</span><span class="summary-label">${esc(item[0])}</span><strong>${Number(item[1] || 0).toLocaleString('en-US')}</strong><small>${esc(item[2])}</small></article>`).join('');
  }
  function renderOrders() {
    const list = state.dashboard?.orders || [];
    const query = $('ordersSearch').value.trim().toLowerCase();
    const rows = list.filter(item => [item.customer, item.phone, item.altPhone, item.item, item.trackingNo, item.gov, item.area].join(' ').toLowerCase().includes(query));
    $('ordersTabCount').textContent = list.length;
    $('ordersList').innerHTML = rows.length ? rows.map(order => `<article class="record-card">
      <div class="record-top"><div><span class="record-kicker">طلب ${esc(order.trackingNo || order.id)}</span><h3>${esc(order.customer || 'زبون')}</h3><p class="record-sub">${esc(order.phone)} ${order.altPhone ? ' · ' + esc(order.altPhone) : ''}</p></div><span class="status-pill">${esc(order.status)}</span></div>
      <div class="detail-grid"><div><small>المنتج</small><strong>${esc(order.item)}</strong></div><div><small>التاريخ</small><strong>${esc(dateText(order.date))}</strong></div><div><small>المحافظة</small><strong>${esc(order.gov)}${order.area ? ' · ' + esc(order.area) : ''}</strong></div><div><small>الكمية</small><strong>${Number(order.qty || 1).toLocaleString('en-US')}</strong></div></div>
      ${order.notes ? `<p class="record-note">${esc(order.notes)}</p>` : ''}
      <div class="record-bottom"><strong class="amount">${money(order.total)}</strong><label class="inline-control">تحديث الحالة<select data-action="order-status" data-id="${esc(order.id)}">${ORDER_STATUSES.map(status => `<option value="${esc(status)}" ${status === order.status ? 'selected' : ''}>${esc(status)}</option>`).join('')}</select></label></div>
    </article>`).join('') : '<div class="empty-state">لا توجد طلبات مطابقة للبحث.</div>';
  }
  function renderInquiries() {
    const list = state.dashboard?.inquiries || [];
    const query = $('inquiriesSearch').value.trim().toLowerCase();
    const rows = list.filter(item => [item.name, item.phone, item.product, item.notes].join(' ').toLowerCase().includes(query));
    $('inquiriesTabCount').textContent = list.length;
    $('inquiriesList').innerHTML = rows.length ? rows.map(item => `<article class="record-card inquiry-card">
      <div class="record-top"><div><span class="record-kicker">استفسار · ${esc(dateText(item.createdAt))}</span><h3>${esc(item.name || 'زبون')}</h3><p class="record-sub">${esc(item.phone)}</p></div><span class="status-pill">${esc(item.status)}</span></div>
      <div class="detail-grid"><div><small>المنتج / الخدمة</small><strong>${esc(item.product)}</strong></div><div><small>تاريخ الاستفسار</small><strong>${esc(dateText(item.createdAt))}</strong></div></div>
      ${item.notes ? `<p class="record-note">${esc(item.notes)}</p>` : ''}
      <label class="inline-control">حالة المتابعة<select data-action="inquiry-status" data-id="${esc(item.id)}">${INQUIRY_STATUSES.map(status => `<option value="${esc(status)}" ${status === item.status ? 'selected' : ''}>${esc(status)}</option>`).join('')}</select></label>
    </article>`).join('') : '<div class="empty-state">لا توجد استفسارات مطابقة للبحث.</div>';
  }
  function renderInventory() {
    const list = state.dashboard?.inventory || [];
    const query = $('inventorySearch').value.trim().toLowerCase();
    const rows = list.filter(item => [item.name, item.variants].join(' ').toLowerCase().includes(query));
    $('inventoryTabCount').textContent = list.length;
    $('inventoryList').innerHTML = rows.length ? rows.map(item => {
      const low = Number(item.stock) <= Number(item.minStock);
      return `<article class="inventory-card"><div class="inventory-head"><div><span class="record-kicker">${esc(item.variants || 'منتج')}</span><h3>${esc(item.name)}</h3></div><span class="stock-pill ${low ? 'low' : 'ok'}">${low ? 'مخزون منخفض' : 'متوفر'}</span></div><div class="inventory-meta"><span>سعر البيع <strong>${money(item.price)}</strong></span><span>حد التنبيه <strong>${Number(item.minStock).toLocaleString('en-US')}</strong></span></div><form class="stock-form" data-product-id="${esc(item.id)}"><label for="stock-${esc(item.id)}">الكمية الحالية</label><div><input id="stock-${esc(item.id)}" type="number" min="0" max="10000000" step="1" required value="${Number(item.stock)}" /><button class="small-primary" type="submit">حفظ الكمية</button></div></form></article>`;
    }).join('') : '<div class="empty-state">لا توجد منتجات مطابقة للبحث.</div>';
  }
  function renderAll() {
    const d = state.dashboard; if (!d) return;
    setText('storeNameBadge', d.store.name); setText('welcomeTitle', 'مرحباً، ' + d.store.name);
    renderSummary(); renderOrders(); renderInquiries(); renderInventory();
    setText('lastUpdatedText', 'آخر تحديث: ' + new Date(d.serverTime || Date.now()).toLocaleString('ar-IQ'));
    if (d.warning) setStatus(d.warning, true); else setStatus('البيانات متزامنة مع لوحة الإدارة.');
    setActiveTab(state.activeTab);
  }
  function setActiveTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('[data-tab]').forEach(button => button.classList.toggle('active', button.dataset.tab === tab));
    document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== tab; });
  }
  async function mutate(action, payload, control) {
    if (state.busy) return;
    state.busy = true;
    if (control) control.disabled = true;
    setStatus('جارٍ حفظ التعديل…');
    try {
      const result = await api(action, { sessionToken: sessionToken(), ...payload });
      state.dashboard = result; renderAll(); toast('تم حفظ التعديل بنجاح.');
    } catch (error) {
      if (/جلسة|الحساب|المتجر غير نشط/.test(error.message)) clearSession();
      else if (state.dashboard) renderAll(); // Restore the last server-confirmed value after a rejected write.
      setStatus(error.message || 'تعذر حفظ التعديل.', true);
      toast(error.message || 'تعذر حفظ التعديل.', true);
    } finally { state.busy = false; if (control) control.disabled = false; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('loginForm').addEventListener('submit', login);
    $('logoutButton').addEventListener('click', logout);
    $('refreshButton').addEventListener('click', () => refresh());
    $('ordersSearch').addEventListener('input', renderOrders);
    $('inquiriesSearch').addEventListener('input', renderInquiries);
    $('inventorySearch').addEventListener('input', renderInventory);
    document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => setActiveTab(button.dataset.tab)));
    document.addEventListener('change', event => {
      const select = event.target.closest?.('select[data-action="order-status"]');
      if (select) mutate('storePortal.updateOrderStatus', { orderId: select.dataset.id, status: select.value }, select);
      const inquiry = event.target.closest?.('select[data-action="inquiry-status"]');
      if (inquiry) mutate('storePortal.updateInquiryStatus', { inquiryId: inquiry.dataset.id, status: inquiry.value }, inquiry);
    });
    document.addEventListener('submit', event => {
      const form = event.target.closest?.('.stock-form'); if (!form) return;
      event.preventDefault();
      const input = form.querySelector('input[type="number"]');
      mutate('storePortal.updateStock', { productId: form.dataset.productId, stock: Number(input.value) }, form.querySelector('button'));
    });
    const token = sessionToken();
    if (token) { state.sessionToken = token; refresh({ silent: true }); }
    else showLogin();
  });
})();
