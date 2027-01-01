/* Reply library: replies for one store or for all, with one-tap copy.
   A reply without storeId belongs to every store. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let storeId = '';

  window.replyVisibleFor = (reply, id) => id === 'all' || !reply.storeId || reply.storeId === id;

  // Replaces {المتجر} {توصيل_داخل} {توصيل_خارج} with the store's values.
  window.fillReplyText = (text, id) => {
    const s = id && id !== 'all' ? getStoreById(id) : null;
    if (!s) return text;
    const values = { 'المتجر': s.name, 'توصيل_داخل': Number(s.localFee || 0).toLocaleString('en-US'), 'توصيل_خارج': Number(s.outsideFee || 0).toLocaleString('en-US') };
    return String(text).replace(/\{(المتجر|توصيل_داخل|توصيل_خارج)\}/g, (m, key) => values[key]);
  };

  window.fillReplyStoreOptions = selected => {
    const select = $('repStore');
    select.replaceChildren(new Option('كل المتاجر', ''), ...getActiveStores().map(s => new Option(s.name, s.id)));
    select.value = getStoreById(selected) ? selected : '';
  };

  function render() {
    const q = normalizeSearchText($('replySearch').value.trim());
    const list = activeItems(state.replies)
      .filter(r => replyVisibleFor(r, storeId) && (!q || normalizeSearchText(r.title + ' ' + r.text).includes(q)))
      .sort((a, b) => Number(!!b.storeId) - Number(!!a.storeId));
    $('replyList').replaceChildren(...(list.length ? list.map(r => {
      const row = el('button', 'today-row');
      row.type = 'button';
      row.append(el('strong', '', r.title), el('span', '', fillReplyText(r.text, storeId)));
      row.addEventListener('click', () => copyText(fillReplyText(r.text, storeId), 'تم نسخ الرد'));
      return row;
    }) : [el('p', 'work-meta', q ? 'لا يوجد رد مطابق.' : 'لا توجد ردود بعد. أضف أول رد.')]));
  }

  window.openReplyLibrary = id => {
    storeId = id;
    $('replyLibTitle').textContent = 'ردود ' + (getStoreById(id)?.name || '');
    $('replySearch').value = '';
    render();
    $('replyLibDialog').showModal();
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('replySearch').addEventListener('input', render);
    $('replyLibClose').addEventListener('click', () => $('replyLibDialog').close());
    $('replyLibAdd').addEventListener('click', () => {
      // The edit form is a regular modal, which cannot sit above a <dialog>.
      $('replyLibDialog').close();
      $('replyForm').reset();
      $('editReplyId').value = '';
      fillReplyStoreOptions(storeId);
      openModal('replyModal');
    });
  });
})();
