/* =========================================================
   14. RENDER FUNCTIONS: ORDERS, SMART PARSER & FRAUD DETECTOR (v4.4)
   ========================================================= */
function getActiveStores() { return activeItems(state.stores); }
function getStoreById(id) { return getActiveStores().find(s => s.id === id) || null; }
function getStoreName(id) { return id === 'all' ? 'عام' : (getStoreById(id)?.name || 'متجر'); }

function renderStoreSelects() {
  const stores = getActiveStores();
  const globalSel = document.getElementById('globalStoreSelect');
  globalSel.innerHTML = `<option value="all">🌐 كل المتاجر (${stores.length})</option>` +
    stores.map(s => `<option value="${escapeHTML(s.id)}">🏪 ${escapeHTML(s.name)}</option>`).join('');
  if (state.activeStoreId !== 'all' && !getStoreById(state.activeStoreId)) state.activeStoreId = 'all';
  globalSel.value = state.activeStoreId;

  const opts = stores.map(s => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)}</option>`).join('');
  ['leadStore', 'ordStore'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.innerHTML = opts; if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) el.value = state.activeStoreId; }
  });
  const expSt = document.getElementById('expStore');
  if (expSt) {
    expSt.innerHTML = `<option value="all">🌐 عام / كل المتاجر</option>` + opts;
    if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) expSt.value = state.activeStoreId;
  }
}

function applyAutoDeliveryFee() {
  const st = getStoreById(document.getElementById('ordStore').value);
  const gov = document.getElementById('ordGov').value;
  if (st) document.getElementById('ordDelivery').value = (gov === st.localGov) ? Number(st.localFee || 0) : Number(st.outsideFee || 0);
  calcOrderTotal();
}

function calcOrderTotal() {
  const price = Math.max(0, parseFloat(document.getElementById('ordPrice').value) || 0);
  const qty = Math.max(1, parseInt(document.getElementById('ordQty')?.value, 10) || 1);
  const discount = Math.max(0, parseFloat(document.getElementById('ordDiscount')?.value) || 0);
  const delivery = Math.max(0, parseFloat(document.getElementById('ordDelivery').value) || 0);
  document.getElementById('ordTotal').value = Math.max(0, (price * qty) - discount) + delivery;
}

function checkFraudAndDuplicate() {
  const wrap = document.getElementById('fraudAlertsWrap');
  const p1 = sanitizePhone(document.getElementById('ordPhone').value);
  const p2 = sanitizePhone(document.getElementById('ordAltPhone').value);
  const editId = document.getElementById('editOrdId').value;
  const phones = [p1, p2].filter(Boolean);
  if (!phones.length) { wrap.classList.add('hidden'); return; }

  const now = Date.now();
  let dupCount = 0, retCount = 0, delivCount = 0, delivSpent = 0;
  activeItems(state.orders).forEach(o => {
    if (editId && o.id === editId) return;
    const op1 = sanitizePhone(o.phone), op2 = sanitizePhone(o.altPhone);
    if (!phones.some(ph => ph && (ph === op1 || ph === op2))) return;
    if (o.status === 'راجع') retCount++;
    else if (o.status === 'تم التوصيل') { delivCount++; delivSpent += Number(o.total || 0); }
    const ordTime = o.createdAt || parseLocalDateMs(o.date);
    if (ordTime > 0 && (now - ordTime) <= 48 * 3600000) dupCount++;
  });

  const alerts = [];
  const metas = phones.map(ph => ({ ph, meta: getCustomerMeta(ph) })).filter(x => x.meta);
  const blacklisted = metas.find(x => x.meta.blacklisted);
  const manualVip = metas.find(x => x.meta.vip);
  if (blacklisted) {
    const rsn = blacklisted.meta.reason ? ` — السبب: <strong>${escapeHTML(blacklisted.meta.reason)}</strong>` : '';
    alerts.push(`<div class="alert-box alert-danger"><span>🚫</span><span><strong>زبون في القائمة السوداء!</strong> هذا الرقم محظور في دليل الزبائن${rsn}.</span></div>`);
  }
  if (retCount > 0) alerts.push(`<div class="alert-box alert-danger"><span>🚨</span><span>تحذير راجع سابق: هذا الرقم لديه <strong>${retCount}</strong> طلب بحالة "راجع" سابقاً! اطلب تأكيداً إضافياً.</span></div>`);
  if (dupCount > 0) alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>تنبيه طلب مكرر: يوجد <strong>${dupCount}</strong> طلب مسجل لنفس الرقم خلال آخر 48 ساعة.</span></div>`);
  if (!blacklisted && (manualVip || (delivCount >= 2 && retCount === 0))) {
    const extra = manualVip?.meta?.note ? ` (${escapeHTML(manualVip.meta.note)})` : '';
    alerts.push(`<div class="alert-box alert-success"><span>🌟</span><span><strong>زبون VIP مميز!</strong> لديه <strong>${delivCount}</strong> طلبات واصلة بقيمة ${delivSpent.toLocaleString()} د.ع${extra}.</span></div>`);
  }
  if (alerts.length) { wrap.innerHTML = alerts.join(''); wrap.classList.remove('hidden'); }
  else wrap.classList.add('hidden');
}

function parseSmartOrder() {
  const raw = document.getElementById('parserInput').value.trim();
  if (!raw) { showToast('ألصق رسالة الزبون أولاً'); return; }

  const normalized = toWesternDigits(raw);
  const phoneRegex = /(?:\+?964|00964|0)?\s*7\d[\s\-]?\d{3}[\s\-]?\d{4,5}|\b\d{10,12}\b/g;
  const rawMatches = normalized.match(phoneRegex) || [];
  const uniquePhones = [];
  rawMatches.forEach(m => { const c = m.replace(/[\s\-]/g, ''); if (!uniquePhones.includes(c)) uniquePhones.push(c); });

  let detectedGov = '', matchedAlias = '';
  for (const g of IRAQ_GOVS) {
    for (const alias of g.aliases) {
      if (normalized.includes(alias)) { detectedGov = g.name; matchedAlias = alias; break; }
    }
    if (detectedGov) break;
  }

  const lines = normalized.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let customer = '', address = '', product = '';

  if (lines.length === 1) {
    let single = lines[0];
    rawMatches.forEach(m => { single = single.replace(m, ' | '); });
    const parts = single.split(/\s*[\|،,]+\s*/).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      customer = parts[0];
      const rest = parts.slice(1).join(' ');
      address = rest;
    } else if (matchedAlias) {
      const idx = single.indexOf(matchedAlias);
      customer = single.slice(0, idx).replace(/[\/\-]+/g, ' ').trim();
      address = single.slice(idx).trim();
    } else {
      customer = single.replace(/[\/\-]+/g, ' ').trim();
    }
  } else {
    const cleanedLines = lines.map(line => {
      let s = line;
      rawMatches.forEach(m => { s = s.replace(m, ''); });
      return s.replace(/[\/\|،,]+/g, ' ').replace(/^(الاسم|الزبون|الهاتف|الرقم|العنوان|المحافظة|المنتج|الصنف)\s*[:：\-]?\s*/i, '').trim();
    }).filter(Boolean);

    customer = cleanedLines[0] || '';
    if (cleanedLines.length >= 2) {
      const addrIdx = cleanedLines.findIndex((l, i) => i > 0 && matchedAlias && l.includes(matchedAlias));
      if (addrIdx !== -1) {
        address = cleanedLines[addrIdx];
        product = cleanedLines.filter((_, i) => i !== 0 && i !== addrIdx).join(' - ');
      } else {
        address = cleanedLines[1];
        product = cleanedLines.slice(2).join(' - ');
      }
    }
  }

  if (customer) document.getElementById('ordCustomer').value = customer;
  if (uniquePhones[0]) document.getElementById('ordPhone').value = uniquePhones[0];
  document.getElementById('ordAltPhone').value = uniquePhones[1] || '';
  if (detectedGov) document.getElementById('ordGov').value = detectedGov;
  if (address) document.getElementById('ordArea').value = address;
  if (product) document.getElementById('ordItem').value = product;

  document.getElementById('ordProductId').value = '';
  const prodSelEl = document.getElementById('ordProductSelect');
  if (prodSelEl) prodSelEl.value = '';
  const catRes = detectCatalogAndNumbersFromText(normalized);
  applyAutoDeliveryFee(); checkFraudAndDuplicate();
  playSound('chime'); triggerHaptic(18);
  document.getElementById('parserFeedback').textContent = [
    customer ? 'الاسم ✓' : '',
    uniquePhones[0] ? 'الأساسي ✓' : '',
    uniquePhones[1] ? 'البديل ✓' : '',
    detectedGov ? `المحافظة (${detectedGov}) ✓` : '',
    catRes.matchedProd ? `المنتج (${catRes.matchedProd.name}) ✓` : '',
    catRes.detectedQty > 1 ? `الكمية (${catRes.detectedQty}) ✓` : '',
    catRes.detectedPrice && !catRes.matchedProd ? `السعر (${catRes.detectedPrice.toLocaleString()}) ✓` : ''
  ].filter(Boolean).join(' • ');
  showToast('⚡ تم الاستخراج الذكي وتحديد التوصيل!');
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
  mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('');
  if (activeOrdMonth !== 'all' && !months.includes(activeOrdMonth)) activeOrdMonth = 'all';
  mSel.value = activeOrdMonth;

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = scoped.reduce((s, o) => s + Number(o.total || 0), 0);
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = delivered.reduce((s, o) => s + Number(o.total || 0), 0);
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  animateOdometer('kpiOrdTotal', total, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdSales', totalSales, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdDelivered', deliveredRev, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdReturn', retPct, v => Math.round(v) + '%');
  document.getElementById('kpiOrdReturn').style.color = retPct >= 20 ? 'var(--danger)' : 'var(--text)';

  document.getElementById('ordFilterStrip').innerHTML = ['الكل', ...ORDER_STATUSES].map(st =>
    `<button type="button" class="chip ${activeOrdFilter === st ? 'active' : ''}" data-action="filter-ord" data-status="${escapeHTML(st)}">${escapeHTML(st)}</button>`
  ).join('');

  const q = (document.getElementById('ordSearch').value || '').trim().toLowerCase();
  const filtered = scoped.filter(o =>
    (activeOrdFilter === 'الكل' || o.status === activeOrdFilter) &&
    (!q || (o.customer || '').toLowerCase().includes(q) || (o.phone || '').includes(q) || (o.altPhone || '').includes(q) || (o.item || '').toLowerCase().includes(q) || (o.gov || '').includes(q) || (o.trackingNo || '').toLowerCase().includes(q))
  );

  document.getElementById('ordFilteredCount').textContent = filtered.length;
  const visible = filtered.slice(0, ordersPageLimit);
  const remaining = filtered.length - visible.length;
  const lmWrap = document.getElementById('loadMoreWrap');
  if (remaining > 0) { lmWrap.classList.remove('hidden'); document.getElementById('loadMoreBtn').textContent = `عرض المزيد (${remaining} متبقي)`; }
  else lmWrap.classList.add('hidden');

  document.getElementById('ordersList').innerHTML = visible.length ? visible.map(o => {
    const vis = getStatusVisuals(o.status);
    const wa = buildWhatsAppUrl(o.phone, `مرحباً أستاذ ${o.customer}، تم تثبيت طلبك (${o.item}) بإجمالي ${Number(o.total).toLocaleString()} مع التوصيل إلى ${o.gov} - ${o.area}. شكراً لتعاملك معنا!`);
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
            <strong style="color:var(--cyan); font-size:14.5px">${Number(o.total).toLocaleString()}</strong>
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
  }).join('') : buildOrdersEmptyState(total, q);

  const sa = document.getElementById('selectAllOrdersCb');
  if (sa) sa.checked = visible.length > 0 && visible.every(o => selectedOrderIds.has(o.id));
  selectedOrderIds.forEach(sid => { if (!activeItems(state.orders).some(o => o.id === sid)) selectedOrderIds.delete(sid); });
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
  const rows = [headers.map(safeCell).join(','), ...list.map(o => [o.date, o.trackingNo||'', getStoreName(o.storeId), o.customer, o.phone, o.altPhone||'', o.gov, o.area, o.item, o.price, o.qty||1, o.discount||0, o.delivery, o.total, o.status, o.notes||''].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `orders_v4_4_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('تم تصدير ملف CSV الآمن!');
}
