/* =========================================================
   14. RENDER FUNCTIONS: ORDERS, SMART PARSER & FRAUD DETECTOR (v5.1)
   ========================================================= */

/* ---------- أدوات مساعدة داخلية معزولة لتفادي التعارض ---------- */
function _salesCleanInputText(str) {
  const base = String(str ?? '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
  return typeof toWesternDigits === 'function' ? toWesternDigits(base) : base;
}

function _salesNormArabicForMatch(str) {
  return _salesCleanInputText(str)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

function _salesBuildArabicPattern(alias) {
  return String(alias || '')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[اأإآٱ]/g, '[اأإآٱ]')
    .replace(/[ةه]/g, '[ةه]')
    .replace(/[يى]/g, '[يى]');
}

function _salesParseNum(val) {
  const cleaned = _salesCleanInputText(val).replace(/[,\s٬،]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function _salesParseMs(val, fallbackDateStr) {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  if (typeof val === 'string' && val.trim()) {
    const t = _salesCleanInputText(val).trim();
    if (/^\d+$/.test(t)) {
      const n = Number(t);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const parsed = Date.parse(t);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (fallbackDateStr) {
    if (typeof parseLocalDateMs === 'function') {
      const d = parseLocalDateMs(fallbackDateStr);
      if (Number.isFinite(d) && d > 0) return d;
    }
    const p = Date.parse(String(fallbackDateStr).trim());
    if (Number.isFinite(p) && p > 0) return p;
  }
  return 0;
}

function _salesPhoneKey(raw) {
  const cleaned = _salesCleanInputText(raw);
  const base = typeof sanitizePhone === 'function' ? sanitizePhone(cleaned) : cleaned;
  let digits = String(base || '').replace(/\D/g, '');
  if (!digits) digits = cleaned.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('964')) {
    let rest = digits.slice(3);
    if (rest.startsWith('0')) rest = rest.slice(1);
    if (/^7\d{9}$/.test(rest)) return rest;
  }
  if (/^07\d{9}$/.test(digits)) return digits.slice(1);
  if (/^7\d{9}$/.test(digits)) return digits;
  return digits;
}

function _salesFormatIraqiPhone(raw) {
  const key = _salesPhoneKey(raw);
  if (/^7\d{9}$/.test(key)) return '0' + key;
  return _salesCleanInputText(raw).replace(/[\s\-()]/g, '').replace(/^\+/, '');
}

function _salesMetaLookup(rawPhone, key) {
  if (typeof getCustomerMeta !== 'function') return null;
  const cleaned = _salesCleanInputText(rawPhone);
  const candidates = new Set();
  if (typeof sanitizePhone === 'function') {
    const sp = sanitizePhone(cleaned);
    if (sp) candidates.add(sp);
  }
  if (/^7\d{9}$/.test(key)) {
    candidates.add('0' + key);
    candidates.add(key);
    candidates.add('964' + key);
  } else if (key) {
    candidates.add(key);
  }
  const rawDigits = cleaned.replace(/\D/g, '');
  if (rawDigits) candidates.add(rawDigits);

  for (const c of candidates) {
    const meta = getCustomerMeta(c);
    if (meta) return meta;
  }
  return null;
}

function _salesExtractPhones(normalized) {
  // استخدام (^|[^\d]) بدلاً من lookbehind لضمان التوافق مع جميع المتصفحات
  const iraqRegex = /(^|[^\d])((?:(?:\+|00)?964[ \t\-]*)?0?7\d(?:[ \t\-]*\d){8})(?!\d)/g;
  const intlRegex = /(^|[^\d])((?:\+|00)\d(?:[ \t\-]*\d){8,13})(?!\d)/g;
  const found = [];
  const overlaps = (s, e) => found.some(f => s < f.end && e > f.start);

  let m;
  while ((m = iraqRegex.exec(normalized)) !== null) {
    const raw = m[2];
    const start = m.index + m[1].length;
    const end = start + raw.length;
    const key = _salesPhoneKey(raw);
    if (key.length === 10 && key.startsWith('7')) {
      found.push({ raw, start, end, key, formatted: '0' + key });
    }
  }

  while ((m = intlRegex.exec(normalized)) !== null) {
    const raw = m[2];
    const start = m.index + m[1].length;
    const end = start + raw.length;
    if (overlaps(start, end)) continue;
    const key = _salesPhoneKey(raw);
    if (key.length >= 9 && key.length <= 15) {
      found.push({ raw, start, end, key, formatted: raw.replace(/[ \t\-()]/g, '') });
    }
  }

  if (!found.length) {
    const labeledRegex = /(?:الهاتف|هاتف|الرقم|رقم|موبايل|تلفون|تليفون|فون|phone|tel|mobile)[ \t]*[:：\-]?[ \t]*(\d(?:[ \t\-]*\d){9,11})(?!\d)/gi;
    while ((m = labeledRegex.exec(normalized)) !== null) {
      const raw = m[1];
      const start = m.index + m[0].lastIndexOf(raw);
      const end = start + raw.length;
      if (overlaps(start, end)) continue;
      const key = _salesPhoneKey(raw);
      if (key.length >= 10 && key.length <= 12) {
        found.push({ raw, start, end, key, formatted: raw.replace(/[ \t\-]/g, '') });
      }
    }
  }

  found.sort((a, b) => a.start - b.start);
  const uniquePhones = [];
  const seenKeys = new Set();
  for (const f of found) {
    if (!seenKeys.has(f.key)) {
      seenKeys.add(f.key);
      uniquePhones.push(f.formatted);
    }
  }
  return { matches: found, uniquePhones };
}

function _salesMaskRanges(text, ranges, replacement) {
  let out = String(text || '');
  const sorted = [...ranges].sort((a, b) => b.start - a.start);
  for (const r of sorted) {
    out = out.slice(0, r.start) + replacement + out.slice(r.end);
  }
  return out;
}

// Governorate names and their capitals outrank districts and towns.
const _SALES_PRIMARY_GOVS = new Set(['بصره', 'بغداد', 'ذي قار', 'ناصريه', 'ميسان', 'عماره', 'بابل', 'حله', 'نينوي', 'موصل',
  'واسط', 'كوت', 'مثني', 'سماوه', 'ديالي', 'بعقوبه', 'انبار', 'رمادي', 'صلاح الدين', 'تكريت', 'قادسيه', 'ديوانيه',
  'كربلاء', 'كربلا', 'نجف', 'كركوك', 'اربيل', 'هولير', 'سليمانيه', 'دهوك']);
// A place name right after one of these words is a landmark, e.g. «حي القاسم» or «شارع بغداد».
const _SALES_LANDMARK_BEFORE = /(?:^|[^\u0621-\u064A])(?:حي|شارع|جامع|مدرسة|مدرسه|مستشفى|مستشفي|ساحة|ساحه|فلكة|فلكه|محلة|محله|مجمع|مول|جسر|تقاطع)\s+(?:ال)?$/;

function _salesDetectGov(normalized) {
  const govList = (typeof IRAQ_GOVS !== 'undefined' && Array.isArray(IRAQ_GOVS)) ? IRAQ_GOVS : [];
  let best = null;
  let bestScore = -1;
  const isWordChar = ch => /[\u0621-\u064Aa-zA-Z0-9]/.test(ch || '');
  const isArPrefix = ch => ch === 'و' || ch === 'ب' || ch === 'ل';

  for (const g of govList) {
    const aliases = Array.isArray(g.aliases) ? g.aliases : [g.name];
    for (const rawAlias of aliases) {
      const alias = String(rawAlias || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').trim();
      if (!alias) continue;
      const re = new RegExp(_salesBuildArabicPattern(alias), 'gi');
      let m;
      while ((m = re.exec(normalized)) !== null) {
        const before = m.index > 0 ? normalized[m.index - 1] : '';
        const after = normalized[m.index + m[0].length] || '';
        const hasBoundary = !isWordChar(before) && !isWordChar(after);
        let hasPrefixBoundary = false;
        if (!hasBoundary && !isWordChar(after)) {
          const pre2 = m.index >= 2 ? normalized.slice(m.index - 2, m.index) : '';
          const pre3 = m.index >= 3 ? normalized[m.index - 3] : '';
          const pre1Before = m.index >= 2 ? normalized[m.index - 2] : '';
          if ((isArPrefix(before) && !isWordChar(pre1Before)) ||
            (pre2 === 'ال' && (!isWordChar(pre3) || isArPrefix(pre3)))) {
            hasPrefixBoundary = true;
          }
        }
        const isPrimary = _SALES_PRIMARY_GOVS.has(_salesNormArabicForMatch(alias).replace(/^ال/, ''));
        const isLandmark = _SALES_LANDMARK_BEFORE.test(normalized.slice(0, m.index));
        const score = (hasBoundary ? 10000 : (hasPrefixBoundary ? 9800 : 0))
          + (isLandmark ? 0 : 2000) + (isPrimary ? 1000 : 0) + alias.length;
        if (score > bestScore) {
          bestScore = score;
          best = { name: g.name, alias, matchedText: m[0], index: m.index, len: alias.length };
        }
      }
    }
  }
  return best || { name: '', alias: '', matchedText: '', index: -1, len: 0 };
}

function _salesCleanSegment(s) {
  return String(s || '')
    .replace(/^[\s\-–—\/\\|،,:：•.]+/, '')
    .replace(/[\s\-–—\/\\|،,:：•.]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function _salesIsGreeting(seg) {
  const n = _salesNormArabicForMatch(seg).replace(/[^\u0621-\u064Aa-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  if (!n) return true;
  return /^(?:السلام عليكم(?: ورحمه الله(?: وبركاته)?)?|سلام عليكم|سلام|هلو+|مرحبا+|اهلا(?: وسهلا)?|يا هلا|صباح الخير|مساء الخير|يعطيك العافيه|يعطيكم العافيه|الله يعطيك العافيه|ممكن طلب|اريد اطلب|اريد طلب|اريد احجز|ثبتلي|ثبت لي|ثبت الطلب|لو سمحت|بلا زحمه|عفوا|شكرا(?: جزيلا)?|مشكور|رحم الله والديك|حجز|hi|hello)$/.test(n);
}

function _salesIsBarePhoneLabel(seg) {
  const n = _salesNormArabicForMatch(seg).replace(/[:：\-–—|،,.\s]+/g, ' ').trim();
  return /^(?:رقم (?:الهاتف|الموبايل|التلفون|التليفون|الجوال|البديل|بديل|ثاني|التواصل)|الرقم (?:البديل|الثاني|الاساسي)|هاتف بديل|الهاتف|هاتف|الموبايل|موبايل|التلفون|تلفون|التليفون|تليفون|الجوال|فون|الرقم|رقم|بديل|للتواصل|phone|tel|mobile|alt phone)$/.test(n);
}

function _salesIsPriceOrQtyOnly(seg) {
  const n = _salesNormArabicForMatch(seg).trim();
  return /^(?:\d[\d,.\s]*(?:د\.?ع|دينار|الف|الاف|توصيل|قطعه|قطع|عدد|حبه|iqd|\$)?|السعر\s+\d[\d,.\s]*|الكميه\s+\d+|العدد\s+\d+)$/.test(n);
}

function _salesHasAddressHint(seg) {
  const n = _salesNormArabicForMatch(seg);
  return /(?:^|[^\u0621-\u064A])(?:قرب|مجاور|مقابل|شارع|محله|زقاق|تقاطع|ساحه|قضاء|ناحيه|فلكه|دوار|بنايه|مجمع|مول|جامع|مدرسه|مستشفي|جسر|نقطه داله|داله|حي)(?:$|[^\u0621-\u064A])/.test(n);
}

function _salesHasProductHint(seg) {
  const n = _salesNormArabicForMatch(seg);
  return /(?:^|[^\u0621-\u064A])(?:قطعه|قطع|عدد|لون|قياس|مقاس|حجم|عبوه|علبه|كيس|سيت|طقم|درزن|كرتون|حبه|موديل|زوج)(?:$|[^\u0621-\u064A])/.test(n);
}

function _salesClassifyLabel(seg) {
  const rules = [
    { type: 'phone', re: /^(?:رقم[ \t]+(?:الهاتف|الموبايل|التلفون|التليفون|الجوال|التواصل|البديل|بديل|ثاني)|الرقم[ \t]+(?:البديل|الثاني|[أا]لاساسي)|هاتف[ \t]+بديل|الهاتف|هاتف|الموبايل|موبايل|التلفون|تلفون|التليفون|تليفون|الجوال|فون|الرقم|رقم|بديل|للتواصل|phone|tel|mobile|alt[ \t]*phone)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'customer', re: /^(?:الاسم[ \t]+الكامل|اسم[ \t]+الزبون|اسم[ \t]+المستلم|الاسم|[أا]لاسم|الزبون|المستلم|اسم|name|customer)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'gov', re: /^(?:المحافظ[ةه]|محافظ[ةه]|المدين[ةه]|مدين[ةه]|gov|city)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'address', re: /^(?:عنوان[ \t]+التوصيل|التوصيل[ \t]+[إا]ل[ىي]|[أا]قرب[ \t]+نقط[ةه][ \t]+دال[ةه]|نقط[ةه][ \t]+دال[ةه]|الدال[ةه]|العنوان|عنوان|المنطق[ةه]|منطق[ةه]|الحي|الناحي[ةه]|القضاء|الموقع|موقع|المكان|address|area|location)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'address', re: /^([أا]?قرب[ \t]+نقط[ةه][ \t]+دال[ةه]|نقط[ةه][ \t]+دال[ةه])[ \t]+(.+)$/i, valGroup: 2 },
    { type: 'product', re: /^(?:المنتجات|المنتج|منتج|ال[أا]صناف|الصنف|صنف|الطلبي[ةه]|الطلب|ال[أا]وردر|الموديل|موديل|البضاع[ةه]|الغرض|product|item|order)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'notes', re: /^(?:وقت[ \t]+التوصيل|ملاحظات|ملاحظ[ةه]|notes?)[ \t]*[:：\-–—][ \t]*(.*)$/i },
    { type: 'meta', re: /^(?:السعر|سعر|التوصيل|ال[إا]جمالي|المجموع|الكمي[ةه]|العدد|عدد|الخصم|price|total|qty|quantity|discount|delivery)[ \t]*[:：\-–—][ \t]*(.*)$/i }
  ];
  for (const r of rules) {
    const m = seg.match(r.re);
    if (m) return { type: r.type, value: _salesCleanSegment(m[r.valGroup || 1] || '') };
  }
  return null;
}

function _salesSplitInlineLabels(text) {
  const inlineRe = /[ \t]+(?=(?:رقم[ \t]+(?:الهاتف|الموبايل|التلفون|البديل|بديل|التواصل)|الرقم[ \t]+البديل|اسم[ \t]+الزبون|اسم[ \t]+المستلم|الاسم[ \t]+الكامل|[أا]قرب[ \t]+نقط[ةه][ \t]+دال[ةه]|نقط[ةه][ \t]+دال[ةه]|عنوان[ \t]+التوصيل|وقت[ \t]+التوصيل|الاسم|[أا]لاسم|الزبون|الهاتف|الموبايل|التلفون|الرقم|العنوان|المحافظ[ةه]|المنطق[ةه]|المنتج|المنتجات|الصنف|الطلبي[ةه]|الطلب|ملاحظات|ملاحظ[ةه]|السعر|الكمي[ةه]|العدد|الخصم|name|phone|address|product|notes?)[ \t]*[:：])/gi;
  return String(text || '').replace(inlineRe, '\n');
}

// Price and delivery amounts are read separately; keep them out of text fields.
function _salesStripAmounts(text) {
  return String(text || '')
    .replace(/(^|\s)(?:ال)?توصيل\s*[:：\-]?\s*\d+(?:\.\d+)?(?:\s*(?:ألف|الف|الاف|آلاف))?/g, '$1')
    .replace(/(^|\s)(?:ب|ال)?سعر\s*[:：\-]?\s*\d+(?:\.\d+)?(?:\s*(?:ألف|الف|الاف|آلاف))?(?:\s*(?:دينار|د\.ع))?/g, '$1')
    .replace(/(^|\s)(?:ب\s*)?\d+(?:\.\d+)?\s*(?:ألف|الف|الاف|آلاف)(?=\s|$)(?:\s*دينار)?/g, '$1');
}

// Index where the product begins: a quantity word or a catalog product name.
function _salesProductStart(seg) {
  const qty = seg.match(/\s(?:قطعتين|قطعتان|حبتين|زوجين|\d{1,3}\s*(?:قطع|حبات)|(?:قطعة|قطعه|حبة|حبه)(?=\s+[^\d\s])|عدد\s*\d{1,3})(?=\s|$)/);
  if (qty) return qty.index + 1;
  const storeId = document.getElementById('ordStore')?.value || 'all';
  for (const p of (typeof getActiveProducts === 'function' ? getActiveProducts(storeId) : [])) {
    const name = String(p.name || '').trim();
    if (name.length < 2) continue;
    const at = seg.indexOf(' ' + name);
    if (at > 0) return at + 1;
  }
  return -1;
}

/* ---------- تنبيه/إتمام تحويل المتردد إلى طلب بعد الحفظ الفعلي ---------- */
function _salesClearPendingLead() {
  if (typeof _salesPendingLeadConv !== 'undefined') _salesPendingLeadConv = null;
  const old = document.getElementById('pendingLeadConvBanner');
  if (old && old.parentNode) old.parentNode.removeChild(old);
}

function _salesRenderPendingLeadBanner() {
  if (typeof _salesPendingLeadConv === 'undefined' || !_salesPendingLeadConv) {
    const old = document.getElementById('pendingLeadConvBanner');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    return;
  }
  const wrap = document.getElementById('fraudAlertsWrap');
  const form = document.getElementById('orderForm');
  const anchorParent = (wrap && wrap.parentNode) ? wrap.parentNode : form;
  if (!anchorParent) return;

  let banner = document.getElementById('pendingLeadConvBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'pendingLeadConvBanner';
    banner.className = 'alert-box alert-warning';
    banner.style.cssText = 'justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;';
    if (wrap && wrap.parentNode === anchorParent) anchorParent.insertBefore(banner, wrap);
    else anchorParent.insertBefore(banner, anchorParent.firstChild);
  }
  banner.innerHTML = `<span>⏳ قيد تحويل المتردد <strong>${escapeHTML(_salesPendingLeadConv.name || 'متردد')}</strong> — سيبقى في الطابور حتى حفظ الطلب.</span>` +
    `<button type="button" class="btn btn-sm btn-soft" id="cancelPendingLeadConvBtn">إلغاء الربط</button>`;
  const cancelBtn = document.getElementById('cancelPendingLeadConvBtn');
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      _salesClearPendingLead();
      showToast('تم إلغاء ربط المتردد (لا يزال محفوظاً في الطابور)');
    };
  }
}

function _salesTryFinalizePendingLead(savedOrderId) {
  if (typeof _salesPendingLeadConv === 'undefined' || !_salesPendingLeadConv) return;
  const pending = _salesPendingLeadConv;
  const stillExists = activeItems(state.followUps).some(x => String(x.id) === pending.leadId);
  if (!stillExists) {
    _salesClearPendingLead();
    return;
  }
  if (!savedOrderId) return;
  const newOrders = activeItems(state.orders).filter(o => String(o.id) === String(savedOrderId) && !pending.snapshotIds.has(String(o.id)) && (!pending.storeId || o.storeId === pending.storeId));
  if (!newOrders.length) {
    _salesRenderPendingLeadBanner();
    return;
  }
  const pendingNameNorm = _salesNormArabicForMatch(pending.name);
  const matched = newOrders.find(o => {
    if (pending.phoneKey && pending.phoneKey.length >= 7) {
      const ok1 = _salesPhoneKey(o.phone);
      const ok2 = _salesPhoneKey(o.altPhone);
      if (ok1 === pending.phoneKey || ok2 === pending.phoneKey) return true;
    }
    if (pendingNameNorm && _salesNormArabicForMatch(o.customer) === pendingNameNorm) return true;
    return false;
  });
  if (!matched) {
    _salesRenderPendingLeadBanner();
    return;
  }
  const leadId = pending.leadId;
  const leadName = pending.name || 'المتردد';
  _salesClearPendingLead();
  if (typeof softDeleteRecord === 'function') {
    softDeleteRecord('followUps', leadId, `✅ تم حفظ الطلب ونقل المتردد «${leadName}» من الطابور!`, renderFollowupQueue);
  }
  if (typeof launchConfetti === 'function') launchConfetti();
}

/* ---------- الدوال الأساسية للطلبات ---------- */
function getActiveStores() { return activeItems(state.stores); }
function getStoreById(id) { return getActiveStores().find(s => s.id === id) || null; }
function getStoreName(id) { return id === 'all' ? 'عام' : (getStoreById(id)?.name || 'متجر'); }

function renderStoreSelects() {
  const stores = getActiveStores();
  const globalSel = document.getElementById('globalStoreSelect');
  if (globalSel) {
    globalSel.innerHTML = `<option value="all">🌐 كل المتاجر (${stores.length})</option>` +
      stores.map(s => `<option value="${escapeHTML(s.id)}">🏪 ${escapeHTML(s.name)}</option>`).join('');
    if (state.activeStoreId !== 'all' && !getStoreById(state.activeStoreId)) state.activeStoreId = 'all';
    globalSel.value = state.activeStoreId;
  }

  const opts = stores.map(s => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)}</option>`).join('');
  const ordPrev = document.getElementById('ordStore')?.value;
  const leadPrev = document.getElementById('leadStore')?.value;
  ['leadStore', 'ordStore'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const prevVal = el.value;
    el.innerHTML = opts;
    if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) el.value = state.activeStoreId;
    else if (prevVal && getStoreById(prevVal)) el.value = prevVal;
  });
  const editing = state.orders.find(x => x.id === document.getElementById('editOrdId')?.value);
  if (editing) setStoreSelectValue('ordStore', editing.storeId, ordPrev);
  const editingLead = state.followUps.find(x => x.id === document.getElementById('editLeadId')?.value);
  if (editingLead) setStoreSelectValue('leadStore', editingLead.storeId, leadPrev);
  const expSt = document.getElementById('expStore');
  if (expSt) {
    const prevExp = expSt.value;
    expSt.innerHTML = `<option value="all">🌐 عام / كل المتاجر</option>` + opts;
    if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) expSt.value = state.activeStoreId;
    else if (prevExp && (prevExp === 'all' || getStoreById(prevExp))) expSt.value = prevExp;
  }
}

// Select a store in a form, adding a deleted store so an edit never moves the order.
function setStoreSelectValue(selectId, storeId, preferred) {
  const el = document.getElementById(selectId);
  if (!el || !storeId) return;
  if (!getStoreById(storeId) && ![...el.options].some(opt => opt.value === storeId)) {
    const name = (state.stores || []).find(s => s.id === storeId)?.name || 'متجر';
    const option = new Option(name + ' (محذوف)', storeId);
    option.dataset.deletedStore = '1';
    el.add(option);
  }
  const keep = preferred && [...el.options].some(opt => opt.value === preferred);
  el.value = keep ? preferred : storeId;
}

function applyAutoDeliveryFee() {
  const storeEl = document.getElementById('ordStore');
  const govEl = document.getElementById('ordGov');
  const delEl = document.getElementById('ordDelivery');
  if (!storeEl || !govEl || !delEl) { calcOrderTotal(); return; }

  const st = getStoreById(storeEl.value);
  const gov = (govEl.value || '').trim();
  if (st && gov) {
    const localFee = Math.max(0, _salesParseNum(st.localFee));
    const outsideFee = Math.max(0, _salesParseNum(st.outsideFee));
    const isLocal = Boolean(st.localGov) && _salesNormArabicForMatch(gov) === _salesNormArabicForMatch(st.localGov);
    delEl.value = isLocal ? localFee : outsideFee;
  }
  calcOrderTotal();
}

function calcOrderTotal() {
  const totalEl = document.getElementById('ordTotal');
  if (!totalEl) return;
  const price = Math.max(0, _salesParseNum(document.getElementById('ordPrice')?.value));
  const rawQty = Math.floor(_salesParseNum(document.getElementById('ordQty')?.value));
  const qty = rawQty >= 1 ? rawQty : 1;
  const discount = Math.max(0, _salesParseNum(document.getElementById('ordDiscount')?.value));
  const delivery = Math.max(0, _salesParseNum(document.getElementById('ordDelivery')?.value));
  const total = Math.max(0, (price * qty) - discount) + delivery;
  totalEl.value = Math.round(total * 100) / 100;
}

function checkFraudAndDuplicate() {
  const wrap = document.getElementById('fraudAlertsWrap');
  if (!wrap) return;

  const rawP1 = (document.getElementById('ordPhone')?.value || '').trim();
  const rawP2 = (document.getElementById('ordAltPhone')?.value || '').trim();
  const k1 = _salesPhoneKey(rawP1);
  const k2 = _salesPhoneKey(rawP2);
  const editId = String(document.getElementById('editOrdId')?.value || '').trim();

  const validPairs = [];
  const seenKeys = new Set();
  [[rawP1, k1], [rawP2, k2]].forEach(([raw, key]) => {
    if (key && key.length >= 7 && !seenKeys.has(key)) {
      seenKeys.add(key);
      validPairs.push({ raw, key });
    }
  });

  if (!validPairs.length) {
    wrap.innerHTML = '';
    wrap.classList.add('hidden');
    return;
  }

  const now = Date.now();
  const activeStatuses = new Set(['بانتظار التأكيد', 'تم التثبيت', 'قيد التوصيل']);
  let retCount = 0, delivCount = 0, delivSpent = 0;
  const dupRecent = [];
  const openOld = [];

  activeItems(state.orders).forEach(o => {
    if (!o) return;
    if (editId && String(o.id) === editId) return;
    const ok1 = _salesPhoneKey(o.phone);
    const ok2 = _salesPhoneKey(o.altPhone);
    if (!seenKeys.has(ok1) && !seenKeys.has(ok2)) return;

    if (o.status === 'راجع') retCount++;
    else if (o.status === 'تم التوصيل') {
      delivCount++;
      const amt = Number(o.total);
      if (Number.isFinite(amt)) delivSpent += amt;
    }

    const ordTime = _salesParseMs(o.createdAt, o.date);
    if (ordTime > 0) {
      const diff = now - ordTime;
      if (diff >= -3600000 && diff <= 48 * 3600000) {
        dupRecent.push({ ord: o, time: ordTime });
      } else if (diff > 48 * 3600000 && activeStatuses.has(o.status)) {
        openOld.push({ ord: o, time: ordTime });
      }
    }
  });

  dupRecent.sort((a, b) => b.time - a.time);
  openOld.sort((a, b) => b.time - a.time);

  const alerts = [];
  if (k1 && k2 && k1.length >= 7 && k1 === k2) {
    alerts.push(`<div class="alert-box alert-warning"><span>ℹ️</span><span>الرقم البديل مطابق للرقم الأساسي — يُفضّل إدخال رقم آخر أو تركه فارغاً.</span></div>`);
  }

  const metas = validPairs.map(p => ({ ph: p.raw, meta: _salesMetaLookup(p.raw, p.key) })).filter(x => x.meta);
  const blacklisted = metas.find(x => x.meta.blacklisted);
  const manualVip = metas.find(x => x.meta.vip);

  if (blacklisted) {
    const rsn = blacklisted.meta.reason ? ` — السبب: <strong>${escapeHTML(blacklisted.meta.reason)}</strong>` : '';
    alerts.push(`<div class="alert-box alert-danger"><span>🚫</span><span><strong>زبون في القائمة السوداء!</strong> هذا الرقم محظور في دليل الزبائن${rsn}.</span></div>`);
  }
  if (retCount > 0) {
    alerts.push(`<div class="alert-box alert-danger"><span>🚨</span><span>تحذير راجع سابق: هذا الرقم لديه <strong>${retCount}</strong> طلب بحالة "راجع" سابقاً! اطلب تأكيداً إضافياً.</span></div>`);
  }
  if (dupRecent.length > 0) {
    const latest = dupRecent[0].ord;
    const latestDetails = [
      latest.trackingNo ? `#${escapeHTML(latest.trackingNo)}` : '',
      escapeHTML(getStoreName(latest.storeId)),
      escapeHTML(latest.status || ''),
      latest.item ? escapeHTML(latest.item) : ''
    ].filter(Boolean).join(' • ');
    alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>تنبيه طلب مكرر: يوجد <strong>${dupRecent.length}</strong> طلب مسجل لنفس الرقم خلال آخر 48 ساعة${latestDetails ? ` (الأحدث: ${latestDetails})` : ''}.</span></div>`);
  }
  if (openOld.length > 0) {
    const latestOpen = openOld[0].ord;
    alerts.push(`<div class="alert-box alert-warning"><span>🕒</span><span>تنبيه طلب سابق مفتوح: يوجد <strong>${openOld.length}</strong> طلب غير مكتمل أقدم من 48 ساعة (${escapeHTML(latestOpen.status || '')} — ${escapeHTML(latestOpen.date || '')}).</span></div>`);
  }
  if (!blacklisted && (manualVip || (delivCount >= 2 && retCount === 0))) {
    const extra = manualVip?.meta?.note ? ` (${escapeHTML(manualVip.meta.note)})` : '';
    let delivPhrase = '';
    if (delivCount === 1) delivPhrase = `لديه <strong>طلب واحد واصل</strong> بقيمة ${delivSpent.toLocaleString()} د.ع`;
    else if (delivCount === 2) delivPhrase = `لديه <strong>طلبان واصلان</strong> بقيمة ${delivSpent.toLocaleString()} د.ع`;
    else if (delivCount >= 3 && delivCount <= 10) delivPhrase = `لديه <strong>${delivCount}</strong> طلبات واصلة بقيمة ${delivSpent.toLocaleString()} د.ع`;
    else if (delivCount > 10) delivPhrase = `لديه <strong>${delivCount}</strong> طلباً واصلاً بقيمة ${delivSpent.toLocaleString()} د.ع`;
    else delivPhrase = 'مصنّف يدوياً كزبون مميز';
    alerts.push(`<div class="alert-box alert-success"><span>🌟</span><span><strong>زبون VIP مميز!</strong> ${delivPhrase}${extra}.</span></div>`);
  }

  if (alerts.length) {
    wrap.innerHTML = alerts.join('');
    wrap.classList.remove('hidden');
  } else {
    wrap.innerHTML = '';
    wrap.classList.add('hidden');
  }
}

function parseSmartOrder() {
  const inputEl = document.getElementById('parserInput');
  const feedbackEl = document.getElementById('parserFeedback');
  const raw = (inputEl?.value || '').trim();
  if (!raw) { showToast('ألصق رسالة الزبون أولاً'); return; }

  // Join thousands separators so «25,000» is not split at the comma.
  const normalized = _salesCleanInputText(raw).replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1');
  const { matches: phoneMatches, uniquePhones } = _salesExtractPhones(normalized);
  const govMatch = _salesDetectGov(normalized);
  const detectedGov = govMatch.name;

  // إزالة الهواتف بحسب مواضعها الدقيقة لتجنب تلف الأجزاء المجاورة
  const textWithSplitLabels = _salesSplitInlineLabels(normalized);
  const splitLines = textWithSplitLabels.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  let customer = '';
  const addressParts = [];
  const productParts = [];
  const notesParts = [];
  let govLabelText = '';
  const unlabeled = [];
  let pendingLabel = null;

  const consumeSegment = (rawSeg, allowInlineSplit) => {
    const { matches: segPhones } = _salesExtractPhones(rawSeg);
    let seg = _salesStripAmounts(segPhones.length ? _salesMaskRanges(rawSeg, segPhones, ' | ') : rawSeg);

    // إذا كان السطر الواحد يحتوي فواصل واضحة، قسّمه أولاً قبل قراءة التسميات
    if (allowInlineSplit && /[|،,\/]|[ \t]+[\-–—][ \t]+/.test(seg)) {
      const subParts = seg.split(/\s*[|،,\/]+\s*|[ \t]+[\-–—][ \t]+/).map(_salesCleanSegment).filter(Boolean);
      if (subParts.length > 1) {
        subParts.forEach(p => consumeSegment(p, false));
        return;
      }
    }

    seg = _salesCleanSegment(seg);
    if (!seg || _salesIsBarePhoneLabel(seg) || _salesIsGreeting(seg) || _salesIsPriceOrQtyOnly(seg)) return;

    const labeled = _salesClassifyLabel(seg);
    if (labeled) {
      if (!labeled.value) {
        pendingLabel = labeled.type !== 'phone' && labeled.type !== 'meta' ? labeled.type : null;
        return;
      }
      pendingLabel = null;
      if (labeled.type === 'customer' && !customer) customer = labeled.value;
      else if (labeled.type === 'gov') govLabelText = govLabelText || labeled.value;
      else if (labeled.type === 'address') addressParts.push(labeled.value);
      else if (labeled.type === 'product') productParts.push(labeled.value);
      else if (labeled.type === 'notes') notesParts.push(labeled.value);
      return;
    }

    if (pendingLabel) {
      const t = pendingLabel;
      pendingLabel = null;
      if (t === 'customer' && !customer) { customer = seg; return; }
      if (t === 'gov') { govLabelText = govLabelText || seg; return; }
      if (t === 'address') { addressParts.push(seg); return; }
      if (t === 'product') { productParts.push(seg); return; }
      if (t === 'notes') { notesParts.push(seg); return; }
    }

    unlabeled.push(seg);
  };

  if (splitLines.length === 1) {
    const onlyLine = splitLines[0];
    const hasExplicitSep = phoneMatches.length > 0 || /[|،,\/]|[ \t]+[\-–—][ \t]+/.test(onlyLine);
    if (hasExplicitSep) {
      consumeSegment(onlyLine, true);
    } else {
      const gSingle = _salesDetectGov(onlyLine);
      if (gSingle.index !== -1) {
        const before = _salesCleanSegment(onlyLine.slice(0, gSingle.index));
        const after = _salesCleanSegment(_salesStripAmounts(onlyLine.slice(gSingle.index)));
        if (before && !_salesIsGreeting(before) && !_salesIsPriceOrQtyOnly(before)) customer = before;
        if (after) addressParts.push(after);
      } else {
        consumeSegment(onlyLine, false);
      }
    }
  } else {
    splitLines.forEach(line => consumeSegment(line, false));
  }

  // تصنيف الأجزاء غير المُعنونة بذكاء (المحافظة/العنوان أولاً ثم المنتج ثم الاسم)
  const remaining = [];
  unlabeled.forEach((seg, idx) => {
    const gSeg = _salesDetectGov(seg);
    if (gSeg.name || _salesHasAddressHint(seg)) {
      addressParts.push(seg);
      // إذا كان الجزء يحتوي اسم المحافظة فقط وهناك جزء مباشر بعده ليس اسماً وحيداً، نتحقق لاحقاً
      remaining.push({ seg, consumed: true, idx, isGovOnly: Boolean(gSeg.name && _salesNormArabicForMatch(seg) === _salesNormArabicForMatch(gSeg.matchedText)) });
    } else if (_salesHasProductHint(seg)) {
      productParts.push(seg);
      remaining.push({ seg, consumed: true, idx, isGovOnly: false });
    } else {
      remaining.push({ seg, consumed: false, idx, isGovOnly: false });
    }
  });

  const left = remaining.filter(r => !r.consumed);
  if (!customer && left.length) {
    const first = left.shift();
    customer = first.seg;
  }
  if (!addressParts.length && left.length) {
    addressParts.push(left.shift().seg);
  } else if (addressParts.length === 1 && remaining.some(r => r.isGovOnly) && left.length >= 2) {
    // نمط: الاسم، الهاتف، المحافظة، المنطقة، المنتج
    const govItem = remaining.find(r => r.isGovOnly);
    const nextArea = left.find(r => r.idx === govItem.idx + 1);
    if (nextArea) {
      addressParts.push(nextArea.seg);
      const pos = left.indexOf(nextArea);
      if (pos !== -1) left.splice(pos, 1);
    }
  }
  left.forEach(r => productParts.push(r.seg));

  if (!addressParts.length && govLabelText) {
    const gLbl = _salesDetectGov(govLabelText);
    if (!gLbl.name || _salesNormArabicForMatch(govLabelText) !== _salesNormArabicForMatch(gLbl.matchedText)) {
      addressParts.push(govLabelText);
    }
  }

  // Move a product that shares a segment with the address into the product field.
  for (let i = 0; i < addressParts.length; i++) {
    const at = _salesProductStart(addressParts[i]);
    if (at <= 0) continue;
    productParts.push(_salesCleanSegment(addressParts[i].slice(at)));
    addressParts[i] = _salesCleanSegment(addressParts[i].slice(0, at));
  }

  const address = addressParts.filter(Boolean).join(' - ');
  const product = productParts.filter(Boolean).join(' - ');
  const notes = notesParts.filter(Boolean).join(' | ');

  // تطبيق القيم بأمان دون مسح قيم صحيحة عند التعديل
  const isEditing = Boolean((document.getElementById('editOrdId')?.value || '').trim());
  const custEl = document.getElementById('ordCustomer');
  const phoneEl = document.getElementById('ordPhone');
  const altEl = document.getElementById('ordAltPhone');
  const govEl = document.getElementById('ordGov');
  const areaEl = document.getElementById('ordArea');
  const itemEl = document.getElementById('ordItem');
  const notesEl = document.getElementById('ordNotes');
  const prodIdEl = document.getElementById('ordProductId');
  const prodSelEl = document.getElementById('ordProductSelect');

  if (customer && custEl) custEl.value = customer;
  if (uniquePhones[0] && phoneEl) phoneEl.value = uniquePhones[0];
  if (altEl) {
    if (uniquePhones[1]) altEl.value = uniquePhones[1];
    else if (!isEditing && uniquePhones[0]) altEl.value = '';
  }
  if (detectedGov && govEl && Array.from(govEl.options).some(opt => opt.value === detectedGov)) {
    govEl.value = detectedGov;
  }
  if (address && areaEl) areaEl.value = address;
  if (product && itemEl) itemEl.value = product;
  if (notes && notesEl) notesEl.value = notes;

  if (prodIdEl) prodIdEl.value = '';
  if (prodSelEl) prodSelEl.value = '';
  const catRes = (typeof detectCatalogAndNumbersFromText === 'function'
    ? detectCatalogAndNumbersFromText(normalized)
    : null) || {};

  applyAutoDeliveryFee();
  checkFraudAndDuplicate();

  const summary = [
    customer ? 'الاسم ✓' : '',
    uniquePhones[0] ? 'الأساسي ✓' : '',
    uniquePhones[1] ? 'البديل ✓' : '',
    detectedGov ? `المحافظة (${detectedGov}) ✓` : '',
    address ? 'العنوان ✓' : '',
    notes ? 'ملاحظة ✓' : '',
    catRes.matchedProd ? `المنتج (${catRes.matchedProd.name}) ✓` : (product ? 'المنتج ✓' : ''),
    Number(catRes.detectedQty) > 1 ? `الكمية (${catRes.detectedQty}) ✓` : '',
    Number(catRes.detectedPrice) > 0 && !catRes.matchedProd ? `السعر (${Number(catRes.detectedPrice).toLocaleString()}) ✓` : ''
  ].filter(Boolean);

  if (summary.length) {
    if (typeof playSound === 'function') playSound('chime');
    if (typeof triggerHaptic === 'function') triggerHaptic(18);
    if (feedbackEl) feedbackEl.textContent = summary.join(' • ');
    showToast('⚡ تم الاستخراج الذكي وتحديد التوصيل!');
  } else {
    if (feedbackEl) feedbackEl.textContent = 'لم يتم العثور على حقول واضحة — تأكد من احتواء الرسالة على الاسم أو الرقم أو المحافظة.';
    showToast('لم يُعثر على بيانات طلب واضحة في النص');
  }
}

function getScopedOrders() {
  return activeItems(state.orders).filter(o =>
    (state.activeStoreId === 'all' || o.storeId === state.activeStoreId) &&
    (activeOrdMonth === 'all' || (o.date || '').startsWith(activeOrdMonth))
  );
}

function getStatusVisuals(status) {
  if (status === 'تم التوصيل') return { border: 'status-border-delivered', pill: 'pill-success' };
  if (status === 'راجع') return { border: 'status-border-returned', pill: 'pill-danger' };
  if (status === 'تم التثبيت') return { border: 'status-border-confirmed', pill: 'pill-primary' };
  if (status === 'قيد التوصيل') return { border: 'status-border-shipping', pill: 'pill-indigo' };
  return { border: 'status-border-pending', pill: 'pill-warning' };
}

function buildOrdersEmptyState(total, q) {
  const pkgIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
  const searchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>';

  if (total === 0 && activeOrdMonth === 'all') {
    return `<div class="empty-state">
      <div class="empty-state-icon">${pkgIcon}</div>
      <p class="empty-state-title">سجل الطلبات فارغ حالياً</p>
      <p class="empty-state-sub">ألصق رسالة الزبون في المستخرج الذكي لالتقاط الاسم والرقم والمحافظة تلقائياً، أو جرّب مثالاً جاهزاً الآن.</p>
      <div class="empty-state-actions">
        <button type="button" class="btn btn-sm btn-primary" data-action="try-parser-example">⚡ تجربة مثال ذكي</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="fab-quick-order">📝 لصق رسالة طلب</button>
      </div>
    </div>`;
  }
  if (activeOrdFilter !== 'الكل') {
    return `<div class="empty-state">
      <div class="empty-state-icon">${searchIcon}</div>
      <p class="empty-state-title">لا توجد طلبات بحالة «${escapeHTML(activeOrdFilter)}»</p>
      <p class="empty-state-sub">جرّب التبديل إلى كل الحالات${q ? ' أو تعديل كلمة البحث' : ''} لإظهار بقية الطلبات.</p>
      <div class="empty-state-actions">
        <button type="button" class="btn btn-sm btn-primary-soft" data-action="filter-ord" data-status="الكل">عرض كل الحالات</button>
      </div>
    </div>`;
  }
  return `<div class="empty-state">
    <div class="empty-state-icon">${searchIcon}</div>
    <p class="empty-state-title">لا توجد طلبات مطابقة</p>
    <p class="empty-state-sub">جرّب مسح نص البحث أو اختيار «كل الأشهر» من القائمة، أو سجّل طلباً جديداً.</p>
    <div class="empty-state-actions">
      <button type="button" class="btn btn-sm btn-primary" data-action="fab-quick-order">+ تسجيل طلب جديد</button>
    </div>
  </div>`;
}

function renderOrders() {

  const allActive = activeItems(state.orders);
  const months = Array.from(new Set(allActive.map(o => (o.date || '').slice(0, 7)).filter(Boolean))).sort().reverse();
  const mSel = document.getElementById('ordMonthFilter');
  if (mSel) {
    mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('');
    if (activeOrdMonth !== 'all' && !months.includes(activeOrdMonth)) activeOrdMonth = 'all';
    mSel.value = activeOrdMonth;
  }

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = scoped.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = delivered.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  if (document.getElementById('kpiOrdTotal')) animateOdometer('kpiOrdTotal', total, v => Math.round(v).toLocaleString());
  if (document.getElementById('kpiOrdSales')) animateOdometer('kpiOrdSales', totalSales, v => Math.round(v).toLocaleString());
  if (document.getElementById('kpiOrdDelivered')) animateOdometer('kpiOrdDelivered', deliveredRev, v => Math.round(v).toLocaleString());
  const retEl = document.getElementById('kpiOrdReturn');
  if (retEl) {
    animateOdometer('kpiOrdReturn', retPct, v => Math.round(v) + '%');
    retEl.style.color = retPct >= 20 ? 'var(--danger)' : 'var(--text)';
  }

  const stripEl = document.getElementById('ordFilterStrip');
  if (stripEl) {
    stripEl.innerHTML = ['الكل', ...ORDER_STATUSES].map(st =>
      `<button type="button" class="chip ${activeOrdFilter === st ? 'active' : ''}" data-action="filter-ord" data-status="${escapeHTML(st)}">${escapeHTML(st)}</button>`
    ).join('');
  }

  const qRaw = (document.getElementById('ordSearch')?.value || '').trim();
  const qNorm = _salesNormArabicForMatch(qRaw);
  const qDigits = _salesCleanInputText(qRaw).replace(/\D/g, '');
  const qPhoneCore = qDigits.length >= 3 ? qDigits.replace(/^(?:00)?964/, '').replace(/^0(?=7)/, '') : '';

  const filtered = scoped.filter(o => {
    if (activeOrdFilter !== 'الكل' && o.status !== activeOrdFilter) return false;
    if (!qRaw) return true;
    const textHit =
      _salesNormArabicForMatch(o.customer).includes(qNorm) ||
      _salesNormArabicForMatch(o.item).includes(qNorm) ||
      _salesNormArabicForMatch(o.gov).includes(qNorm) ||
      _salesNormArabicForMatch(o.area).includes(qNorm) ||
      _salesNormArabicForMatch(o.notes).includes(qNorm) ||
      _salesNormArabicForMatch(o.trackingNo).includes(qNorm);
    if (textHit) return true;
    if (qDigits.length >= 3) {
      const k1 = _salesPhoneKey(o.phone);
      const k2 = _salesPhoneKey(o.altPhone);
      const r1 = _salesCleanInputText(o.phone).replace(/\D/g, '');
      const r2 = _salesCleanInputText(o.altPhone).replace(/\D/g, '');
      return r1.includes(qDigits) || r2.includes(qDigits) ||
        (qPhoneCore.length >= 3 && (k1.includes(qPhoneCore) || k2.includes(qPhoneCore)));
    }
    return false;
  });

  const cntEl = document.getElementById('ordFilteredCount');
  if (cntEl) cntEl.textContent = filtered.length;

  const visible = filtered.slice(0, ordersPageLimit);
  const remaining = filtered.length - visible.length;
  const lmWrap = document.getElementById('loadMoreWrap');
  const lmBtn = document.getElementById('loadMoreBtn');
  if (lmWrap) {
    if (remaining > 0) {
      lmWrap.classList.remove('hidden');
      if (lmBtn) lmBtn.textContent = `عرض المزيد (${remaining} متبقي)`;
    } else {
      lmWrap.classList.add('hidden');
    }
  }

  const listEl = document.getElementById('ordersList');
  if (listEl) {
    listEl.innerHTML = visible.length ? visible.map(o => {
      const vis = getStatusVisuals(o.status);
      const totVal = Number(o.total) || 0;
      const wa = buildWhatsAppUrl(o.phone, `مرحباً أستاذ ${o.customer || ''}، تم تثبيت طلبك (${o.item || ''}) بإجمالي ${totVal.toLocaleString()} مع التوصيل إلى ${o.gov || ''} - ${o.area || ''}. شكراً لتعاملك معنا!`);
      return `<div class="swipe-outer">
        <div class="swipe-bg"><span class="swipe-bg-right">✅ تثبيت / توصيل</span><span class="swipe-bg-left">⏳ متابعة</span></div>
        <div class="swipe-inner ${vis.border} stack-sm" data-swipe-kind="order" data-id="${escapeHTML(o.id)}">
          <div class="flex-between">
            <div class="flex-row" style="gap:8px">
              <input type="checkbox" class="ord-select-cb" data-action="toggle-ord-select" data-id="${escapeHTML(o.id)}" ${selectedOrderIds.has(o.id) ? 'checked' : ''} aria-label="تحديد الطلب" />
              <div>
                <strong style="font-size:13.5px">${escapeHTML(o.customer)}</strong>
                ${o.trackingNo ? `<span class="pill pill-neutral" style="margin-right:4px">#${escapeHTML(o.trackingNo)}</span>` : ''}
                <span style="font-size:11.5px; color:var(--text-3)"> • ${escapeHTML(o.phone)}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''} • ${escapeHTML(o.date)}</span>
              </div>
            </div>
            <div class="flex-row">
              <span class="pill ${vis.pill}">${escapeHTML(o.status)}</span>
              <strong style="color:var(--cyan); font-size:14.5px">${totVal.toLocaleString()}</strong>
            </div>
          </div>
          <div style="font-size:12px; color:var(--text-2)">
            <strong>${escapeHTML(o.item)}</strong>
            ${Number(o.qty || 1) > 1 ? `<span class="pill pill-primary">×${Number(o.qty)}</span>` : ''}
            ${Number(o.discount || 0) > 0 ? `<span class="pill pill-orange">خصم ${Number(o.discount).toLocaleString()}</span>` : ''}
            | ${escapeHTML(getStoreName(o.storeId))} | ${escapeHTML(o.gov)} - ${escapeHTML(o.area)} ${o.notes ? '• ' + escapeHTML(o.notes) : ''}
          </div>
          <div class="flex-between">
            <select data-action="change-ord-status" data-id="${escapeHTML(o.id)}" style="width:auto; padding:5px 10px; font-size:12px; font-weight:700">
              ${ORDER_STATUSES.map(s => `<option value="${escapeHTML(s)}" ${o.status === s ? 'selected' : ''}>${escapeHTML(s)}</option>`).join('')}
            </select>
            <div class="flex-row">
              <button type="button" class="btn btn-sm btn-primary-soft" data-action="print-single-ord" data-id="${escapeHTML(o.id)}" title="طباعة الفاتورة">🖨️</button>
              ${wa ? `<a href="${escapeHTML(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">واتساب 📲</a>` : ''}
              <button type="button" class="btn btn-sm btn-soft" data-action="edit-ord" data-id="${escapeHTML(o.id)}">تعديل</button>
              <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-ord" data-id="${escapeHTML(o.id)}">حذف</button>
            </div>
          </div>
        </div>
      </div>`;
    }).join('') : buildOrdersEmptyState(total, qRaw);
  }

  const sa = document.getElementById('selectAllOrdersCb');
  if (sa) sa.checked = visible.length > 0 && visible.every(o => selectedOrderIds.has(o.id));
  selectedOrderIds.forEach(sid => { if (!activeItems(state.orders).some(o => o.id === sid)) selectedOrderIds.delete(sid); });
  if (typeof updateBulkOrdersBar === 'function') updateBulkOrdersBar();
  if (typeof renderLowStockAlert === 'function') renderLowStockAlert();
  if (typeof renderOrderProductSelect === 'function') renderOrderProductSelect();
  if (typeof renderTodayCommandBar === 'function') renderTodayCommandBar();
  if (typeof renderBlacklistBadge === 'function') renderBlacklistBadge();
}

function exportOrdersCSV() {
  const list = getScopedOrders();
  if (!list.length) { showToast('لا توجد طلبات لتصديرها'); return; }
  const headers = ['التاريخ', 'رقم الوصل', 'المتجر', 'الزبون', 'الهاتف الأساسي', 'الرقم البديل', 'المحافظة', 'العنوان', 'المنتج', 'سعر القطعة', 'الكمية', 'الخصم', 'التوصيل', 'الإجمالي', 'الحالة', 'ملاحظات'];
  const safeCell = v => `"${sanitizeFormulaValue(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(o => [o.date, o.trackingNo || '', getStoreName(o.storeId), o.customer, o.phone, o.altPhone || '', o.gov, o.area, o.item, o.price, o.qty || 1, o.discount || 0, o.delivery, o.total, o.status, o.notes || ''].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `orders_v5_1_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  if (typeof safeRevokeObjectUrl === 'function') safeRevokeObjectUrl(url);
  else setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('تم تصدير ملف CSV الآمن!');
}
