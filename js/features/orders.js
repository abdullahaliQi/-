/* =========================================================
   14. RENDER FUNCTIONS: ORDERS, SMART PARSER & FRAUD DETECTOR (v4.5)
   ========================================================= */
function getActiveStores() { return activeItems(state.stores); }
function getStoreById(id) { return getActiveStores().find(s => s.id === id) || null; }
function getStoreName(id) { return id === 'all' ? 'عام' : (getStoreById(id)?.name || 'متجر'); }

function stripInvisibleMarks(str) {
  return String(str == null ? '' : str)
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\u061C\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ');
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 1-to-1 character normalization so regex match indices map back to the original string
function normalizeArabicForMatch(str) {
  return String(str == null ? '' : str)
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

function parseOrderNumber(val, fallback = 0) {
  if (val == null || val === '') return fallback;
  const cleaned = toWesternDigits(String(val))
    .replace(/[\u066C,٬\s]/g, '')
    .replace(/\u066B/g, '.');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeOrderPhone(raw) {
  if (raw == null) return '';
  let d = toWesternDigits(stripInvisibleMarks(raw)).replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00964')) d = d.slice(5);
  else if (d.startsWith('964') && d.length >= 12) d = d.slice(3);
  if (d.length === 10 && d.startsWith('7')) d = '0' + d;
  else if (d.length === 12 && d.startsWith('007')) d = d.slice(1);
  return d;
}

function getOrderTimestampMs(o) {
  const c = Number(o?.createdAt);
  if (Number.isFinite(c) && c > 0) return c;
  if (o?.date && typeof parseLocalDateMs === 'function') {
    const parsed = Number(parseLocalDateMs(o.date));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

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
  [
    { id: 'leadStore', editId: 'editLeadId' },
    { id: 'ordStore', editId: 'editOrdId' }
  ].forEach(({ id, editId }) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prevVal = el.value;
    const isEditing = Boolean((document.getElementById(editId)?.value || '').trim());
    el.innerHTML = opts;
    if (isEditing && prevVal && stores.some(s => String(s.id) === String(prevVal))) {
      el.value = prevVal;
    } else if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) {
      el.value = state.activeStoreId;
    } else if (prevVal && stores.some(s => String(s.id) === String(prevVal))) {
      el.value = prevVal;
    }
  });

  const expSt = document.getElementById('expStore');
  if (expSt) {
    const prevVal = expSt.value;
    expSt.innerHTML = `<option value="all">🌐 عام / كل المتاجر</option>` + opts;
    if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) {
      expSt.value = state.activeStoreId;
    } else if (prevVal && (prevVal === 'all' || stores.some(s => String(s.id) === String(prevVal)))) {
      expSt.value = prevVal;
    }
  }
}

function applyAutoDeliveryFee() {
  const storeEl = document.getElementById('ordStore');
  const govEl = document.getElementById('ordGov');
  const deliveryEl = document.getElementById('ordDelivery');
  if (!storeEl || !govEl || !deliveryEl) { calcOrderTotal(); return; }

  const st = getStoreById(storeEl.value);
  const gov = (govEl.value || '').trim();
  const localGov = (st?.localGov || '').trim();
  if (st) {
    const isLocal = Boolean(gov && localGov && gov === localGov);
    deliveryEl.value = Math.max(0, parseOrderNumber(isLocal ? st.localFee : st.outsideFee, 0));
  }
  calcOrderTotal();
}

function calcOrderTotal() {
  const priceEl = document.getElementById('ordPrice');
  const qtyEl = document.getElementById('ordQty');
  const discountEl = document.getElementById('ordDiscount');
  const deliveryEl = document.getElementById('ordDelivery');
  const totalEl = document.getElementById('ordTotal');
  if (!totalEl) return;

  const price = Math.max(0, parseOrderNumber(priceEl?.value, 0));
  const qty = Math.max(1, Math.trunc(parseOrderNumber(qtyEl?.value, 1)) || 1);
  const discount = Math.max(0, parseOrderNumber(discountEl?.value, 0));
  const delivery = Math.max(0, parseOrderNumber(deliveryEl?.value, 0));
  const rawTotal = Math.max(0, (price * qty) - discount) + delivery;
  totalEl.value = Math.round(rawTotal * 100) / 100;
}

function checkFraudAndDuplicate() {
  const wrap = document.getElementById('fraudAlertsWrap');
  if (!wrap) return;

  const rawP1 = document.getElementById('ordPhone')?.value || '';
  const rawP2 = document.getElementById('ordAltPhone')?.value || '';
  const editId = (document.getElementById('editOrdId')?.value || '').trim();

  const p1Key = normalizeOrderPhone(rawP1);
  const p2Key = normalizeOrderPhone(rawP2);
  const phoneKeys = Array.from(new Set([p1Key, p2Key].filter(k => k.length >= 7)));

  const alerts = [];
  const pendingLead = (!editId && typeof getPendingConvertedLead === 'function') ? getPendingConvertedLead() : null;
  if (pendingLead) {
    alerts.push(`<div class="alert-box alert-warning"><span>🔁</span><span>قيد التحويل من طابور المترددين: <strong>${escapeHTML(pendingLead.name || 'متردد')}</strong> — لن يُزال المتردد من الطابور إلا بعد حفظ الطلب بنجاح.</span></div>`);
  }

  if (p1Key.length >= 7 && p2Key.length >= 7 && p1Key === p2Key) {
    alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>الرقم الأساسي والرقم البديل متطابقان — تأكد من إدخال رقم بديل مختلف أو ترك الحقل فارغاً.</span></div>`);
  }

  if (!phoneKeys.length) {
    if (alerts.length) { wrap.innerHTML = alerts.join(''); wrap.classList.remove('hidden'); }
    else { wrap.innerHTML = ''; wrap.classList.add('hidden'); }
    return;
  }

  const now = Date.now();
  let dupCount = 0, openOldCount = 0, retCount = 0, delivCount = 0, delivSpent = 0;
  let latestDupOrder = null, latestDupTime = 0;

  activeItems(state.orders).forEach(o => {
    if (editId && String(o.id) === editId) return;
    const op1 = normalizeOrderPhone(o.phone);
    const op2 = normalizeOrderPhone(o.altPhone);
    const matched = phoneKeys.some(pk => pk === op1 || pk === op2);
    if (!matched) return;

    if (o.status === 'راجع') retCount++;
    else if (o.status === 'تم التوصيل') {
      delivCount++;
      delivSpent += Math.max(0, Number(o.total) || 0);
    }

    const ordTime = getOrderTimestampMs(o);
    const within48h = ordTime > 0 && (now - ordTime) <= 48 * 3600000 && (ordTime - now) <= 24 * 3600000;
    if (within48h) {
      dupCount++;
      if (ordTime >= latestDupTime) { latestDupTime = ordTime; latestDupOrder = o; }
    } else if (o.status === 'تم التثبيت' || o.status === 'قيد التوصيل') {
      openOldCount++;
    }
  });

  const metaLookupKeys = Array.from(new Set([
    sanitizePhone(rawP1),
    sanitizePhone(rawP2),
    ...phoneKeys
  ].filter(Boolean)));

  const seenMetas = new Set();
  const metas = [];
  metaLookupKeys.forEach(ph => {
    const meta = typeof getCustomerMeta === 'function' ? getCustomerMeta(ph) : null;
    if (meta && !seenMetas.has(meta)) {
      seenMetas.add(meta);
      metas.push({ ph, meta });
    }
  });

  const blacklisted = metas.find(x => x.meta.blacklisted);
  const manualVip = metas.find(x => x.meta.vip);
  if (blacklisted) {
    const rsn = blacklisted.meta.reason ? ` — السبب: <strong>${escapeHTML(blacklisted.meta.reason)}</strong>` : '';
    alerts.push(`<div class="alert-box alert-danger"><span>🚫</span><span><strong>زبون في القائمة السوداء!</strong> هذا الرقم محظور في دليل الزبائن${rsn}.</span></div>`);
  }
  if (retCount > 0) {
    alerts.push(`<div class="alert-box alert-danger"><span>🚨</span><span>تحذير راجع سابق: هذا الرقم لديه <strong>${retCount}</strong> طلب بحالة "راجع" سابقاً! اطلب تأكيداً إضافياً.</span></div>`);
  }
  if (dupCount > 0) {
    const detail = latestDupOrder
      ? ` (آخرها${latestDupOrder.date ? ' بتاريخ ' + escapeHTML(latestDupOrder.date) : ''} — ${escapeHTML(latestDupOrder.status || '')})`
      : '';
    alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>تنبيه طلب مكرر: يوجد <strong>${dupCount}</strong> طلب مسجل لنفس الرقم خلال آخر 48 ساعة${detail}.</span></div>`);
  }
  if (openOldCount > 0) {
    alerts.push(`<div class="alert-box alert-warning"><span>📦</span><span>يوجد <strong>${openOldCount}</strong> طلب سابق لنفس الرقم ما زال قيد التثبيت أو التوصيل.</span></div>`);
  }
  if (!blacklisted && (manualVip || (delivCount >= 2 && retCount === 0))) {
    const extra = manualVip?.meta?.note ? ` (${escapeHTML(manualVip.meta.note)})` : '';
    const statsText = delivCount > 0
      ? `لديه <strong>${delivCount}</strong> طلبات واصلة بقيمة ${delivSpent.toLocaleString()} د.ع`
      : 'مُصنّف يدوياً كزبون مميز';
    alerts.push(`<div class="alert-box alert-success"><span>🌟</span><span><strong>زبون VIP مميز!</strong> ${statsText}${extra}.</span></div>`);
  }

  if (alerts.length) { wrap.innerHTML = alerts.join(''); wrap.classList.remove('hidden'); }
  else { wrap.innerHTML = ''; wrap.classList.add('hidden'); }
}

function extractIraqPhones(text) {
  const mobileRe = /(?:^|[^\d])((?:(?:\+|00)?\s*964[\s\-\u2010-\u2015\u2212\.\(\)]*)?(?:\(?0\)?[\s\-\u2010-\u2015\u2212\.\(\)]*)?7\d(?:[\s\-\u2010-\u2015\u2212\.]*\d){8})(?=[^\d]|$)/g;
  const rawMatches = [];
  const uniquePhones = [];
  const seenKeys = new Set();

  let m;
  while ((m = mobileRe.exec(text)) !== null) {
    const rawMatch = m[1];
    rawMatches.push(rawMatch);
    const norm = normalizeOrderPhone(rawMatch);
    if (norm && !seenKeys.has(norm)) {
      seenKeys.add(norm);
      uniquePhones.push(norm);
    }
  }

  if (!uniquePhones.length) {
    const fallbackRe = /(?:^|[^\d])(\d{10,11})(?=[^\d]|$)/g;
    while ((m = fallbackRe.exec(text)) !== null) {
      const before = normalizeArabicForMatch(text.slice(Math.max(0, m.index - 20), m.index + 1));
      if (/(طلب|وصل|تتبع|بطاقه|حساب|كود|سعر|مبلغ|فاتوره|اجمالي)/.test(before)) continue;
      const rawMatch = m[1];
      rawMatches.push(rawMatch);
      const norm = normalizeOrderPhone(rawMatch);
      if (norm && !seenKeys.has(norm)) {
        seenKeys.add(norm);
        uniquePhones.push(norm);
      }
    }
  }

  return { rawMatches, uniquePhones };
}

function getSortedGovAliases() {
  if (typeof IRAQ_GOVS === 'undefined' || !Array.isArray(IRAQ_GOVS)) return [];
  const pairs = [];
  IRAQ_GOVS.forEach(g => {
    (g.aliases || []).forEach(alias => {
      const cleanAlias = String(alias || '').trim();
      const aliasNorm = normalizeArabicForMatch(cleanAlias);
      if (aliasNorm.length >= 3) {
        pairs.push({ name: g.name, alias: cleanAlias, aliasNorm });
      }
    });
  });
  pairs.sort((a, b) => b.aliasNorm.length - a.aliasNorm.length);
  return pairs;
}

function findGovInText(text, aliasPairs) {
  if (!text || !aliasPairs.length) return null;
  const norm = normalizeArabicForMatch(text);
  for (const p of aliasPairs) {
    const re = new RegExp(`(?:^|[^\\u0621-\\u064AA-Za-z0-9])(?:بال|لل|[وبل])?(${escapeRegExp(p.aliasNorm)})(?=$|[^\\u0621-\\u064AA-Za-z0-9])`);
    const m = re.exec(norm);
    if (m) {
      return {
        name: p.name,
        alias: p.alias,
        aliasNorm: p.aliasNorm,
        index: m.index + m[0].length - m[1].length,
        matchLen: m[1].length
      };
    }
  }
  return null;
}

function splitInlineLabeledSegment(seg) {
  const norm = normalizeArabicForMatch(seg);
  const re = /\s+(?=(?:اقرب نقطه داله|نقطه داله|معلم قريب|العنوان الكامل|الاسم الثلاثي|الاسم الكامل|اسم الزبون|اسم العميل|الرقم البديل|رقم بديل|رقم ثاني|الهاتف البديل|الرقم الاساسي|رقم الهاتف|رقم التواصل|رقم الموبايل|وقت التوصيل|ملاحظه التوصيل|الاسم|الزبون|العميل|المستلم|الهاتف|الرقم|موبايل|تلفون|تليفون|واتساب|واتس|جوال|المحافظه|المدينه|الولايه|العنوان|المنطقه|القضاء|الناحيه|الحي|الشارع|المحله|الزقاق|الدار|الفرع|السكن|المنتجات|المنتج|الاصناف|الصنف|الطلب|المطلوب|البضاعه|الغرض|الماده|ملاحظات|ملاحظه|السعر|المبلغ|الاجمالي|الكميه|العدد|التوصيل|الخصم|اسم|عنوان|رقم|هاتف|محافظه|منتج)\s*[:：])/g;
  const parts = [];
  let lastIdx = 0;
  let m;
  while ((m = re.exec(norm)) !== null) {
    if (m.index > lastIdx) parts.push(seg.slice(lastIdx, m.index).trim());
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < seg.length) parts.push(seg.slice(lastIdx).trim());
  return parts.filter(Boolean);
}

function cleanParserPiece(str) {
  return String(str || '')
    .replace(/^[\s\-–—:：•▪🔹🔸✅📍☎️📞\|\/،,]+/, '')
    .replace(/[\s\-–—:：•▪🔹🔸\|\/،,]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function classifyParserSegment(rawSeg) {
  const seg = cleanParserPiece(rawSeg);
  if (!seg) return { kind: 'empty', value: '' };

  const norm = normalizeArabicForMatch(seg);

  const greetingRe = /^(?:السلام عليكم(?:\s+ورحمه\s+الله(?:\s+وبركاته)?)?|مرحبا|اهلا(?:\s+وسهلا)?|هلو|مساء الخير|صباح الخير|تحياتي|يعطيك\s*العافيه|اخي|اختي|حبيبي|استاذ|بيانات الزبون|معلومات الطلب|تفاصيل الطلب|طلب جديد|ثبتلي طلب|احجزلي(?:\s+طلب)?|اريد(?:\s+طلب)?|ممكن(?:\s+طلب)?)$/;
  if (greetingRe.test(norm)) return { kind: 'skip', value: '' };

  // Strip explicit label when present; ambiguous address nouns (e.g. "الدار البيضاء") only strip with colon/equals
  const explicitRules = [
    { kind: 'address', re: /^(?:اقرب نقطه داله|نقطه داله|معلم قريب|العنوان الكامل|العنوان)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'address', re: /^(?:الداله|المنطقه|القضاء|الناحيه|الحي|الشارع|المحله|الزقاق|الدار|الفرع|السكن|عنوان)\s*[:：=]\s*/ },
    { kind: 'customer', re: /^(?:الاسم الثلاثي|الاسم الكامل|اسم الزبون|اسم العميل|الاسم|الزبون|العميل|المستلم)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'customer', re: /^(?:اسم)\s*[:：=]\s*/ },
    { kind: 'phone', re: /^(?:الرقم البديل|رقم بديل|رقم ثاني|الهاتف البديل|الرقم الاساسي|رقم الهاتف|رقم التواصل|رقم الموبايل|الهاتف|الرقم|موبايل|تلفون|تليفون|واتساب|واتس|جوال)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s*$|[\s]+(?=(?:البديل|الاساسي|ثاني|الثاني|1|2)$))/ },
    { kind: 'phone', re: /^(?:رقم|هاتف|البديل|بديل|ثاني|الثاني|الاساسي|اساسي)(?:\s*[:：=]\s*|\s*$)/ },
    { kind: 'gov', re: /^(?:المحافظه|المدينه|الولايه)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'gov', re: /^(?:محافظه|مدينه)\s*[:：=]\s*/ },
    { kind: 'product', re: /^(?:المنتجات|المنتج|الاصناف|الصنف|الطلب|المطلوب|البضاعه|الغرض|الماده)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'product', re: /^(?:منتج|صنف|طلب)\s*[:：=]\s*/ },
    { kind: 'notes', re: /^(?:ملاحظه التوصيل|وقت التوصيل|ملاحظات|ملاحظه)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'meta', re: /^(?:كلفه التوصيل|سعر التوصيل|اجره التوصيل|السعر|المبلغ|الاجمالي|الكلي|الكميه|العدد|التوصيل|الخصم)(?:\s*[:：=]\s*|\s*[\-–—]+\s*|\s+)/ },
    { kind: 'meta', re: /^(?:سعر|كميه|عدد|مبلغ|توصيل|خصم)\s*[:：=]\s*/ }
  ];

  for (const rule of explicitRules) {
    const m = rule.re.exec(norm);
    if (m) {
      const value = cleanParserPiece(seg.slice(m[0].length));
      if (rule.kind === 'phone' || rule.kind === 'meta') return { kind: 'skip', value: '' };
      if (!value) return { kind: 'skip', value: '' };
      return { kind: rule.kind, value };
    }
  }

  return { kind: 'unlabeled', value: seg };
}

function isLandmarkText(str) {
  const norm = normalizeArabicForMatch(str);
  return /(?:^|\s)(?:قرب|مقابل|بصف|بجانب|يم|شارع|تقاطع|فلكه|سوق|جامع|مسجد|مستشفي|مدرسه|جامعه|عماره|مول|دائره|مجمع|حي|محله|زقاق|دار)(?:\s|$)/.test(norm);
}

function isUnlabeledQtyOrPrice(str) {
  const norm = normalizeArabicForMatch(str);
  return /^(?:عدد|العدد|كميه|الكميه|السعر|سعر)?\s*\d+(?:\.\d+)?\s*(?:قطعه|قطع|حبه|حبات|كيلو|الف|الاف|دينار|د\.?\s*ع)?$/.test(norm) ||
    /^(?:قطعتين|حبتين|زوج|واحد|اثنين)$/.test(norm);
}

function parseSmartOrder() {
  const inputEl = document.getElementById('parserInput');
  const raw = stripInvisibleMarks(inputEl?.value || '').trim();
  if (!raw) { showToast('ألصق رسالة الزبون أولاً'); return; }

  const normalized = toWesternDigits(raw);
  const { rawMatches, uniquePhones } = extractIraqPhones(normalized);

  // Replace longest phone matches first and replace ALL occurrences (not just the first)
  let textNoPhones = normalized;
  const sortedRawMatches = Array.from(new Set(rawMatches)).sort((a, b) => b.length - a.length);
  sortedRawMatches.forEach(m => {
    textNoPhones = textNoPhones.split(m).join(' | ');
  });

  const govAliases = getSortedGovAliases();
  const rawLines = textNoPhones.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  const segments = [];
  rawLines.forEach(line => {
    line.split(/\s*[\|،,]+\s*|\s+[\-–—]+\s+/).forEach(part => {
      splitInlineLabeledSegment(part).forEach(sub => {
        const cleaned = cleanParserPiece(sub);
        if (cleaned) segments.push(classifyParserSegment(cleaned));
      });
    });
  });

  const govTexts = [];
  const addressParts = [];
  const productParts = [];
  const notesParts = [];
  const unlabeled = [];
  let customer = '';

  segments.forEach(item => {
    if (item.kind === 'customer' && !customer) customer = item.value;
    else if (item.kind === 'gov') govTexts.push(item.value);
    else if (item.kind === 'address') addressParts.push(item.value);
    else if (item.kind === 'product') productParts.push(item.value);
    else if (item.kind === 'notes') notesParts.push(item.value);
    else if (item.kind === 'unlabeled') unlabeled.push(item.value);
  });

  // Detect governorate with priority: gov-labeled -> address-labeled -> unlabeled -> full text (excluding product/customer lines)
  let detectedGov = '';
  let govMatch = null;
  for (const t of [...govTexts, ...addressParts, ...unlabeled]) {
    const found = findGovInText(t, govAliases);
    if (found) { detectedGov = found.name; govMatch = found; break; }
  }
  if (!govMatch) {
    const fallbackText = segments.filter(s => s.kind !== 'product' && s.kind !== 'customer').map(s => s.value).join(' ');
    const found = findGovInText(fallbackText, govAliases);
    if (found) { detectedGov = found.name; govMatch = found; }
  }

  // Extract extra area info if a "المحافظة:" line included more than the governorate name
  govTexts.forEach(gt => {
    const found = findGovInText(gt, govAliases);
    if (found && !addressParts.length) {
      const rest = cleanParserPiece(gt.slice(0, found.index) + ' ' + gt.slice(found.index + found.matchLen));
      if (rest) addressParts.push(rest);
    }
  });

  // Assign unlabeled segments cleanly
  const remainingUnlabeled = [];
  if (unlabeled.length === 1 && !customer && !addressParts.length) {
    const single = unlabeled[0];
    const found = findGovInText(single, govAliases);
    if (found) {
      const before = cleanParserPiece(single.slice(0, found.index));
      const fromGov = cleanParserPiece(single.slice(found.index));
      if (before && !isUnlabeledQtyOrPrice(before)) customer = before;
      if (fromGov) addressParts.push(fromGov);
    } else if (!isUnlabeledQtyOrPrice(single)) {
      customer = single;
    }
  } else {
    unlabeled.forEach(seg => {
      if (isUnlabeledQtyOrPrice(seg)) return;
      if (!addressParts.length && findGovInText(seg, govAliases)) {
        addressParts.push(seg);
      } else if (addressParts.length && isLandmarkText(seg)) {
        addressParts.push(seg);
      } else {
        remainingUnlabeled.push(seg);
      }
    });

    const leftAfterCustomer = [];
    remainingUnlabeled.forEach(seg => {
      const normSeg = normalizeArabicForMatch(seg);
      const looksLikeCustomer = !customer &&
        !/\d{3,}|(?:^|\s)(?:عدد|العدد|كميه|الكميه|سعر|دينار|د\.?\s*ع|الف|الاف|توصيل|خصم)(?:\s|$)/.test(normSeg) &&
        !isLandmarkText(seg) &&
        seg.split(/\s+/).length <= 5;
      if (looksLikeCustomer) customer = seg;
      else leftAfterCustomer.push(seg);
    });

    if (!addressParts.length && leftAfterCustomer.length) {
      addressParts.push(leftAfterCustomer.shift());
    }
    if (leftAfterCustomer.length) {
      productParts.push(...leftAfterCustomer);
    }
  }

  const address = Array.from(new Set(addressParts.filter(Boolean))).join(' - ');
  const product = productParts.filter(Boolean).join(' - ');
  const notes = notesParts.filter(Boolean).join(' - ');

  const custEl = document.getElementById('ordCustomer');
  const phoneEl = document.getElementById('ordPhone');
  const altPhoneEl = document.getElementById('ordAltPhone');
  const govEl = document.getElementById('ordGov');
  const areaEl = document.getElementById('ordArea');
  const itemEl = document.getElementById('ordItem');
  const notesEl = document.getElementById('ordNotes');
  const prodIdEl = document.getElementById('ordProductId');
  const prodSelEl = document.getElementById('ordProductSelect');
  const feedbackEl = document.getElementById('parserFeedback');

  const prevPhoneKey = phoneEl ? normalizeOrderPhone(phoneEl.value) : '';
  if (customer && custEl) custEl.value = customer;
  if (uniquePhones[0] && phoneEl) phoneEl.value = uniquePhones[0];
  if (altPhoneEl) {
    if (uniquePhones[1]) altPhoneEl.value = uniquePhones[1];
    else if (uniquePhones[0] && prevPhoneKey && uniquePhones[0] !== prevPhoneKey) altPhoneEl.value = '';
  }
  if (detectedGov && govEl && Array.from(govEl.options).some(opt => opt.value === detectedGov)) {
    govEl.value = detectedGov;
  }
  if (address && areaEl) areaEl.value = address;
  if (product && itemEl) itemEl.value = product;
  if (notes && notesEl) notesEl.value = notes;

  if (prodIdEl) prodIdEl.value = '';
  if (prodSelEl) prodSelEl.value = '';
  const catRes = typeof detectCatalogAndNumbersFromText === 'function'
    ? (detectCatalogAndNumbersFromText(normalized) || {})
    : {};

  applyAutoDeliveryFee();
  checkFraudAndDuplicate();

  const feedbackParts = [
    customer ? 'الاسم ✓' : '',
    uniquePhones[0] ? 'الأساسي ✓' : '',
    uniquePhones[1] ? 'البديل ✓' : '',
    detectedGov ? `المحافظة (${detectedGov}) ✓` : '',
    address ? 'العنوان ✓' : '',
    notes ? 'ملاحظات ✓' : '',
    catRes.matchedProd ? `المنتج (${catRes.matchedProd.name}) ✓` : (product ? 'المنتج ✓' : ''),
    catRes.detectedQty > 1 ? `الكمية (${catRes.detectedQty}) ✓` : '',
    catRes.detectedPrice && !catRes.matchedProd ? `السعر (${Number(catRes.detectedPrice).toLocaleString()}) ✓` : ''
  ].filter(Boolean);

  if (feedbackParts.length) {
    playSound('chime');
    triggerHaptic(18);
    if (feedbackEl) feedbackEl.textContent = feedbackParts.join(' • ');
    showToast('⚡ تم الاستخراج الذكي وتحديد التوصيل!');
  } else {
    if (feedbackEl) feedbackEl.textContent = 'لم يتم العثور على بيانات واضحة في النص.';
    showToast('⚠️ لم يتم العثور على بيانات واضحة للاستخراج');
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
  const activeOrderIdSet = new Set(allActive.map(o => o.id));
  selectedOrderIds.forEach(sid => { if (!activeOrderIdSet.has(sid)) selectedOrderIds.delete(sid); });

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

  animateOdometer('kpiOrdTotal', total, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdSales', totalSales, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdDelivered', deliveredRev, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdReturn', retPct, v => Math.round(v) + '%');
  const retEl = document.getElementById('kpiOrdReturn');
  if (retEl) retEl.style.color = retPct >= 20 ? 'var(--danger)' : 'var(--text)';

  const filterStrip = document.getElementById('ordFilterStrip');
  if (filterStrip) {
    filterStrip.innerHTML = ['الكل', ...ORDER_STATUSES].map(st =>
      `<button type="button" class="chip ${activeOrdFilter === st ? 'active' : ''}" data-action="filter-ord" data-status="${escapeHTML(st)}">${escapeHTML(st)}</button>`
    ).join('');
  }

  const qRaw = (document.getElementById('ordSearch')?.value || '').trim();
  const q = toWesternDigits(qRaw).toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  const isPhoneQuery = qDigits.length >= 3 && /^[\d\s+\-().]+$/.test(q);
  const qPhoneNorm = qDigits.length >= 10 ? normalizeOrderPhone(qDigits) : qDigits;

  const filtered = scoped.filter(o => {
    if (activeOrdFilter !== 'الكل' && o.status !== activeOrdFilter) return false;
    if (!q) return true;
    const matchText =
      (o.customer || '').toLowerCase().includes(q) ||
      (o.phone || '').includes(qRaw) ||
      (o.altPhone || '').includes(qRaw) ||
      (o.item || '').toLowerCase().includes(q) ||
      (o.gov || '').toLowerCase().includes(q) ||
      (o.area || '').toLowerCase().includes(q) ||
      (o.notes || '').toLowerCase().includes(q) ||
      (o.trackingNo || '').toLowerCase().includes(q);
    if (matchText) return true;
    if (isPhoneQuery) {
      const p1 = normalizeOrderPhone(o.phone);
      const p2 = normalizeOrderPhone(o.altPhone);
      return (p1 && p1.includes(qPhoneNorm)) || (p2 && p2.includes(qPhoneNorm));
    }
    return false;
  });

  const countEl = document.getElementById('ordFilteredCount');
  if (countEl) countEl.textContent = filtered.length;
  const visible = filtered.slice(0, ordersPageLimit);
  const remaining = filtered.length - visible.length;
  const lmWrap = document.getElementById('loadMoreWrap');
  const lmBtn = document.getElementById('loadMoreBtn');
  if (lmWrap && lmBtn) {
    if (remaining > 0) { lmWrap.classList.remove('hidden'); lmBtn.textContent = `عرض المزيد (${remaining} متبقي)`; }
    else lmWrap.classList.add('hidden');
  }

  const listEl = document.getElementById('ordersList');
  if (listEl) {
    listEl.innerHTML = visible.length ? visible.map(o => {
      const vis = getStatusVisuals(o.status);
      const totalVal = Number(o.total) || 0;
      const qtyVal = Math.max(1, Number(o.qty) || 1);
      const discVal = Math.max(0, Number(o.discount) || 0);
      const locText = [o.gov, o.area].filter(Boolean).join(' - ');
      const wa = buildWhatsAppUrl(o.phone, `مرحباً أستاذ ${o.customer || ''}، تم تثبيت طلبك (${o.item || ''}) بإجمالي ${totalVal.toLocaleString()}${locText ? ` مع التوصيل إلى ${locText}` : ''}. شكراً لتعاملك معنا!`);
      return `<div class="swipe-outer">
        <div class="swipe-bg"><span class="swipe-bg-right">✅ تثبيت / توصيل</span><span class="swipe-bg-left">⏳ متابعة</span></div>
        <div class="swipe-inner ${vis.border} stack-sm" data-swipe-kind="order" data-id="${escapeHTML(o.id)}">
          <div class="flex-between">
            <div class="flex-row" style="gap:8px">
              <input type="checkbox" class="ord-select-cb" data-action="toggle-ord-select" data-id="${escapeHTML(o.id)}" ${selectedOrderIds.has(o.id) ? 'checked' : ''} aria-label="تحديد الطلب" />
              <div>
                <strong style="font-size:13.5px">${escapeHTML(o.customer || '')}</strong>
                ${o.trackingNo ? `<span class="pill pill-neutral" style="margin-right:4px">#${escapeHTML(o.trackingNo)}</span>` : ''}
                <span style="font-size:11.5px; color:var(--text-3)"> • ${escapeHTML(o.phone || '')}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''} • ${escapeHTML(o.date || '')}</span>
              </div>
            </div>
            <div class="flex-row">
              <span class="pill ${vis.pill}">${escapeHTML(o.status || '')}</span>
              <strong style="color:var(--cyan); font-size:14.5px">${totalVal.toLocaleString()}</strong>
            </div>
          </div>
          <div style="font-size:12px; color:var(--text-2)">
            <strong>${escapeHTML(o.item || '')}</strong>
            ${qtyVal > 1 ? `<span class="pill pill-primary">×${qtyVal}</span>` : ''}
            ${discVal > 0 ? `<span class="pill pill-orange">خصم ${discVal.toLocaleString()}</span>` : ''}
            | ${escapeHTML(getStoreName(o.storeId))}${locText ? ` | ${escapeHTML(locText)}` : ''} ${o.notes ? '• ' + escapeHTML(o.notes) : ''}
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
    }).join('') : buildOrdersEmptyState(total, q);
  }

  const sa = document.getElementById('selectAllOrdersCb');
  if (sa) sa.checked = visible.length > 0 && visible.every(o => selectedOrderIds.has(o.id));
  updateBulkOrdersBar();
  renderLowStockAlert();
  renderOrderProductSelect();
  renderTodayCommandBar();
  renderBlacklistBadge();
}

function exportOrdersCSV() {
  const list = getScopedOrders();
  if (!list.length) { showToast('لا توجد طلبات لتصديرها'); return; }
  const headers = ['التاريخ','رقم الوصل','المتجر','الزبون','الهاتف الأساسي','الرقم البديل','المحافظة','العنوان','المنتج','سعر القطعة','الكمية','الخصم','التوصيل','الإجمالي','الحالة','ملاحظات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [
    headers.map(safeCell).join(','),
    ...list.map(o => [
      o.date || '', o.trackingNo || '', getStoreName(o.storeId), o.customer || '',
      o.phone || '', o.altPhone || '', o.gov || '', o.area || '', o.item || '',
      Number(o.price) || 0, Math.max(1, Number(o.qty) || 1), Math.max(0, Number(o.discount) || 0),
      Math.max(0, Number(o.delivery) || 0), Number(o.total) || 0, o.status || '', o.notes || ''
    ].map(safeCell).join(','))
  ];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `orders_v4_4_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('تم تصدير ملف CSV الآمن!');
}
