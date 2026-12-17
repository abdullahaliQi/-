/* =========================================================
   16B. v4.2 BATCH 1: CATALOG/STOCK, COMMISSIONS, BULK & INVOICES
   ========================================================= */
let selectedOrderIds = new Set();
let activeCommMonth = getLocalMonthStr();
let currentInvoiceOrderIds = [];
let currentInvoiceMode = 'a4';

function getActiveProducts(storeId = 'all') {
  return activeItems(state.products || []).filter(p => storeId === 'all' || p.storeId === storeId);
}
function getProductById(id) {
  return (state.products || []).find(p => p.id === id && !p.deleted) || null;
}

function syncOrderStockState(order, shouldBeDeducted) {
  if (!order.productId) return;
  const prod = getProductById(order.productId);
  if (!prod) return;
  const qty = Math.max(1, Number(order.qty || 1));
  if (shouldBeDeducted && !order.stockDeducted) {
    prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
    prod.updatedAt = Date.now();
    order.stockDeducted = true;
  } else if (!shouldBeDeducted && order.stockDeducted) {
    prod.stock = Number(prod.stock || 0) + qty;
    prod.updatedAt = Date.now();
    order.stockDeducted = false;
  }
}

function renderLowStockAlert() {
  const prods = getActiveProducts(state.activeStoreId);
  const low = prods.filter(p => Number(p.stock) <= Number(p.minStock ?? 3));
  const badge = document.getElementById('lowStockTopBadge');
  const box = document.getElementById('lowStockAlert');
  if (badge) {
    badge.textContent = low.length;
    badge.classList.toggle('hidden', low.length === 0);
  }
  if (box) {
    if (low.length) {
      document.getElementById('lowStockAlertMsg').textContent =
        `تنبيه مخزون منخفض (${low.length} منتج): ` +
        low.slice(0, 3).map(p => `${p.name} (متبقي ${p.stock})`).join(' • ');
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
  const current = document.getElementById('ordProductId')?.value || '';
  sel.innerHTML = `<option value="">— إدخال منتج يدوي —</option>` + prods.map(p =>
    `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)} — ${Number(p.price).toLocaleString()} د.ع (المتوفر: ${p.stock})</option>`
  ).join('');
  sel.value = prods.some(p => p.id === current) ? current : '';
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
  }
  const fSel = document.getElementById('prodFilterStore');
  const prevF = fSel?.value || 'all';
  if (fSel) {
    fSel.innerHTML = `<option value="all">كل المتاجر</option>` + stOpts;
    fSel.value = (prevF !== 'all' && !getStoreById(prevF)) ? 'all' : prevF;
  }
  const list = getActiveProducts(fSel ? fSel.value : 'all');
  document.getElementById('productsCountText').textContent = list.length;
  document.getElementById('productsModalList').innerHTML = list.length ? list.map(p => {
    const isLow = Number(p.stock) <= Number(p.minStock ?? 3);
    const margin = Number(p.cost) > 0 ? (Number(p.price) - Number(p.cost)) : null;
    return `<div class="card-soft flex-between">
      <div>
        <div class="flex-row" style="gap:6px">
          <strong style="font-size:13.5px">${escapeHTML(p.name)}</strong>
          <span class="pill ${isLow ? 'pill-danger' : 'pill-success'}">المخزون: ${p.stock}</span>
          <span class="pill pill-neutral">${escapeHTML(getStoreName(p.storeId))}</span>
        </div>
        <div style="font-size:11.5px; color:var(--text-3); margin-top:3px">
          السعر: <strong style="color:var(--cyan)">${Number(p.price).toLocaleString()} د.ع</strong>
          ${margin !== null ? ` • صافي الربح: ${margin.toLocaleString()} د.ع` : ''}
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
  document.getElementById('productForm').reset();
  document.getElementById('editProdId').value = '';
  document.getElementById('prodStock').value = 10;
  document.getElementById('prodMinStock').value = 3;
  document.getElementById('saveProdBtn').textContent = '+ إضافة منتج للكتالوج';
  document.getElementById('cancelProdEditBtn').classList.add('hidden');
}

function detectCatalogAndNumbersFromText(normalizedText) {
  let detectedQty = 1, detectedPrice = null, matchedProd = null;

  const arStart = '(?:^|[\\s،,()\\-/])';
  const arEnd = '(?=$|[\\s،,()\\-/])';
  if (/قطعتين|حبتين|عدد\s*2|زوجين|x\s*2/i.test(normalizedText) || new RegExp(`${arStart}2\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i').test(normalizedText)) detectedQty = 2;
  else if (/ثلاث\s*(?:قطع|حبات)|عدد\s*3|x\s*3/i.test(normalizedText) || new RegExp(`${arStart}3\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i').test(normalizedText)) detectedQty = 3;
  else {
    const qm = normalizedText.match(new RegExp(`(?:عدد|كمية|x)\\s*(\\d{1,2})${arEnd}|${arStart}(\\d{1,2})\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i'));
    if (qm) detectedQty = Math.max(1, parseInt(qm[1] || qm[2], 10) || 1);
  }

  const pmThousand = normalizedText.match(new RegExp(`${arStart}(\\d{1,3}(?:\\.\\d+)?)\\s*(?:ألف|الف|الاف|آلاف)${arEnd}`));
  if (pmThousand) detectedPrice = Math.round(parseFloat(pmThousand[1]) * 1000);

  const storeId = document.getElementById('ordStore').value;
  const storeProds = getActiveProducts(storeId);
  const lower = normalizedText.toLowerCase();
  // Prioritize exact product name match before variants
  matchedProd = storeProds.find(p => {
    const nm = (p.name || '').trim().toLowerCase();
    return nm.length >= 2 && lower.includes(nm);
  }) || storeProds.find(p => {
    const vars = (p.variants || '').split(/[،,|]+/).map(t => t.trim().toLowerCase()).filter(t => t.length >= 3);
    return vars.some(tk => lower.includes(tk));
  }) || null;

  document.getElementById('ordQty').value = detectedQty;
  if (matchedProd) {
    document.getElementById('ordProductId').value = matchedProd.id;
    document.getElementById('ordProductSelect').value = matchedProd.id;
    document.getElementById('ordItem').value = matchedProd.name;
    document.getElementById('ordPrice').value = matchedProd.price;
  } else if (detectedPrice) {
    document.getElementById('ordPrice').value = detectedPrice;
  }
  calcOrderTotal();
  return { matchedProd, detectedQty, detectedPrice };
}

function renderCommissions() {
  const mSel = document.getElementById('commMonthFilter');
  const grid = document.getElementById('commissionsGrid');
  if (!mSel || !grid) return;

  const curMonth = getLocalMonthStr();
  const months = Array.from(new Set([curMonth, ...activeItems(state.orders).map(o => (o.date || '').slice(0, 7)).filter(Boolean)])).sort().reverse();
  mSel.innerHTML = months.map(m => `<option value="${m}">${m}</option>`).join('');
  if (!months.includes(activeCommMonth)) activeCommMonth = curMonth;
  mSel.value = activeCommMonth;

  const rate = state.exchangeRate || 1500;
  const stores = getActiveStores();
  const activeFin = activeItems(state.finances);

  grid.innerHTML = stores.map(s => {
    const delivered = activeItems(state.orders).filter(o =>
      o.storeId === s.id && o.status === 'تم التوصيل' && (o.date || '').startsWith(activeCommMonth)
    );
    const productSalesIqd = delivered.reduce((sum, o) => {
      const sub = Math.max(0, (Number(o.price || 0) * Number(o.qty || 1)) - Number(o.discount || 0));
      return sum + sub;
    }, 0);

    const perOrderIqd = delivered.length * Number(s.commPerOrder || 0);
    const pctIqd = Math.round(productSalesIqd * (Number(s.commPct || 0) / 100));
    const commIqd = perOrderIqd + pctIqd;

    const salaryOrig = Number(s.monthlySalary || 0);
    const salaryIqd = (s.salaryCurrency === 'USD') ? (salaryOrig * rate) : salaryOrig;
    const totalIqd = salaryIqd + commIqd;
    const totalUsd = totalIqd / rate;

    const alreadyTransferred = activeFin.some(f => (f.note || '').includes(`[COMM:${s.id}:${activeCommMonth}]`));

    return `<div class="card-soft stack-sm" style="border-right:4px solid var(--cyan)">
      <div class="flex-between">
        <strong style="font-size:13.5px">🏪 ${escapeHTML(s.name)}</strong>
        <span class="pill pill-success">${delivered.length} طلب واصل</span>
      </div>
      <div style="font-size:12px; color:var(--text-2)" class="stack-sm">
        <div>الراتب الثابت: <strong>${salaryOrig ? (s.salaryCurrency === 'USD' ? '$' + salaryOrig : salaryOrig.toLocaleString() + ' د.ع') : 'غير محدد'}</strong></div>
        <div>عمولة الطلبات (${Number(s.commPerOrder||0).toLocaleString()} × ${delivered.length}): <strong>${perOrderIqd.toLocaleString()} د.ع</strong></div>
        ${Number(s.commPct) > 0 ? `<div>نسبة المبيعات (${s.commPct}% من ${productSalesIqd.toLocaleString()}): <strong>${pctIqd.toLocaleString()} د.ع</strong></div>` : ''}
      </div>
      <div class="flex-between" style="border-top:1px solid var(--border); padding-top:8px">
        <div>
          <div style="font-size:11px; color:var(--text-3)">إجمالي المستحقات (${activeCommMonth})</div>
          <strong style="font-size:15px; color:var(--success)">${Math.round(totalIqd).toLocaleString()} د.ع (≈ $${totalUsd.toFixed(1)})</strong>
        </div>
        <button type="button" class="btn btn-sm ${alreadyTransferred ? 'btn-soft' : 'btn-success'}" data-action="transfer-commission" data-id="${escapeHTML(s.id)}" ${totalIqd <= 0 ? 'disabled' : ''}>
          ${alreadyTransferred ? '✓ تم الترحيل' : 'ترحيل للمحفظة 💸'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function transferCommissionToWallet(storeId) {
  const s = getStoreById(storeId);
  if (!s) return;
  const rate = state.exchangeRate || 1500;
  const delivered = activeItems(state.orders).filter(o =>
    o.storeId === s.id && o.status === 'تم التوصيل' && (o.date || '').startsWith(activeCommMonth)
  );
  const productSalesIqd = delivered.reduce((sum, o) => sum + Math.max(0, (Number(o.price||0) * Number(o.qty||1)) - Number(o.discount||0)), 0);
  const commIqd = (delivered.length * Number(s.commPerOrder || 0)) + Math.round(productSalesIqd * (Number(s.commPct || 0) / 100));
  const salaryOrig = Number(s.monthlySalary || 0);
  const salaryIqd = (s.salaryCurrency === 'USD') ? (salaryOrig * rate) : salaryOrig;
  const totalIqd = Math.round(salaryIqd + commIqd);
  if (totalIqd <= 0) { showToast('لا توجد مستحقات محسوبة للترحيل'); return; }

  const tag = `[COMM:${s.id}:${activeCommMonth}]`;
  const doTransfer = () => {
    const useUsd = (s.salaryCurrency === 'USD' && commIqd === 0);
    state.finances.unshift({
      id: 'inc_' + Date.now(),
      amount: useUsd ? salaryOrig : totalIqd,
      currency: useUsd ? 'USD' : 'IQD',
      category: salaryOrig > 0 && commIqd > 0 ? 'راتب وعمولة' : (commIqd > 0 ? 'عمولة' : 'راتب ثابت'),
      source: s.name,
      date: getLocalDateStr(),
      note: `مستحقات ${activeCommMonth} (${delivered.length} طلب واصل) ${tag}`,
      updatedAt: Date.now(), deleted: false
    });
    saveState(); renderWallet(); playSound('coin'); triggerHaptic(25); launchConfetti();
    showToast(`💰 تم ترحيل مستحقات ${s.name} إلى المحفظة!`);
  };

  if (activeItems(state.finances).some(f => (f.note || '').includes(tag))) {
    openConfirm('ترحيل مكرر', `تم ترحيل مستحقات ${s.name} لشهر ${activeCommMonth} سابقاً. هل تريد ترحيلها مرة أخرى؟`, doTransfer);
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
  const targetStatus = document.getElementById('bulkStatusSelect').value;
  let changed = 0;
  activeItems(state.orders).forEach(o => {
    if (!selectedOrderIds.has(o.id)) return;
    o.status = targetStatus;
    o.updatedAt = Date.now();
    syncOrderStockState(o, targetStatus !== 'راجع');
    changed++;
  });
  selectedOrderIds.clear();
  const sa = document.getElementById('selectAllOrdersCb'); if (sa) sa.checked = false;
  if (!changed) { updateBulkOrdersBar(); showToast('لا توجد طلبات مطابقة للتحديث'); return; }
  saveState(); renderOrders(); renderWallet(); renderLowStockAlert();
  if (targetStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
  showToast(`✅ تم تحديث حالة ${changed} طلب إلى «${targetStatus}»`);
}

function copyBulkDeliveryManifest() {
  const orders = activeItems(state.orders).filter(o => selectedOrderIds.has(o.id));
  if (!orders.length) return;
  const grandTotal = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const lines = [
    `🚚 كشف طلبات التوصيل (${orders.length} طلب) — ${getLocalDateStr()}`,
    `━━━━━━━━━━━━━━━━━━`
  ];
  orders.forEach((o, i) => {
    lines.push(
      `${i + 1}) ${o.customer}${o.trackingNo ? ` [${o.trackingNo}]` : ''}\n` +
      `📞 ${o.phone}${o.altPhone ? ' / ' + o.altPhone : ''}\n` +
      `📍 ${o.gov} - ${o.area}\n` +
      `📦 ${o.item} (الكمية: ${o.qty || 1}) | المطلوب: ${Number(o.total).toLocaleString()} د.ع` +
      (o.notes ? `\n📝 ${o.notes}` : '')
    );
  });
  lines.push(`━━━━━━━━━━━━━━━━━━`, `💰 إجمالي المبالغ المطلوبة: ${grandTotal.toLocaleString()} د.ع`);
  copyText(lines.join('\n\n'), `📋 تم نسخ كشف التوصيل لـ ${orders.length} طلب!`);
}

function buildInvoiceSheetHtml(o, mode) {
  const sub = Number(o.price || 0) * Number(o.qty || 1);
  return `<div class="invoice-sheet ${mode === 'thermal' ? 'thermal' : ''}">
    <div class="invoice-head">
      <div>
        <strong style="font-size:15px">🏪 ${escapeHTML(getStoreName(o.storeId))}</strong>
        <div style="font-size:11px; color:#475569">فاتورة طلب مبيعات</div>
      </div>
      <div style="text-align:left; font-size:11.5px">
        <div><strong>رقم الوصل:</strong> ${escapeHTML(o.trackingNo || o.id.slice(-6).toUpperCase())}</div>
        <div><strong>التاريخ:</strong> ${escapeHTML(o.date)}</div>
      </div>
    </div>
    <div style="font-size:12.5px; line-height:1.7">
      <div><strong>الزبون:</strong> ${escapeHTML(o.customer)}</div>
      <div><strong>الهاتف:</strong> ${escapeHTML(o.phone)}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''}</div>
      <div><strong>العنوان:</strong> ${escapeHTML(o.gov)} — ${escapeHTML(o.area)}</div>
    </div>
    <table class="invoice-table">
      <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr></thead>
      <tbody><tr>
        <td>${escapeHTML(o.item)}</td>
        <td>${Number(o.qty || 1)}</td>
        <td>${Number(o.price || 0).toLocaleString()}</td>
        <td>${sub.toLocaleString()}</td>
      </tr></tbody>
    </table>
    <div class="invoice-totals">
      ${Number(o.discount) > 0 ? `<div class="flex-between"><span>الخصم:</span><strong>-${Number(o.discount).toLocaleString()} د.ع</strong></div>` : ''}
      <div class="flex-between"><span>أجرة التوصيل:</span><strong>${Number(o.delivery || 0).toLocaleString()} د.ع</strong></div>
      <div class="flex-between" style="font-size:14.5px; border-top:1px solid #0f172a; padding-top:5px">
        <strong>المبلغ المطلوب عند الاستلام:</strong><strong>${Number(o.total || 0).toLocaleString()} د.ع</strong>
      </div>
    </div>
    ${o.notes ? `<div style="margin-top:8px; font-size:11.5px; color:#334155"><strong>ملاحظات:</strong> ${escapeHTML(o.notes)}</div>` : ''}
  </div>`;
}

function openInvoiceModal(orderIds) {
  currentInvoiceOrderIds = orderIds.filter(Boolean);
  if (!currentInvoiceOrderIds.length) return;
  renderInvoiceModalBody();
  openModal('invoiceModal');
}

function renderInvoiceModalBody() {
  const orders = activeItems(state.orders).filter(o => currentInvoiceOrderIds.includes(o.id));
  document.getElementById('invoiceCountLabel').textContent = orders.length;
  document.getElementById('invModeA4Btn').classList.toggle('active', currentInvoiceMode === 'a4');
  document.getElementById('invModeThermalBtn').classList.toggle('active', currentInvoiceMode === 'thermal');
  const html = orders.map(o => buildInvoiceSheetHtml(o, currentInvoiceMode)).join('');
  document.getElementById('invoicePreviewBody').innerHTML = html;
  document.getElementById('printInvoiceContainer').innerHTML = html;
}

