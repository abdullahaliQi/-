/* Per-store profile: service level, owner, agreed work and quick links.
   Fields live on the store record, so they are saved in the store cloud file. */
const STORE_LEVELS = { reply: 'موظف ردود', followup: 'ردود ومتابعة', full: 'إدارة كاملة (مخزون وصفحات)' };

// Form input id -> store property.
const STORE_PROFILE_FIELDS = {
  stLevel: 'serviceLevel', stOwner: 'ownerName', stOwnerPhone: 'ownerPhone', stHours: 'workHours', stTasks: 'agreedTasks',
  stWhatsapp: 'linkWhatsapp', stInstagram: 'linkInstagram', stFacebook: 'linkFacebook', stTiktok: 'linkTiktok', stBusiness: 'linkBusiness'
};

function readStoreProfile() {
  const out = {};
  Object.entries(STORE_PROFILE_FIELDS).forEach(([id, key]) => { out[key] = document.getElementById(id).value.trim(); });
  return out;
}

function fillStoreProfile(store) {
  Object.entries(STORE_PROFILE_FIELDS).forEach(([id, key]) => { document.getElementById(id).value = store[key] || ''; });
  document.getElementById('storeProfileDetails').open = true;
}

// Accepts a full link, a domain path or a bare username. Only http(s) links come out.
function storeLinkUrl(value, base) {
  const text = String(value || '').trim();
  if (!text || /\s/.test(text)) return '';
  if (/^https?:\/\//i.test(text)) return text;
  if (/^(www\.|[\w-]+(\.[\w-]+)+\/)/i.test(text)) return 'https://' + text;
  const user = text.replace(/^@/, '');
  return base && /^[\w.-]+$/.test(user) ? base + user : '';
}

function storeQuickLinks(store) {
  const wa = /^(https?:|wa\.me\/)/i.test(store.linkWhatsapp || '')
    ? storeLinkUrl(store.linkWhatsapp)
    : buildWhatsAppUrl(store.linkWhatsapp || '');
  return [
    ['واتساب', wa],
    ['إنستغرام', storeLinkUrl(store.linkInstagram, 'https://www.instagram.com/')],
    ['فيسبوك', storeLinkUrl(store.linkFacebook, 'https://www.facebook.com/')],
    ['تيك توك', storeLinkUrl(store.linkTiktok, 'https://www.tiktok.com/@')],
    ['Business Suite', storeLinkUrl(store.linkBusiness)],
    ['مراسلة المالك', buildWhatsAppUrl(store.ownerPhone || '')]
  ].filter(([, url]) => url);
}

function editStoreProfile(id) {
  renderStoresModalList();
  openModal('storesModal');
  Array.from(document.querySelectorAll('#storesModalList [data-action="edit-store"]')).find(b => b.dataset.id === id)?.click();
}

function renderStoreHub() {
  const host = document.getElementById('storeHub');
  if (!host) return;
  const stores = getActiveStores().filter(s => state.activeStoreId === 'all' || s.id === state.activeStoreId);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const cards = stores.map(store => {
    const card = el('article', 'card store-card');
    const head = el('div', 'store-card-head');
    const edit = el('button', 'btn btn-sm btn-soft', 'تعديل');
    edit.type = 'button';
    edit.addEventListener('click', () => editStoreProfile(store.id));
    head.append(el('strong', '', store.name), el('span', 'store-level', STORE_LEVELS[store.serviceLevel] || 'حدّد مستوى الخدمة'), edit);
    card.append(head);

    const report = el('button', 'btn btn-sm btn-primary', 'العمل والتقرير');
    report.type = 'button';
    report.addEventListener('click', () => openStoreReport(store.id));
    const replies = el('button', 'btn btn-sm btn-primary-soft', 'الردود');
    replies.type = 'button';
    replies.addEventListener('click', () => openReplyLibrary(store.id));
    const actions = el('div', 'store-links');
    actions.append(report, replies);
    card.append(el('p', 'store-today', storeTodaySummary(store.id)), actions);

    const links = storeQuickLinks(store);
    if (links.length) {
      const row = el('div', 'store-links');
      links.forEach(([label, url]) => {
        const a = el('a', 'btn btn-sm btn-primary-soft', label);
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        row.append(a);
      });
      card.append(row);
    } else card.append(el('p', 'store-muted', 'أضف روابط المتجر من زر «تعديل».'));

    const info = [['المالك', store.ownerName], ['ساعات العمل', store.workHours]].filter(([, v]) => v);
    const tasks = String(store.agreedTasks || '').split('\n').map(t => t.trim()).filter(Boolean);
    if (info.length || tasks.length) {
      const details = el('details', 'store-info');
      details.append(el('summary', '', 'تفاصيل الاتفاق'));
      info.forEach(([k, v]) => details.append(el('p', '', k + ': ' + v)));
      if (tasks.length) {
        const list = el('ul');
        tasks.forEach(t => list.append(el('li', '', t)));
        details.append(list);
      }
      card.append(details);
    }
    return card;
  });
  // Keep open sections open across refreshes.
  const open = new Set(Array.from(host.querySelectorAll('details[open]'), d => d.closest('[data-store]').dataset.store));
  cards.forEach((card, i) => {
    card.dataset.store = stores[i].id;
    const d = card.querySelector('details');
    if (d && open.has(stores[i].id)) d.open = true;
  });
  host.replaceChildren(...cards);
}

['click', 'change', 'submit'].forEach(type => document.addEventListener(type, e => {
  if (!e.target.closest?.('#storeHub')) setTimeout(renderStoreHub, 100);
}));
document.addEventListener('dashboard:rendered', renderStoreHub);
document.addEventListener('DOMContentLoaded', renderStoreHub);
