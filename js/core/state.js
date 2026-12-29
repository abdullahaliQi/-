/* =========================================================
   8. CLEAN v5.0 INITIALIZATION & SAFE SCHEMA NORMALIZATION
   ========================================================= */
function isPlainObj(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function toSafeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function toSafeTs(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function purgeLegacyStorage() {
  try {
    if (Array.isArray(LEGACY_KEYS)) {
      LEGACY_KEYS.forEach(key => {
        try { localStorage.removeItem(key); } catch {}
      });
    }
  } catch {}
}

function mapLegacyOrderStatus(st) {
  if (st === 'واصل') return 'تم التوصيل';
  if (st === 'جديد' || st === 'قيد التجهيز') return 'بانتظار التأكيد';
  if (st === 'تم التأكيد') return 'تم التثبيت';
  if (ORDER_STATUSES.includes(st)) return st;
  return 'بانتظار التأكيد';
}

function migrateState(rawObj = null) {
  const defaults = { ...getDefaultState(), version: '5.0' };
  const now = Date.now();
  let parsed = rawObj;

  if (!parsed) {
    // حذف البيانات والتقدم المحفوظ من الإصدارات الأقدم عند أول تشغيل للنسخة v5.0
    purgeLegacyStorage();
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch { return defaults; }
    if (!raw || !raw.trim()) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults)); } catch {}
      return defaults;
    }
    try {
      parsed = JSON.parse(raw);
    } catch {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults)); } catch {}
      return defaults;
    }
  }

  if (!isPlainObj(parsed)) return defaults;

  const fallbackTs = rawObj ? 0 : now;

  try {
    const parsedStores = Array.isArray(parsed.stores)
      ? parsed.stores.filter(isPlainObj).map(s => ({
          id: s.id || 'st_' + Math.random().toString(36).slice(2, 7),
          name: s.name || 'متجر',
          localGov: s.localGov || 'البصرة',
          localFee: Math.max(0, toSafeNum(s.localFee, 0)),
          outsideFee: Math.max(0, toSafeNum(s.outsideFee, 0)),
          monthlySalary: Math.max(0, toSafeNum(s.monthlySalary, 0)),
          salaryCurrency: s.salaryCurrency === 'IQD' ? 'IQD' : 'USD',
          commPerOrder: Math.max(0, toSafeNum(s.commPerOrder, 0)),
          commPct: Math.max(0, toSafeNum(s.commPct, 0)),
          updatedAt: toSafeTs(s.updatedAt, fallbackTs),
          deleted: !!s.deleted
        }))
      : [];
    const stores = parsedStores.length ? parsedStores : defaults.stores;

    const products = Array.isArray(parsed.products)
      ? parsed.products.filter(isPlainObj).map(p => ({
          id: p.id || 'pr_' + Math.random().toString(36).slice(2, 7),
          storeId: p.storeId || stores[0].id,
          name: p.name || 'منتج',
          price: Math.max(0, toSafeNum(p.price, 0)),
          cost: Math.max(0, toSafeNum(p.cost, 0)),
          stock: Math.max(0, toSafeNum(p.stock, 0)),
          minStock: Math.max(0, toSafeNum(p.minStock, 3)),
          variants: p.variants || '',
          updatedAt: toSafeTs(p.updatedAt, fallbackTs),
          deleted: !!p.deleted
        }))
      : [];

    const doneMap = {}, customByDay = {};
    if (Array.isArray(parsed.days)) {
      parsed.days.filter(isPlainObj).forEach(d => {
        const dayTasks = Array.isArray(d.tasks) ? d.tasks.filter(isPlainObj) : [];
        dayTasks.forEach(t => {
          if (!t.id) return;
          if (t.done) doneMap[t.id] = true;
          if (t.custom) {
            if (!customByDay[d.id]) customByDay[d.id] = [];
            if (!customByDay[d.id].some(x => x.id === t.id)) {
              customByDay[d.id].push({ ...t, done: !!t.done, custom: true });
            }
          }
        });
      });
    }
    const days = getDefaultDays().map(d => {
      d.tasks.forEach(t => { if (doneMap[t.id]) t.done = true; });
      if (customByDay[d.id]) d.tasks.push(...customByDay[d.id]);
      return d;
    });

    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.filter(isPlainObj).map(o => ({
          ...o,
          altPhone: o.altPhone || '',
          notes: o.notes || '',
          productId: o.productId || '',
          qty: Math.max(1, toSafeNum(o.qty, 1)),
          discount: Math.max(0, toSafeNum(o.discount, 0)),
          trackingNo: o.trackingNo || '',
          stockDeducted: !!o.stockDeducted,
          status: mapLegacyOrderStatus(o.status),
          createdAt: toSafeTs(o.createdAt, o.date ? (parseLocalDateMs(o.date) || fallbackTs) : fallbackTs),
          updatedAt: toSafeTs(o.updatedAt, fallbackTs),
          deleted: !!o.deleted
        }))
      : [];

    const rawFin = Array.isArray(parsed.finances)
      ? parsed.finances
      : (Array.isArray(parsed.incomes) ? parsed.incomes : []);
    const finances = rawFin.filter(isPlainObj).map(i => ({
      id: i.id || 'inc_' + Math.random().toString(36).slice(2, 7),
      amount: toSafeNum(i.amount ?? i.amountUsd, 0),
      currency: i.currency === 'IQD' ? 'IQD' : 'USD',
      category: i.category || 'راتب ثابت',
      source: i.source || 'عام',
      date: i.date || getLocalDateStr(),
      note: i.note || '',
      updatedAt: toSafeTs(i.updatedAt, fallbackTs),
      deleted: !!i.deleted
    }));

    const prospects = Array.isArray(parsed.prospects)
      ? parsed.prospects.filter(isPlainObj).map(p => ({
          ...p,
          platform: p.platform || 'فيسبوك',
          notes: p.notes || p.niche || '',
          updatedAt: toSafeTs(p.updatedAt, fallbackTs),
          deleted: !!p.deleted
        }))
      : [];

    const rawFollow = Array.isArray(parsed.followUps)
      ? parsed.followUps
      : (Array.isArray(parsed.followupQueue) ? parsed.followupQueue : []);
    const followUps = rawFollow.filter(isPlainObj).map(l => ({
      ...l,
      createdAt: toSafeTs(l.createdAt, l.dueAt ? toSafeTs(l.dueAt - 24 * 3600000, fallbackTs) : fallbackTs),
      updatedAt: toSafeTs(l.updatedAt, fallbackTs),
      deleted: !!l.deleted
    }));

    const parsedReplies = Array.isArray(parsed.replies)
      ? parsed.replies.filter(isPlainObj).map(r => ({
          ...r,
          updatedAt: toSafeTs(r.updatedAt, fallbackTs),
          deleted: !!r.deleted
        }))
      : [];
    const replies = parsedReplies.length ? parsedReplies : defaults.replies;

    let theme = parsed.theme || (parsed.darkMode === false ? 'daylight' : 'luxury');
    if (!['luxury', 'daylight', 'lite'].includes(theme)) theme = 'luxury';

    const expenses = Array.isArray(parsed.expenses)
      ? parsed.expenses.filter(isPlainObj).map(ex => ({
          id: ex.id || 'exp_' + Math.random().toString(36).slice(2, 7),
          amount: Math.max(0, toSafeNum(ex.amount, 0)),
          currency: ex.currency === 'USD' ? 'USD' : 'IQD',
          category: ex.category || 'تمويل إعلانات',
          storeId: ex.storeId || 'all',
          date: ex.date || getLocalDateStr(),
          note: ex.note || '',
          updatedAt: toSafeTs(ex.updatedAt, fallbackTs),
          deleted: !!ex.deleted
        }))
      : [];

    const customerMeta = isPlainObj(parsed.customerMeta) ? parsed.customerMeta : {};
    const dailyOrderGoal = Math.max(1, parseInt(parsed.dailyOrderGoal, 10) || 10);
    const settingsUpdatedAt = toSafeTs(parsed.settingsUpdatedAt, 0);
    const safeCompass = isPlainObj(parsed.compass) ? parsed.compass : {};
    const safeSheetCfg = isPlainObj(parsed.sheetConfig) ? parsed.sheetConfig : {};

    return {
      ...defaults,
      ...parsed,
      version: '5.0',
      theme,
      soundEnabled: parsed.soundEnabled !== false,
      hapticsEnabled: parsed.hapticsEnabled !== false,
      exchangeRate: Math.max(1, toSafeNum(parsed.exchangeRate, 1500)),
      laptopGoalUsd: Math.max(1, toSafeNum(parsed.laptopGoalUsd, 400)),
      sheetConfig: { ...defaults.sheetConfig, ...safeSheetCfg },
      compass: {
        work: Math.max(0, toSafeNum(safeCompass.work, 0)),
        tech: Math.max(0, toSafeNum(safeCompass.tech, 0))
      },
      stores,
      products,
      days,
      orders,
      finances,
      expenses,
      customerMeta,
      dailyOrderGoal,
      settingsUpdatedAt,
      prospects,
      followUps,
      replies
    };
  } catch {
    return defaults;
  }
}

/* =========================================================
   9. SAFE MERGE ENGINE & SANITIZED PAYLOAD
   ========================================================= */
function mergeById(localArr = [], remoteArr = []) {
  const map = new Map();
  let added = 0, updated = 0;
  (Array.isArray(localArr) ? localArr : []).forEach(item => {
    if (isPlainObj(item) && item.id) map.set(item.id, item);
  });
  (Array.isArray(remoteArr) ? remoteArr : []).forEach(rItem => {
    if (!isPlainObj(rItem) || !rItem.id) return;
    const lItem = map.get(rItem.id);
    if (!lItem) {
      map.set(rItem.id, rItem);
      if (!rItem.deleted) added++;
    } else if (toSafeTs(rItem.updatedAt, 0) > toSafeTs(lItem.updatedAt, 0)) {
      map.set(rItem.id, rItem);
      updated++;
    }
  });
  return { list: Array.from(map.values()), added, updated };
}

function smartMergeState(remoteRaw) {
  if (!isPlainObj(remoteRaw)) return { added: 0, updated: 0 };
  const remote = migrateState(remoteRaw);
  let added = 0, updated = 0;

  ['stores', 'products', 'orders', 'prospects', 'followUps', 'replies', 'finances', 'expenses'].forEach(key => {
    const rawHasArray = Array.isArray(remoteRaw[key]) && remoteRaw[key].length > 0;
    const legacyFin = key === 'finances' && Array.isArray(remoteRaw.incomes) && remoteRaw.incomes.length > 0;
    const legacyFol = key === 'followUps' && Array.isArray(remoteRaw.followupQueue) && remoteRaw.followupQueue.length > 0;
    if ((key === 'stores' || key === 'replies') && !rawHasArray) return;
    if (!rawHasArray && !legacyFin && !legacyFol) return;
    const res = mergeById(state[key], remote[key]);
    state[key] = res.list;
    added += res.added;
    updated += res.updated;
  });

  // دمج حالة إنجاز المهام والمهام المخصّصة دون ضياعها
  const remoteDone = new Set();
  const remoteCustomByDay = {};
  (remote.days || []).forEach(d => {
    if (!isPlainObj(d)) return;
    (d.tasks || []).forEach(t => {
      if (!isPlainObj(t) || !t.id) return;
      if (t.done) remoteDone.add(t.id);
      if (t.custom) {
        if (!remoteCustomByDay[d.id]) remoteCustomByDay[d.id] = [];
        remoteCustomByDay[d.id].push(t);
      }
    });
  });
  state.days.forEach(d => {
    if (!isPlainObj(d) || !Array.isArray(d.tasks)) return;
    const customList = remoteCustomByDay[d.id] || [];
    customList.forEach(ct => {
      if (!d.tasks.some(x => x && x.id === ct.id)) {
        d.tasks.push({ ...ct, custom: true, done: !!ct.done });
        added++;
      }
    });
    d.tasks.forEach(t => {
      if (t && remoteDone.has(t.id)) t.done = true;
    });
  });

  const localTs = toSafeTs(state.settingsUpdatedAt, 0);
  const remoteTs = toSafeTs(remote.settingsUpdatedAt, 0);
  if (remoteTs > localTs) {
    if (remote.exchangeRate) state.exchangeRate = Math.max(1, toSafeNum(remote.exchangeRate, 1500));
    if (remote.laptopGoalUsd) state.laptopGoalUsd = Math.max(1, toSafeNum(remote.laptopGoalUsd, 400));
    if (isPlainObj(remote.compass)) {
      state.compass = {
        work: Math.max(0, toSafeNum(remote.compass.work, 0)),
        tech: Math.max(0, toSafeNum(remote.compass.tech, 0))
      };
    }
    if (remote.dailyOrderGoal) state.dailyOrderGoal = Math.max(1, toSafeNum(remote.dailyOrderGoal, 10));
    state.settingsUpdatedAt = remoteTs;
  } else if (remoteTs === 0 && localTs === 0) {
    if (remote.exchangeRate && remote.exchangeRate !== 1500) state.exchangeRate = Math.max(1, toSafeNum(remote.exchangeRate, 1500));
    if (remote.laptopGoalUsd && remote.laptopGoalUsd !== 400) state.laptopGoalUsd = Math.max(1, toSafeNum(remote.laptopGoalUsd, 400));
    if (isPlainObj(remote.compass) && (remote.compass.work > 0 || remote.compass.tech > 0)) state.compass = remote.compass;
    if (remote.dailyOrderGoal && remote.dailyOrderGoal !== 10) state.dailyOrderGoal = Math.max(1, toSafeNum(remote.dailyOrderGoal, 10));
  }

  if (isPlainObj(remote.customerMeta)) {
    if (!isPlainObj(state.customerMeta)) state.customerMeta = {};
    Object.keys(remote.customerMeta).forEach(ph => {
      const rm = remote.customerMeta[ph];
      if (!isPlainObj(rm)) return;
      const lm = state.customerMeta[ph];
      if (!isPlainObj(lm) || toSafeTs(rm.updatedAt, 0) > toSafeTs(lm.updatedAt, 0)) {
        state.customerMeta[ph] = rm;
        updated++;
      }
    });
  }

  state.orders.sort((a, b) => toSafeTs(b.createdAt, 0) - toSafeTs(a.createdAt, 0));
  state.finances.sort((a, b) => toSafeTs(b.updatedAt, 0) - toSafeTs(a.updatedAt, 0));
  if (Array.isArray(state.expenses)) state.expenses.sort((a, b) => toSafeTs(b.updatedAt, 0) - toSafeTs(a.updatedAt, 0));
  return { added, updated };
}

function buildSanitizedSyncPayload() {
  const copy = JSON.parse(JSON.stringify(state));
  delete copy.sheetConfig;
  delete copy.lastBackupAt;
  delete copy.backupSnoozeUntil;
  return copy;
}

let state = migrateState();
let activeTab = 'workspace';
let activeDayFilter = 'all';
let activeOrdFilter = 'الكل';
let activeOrdMonth = 'all';
let ordersPageLimit = 30;
let activeProsFilter = 'الكل';
let showDueOnly = false;
let currentGuideTemplates = [];
let currentGuideDialogues = [];
let confirmCallback = null;
let autoSyncTimer = null;

function activeItems(arr) {
  return (Array.isArray(arr) ? arr : []).filter(x => x && !x.deleted);
}

function saveState(triggerCloud = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    if (typeof showToast === 'function') {
      const isQuota = err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
      showToast(isQuota
        ? '⚠️ ذاكرة المتصفح ممتلئة! صدّر نسخة JSON.'
        : '⚠️ تعذر الحفظ في ذاكرة المتصفح (تحقق من وضع التصفح الخاص).');
    }
    return false;
  }
  if (typeof renderQuotaMonitor === 'function') renderQuotaMonitor();
  if (typeof refreshSyncIndicator === 'function') refreshSyncIndicator();
  if (triggerCloud && state.sheetConfig?.autoSync && state.sheetConfig?.url && typeof cloudPush === 'function') {
    clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => cloudPush(true), 2500);
  }
  return true;
}
