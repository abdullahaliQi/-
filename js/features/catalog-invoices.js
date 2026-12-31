/* =========================================================
   16B. v4.2 BATCH 1: CATALOG/STOCK, COMMISSIONS, BULK & INVOICES
   ========================================================= */
let selectedOrderIds = new Set();
let activeCommMonth = getLocalMonthStr();
let currentInvoiceOrderIds = [];
let currentInvoiceMode = 'a4';

function getSafeMinStock(p) {
  const raw = p?.minStock;
  if (raw === '' || raw === null || raw === undefined) return 3;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, n) : 3;
}

function getSafeStockQty(p) {
  const n = Number(p?.stock);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function getSafeOrderQty(o) {
  const n = Number(o?.qty);
  return (Number.isFinite(n) && n >= 1) ? Math.floor(n) : 1;
}

function getSafeCommExchangeRate() {
  const r = Number(state.exchangeRate);
  return (Number.isFinite(r) && r > 0) ? r : 1500;
}

function extractValidMonth(dateStr) {
  const s = String(dateStr || '').trim().replace(/\//g, '-');
  const m = s.match(/^(\d{4})-(\d{1,2})/);
  if (!m) return '';
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return '';
  return `${m[1]}-${String(mo).padStart(2, '0')}`;
}

function normalizeDigitsForMatch(str) {
  return String(str || '')
    .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
    .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)])
    .replace(/٫/g, '.');
}

function getActiveProducts(storeId = 'all') {
  return activeItems(state.products || []).filter(p => storeId === 'all' || p.storeId === storeId);
}
function getProductById(id) {
  return (state.products || []).find(p => p.id === id && !p.deleted) || null;
}

// Linked product by id, otherwise by name within the same store.
function findOrderProduct(order) {
  if (order.productId) return (state.products || []).find(p => p.id === order.productId) || null;
  const name = String(order.item || '').trim().toLowerCase();
  if (!name) return null;
  return getActiveProducts().find(p => p.storeId === order.storeId && String(p.name || '').trim().toLowerCase() === name) || null;
}

function restoreDeductedStock(order) {
  if (!order || !order.stockDeducted) return;
  const targetProdId = order.stockDeductedProductId || order.productId;
  const prod = targetProdId ? getProductById(targetProdId) : null;
  if (prod) {
    const hasTracked = order.stockDeductedQty !== undefined && Number.isFinite(Number(order.stockDeductedQty));
    const restoreQty = hasTracked ? Math.max(0, Number(order.stockDeductedQty)) : getSafeOrderQty(order);
    prod.stock = getSafeStockQty(prod) + restoreQty;
    prod.updatedAt = Date.now();
  }
  order.stockDeducted = false;
  delete order.stockDeductedQty;
  delete order.stockDeductedProductId;
  delete order.stockDeductedForQty;
}

// Validate before mutating any order or inventory. A shared ledger also checks
// multiple orders against the same stock during a bulk status change.
function orderNeedsStock(status) { return status !== 'راجع' && status !== 'ملغي'; }
function validateOrderStockChanges(changes) {
  const stock = new Map();
  const products = new Map(activeItems(state.products || []).map(p => [p.id, p]));
  const available = id => stock.has(id) ? stock.get(id) : getSafeStockQty(products.get(id));
  for (const { order, deduct } of changes) {
    if (!order) continue;
    if (order.stockDeducted) {
      const id = order.stockDeductedProductId || order.productId;
      if (products.has(id)) {
        const tracked = order.stockDeductedQty !== undefined && Number.isFinite(Number(order.stockDeductedQty));
        stock.set(id, available(id) + (tracked ? Math.max(0, Number(order.stockDeductedQty)) : getSafeOrderQty(order)));
      }
    }
    if (!deduct || !order.productId) continue; // manually entered products have no inventory link
    const prod = products.get(order.productId);
    if (!prod) {
      // A deleted product no longer tracks stock, so it must not block its old orders.
      if ((state.products || []).some(p => p.id === order.productId && p.deleted)) continue;
      return 'المنتج المرتبط غير موجود؛ اختر منتجاً صالحاً أولاً.';
    }
    const qty = getSafeOrderQty(order), remaining = available(prod.id);
    if (remaining < qty) return `المخزون غير كافٍ للمنتج ${prod.name}: المتاح ${remaining} والمطلوب ${qty}.`;
    stock.set(prod.id, remaining - qty);
  }
  return '';
}
function checkOrderStockChanges(changes) {
  const error = validateOrderStockChanges(changes);
  if (error) { showToast(error); return false; }
  return true;
}

function syncOrderStockState(order, shouldBeDeducted) {
  if (!order) return;

  if (!shouldBeDeducted || !order.productId) {
    restoreDeductedStock(order);
    return;
  }

  if (!checkOrderStockChanges([{ order, deduct: true }])) return false;
  const qty = getSafeOrderQty(order);
  if (order.stockDeducted) {
    const prodChanged = !!(order.stockDeductedProductId && order.stockDeductedProductId !== order.productId);
    const qtyChanged = (order.stockDeductedForQty !== undefined && Number(order.stockDeductedForQty) !== qty);
    if (!prodChanged && !qtyChanged) return;
    restoreDeductedStock(order);
  }

  const prod = getProductById(order.productId);
  if (!prod) return;
  const currentStock = getSafeStockQty(prod);
  // Defensive guard: never record a partial deduction as a complete one.
  if (currentStock < qty) return false;
  const actualDeducted = qty;
  prod.stock = currentStock - actualDeducted;
  prod.updatedAt = Date.now();
  order.stockDeducted = true;
  order.stockDeductedQty = actualDeducted;
  order.stockDeductedProductId = prod.id;
  order.stockDeductedForQty = qty;
}

function renderLowStockAlert() {
  const prods = getActiveProducts(state.activeStoreId);
  const low = prods.filter(p => getSafeStockQty(p) <= getSafeMinStock(p));
  const badge = document.getElementById('lowStockTopBadge');
  const box = document.getElementById('lowStockAlert');
  if (badge) {
    badge.textContent = low.length;
    badge.classList.toggle('hidden', low.length === 0);
  }
  if (box) {
    if (low.length) {
      const msgEl = document.getElementById('lowStockAlertMsg');
      if (msgEl) {
        msgEl.textContent =
          `تنبيه مخزون منخفض (${low.length} منتج): ` +
          low.slice(0, 3).map(p => `${p.name} (متبقي ${getSafeStockQty(p)})`).join(' • ');
      }
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
    }
  }
}

function renderOrderProductSelect() {
  const storeEl = document.getElementById('ordStore');
  const sel = document.getElementById('ordProductSelect');
  if (!storeEl || !sel) return;
  const storeId = storeEl.value || 'all';
  const prods = getActiveProducts(storeId);
  const idInput = document.getElementById('ordProductId');
  const current = idInput?.value || '';
  if (current) {
    const existingProd = getProductById(current);
    if (existingProd && storeId !== 'all' && existingProd.storeId !== storeId) {
      idInput.value = '';
    }
  }
  const effectiveCurrent = idInput?.value || '';
  sel.innerHTML = `<option value="">— إدخال منتج يدوي —</option>` + prods.map(p => {
    const stock = getSafeStockQty(p);
    const price = Math.max(0, Number(p.price) || 0);
    const stockTxt = stock <= 0 ? 'نفد المخزون' : `المتوفر: ${stock}`;
    return `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)} — ${price.toLocaleString()} د.ع (${stockTxt})</option>`;
  }).join('');
  sel.value = prods.some(p => p.id === effectiveCurrent) ? effectiveCurrent : '';
}

function renderProductsModalList() {
  const stores = getActiveStores();
  const stOpts = stores.map(s => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)}</option>`).join('');
  const prodStore = document.getElementById('prodStore');
  if (prodStore) {
    const prev = prodStore.value;
    prodStore.innerHTML = stOpts;
    if (prev && getStoreById(prev)) prodStore.value = prev;
    else if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) prodStore.value = state.activeStoreId;
    const editing = (state.products || []).find(p => p.id === document.getElementById('editProdId')?.value);
    if (editing) setStoreSelectValue('prodStore', editing.storeId, prev);
  }
  const fSel = document.getElementById('prodFilterStore');
  const prevF = fSel?.value || 'all';
  if (fSel) {
    fSel.innerHTML = `<option value="all">كل المتاجر</option>` + stOpts;
    fSel.value = (prevF !== 'all' && !getStoreById(prevF)) ? 'all' : prevF;
  }
  const list = getActiveProducts(fSel ? fSel.value : 'all');
  const countEl = document.getElementById('productsCountText');
  if (countEl) countEl.textContent = list.length;
  const listEl = document.getElementById('productsModalList');
  if (!listEl) return;
  listEl.innerHTML = list.length ? list.map(p => {
    const stock = getSafeStockQty(p);
    const isLow = stock <= getSafeMinStock(p);
    const price = Math.max(0, Number(p.price) || 0);
    const cost = Math.max(0, Number(p.cost) || 0);
    const margin = cost > 0 ? (price - cost) : null;
    const marginColor = margin !== null && margin < 0 ? 'var(--danger)' : 'var(--success)';
    return `<div class="card-soft flex-between">
      <div>
        <div class="flex-row" style="gap:6px">
          <strong style="font-size:13.5px">${escapeHTML(p.name)}</strong>
          <span class="pill ${isLow ? 'pill-danger' : 'pill-success'}">المخزون: ${stock}</span>
          <span class="pill pill-neutral">${escapeHTML(getStoreName(p.storeId))}</span>
        </div>
        <div style="font-size:11.5px; color:var(--text-3); margin-top:3px">
          السعر: <strong style="color:var(--cyan)">${price.toLocaleString()} د.ع</strong>
          ${margin !== null ? ` • صافي الربح: <strong style="color:${marginColor}">${margin.toLocaleString()} د.ع</strong>` : ''}
          ${p.variants ? ` • ${escapeHTML(p.variants)}` : ''}
        </div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-soft" data-action="adj-prod-stock" data-id="${escapeHTML(p.id)}" data-delta="-1">-1</button>
        <button type="button" class="btn btn-sm btn-primary-soft" data-action="adj-prod-stock" data-id="${escapeHTML(p.id)}" data-delta="1">+1</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-prod" data-id="${escapeHTML(p.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-prod" data-id="${escapeHTML(p.id)}">حذف</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد منتجات في الكتالوج بعد. أضف منتجاتك لتعبئة السعر وخصم المخزون تلقائياً.</div>`;
}

function resetProductForm() {
  document.querySelectorAll('#prodStore option[data-deleted-store]').forEach(option => option.remove());
  document.getElementById('productForm')?.reset();
  const editEl = document.getElementById('editProdId'); if (editEl) editEl.value = '';
  const stockEl = document.getElementById('prodStock'); if (stockEl) stockEl.value = 10;
  const minEl = document.getElementById('prodMinStock'); if (minEl) minEl.value = 3;
  const saveBtn = document.getElementById('saveProdBtn'); if (saveBtn) saveBtn.textContent = '+ إضافة منتج للكتالوج';
  document.getElementById('cancelProdEditBtn')?.classList.add('hidden');
}

function detectCatalogAndNumbersFromText(normalizedText) {
  const cleanText = normalizeDigitsForMatch(normalizedText);
  let detectedQty = 1, detectedPrice = null, matchedProd = null;

  if (/قطعتين|حبتين|عدد\s*2(?!\d)|زوجين|x\s*2(?!\d)/i.test(cleanText) || /(?:^|[\s،,()\-/])2\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)(?=$|[\s،,()\-/])/i.test(cleanText)) detectedQty = 2;
  else if (/ثلاث\s*(?:قطع|حبات)|عدد\s*3(?!\d)|x\s*3(?!\d)/i.test(cleanText) || /(?:^|[\s،,()\-/])3\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)(?=$|[\s،,()\-/])/i.test(cleanText)) detectedQty = 3;
  else {
    const qm = cleanText.match(/(?:(?:عدد|كمية)\s*|x\s*(?=\d{1,2}(?!\d)))(\d{1,3})(?=$|[\s،,()\-/])|(?:^|[\s،,()\-/])(\d{1,3})\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)(?=$|[\s،,()\-/])/i);
    if (qm) detectedQty = Math.max(1, parseInt(qm[1] || qm[2], 10) || 1);
  }

  const priceText = cleanText.replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1')
    .replace(/(?:ال)?توصيل\s*[:：\-]?\s*\d+(?:\.\d+)?(?:\s*(?:ألف|الف|الاف|آلاف))?/g, ' ');
  const pmLabel = priceText.match(/(?:^|[\s،,|()\/])(?:ب|ال)?سعر\s*[:：\-]?\s*(\d+(?:\.\d+)?)(\s*(?:ألف|الف|الاف|آلاف))?/);
  const pmThousand = priceText.match(/(?:^|[\s،,()\-/])(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:ألف|الف|الاف|آلاف)(?=$|[\s،,()\-/])/);
  const labelled = pmLabel ? Math.round(parseFloat(pmLabel[1]) * (pmLabel[2] ? 1000 : 1)) : 0;
  // Values under 250 IQD without «ألف» are ambiguous, so they are not filled in.
  if (labelled >= 250) detectedPrice = labelled;
  else if (pmThousand) detectedPrice = Math.round(parseFloat(pmThousand[1].replace(',', '.')) * 1000);

  const storeId = document.getElementById('ordStore')?.value || 'all';
  const storeProds = getActiveProducts(storeId);
  const lower = cleanText.toLowerCase();

  // Prioritize longest exact product name match, then longest variant match
  const sortedByName = [...storeProds].sort((a, b) => (b.name || '').trim().length - (a.name || '').trim().length);
  matchedProd = sortedByName.find(p => {
    const nm = normalizeDigitsForMatch((p.name || '').trim().toLowerCase());
    return nm.length >= 2 && lower.includes(nm);
  }) || null;

  if (!matchedProd) {
    let bestProd = null, bestLen = 0;
    storeProds.forEach(p => {
      const vars = (p.variants || '').split(/[،,|]+/)
        .map(t => normalizeDigitsForMatch(t.trim().toLowerCase()))
        .filter(t => t.length >= 3);
      vars.forEach(tk => {
        if (tk.length > bestLen && lower.includes(tk)) {
          bestLen = tk.length;
          bestProd = p;
        }
      });
    });
    matchedProd = bestProd;
  }

  const qtyEl = document.getElementById('ordQty');
  const prodIdEl = document.getElementById('ordProductId');
  const prodSelEl = document.getElementById('ordProductSelect');
  const itemEl = document.getElementById('ordItem');
  const priceEl = document.getElementById('ordPrice');

  if (qtyEl) qtyEl.value = detectedQty;
  if (matchedProd) {
    if (prodIdEl) prodIdEl.value = matchedProd.id;
    if (prodSelEl) prodSelEl.value = matchedProd.id;
    if (itemEl) itemEl.value = matchedProd.name;
    if (priceEl) priceEl.value = Math.max(0, Number(matchedProd.price) || 0);
  } else {
    if (prodIdEl) prodIdEl.value = '';
    if (prodSelEl) prodSelEl.value = '';
    if (detectedPrice && priceEl) priceEl.value = detectedPrice;
  }
  if (typeof calcOrderTotal === 'function') calcOrderTotal();
  return { matchedProd, detectedQty, detectedPrice };
}

function calculateStoreCommission(store, monthStr) {
  const rate = getSafeCommExchangeRate();
  const delivered = activeItems(state.orders).filter(o =>
    o.storeId === store.id && o.status === 'تم التوصيل' && extractValidMonth(o.date) === monthStr
  );
  const productSalesIqd = delivered.reduce((sum, o) => {
    const qty = getSafeOrderQty(o);
    const price = Math.max(0, Number(o.price) || 0);
    const discount = Math.max(0, Number(o.discount) || 0);
    return sum + Math.max(0, (price * qty) - discount);
  }, 0);

  const commPerOrder = Math.max(0, Number(store.commPerOrder) || 0);
  const commPct = Math.max(0, Number(store.commPct) || 0);
  const perOrderIqd = Math.round(delivered.length * commPerOrder);
  const pctIqd = Math.round(productSalesIqd * (commPct / 100));
  const commIqd = perOrderIqd + pctIqd;

  const salaryOrig = Math.max(0, Number(store.monthlySalary) || 0);
  const salaryIqd = (store.salaryCurrency === 'USD') ? (salaryOrig * rate) : salaryOrig;
  const totalIqd = Math.round(salaryIqd + commIqd);
  const totalUsd = totalIqd / rate;

  return {
    delivered, productSalesIqd, commPerOrder, commPct,
    perOrderIqd, pctIqd, commIqd, salaryOrig, salaryIqd, totalIqd, totalUsd, rate
  };
}

function renderCommissions() {
  const mSel = document.getElementById('commMonthFilter');
  const grid = document.getElementById('commissionsGrid');
  if (!mSel || !grid) return;

  const curMonth = getLocalMonthStr();
  const orderMonths = activeItems(state.orders).map(o => extractValidMonth(o.date)).filter(Boolean);
  const months = Array.from(new Set([curMonth, ...orderMonths])).sort().reverse();
  mSel.innerHTML = months.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('');
  if (!months.includes(activeCommMonth)) activeCommMonth = curMonth;
  mSel.value = activeCommMonth;

  const stores = getActiveStores();
  const activeFin = activeItems(state.finances);

  if (!stores.length) {
    grid.innerHTML = `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد متاجر نشطة لحساب العمولات.</div>`;
    return;
  }

  grid.innerHTML = stores.map(s => {
    const info = calculateStoreCommission(s, activeCommMonth);
    const alreadyTransferred = activeFin.some(f => (f.note || '').includes(`[COMM:${s.id}:${activeCommMonth}]`));

    return `<div class="card-soft stack-sm" style="border-right:4px solid var(--cyan)">
      <div class="flex-between">
        <strong style="font-size:13.5px">🏪 ${escapeHTML(s.name)}</strong>
        <span class="pill pill-success">${info.delivered.length} طلب واصل</span>
      </div>
      <div style="font-size:12px; color:var(--text-2)" class="stack-sm">
        <div>الراتب الثابت: <strong>${info.salaryOrig ? (s.salaryCurrency === 'USD' ? '$' + info.salaryOrig.toLocaleString() : info.salaryOrig.toLocaleString() + ' د.ع') : 'غير محدد'}</strong></div>
        <div>عمولة الطلبات (${info.commPerOrder.toLocaleString()} × ${info.delivered.length}): <strong>${info.perOrderIqd.toLocaleString()} د.ع</strong></div>
        ${info.commPct > 0 ? `<div>نسبة المبيعات (${info.commPct}% من ${info.productSalesIqd.toLocaleString()}): <strong>${info.pctIqd.toLocaleString()} د.ع</strong></div>` : ''}
      </div>
      <div class="flex-between" style="border-top:1px solid var(--border); padding-top:8px">
        <div>
          <div style="font-size:11px; color:var(--text-3)">إجمالي المستحقات (${escapeHTML(activeCommMonth)})</div>
          <strong style="font-size:15px; color:var(--success)">${info.totalIqd.toLocaleString()} د.ع (≈ $${info.totalUsd.toFixed(1)})</strong>
        </div>
        <button type="button" class="btn btn-sm ${alreadyTransferred ? 'btn-soft' : 'btn-success'}" data-action="transfer-commission" data-id="${escapeHTML(s.id)}" ${info.totalIqd <= 0 ? 'disabled' : ''}>
          ${alreadyTransferred ? '✓ تم الترحيل' : 'ترحيل للمحفظة 💸'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function transferCommissionToWallet(storeId) {
  const s = getStoreById(storeId);
  if (!s) return;
  const targetMonth = activeCommMonth;
  const info = calculateStoreCommission(s, targetMonth);
  if (info.totalIqd <= 0) { showToast('لا توجد مستحقات محسوبة للترحيل'); return; }

  const tag = `[COMM:${s.id}:${targetMonth}]`;
  const doTransfer = () => {
    if (!Array.isArray(state.finances)) state.finances = [];
    const useUsd = (s.salaryCurrency === 'USD' && info.commIqd === 0);
    state.finances.unshift({
      id: 'inc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      amount: useUsd ? info.salaryOrig : info.totalIqd,
      currency: useUsd ? 'USD' : 'IQD',
      category: info.salaryOrig > 0 && info.commIqd > 0 ? 'راتب وعمولة' : (info.commIqd > 0 ? 'عمولة' : 'راتب ثابت'),
      source: s.name,
      date: getLocalDateStr(),
      note: `مستحقات ${targetMonth} (${info.delivered.length} طلب واصل) ${tag}`,
      updatedAt: Date.now(), deleted: false
    });
    saveState(); renderWallet(); playSound('coin'); triggerHaptic(25); launchConfetti();
    showToast(`💰 تم ترحيل مستحقات ${s.name} إلى المحفظة!`);
  };

  if (activeItems(state.finances).some(f => (f.note || '').includes(tag))) {
    openConfirm('ترحيل مكرر', `تم ترحيل مستحقات ${s.name} لشهر ${targetMonth} سابقاً. هل تريد ترحيلها مرة أخرى؟`, doTransfer);
  } else doTransfer();
}

function updateBulkOrdersBar() {
  const bar = document.getElementById('bulkOrdersBar');
  const cnt = document.getElementById('bulkSelectedCount');
  if (!bar || !cnt) return;
  cnt.textContent = selectedOrderIds.size;
  bar.classList.toggle('hidden', selectedOrderIds.size === 0);
}

function applyBulkOrderStatus() {
  if (!selectedOrderIds.size) { showToast('حدد طلباً واحداً على الأقل أولاً'); return; }
  const targetStatus = document.getElementById('bulkStatusSelect')?.value;
  if (!targetStatus) { showToast('اختر الحالة المطلوبة أولاً'); return; }
  const shouldDeduct = targetStatus !== 'راجع' && targetStatus !== 'ملغي';
  const targets = activeItems(state.orders).filter(o => selectedOrderIds.has(o.id));
  if (!checkOrderStockChanges(targets.map(order => ({ order, deduct: shouldDeduct })))) return;
  let changed = 0;
  activeItems(state.orders).forEach(o => {
    if (!selectedOrderIds.has(o.id)) return;
    o.status = targetStatus;
    o.updatedAt = Date.now();
    syncOrderStockState(o, shouldDeduct);
    changed++;
  });
  selectedOrderIds.clear();
  const sa = document.getElementById('selectAllOrdersCb'); if (sa) sa.checked = false;
  updateBulkOrdersBar();
  if (!changed) { showToast('لا توجد طلبات مطابقة للتحديث'); return; }
  saveState(); renderOrders(); renderWallet(); renderLowStockAlert(); renderOrderProductSelect();
  if (typeof renderTodayCommandBar === 'function') renderTodayCommandBar();
  const prodModal = document.getElementById('productsModal');
  if (prodModal && !prodModal.classList.contains('hidden')) renderProductsModalList();
  if (targetStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
  showToast(`✅ تم تحديث حالة ${changed} طلب إلى «${targetStatus}»`);
}

function copyBulkDeliveryManifest() {
  const orders = activeItems(state.orders).filter(o => selectedOrderIds.has(o.id));
  if (!orders.length) { showToast('لا توجد طلبات محددة صالحة للنسخ'); return; }
  const grandTotal = orders.reduce((s, o) => s + Math.max(0, Number(o.total) || 0), 0);
  const lines = [
    `🚚 كشف طلبات التوصيل (${orders.length} طلب) — ${getLocalDateStr()}`,
    `━━━━━━━━━━━━━━━━━━`
  ];
  orders.forEach((o, i) => {
    const addr = [o.gov, o.area].filter(Boolean).join(' - ') || '—';
    const qty = getSafeOrderQty(o);
    const total = Math.max(0, Number(o.total) || 0);
    lines.push(
      `${i + 1}) ${o.customer || '—'}${o.trackingNo ? ` [${o.trackingNo}]` : ''}\n` +
      `📞 ${o.phone || '—'}${o.altPhone ? ' / ' + o.altPhone : ''}\n` +
      `📍 ${addr}\n` +
      `📦 ${o.item || '—'} (الكمية: ${qty}) | المطلوب: ${total.toLocaleString()} د.ع` +
      (o.notes ? `\n📝 ${o.notes}` : '')
    );
  });
  lines.push(`━━━━━━━━━━━━━━━━━━`, `💰 إجمالي المبالغ المطلوبة: ${grandTotal.toLocaleString()} د.ع`);
  copyText(lines.join('\n\n'), `📋 تم نسخ كشف التوصيل لـ ${orders.length} طلب!`);
}

function buildInvoiceSheetHtml(o, mode) {
  const qty = getSafeOrderQty(o);
  const price = Math.max(0, Number(o.price) || 0);
  const sub = price * qty;
  const discount = Math.max(0, Number(o.discount) || 0);
  const delivery = Math.max(0, Number(o.delivery) || 0);
  const hasValidTotal = o.total !== undefined && o.total !== null && o.total !== '' && Number.isFinite(Number(o.total)) && Number(o.total) >= 0;
  const total = hasValidTotal ? Number(o.total) : (Math.max(0, sub - discount) + delivery);
  const receiptNo = o.trackingNo || String(o.id || '').slice(-6).toUpperCase() || '—';
  const address = [o.gov, o.area].filter(Boolean).join(' — ') || '—';

  return `<div class="invoice-sheet ${mode === 'thermal' ? 'thermal' : ''}">
    <div class="invoice-head">
      <div>
        <strong style="font-size:15px">🏪 ${escapeHTML(getStoreName(o.storeId))}</strong>
        <div style="font-size:11px; color:#475569">فاتورة طلب مبيعات</div>
      </div>
      <div style="text-align:left; font-size:11.5px">
        <div><strong>رقم الوصل:</strong> <span dir="ltr">${escapeHTML(receiptNo)}</span></div>
        <div><strong>التاريخ:</strong> <span dir="ltr">${escapeHTML(o.date || '—')}</span></div>
      </div>
    </div>
    <div style="font-size:12.5px; line-height:1.7">
      <div><strong>الزبون:</strong> ${escapeHTML(o.customer || '—')}</div>
      <div><strong>الهاتف:</strong> <span dir="ltr">${escapeHTML(o.phone || '—')}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''}</span></div>
      <div><strong>العنوان:</strong> ${escapeHTML(address)}</div>
    </div>
    <table class="invoice-table">
      <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr></thead>
      <tbody><tr>
        <td>${escapeHTML(o.item || '—')}</td>
        <td>${qty}</td>
        <td>${price.toLocaleString()}</td>
        <td>${sub.toLocaleString()}</td>
      </tr></tbody>
    </table>
    <div class="invoice-totals">
      ${discount > 0 ? `<div class="flex-between"><span>الخصم:</span><strong>-${discount.toLocaleString()} د.ع</strong></div>` : ''}
      <div class="flex-between"><span>أجرة التوصيل:</span><strong>${delivery.toLocaleString()} د.ع</strong></div>
      <div class="flex-between" style="font-size:14.5px; border-top:1px solid #0f172a; padding-top:5px">
        <strong>المبلغ المطلوب عند الاستلام:</strong><strong>${total.toLocaleString()} د.ع</strong>
      </div>
    </div>
    ${o.notes ? `<div style="margin-top:8px; font-size:11.5px; color:#334155"><strong>ملاحظات:</strong> ${escapeHTML(o.notes)}</div>` : ''}
  </div>`;
}

function openInvoiceModal(orderIds) {
  const ids = Array.from(new Set((Array.isArray(orderIds) ? orderIds : [orderIds]).filter(Boolean)));
  if (!ids.length) return;
  const idSet = new Set(ids);
  const matched = activeItems(state.orders).some(o => idSet.has(o.id));
  if (!matched) { showToast('لا توجد طلبات صالحة لعرض الفاتورة'); return; }
  currentInvoiceOrderIds = ids;
  renderInvoiceModalBody();
  openModal('invoiceModal');
}

function renderInvoiceModalBody() {
  const mode = currentInvoiceMode === 'thermal' ? 'thermal' : 'a4';
  const byId = new Map(activeItems(state.orders).map(o => [o.id, o]));
  const orders = currentInvoiceOrderIds.map(id => byId.get(id)).filter(Boolean);

  const countLbl = document.getElementById('invoiceCountLabel');
  if (countLbl) countLbl.textContent = orders.length;
  document.getElementById('invModeA4Btn')?.classList.toggle('active', mode === 'a4');
  document.getElementById('invModeThermalBtn')?.classList.toggle('active', mode === 'thermal');

  const html = orders.length
    ? orders.map(o => buildInvoiceSheetHtml(o, mode)).join('')
    : `<div class="card-soft" style="text-align:center;color:var(--text-3);padding:18px">لا توجد طلبات متاحة لعرض الفاتورة.</div>`;

  const previewEl = document.getElementById('invoicePreviewBody');
  if (previewEl) previewEl.innerHTML = html;

  const printEl = document.getElementById('printInvoiceContainer');
  if (printEl) {
    printEl.dataset.mode = mode;
    printEl.innerHTML = orders.length ? html : '';
  }
}
