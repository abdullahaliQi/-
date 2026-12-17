/* =========================================================
   8. AUTOMATIC SCHEMA MIGRATION (v2.0..v4.1 -> v4.2)
   ========================================================= */
function mapLegacyOrderStatus(st) {
  if (st === 'واصل') return 'تم التوصيل';
  if (st === 'جديد' || st === 'قيد التجهيز') return 'بانتظار التأكيد';
  if (st === 'تم التأكيد') return 'تم التثبيت';
  if (ORDER_STATUSES.includes(st)) return st;
  return 'بانتظار التأكيد';
}

function migrateState(rawObj = null) {
  const defaults = getDefaultState();
  const now = Date.now();
  try {
    let parsed = rawObj, fromLegacy = false;
    if (!parsed) {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const key of LEGACY_KEYS) {
          const cand = localStorage.getItem(key);
          if (cand) { raw = cand; fromLegacy = true; break; }
        }
      }
      if (!raw) return defaults;
      parsed = JSON.parse(raw);
    }
    if (!parsed || typeof parsed !== 'object') return defaults;

    const stores = Array.isArray(parsed.stores) && parsed.stores.length
      ? parsed.stores.map(s => ({
          id: s.id || 'st_' + Math.random().toString(36).slice(2, 7),
          name: s.name || 'متجر', localGov: s.localGov || 'البصرة',
          localFee: Number(s.localFee || 0), outsideFee: Number(s.outsideFee || 0),
          monthlySalary: Number(s.monthlySalary || 0),
          salaryCurrency: s.salaryCurrency || 'USD',
          commPerOrder: Number(s.commPerOrder || 0),
          commPct: Number(s.commPct || 0),
          updatedAt: s.updatedAt || now, deleted: !!s.deleted
        }))
      : defaults.stores;

    const products = Array.isArray(parsed.products)
      ? parsed.products.map(p => ({
          id: p.id || 'pr_' + Math.random().toString(36).slice(2, 7),
          storeId: p.storeId || stores[0].id,
          name: p.name || 'منتج',
          price: Number(p.price || 0),
          cost: Number(p.cost || 0),
          stock: Number(p.stock ?? 0),
          minStock: Number(p.minStock ?? 3),
          variants: p.variants || '',
          updatedAt: p.updatedAt || now, deleted: !!p.deleted
        }))
      : [];

    const doneMap = {}, customByDay = {};
    if (Array.isArray(parsed.days)) {
      parsed.days.forEach(d => (d.tasks || []).forEach(t => {
        if (t.done) doneMap[t.id] = true;
        if (t.custom) { if (!customByDay[d.id]) customByDay[d.id] = []; customByDay[d.id].push(t); }
      }));
    }
    const days = getDefaultDays().map(d => {
      d.tasks.forEach(t => { if (doneMap[t.id]) t.done = true; });
      if (customByDay[d.id]) d.tasks.push(...customByDay[d.id]);
      return d;
    });

    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.map(o => ({
          ...o,
          altPhone: o.altPhone || '', notes: o.notes || '',
          productId: o.productId || '',
          qty: Math.max(1, Number(o.qty || 1)),
          discount: Number(o.discount || 0),
          trackingNo: o.trackingNo || '',
          stockDeducted: !!o.stockDeducted,
          status: mapLegacyOrderStatus(o.status),
          createdAt: o.createdAt || (o.date ? (parseLocalDateMs(o.date) || now) : now),
          updatedAt: o.updatedAt || now, deleted: !!o.deleted
        }))
      : [];

    const rawFin = Array.isArray(parsed.finances) ? parsed.finances : (Array.isArray(parsed.incomes) ? parsed.incomes : []);
    const finances = rawFin.map(i => ({ id: i.id || 'inc_' + Math.random().toString(36).slice(2, 7), amount: Number(i.amount ?? i.amountUsd ?? 0), currency: i.currency || 'USD', category: i.category || 'راتب ثابت', source: i.source || 'عام', date: i.date || getLocalDateStr(), note: i.note || '', updatedAt: i.updatedAt || now, deleted: !!i.deleted }));

    const prospects = Array.isArray(parsed.prospects)
      ? parsed.prospects.map(p => ({ ...p, platform: p.platform || 'فيسبوك', notes: p.notes || p.niche || '', updatedAt: p.updatedAt || now, deleted: !!p.deleted }))
      : [];

    const rawFollow = Array.isArray(parsed.followUps) ? parsed.followUps : (Array.isArray(parsed.followupQueue) ? parsed.followupQueue : []);
    const followUps = rawFollow.map(l => ({ ...l, createdAt: l.createdAt || (l.dueAt ? l.dueAt - 24 * 3600000 : now), updatedAt: l.updatedAt || now, deleted: !!l.deleted }));

    const replies = Array.isArray(parsed.replies) && parsed.replies.length
      ? parsed.replies.map(r => ({ ...r, updatedAt: r.updatedAt || now, deleted: !!r.deleted }))
      : defaults.replies;

    let theme = parsed.theme || (parsed.darkMode === false ? 'daylight' : 'luxury');
    if (!['luxury', 'daylight', 'lite'].includes(theme)) theme = 'luxury';

    const expenses = Array.isArray(parsed.expenses)
      ? parsed.expenses.map(ex => ({
          id: ex.id || 'exp_' + Math.random().toString(36).slice(2, 7),
          amount: Math.max(0, Number(ex.amount || 0)),
          currency: ex.currency || 'IQD',
          category: ex.category || 'تمويل إعلانات',
          storeId: ex.storeId || 'all',
          date: ex.date || getLocalDateStr(),
          note: ex.note || '',
          updatedAt: ex.updatedAt || now,
          deleted: !!ex.deleted
        }))
      : [];
    const customerMeta = (parsed.customerMeta && typeof parsed.customerMeta === 'object' && !Array.isArray(parsed.customerMeta))
      ? parsed.customerMeta
      : {};
    const dailyOrderGoal = Math.max(1, parseInt(parsed.dailyOrderGoal, 10) || 10);
    const settingsUpdatedAt = Number(parsed.settingsUpdatedAt || 0);

    const merged = {
      ...defaults, ...parsed, version: '4.2', theme,
      soundEnabled: parsed.soundEnabled !== false,
      hapticsEnabled: parsed.hapticsEnabled !== false,
      exchangeRate: Math.max(1, Number(parsed.exchangeRate) || 1500),
      laptopGoalUsd: Math.max(1, Number(parsed.laptopGoalUsd) || 400),
      sheetConfig: { ...defaults.sheetConfig, ...(parsed.sheetConfig || {}) },
      compass: { work: Math.max(0, Number(parsed.compass?.work || 0)), tech: Math.max(0, Number(parsed.compass?.tech || 0)) },
      stores, products, days, orders, finances, expenses, customerMeta, dailyOrderGoal, settingsUpdatedAt, prospects, followUps, replies
    };

    if (fromLegacy && !rawObj) localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch { return defaults; }
}

/* =========================================================
   9. SMART MERGE ENGINE & SANITIZED CLOUD PAYLOAD
   ========================================================= */
function mergeById(localArr = [], remoteArr = []) {
  const map = new Map();
  let added = 0, updated = 0;
  localArr.forEach(item => { if (item && item.id) map.set(item.id, item); });
  remoteArr.forEach(rItem => {
    if (!rItem || !rItem.id) return;
    const lItem = map.get(rItem.id);
    if (!lItem) { map.set(rItem.id, rItem); if (!rItem.deleted) added++; }
    else if ((rItem.updatedAt || 0) > (lItem.updatedAt || 0)) { map.set(rItem.id, rItem); updated++; }
  });
  return { list: Array.from(map.values()), added, updated };
}

function smartMergeState(remoteRaw) {
  if (!remoteRaw || typeof remoteRaw !== 'object') return { added: 0, updated: 0 };
  const remote = migrateState(remoteRaw);
  let added = 0, updated = 0;
  ['stores', 'products', 'orders', 'prospects', 'followUps', 'replies', 'finances', 'expenses'].forEach(key => {
    const rawHasArray = Array.isArray(remoteRaw[key]) && remoteRaw[key].length > 0;
    const legacyFin = key === 'finances' && Array.isArray(remoteRaw.incomes) && remoteRaw.incomes.length > 0;
    const legacyFol = key === 'followUps' && Array.isArray(remoteRaw.followupQueue) && remoteRaw.followupQueue.length > 0;
    if ((key === 'stores' || key === 'replies') && !rawHasArray) return;
    if (!rawHasArray && !legacyFin && !legacyFol) return;
    const res = mergeById(state[key], remote[key]);
    state[key] = res.list; added += res.added; updated += res.updated;
  });
  const remoteDone = new Set();
  (remote.days || []).forEach(d => (d.tasks || []).forEach(t => { if (t.done) remoteDone.add(t.id); }));
  state.days.forEach(d => d.tasks.forEach(t => { if (remoteDone.has(t.id)) t.done = true; }));

  // Sync scalar settings using settingsUpdatedAt timestamp (with safe legacy fallback)
  const localTs = Number(state.settingsUpdatedAt || 0);
  const remoteTs = Number(remote.settingsUpdatedAt || 0);
  if (remoteTs > localTs) {
    if (remote.exchangeRate) state.exchangeRate = Math.max(1, Number(remote.exchangeRate));
    if (remote.laptopGoalUsd) state.laptopGoalUsd = Math.max(1, Number(remote.laptopGoalUsd));
    if (remote.compass) state.compass = { work: Math.max(0, Number(remote.compass.work || 0)), tech: Math.max(0, Number(remote.compass.tech || 0)) };
    if (remote.dailyOrderGoal) state.dailyOrderGoal = Math.max(1, Number(remote.dailyOrderGoal));
    state.settingsUpdatedAt = remoteTs;
  } else if (remoteTs === 0 && localTs === 0) {
    if (remote.exchangeRate && remote.exchangeRate !== 1500) state.exchangeRate = Math.max(1, Number(remote.exchangeRate));
    if (remote.laptopGoalUsd && remote.laptopGoalUsd !== 400) state.laptopGoalUsd = Math.max(1, Number(remote.laptopGoalUsd));
    if (remote.compass && (remote.compass.work > 0 || remote.compass.tech > 0)) state.compass = remote.compass;
    if (remote.dailyOrderGoal && remote.dailyOrderGoal !== 10) state.dailyOrderGoal = Math.max(1, Number(remote.dailyOrderGoal));
  }

  if (remote.customerMeta && typeof remote.customerMeta === 'object') {
    if (!state.customerMeta) state.customerMeta = {};
    Object.keys(remote.customerMeta).forEach(ph => {
      const rm = remote.customerMeta[ph];
      const lm = state.customerMeta[ph];
      if (!lm || (rm && (rm.updatedAt || 0) > (lm.updatedAt || 0))) {
        state.customerMeta[ph] = rm;
        updated++;
      }
    });
  }

  state.orders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  state.finances.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (Array.isArray(state.expenses)) state.expenses.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return { added, updated };
}

function buildSanitizedSyncPayload() {
  const copy = JSON.parse(JSON.stringify(state));
  delete copy.sheetConfig; // Isolate secrets from cloud sheet
  return copy;
}

let state = migrateState();
let activeTab = 'roadmap';
let activeDayFilter = 1;
let activeOrdFilter = 'الكل';
let activeOrdMonth = 'all';
let ordersPageLimit = 30;
let activeProsFilter = 'الكل';
let showDueOnly = false;
let currentGuideTemplates = [];
let currentGuideDialogues = [];
let confirmCallback = null;
let autoSyncTimer = null;

function activeItems(arr) { return (arr || []).filter(x => !x.deleted); }

function saveState(triggerCloud = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderQuotaMonitor();
    if (triggerCloud && state.sheetConfig?.autoSync && state.sheetConfig?.url) {
      clearTimeout(autoSyncTimer);
      autoSyncTimer = setTimeout(() => cloudPush(true), 2500);
    }
  } catch { showToast('⚠️ ذاكرة المتصفح ممتلئة! صدّر نسخة JSON.'); }
}

