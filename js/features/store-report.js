/* Daily work counter and day / week / month report per store.
   Counters are kept in state.workLog, one row per store and date. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const CONFIRMED = ['تم التثبيت', 'قيد التوصيل', 'تم التوصيل'];
  const PERIODS = { day: 'التقرير اليومي', week: 'التقرير الأسبوعي', month: 'التقرير الشهري' };
  let storeId = '';

  const rowsFor = id => (Array.isArray(state.workLog) ? state.workLog : []).filter(r => r && !r.deleted && r.storeId === id);
  const dayRow = (id, date) => rowsFor(id).find(r => r.date === date);
  const count = value => Math.min(100000, Math.max(0, Math.floor(Number(toWesternDigits(value)) || 0)));

  function range(period, date) {
    if (period === 'month') return [date.slice(0, 8) + '01', date];
    const start = new Date(date + 'T12:00:00');
    if (period === 'week') start.setDate(start.getDate() - 6);
    return [getLocalDateStr(start), date];
  }

  function buildReport(store, period, date) {
    const [from, to] = range(period, date);
    const inRange = x => x.date >= from && x.date <= to;
    const work = rowsFor(store.id).filter(inRange);
    const total = key => work.reduce((s, r) => s + count(r[key]), 0);
    const orders = activeItems(state.orders).filter(o => o.storeId === store.id && inRange(o));
    const delivered = orders.filter(o => o.status === 'تم التوصيل');
    const lines = [
      `${PERIODS[period]} — ${store.name}`,
      from === to ? `التاريخ: ${to}` : `الفترة: ${from} إلى ${to}`,
      '',
      `الرسائل المجابة: ${total('replies')}`,
      `المتابعات: ${total('followups')}`,
      `الطلبات المسجلة: ${orders.length}`,
      `المثبتة (تشمل الواصلة): ${orders.filter(o => CONFIRMED.includes(o.status)).length}`,
      `الواصلة: ${delivered.length}`,
      `الراجعة: ${orders.filter(o => o.status === 'راجع').length}`,
      `قيمة الطلبات الواصلة (د.ع): ${delivered.reduce((s, o) => s + (Number(o.total) || 0), 0).toLocaleString('en-US')}`
    ];
    // Stock is a current snapshot, reported only for full management.
    if (store.serviceLevel === 'full') {
      const low = activeItems(state.products).filter(p => p.storeId === store.id && Number(p.stock) <= Number(p.minStock ?? 3));
      if (low.length) lines.push('', 'منتجات تحتاج تجهيز (المخزون الآن):', ...low.map(p => `- ${p.name}: ${Number(p.stock) || 0}`));
    }
    return lines.join('\n');
  }

  function updateSendLink() {
    const url = buildWhatsAppUrl(getStoreById(storeId)?.ownerPhone || '', $('reportText').value);
    $('reportSend').hidden = !url;
    $('reportNoPhone').hidden = !!url;
    if (url) $('reportSend').href = url;
  }

  function refresh() {
    const store = getStoreById(storeId);
    if (!store) return;
    const date = $('reportDate').value || getLocalDateStr();
    const row = dayRow(storeId, date);
    $('reportReplies').value = count(row?.replies);
    $('reportFollowups').value = count(row?.followups);
    $('reportText').value = buildReport(store, $('reportPeriod').value, date);
    updateSendLink();
  }

  function setCounter(key, value) {
    const date = $('reportDate').value || getLocalDateStr();
    if (!Array.isArray(state.workLog)) state.workLog = [];
    let row = state.workLog.find(r => r.storeId === storeId && r.date === date);
    if (!row) {
      row = { id: `wl_${storeId}_${date}`, storeId, date, replies: 0, followups: 0 };
      state.workLog.push(row);
    }
    row[key] = count(value);
    row.deleted = false;
    row.updatedAt = Date.now();
    saveState();
    refresh();
  }

  window.openStoreReport = id => {
    const store = getStoreById(id);
    if (!store) return;
    storeId = id;
    $('reportTitle').textContent = 'العمل والتقرير — ' + store.name;
    $('reportDate').max = $('reportDate').value = getLocalDateStr();
    $('reportPeriod').value = 'day';
    refresh();
    $('reportDialog').showModal();
  };

  window.storeTodaySummary = id => {
    const row = dayRow(id, getLocalDateStr());
    return `اليوم: الرسائل ${count(row?.replies)} • المتابعات ${count(row?.followups)}`;
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('reportDate').addEventListener('change', () => {
      if (!$('reportDate').value || $('reportDate').value > getLocalDateStr()) $('reportDate').value = getLocalDateStr();
      refresh();
    });
    $('reportPeriod').addEventListener('change', refresh);
    $('reportText').addEventListener('input', updateSendLink);
    [['reportReplies', 'replies'], ['reportFollowups', 'followups']].forEach(([input, key]) => {
      $(input).addEventListener('change', () => setCounter(key, $(input).value));
    });
    $('reportDialog').querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      const input = $(b.dataset.for);
      setCounter(input.dataset.key, count(input.value) + Number(b.dataset.step));
    }));
    $('reportCopy').addEventListener('click', () => copyText($('reportText').value, 'تم نسخ التقرير'));
    $('reportClose').addEventListener('click', () => $('reportDialog').close());
  });
})();
