/* "My day": everything that needs action now, across stores and personal records. Read-only. */
(() => {
  'use strict';
  const LIMIT = 5;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const inScope = id => state.activeStoreId === 'all' || id === state.activeStoreId;
  const storeLabel = id => getStoreById(id)?.name || '';

  function goTo(tab, sectionId) {
    switchTab(tab);
    if (sectionId) setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ block: 'start' }), 60);
  }

  function collect() {
    const today = getLocalDateStr();
    const byDue = (a, b) => (a.due || '').localeCompare(b.due || '');
    const dated = (list, title, sub) => list.sort(byDue).map(x => ({ title: title(x), sub: sub(x), late: x.due < today }));
    const dueNow = x => x.due && x.due <= today;

    const tasks = (window.workspaceCloud?.snapshot() || []).filter(t => t.status !== 'done' && dueNow(t) && (t.store === 'all' || inScope(t.store)));
    const records = (window.followupCloud?.snapshot() || []).filter(r => r.status !== 'done' && dueNow(r) && (r.store === 'all' || inScope(r.store)));
    const jobs = (window.jobsCloud?.snapshot() || []).filter(j => !['accepted', 'closed'].includes(j.stage) && dueNow(j));
    const leads = activeItems(state.followUps)
      .filter(l => window.currentServiceLevel?.() !== 'reply' && inScope(l.storeId) && Number(l.createdAt) > 0 && Date.now() - l.createdAt >= 86400000)
      .sort((a, b) => a.createdAt - b.createdAt);
    const pending = activeItems(state.orders).filter(o => inScope(o.storeId) && o.status === 'بانتظار التأكيد')
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    return [
      { name: 'طلبات بانتظار التأكيد', go: () => { activeOrdFilter = 'بانتظار التأكيد'; activeOrdMonth = 'all'; ordersPageLimit = 30; goTo('orders'); renderOrders(); },
        items: pending.map(o => ({ title: o.customer || 'طلب', sub: [storeLabel(o.storeId), o.item, o.date].filter(Boolean).join(' · '), late: o.date < today })) },
      { name: 'مترددون تجاوزوا 24 ساعة', go: () => goTo('leads'),
        items: leads.map(l => ({ title: l.name || 'زبون', sub: [storeLabel(l.storeId), l.product].filter(Boolean).join(' · ') })) },
      { name: 'مهام مستحقة', go: () => goTo('workspace'),
        items: dated(tasks, t => t.title, t => [storeLabel(t.store), t.due].filter(Boolean).join(' · ')) },
      { name: 'متابعات وقرارات مستحقة', go: () => goTo('workspace', 'followDesk'),
        items: dated(records, r => r.subject, r => [storeLabel(r.store), r.due].filter(Boolean).join(' · ')) },
      { name: 'فرص عمل تحتاج متابعة', go: () => goTo('jobs'),
        items: dated(jobs, j => j.name, j => [j.next, j.due].filter(Boolean).join(' · ')) }
    ].filter(group => group.items.length);
  }

  function render() {
    const host = document.getElementById('todayList');
    if (!host) return;
    const groups = collect();
    const total = groups.reduce((s, g) => s + g.items.length, 0);
    document.getElementById('todayCount').textContent = total ? String(total) : '';
    if (!total) {
      host.replaceChildren(el('p', 'work-meta', 'لا يوجد شيء متأخر أو مستحق الآن.'));
      return;
    }
    host.replaceChildren(...groups.map(group => {
      const box = el('div', 'today-group');
      box.append(el('h3', '', `${group.name} (${group.items.length})`));
      group.items.slice(0, LIMIT).forEach(item => {
        const row = el('button', 'today-row');
        row.type = 'button';
        row.append(el('strong', '', item.title), el('span', '', item.sub));
        if (item.late) row.append(el('em', '', 'متأخر'));
        row.addEventListener('click', group.go);
        box.append(row);
      });
      if (group.items.length > LIMIT) {
        const more = el('button', 'btn btn-sm btn-soft', 'عرض الكل');
        more.type = 'button';
        more.addEventListener('click', group.go);
        box.append(more);
      }
      return box;
    }));
  }

  ['click', 'change', 'submit'].forEach(type => document.addEventListener(type, () => setTimeout(render, 120)));
  document.addEventListener('dashboard:rendered', render);
  document.addEventListener('DOMContentLoaded', render);
  setInterval(() => { if (!document.hidden) render(); }, 60000);
})();
