/* Operational overview and read-only global search. No persistence changes. */
(() => {
  const $ = id => document.getElementById(id);
  const norm = s => String(s ?? '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[\u064B-\u065F\u0640]/g, '').trim();
  const num = n => new Intl.NumberFormat('en-US').format(Number(n) || 0);
  const scoped = arr => activeItems(arr).filter(x => state.activeStoreId === 'all' || x.storeId === state.activeStoreId);
  const goOrders = (status = 'الكل', query = '') => {
    activeOrdFilter = status; activeOrdMonth = 'all'; ordersPageLimit = 30;
    const input = $('ordSearch'); if (input) input.value = query;
    switchTab('orders'); renderOrders();
  };
  function update() {
    const host = $('opsOverview'); if (!host) return;
    const orders = scoped(state.orders), today = getLocalDateStr();
    const todays = orders.filter(o => o.date === today);
    const delivered = todays.filter(o => o.status === 'تم التوصيل');
    const pending = orders.filter(o => o.status === 'بانتظار التأكيد');
    const low = scoped(state.products).filter(p => Number(p.stock) <= Number(p.minStock ?? 3));
    $('opsToday').textContent = num(todays.length);
    $('opsRevenue').textContent = num(delivered.reduce((s, o) => s + (Number(o.total) || 0), 0));
    $('opsPending').textContent = num(pending.length);
    $('opsStock').textContent = num(low.length);
    const due = scoped(state.followUps).filter(l => { const t = typeof _salesLeadCreatedMs === 'function' ? _salesLeadCreatedMs(l) : Number(l.createdAt); return t > 0 && Date.now() - t >= 86400000; });
    $('opsDue').textContent = num(due.length);
  }
  const dialog = $('opsSearchDialog'), input = $('opsSearchInput'), results = $('opsSearchResults');
  let timer;
  function search() {
    const q = norm(input.value); results.replaceChildren();
    if (q.length < 2) { results.textContent = 'اكتب حرفين على الأقل للبحث في الطلبات والمنتجات والمتابعات.'; return; }
    const groups = [
      ['طلب', scoped(state.orders), o => [o.customer, o.phone, o.altPhone, o.item, o.trackingNo, o.gov, o.area, o.notes], o => ({ title: o.customer || 'طلب', sub: [o.item, o.status, o.date].filter(Boolean).join(' · '), run: () => goOrders('الكل', o.phone || o.customer || o.item || '') })],
      ['منتج', scoped(state.products), p => [p.name, p.variants], p => ({ title: p.name, sub: 'المخزون: ' + num(p.stock), run: () => {
        const trigger = document.querySelector('[data-action="open-products-manager"]');
        if (!trigger) return;
        trigger.click();
        const filter = $('prodFilterStore');
        if (filter) { filter.value = p.storeId || 'all'; renderProductsModalList(); }
        const card = Array.from($('productsModalList')?.querySelectorAll('[data-action="edit-prod"]') || []).find(b => b.dataset.id === String(p.id))?.closest('.card-soft');
        if (card) card.scrollIntoView({ block: 'nearest' });
      } })],
      ['متابعة', scoped(state.followUps), l => [l.name, l.phone, l.product, l.notes], l => ({ title: l.name || 'متابعة', sub: l.product || '', run: () => {
        showDueOnly = false;
        switchTab('leads'); renderFollowupQueue();
        const card = Array.from($('followupQueueList')?.querySelectorAll('[data-swipe-kind="lead"]') || []).find(el => el.dataset.id === String(l.id));
        if (card) card.scrollIntoView({ block: 'center' });
      } })]
    ];
    let count = 0;
    for (const [kind, items, fields, format] of groups) {
      const hits = items.filter(x => fields(x).some(v => norm(v).includes(q))).slice(0, 8);
      for (const hit of hits) {
        count++; const item = format(hit), b = document.createElement('button'); b.type = 'button'; b.className = 'ops-result';
        const strong = document.createElement('strong'); strong.textContent = kind + ' — ' + (item.title || '');
        const small = document.createElement('span'); small.textContent = item.sub; b.append(strong, small);
        b.addEventListener('click', () => { dialog.close(); item.run(); }); results.append(b);
      }
    }
    if (!count) results.textContent = 'لا توجد نتائج مطابقة.';
  }
  function open() { input.value = ''; search(); if (!dialog.open) dialog.showModal(); input.focus(); }
  $('opsSearchOpen').addEventListener('click', open);
  $('opsSearchClose').addEventListener('click', () => dialog.close());
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 150); });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('.modal-backdrop:not(.hidden)')) { e.preventDefault(); open(); } });
  $('opsPendingBtn').addEventListener('click', () => goOrders('بانتظار التأكيد'));
  $('opsOrdersBtn').addEventListener('click', () => goOrders());
  // Refresh on navigation and after changes without touching the data model.
  document.addEventListener('click', () => { setTimeout(update, 100); });
  document.addEventListener('change', () => { setTimeout(update, 100); });
  document.addEventListener('dashboard:rendered', update);
  document.addEventListener('DOMContentLoaded', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  setInterval(() => { if (!document.hidden) update(); }, 60000);
  update();
})();
