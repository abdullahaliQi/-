/* =========================================================
   19. BATCH 2 (v4.2): DAILY COMMAND BAR, CUSTOMER CRM,
       EXPENSES, COGS NET PROFIT & KEYBOARD SHORTCUTS
   ========================================================= */
let activeCrmFilter = 'all';
let activeProfitMonth = getLocalMonthStr();

function getProfitSafeRate() {
  const r = Number(state.exchangeRate);
  return (Number.isFinite(r) && r > 0) ? r : 1500;
}

function extractProfitMonth(dateStr) {
  const s = String(dateStr || '').trim().replace(/\//g, '-');
  const m = s.match(/^(\d{4})-(\d{1,2})/);
  if (!m) return '';
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return '';
  return `${m[1]}-${String(mo).padStart(2, '0')}`;
}

function getCustomerMeta(phone) {
  const ph = sanitizePhone(phone);
  if (!ph || !state.customerMeta) return null;
  return state.customerMeta[ph] || null;
}

function setCustomerMeta(phone, metaObj) {
  const ph = sanitizePhone(phone);
  if (!ph) return;
  if (!state.customerMeta || typeof state.customerMeta !== 'object') state.customerMeta = {};
  state.customerMeta[ph] = {
    blacklisted: !!metaObj.blacklisted,
    vip: !!metaObj.vip,
    reason: (metaObj.reason || '').trim(),
    note: (metaObj.note || '').trim(),
    updatedAt: Date.now()
  };
  saveState();
}

function buildCustomerProfiles() {
  const map = new Map();
  const orders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  orders.forEach(o => {
    const ph = sanitizePhone(o.phone);
    if (!ph) return;
    if (!map.has(ph)) {
      map.set(ph, {
        phone: ph, rawPhone: o.phone || ph, name: o.customer || 'بدون اسم',
        gov: o.gov || '', area: o.area || '',
        totalOrders: 0, deliveredOrders: 0, returnedOrders: 0,
        totalSpent: 0, deliveredSpent: 0, lastDate: o.date || '', lastTs: o.createdAt || 0
      });
    }
    const c = map.get(ph);
    c.totalOrders++;
    c.totalSpent += Number(o.total || 0);
    if (o.status === 'تم التوصيل') { c.deliveredOrders++; c.deliveredSpent += Number(o.total || 0); }
    if (o.status === 'راجع') c.returnedOrders++;
    const ts = o.createdAt || (o.date ? new Date(o.date).getTime() : 0);
    if (ts >= c.lastTs) {
      c.lastTs = ts; c.lastDate = o.date || c.lastDate;
      if (o.customer) c.name = o.customer;
      if (o.gov) c.gov = o.gov;
      if (o.area) c.area = o.area;
    }
  });

  // Include manually black-listed or VIP numbers even if they have 0 orders in active store
  Object.keys(state.customerMeta || {}).forEach(ph => {
    const meta = state.customerMeta[ph];
    if (!meta || (!meta.blacklisted && !meta.vip && !meta.reason && !meta.note)) return;
    if (!map.has(ph)) {
      map.set(ph, {
        phone: ph, rawPhone: ph, name: 'زبون مسجل بالرقم',
        gov: '—', area: '',
        totalOrders: 0, deliveredOrders: 0, returnedOrders: 0,
        totalSpent: 0, deliveredSpent: 0, lastDate: '—', lastTs: meta.updatedAt || 0
      });
    }
  });

  const list = Array.from(map.values()).map(c => {
    const meta = getCustomerMeta(c.phone) || {};
    const autoVip = c.deliveredOrders >= 2 && c.returnedOrders === 0;
    const isBlacklisted = !!meta.blacklisted;
    const isVip = !isBlacklisted && (!!meta.vip || autoVip);
    return { ...c, meta, autoVip, isVip, isBlacklisted };
  });

  list.sort((a, b) => (b.isBlacklisted - a.isBlacklisted) || (b.isVip - a.isVip) || (b.deliveredSpent - a.deliveredSpent) || (b.totalOrders - a.totalOrders));
  return list;
}

function renderBlacklistBadge() {
  const badge = document.getElementById('blacklistTopBadge');
  if (!badge) return;
  const count = Object.values(state.customerMeta || {}).filter(m => m && m.blacklisted).length;
  if (count > 0) { badge.textContent = count; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');
}

function openCrmMetaEditor(phone, name) {
  const form = document.getElementById('crmMetaForm');
  if (!form) return;
  const meta = getCustomerMeta(phone) || {};
  document.getElementById('crmMetaPhone').value = phone;
  document.getElementById('crmMetaTitle').textContent = `${name} (${phone})`;
  document.getElementById('crmMetaVipCheck').checked = !!meta.vip;
  document.getElementById('crmMetaBlackCheck').checked = !!meta.blacklisted;
  document.getElementById('crmMetaReason').value = meta.reason || '';
  document.getElementById('crmMetaNote').value = meta.note || '';
  form.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeCrmMetaEditor() {
  document.getElementById('crmMetaForm')?.classList.add('hidden');
}

function renderCustomersModal() {
  const profiles = buildCustomerProfiles();
  const vipCount = profiles.filter(c => c.isVip).length;
  const blackCount = profiles.filter(c => c.isBlacklisted).length;
  const riskCount = profiles.filter(c => c.returnedOrders > 0).length;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('crmTotalCount', profiles.length);
  setTxt('crmVipCount', vipCount);
  setTxt('crmBlacklistedCount', blackCount);
  setTxt('crmReturnRiskCount', riskCount);

  const filters = [
    { id: 'all', label: `الكل (${profiles.length})` },
    { id: 'vip', label: `🌟 VIP (${vipCount})` },
    { id: 'blacklisted', label: `🚫 القائمة السوداء (${blackCount})` },
    { id: 'risk', label: `⚠️ لديهم راجع (${riskCount})` }
  ];
  const strip = document.getElementById('crmFilterStrip');
  if (strip) {
    strip.innerHTML = filters.map(f =>
      `<button type="button" class="chip ${activeCrmFilter === f.id ? 'active' : ''}" data-action="filter-crm" data-filter="${f.id}">${f.label}</button>`
    ).join('');
  }

  const q = (document.getElementById('crmSearch')?.value || '').trim().toLowerCase();
  const filtered = profiles.filter(c => {
    if (activeCrmFilter === 'vip' && !c.isVip) return false;
    if (activeCrmFilter === 'blacklisted' && !c.isBlacklisted) return false;
    if (activeCrmFilter === 'risk' && c.returnedOrders === 0) return false;
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.gov.toLowerCase().includes(q) || (c.meta.reason || '').toLowerCase().includes(q);
  });

  const listEl = document.getElementById('customersModalList');
  if (!listEl) return;
  listEl.innerHTML = filtered.length ? filtered.map(c => {
    const cls = c.isBlacklisted ? 'is-blacklisted' : (c.isVip ? 'is-vip' : (c.returnedOrders > 0 ? 'is-risk' : ''));
    const waUrl = buildWhatsAppUrl(c.rawPhone, `مرحباً أستاذ ${c.name}، نتواصل معك من المتجر بخصوص طلباتك لدينا 🌹`);
    return `<div class="crm-card ${cls}">
      <div class="flex-between">
        <div>
          <strong style="font-size:13.5px">${escapeHTML(c.name)}</strong>
          <span style="font-size:12px; color:var(--text-3); margin-right:6px" dir="ltr">${escapeHTML(c.rawPhone)}</span>
          ${c.isBlacklisted ? `<span class="pill pill-danger" style="margin-right:4px">🚫 قائمة سوداء</span>` : ''}
          ${c.isVip ? `<span class="pill pill-success" style="margin-right:4px">🌟 VIP${c.autoVip && !c.meta.vip ? ' تلقائي' : ''}</span>` : ''}
          ${c.returnedOrders > 0 ? `<span class="pill pill-warning" style="margin-right:4px">⚠️ ${c.returnedOrders} راجع</span>` : ''}
        </div>
        <span style="font-size:11px; color:var(--text-3)">آخر طلب: ${escapeHTML(c.lastDate || '—')}</span>
      </div>
      <div class="crm-stats-row">
        <span class="crm-stat-chip">📍 ${escapeHTML(c.gov || '—')}${c.area ? ' - ' + escapeHTML(c.area) : ''}</span>
        <span class="crm-stat-chip">📦 ${c.totalOrders} طلب</span>
        <span class="crm-stat-chip" style="color:var(--success)">✅ واصل: ${c.deliveredOrders} (${c.deliveredSpent.toLocaleString()} د.ع)</span>
        <span class="crm-stat-chip">💰 إجمالي: ${c.totalSpent.toLocaleString()} د.ع</span>
      </div>
      ${(c.meta.reason || c.meta.note) ? `<div style="font-size:11.5px; color:var(--text-2)">📝 ${escapeHTML([c.meta.reason, c.meta.note].filter(Boolean).join(' • '))}</div>` : ''}
      <div class="flex-row" style="justify-content:flex-end">
        <button type="button" class="btn btn-sm btn-soft" data-action="crm-view-orders" data-phone="${escapeHTML(c.phone)}">📋 عرض طلباته</button>
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">💬 واتساب</a>
        <button type="button" class="btn btn-sm ${c.isVip ? 'btn-soft' : 'btn-primary-soft'}" data-action="quick-toggle-vip" data-phone="${escapeHTML(c.phone)}">${c.meta.vip ? 'إلغاء VIP' : '🌟 VIP'}</button>
        <button type="button" class="btn btn-sm ${c.isBlacklisted ? 'btn-soft' : 'btn-danger-soft'}" data-action="quick-toggle-blacklist" data-phone="${escapeHTML(c.phone)}">${c.isBlacklisted ? '✅ رفع الحظر' : '🚫 حظر'}</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-crm-meta" data-phone="${escapeHTML(c.phone)}" data-name="${escapeHTML(c.name)}">✏️ تفاصيل</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لا يوجد زبائن مطابقون للبحث أو الفلتر الحالي.</div>`;
}

function exportCustomersCSV() {
  const list = buildCustomerProfiles();
  if (!list.length) { showToast('لا يوجد زبائن لتصديرهم'); return; }
  const headers = ['الاسم', 'رقم الهاتف', 'المحافظة', 'العنوان', 'إجمالي الطلبات', 'الواصلة', 'الراجعة', 'قيمة الواصل (د.ع)', 'التصنيف', 'السبب / الملاحظة', 'آخر طلب'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(c => [
    c.name, c.rawPhone, c.gov, c.area, c.totalOrders, c.deliveredOrders, c.returnedOrders, c.deliveredSpent,
    c.isBlacklisted ? 'قائمة سوداء' : (c.isVip ? 'VIP' : 'عادي'),
    [c.meta.reason, c.meta.note].filter(Boolean).join(' - '), c.lastDate
  ].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `customers_crm_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('📥 تم تصدير دليل الزبائن (CSV)');
}

function exportProductsCSV() {
  const filterVal = document.getElementById('prodFilterStore')?.value || 'all';
  const list = getActiveProducts(filterVal);
  if (!list.length) { showToast('لا توجد منتجات لتصديرها'); return; }
  const headers = ['المتجر', 'اسم المنتج', 'سعر البيع', 'التكلفة (الجملة)', 'الربح للقطعة', 'المخزون', 'حد التنبيه', 'الألوان / القياسات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(p => {
    const price = Math.max(0, Number(p.price) || 0);
    const cost = Math.max(0, Number(p.cost) || 0);
    const stock = Math.max(0, Number(p.stock) || 0);
    const minRaw = p.minStock;
    const minStock = (minRaw === '' || minRaw === null || minRaw === undefined || !Number.isFinite(Number(minRaw)))
      ? 3 : Math.max(0, Number(minRaw));
    return [
      getStoreName(p.storeId), p.name, price, cost,
      cost > 0 ? (price - cost) : '', stock, minStock, p.variants || ''
    ].map(safeCell).join(',');
  })];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `products_catalog_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('📥 تم تصدير كتالوج المنتجات (CSV)');
}

/* ---------- Daily Command Bar ---------- */
function renderTodayCommandBar() {
  const today = getLocalDateStr();
  const dateLbl = document.getElementById('todayDateLabel');
  if (!dateLbl) return;
  dateLbl.textContent = today;

  const storeOrders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  const todayOrders = storeOrders.filter(o => (o.date || '') === today);
  const todaySales = todayOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const pendingCount = storeOrders.filter(o => o.status === 'بانتظار التأكيد').length;

  const now = Date.now();
  const dueLeads = activeItems(state.followUps).filter(l =>
    (state.activeStoreId === 'all' || l.storeId === state.activeStoreId) && (now - (l.createdAt || now)) >= 24 * 3600000
  ).length;

  const goal = Math.max(1, Number(state.dailyOrderGoal) || 10);
  const pct = Math.min(100, Math.round((todayOrders.length / goal) * 100));

  document.getElementById('todayOrdersCount').textContent = todayOrders.length;
  const gInp = document.getElementById('todayGoalInput');
  if (gInp && document.activeElement !== gInp) gInp.value = goal;
  document.getElementById('todayGoalPct').textContent = pct + '%';
  document.getElementById('todayGoalFill').style.width = pct + '%';
  document.getElementById('todaySalesVal').textContent = todaySales.toLocaleString();
  document.getElementById('todayPendingCount').textContent = pendingCount;
  document.getElementById('todayDueLeadsCount').textContent = dueLeads;
}

/* ---------- Expenses & True Net Profit (COGS) ---------- */
function resetExpenseForm() {
  const f = document.getElementById('expenseForm');
  if (!f) return;
  f.reset();
  const editEl = document.getElementById('editExpId'); if (editEl) editEl.value = '';
  const dateEl = document.getElementById('expDate'); if (dateEl) dateEl.value = getLocalDateStr();
  const btnEl = document.getElementById('saveExpBtn'); if (btnEl) btnEl.textContent = '+ تسجيل مصروف';
  document.getElementById('cancelExpEditBtn')?.classList.add('hidden');
  const expSt = document.getElementById('expStore');
  if (expSt) {
    expSt.value = (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) ? state.activeStoreId : 'all';
  }
}

function renderProfitabilityAndExpenses() {
  const mSel = document.getElementById('profitMonthFilter');
  if (!mSel) return;

  const curMonth = getLocalMonthStr();
  const activeOrders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  const activeExpenses = activeItems(state.expenses || []).filter(e =>
    state.activeStoreId === 'all' || !e.storeId || e.storeId === 'all' || e.storeId === state.activeStoreId
  );

  const monthSet = new Set([curMonth]);
  activeOrders.forEach(o => { const m = extractProfitMonth(o.date); if (m) monthSet.add(m); });
  activeExpenses.forEach(e => { const m = extractProfitMonth(e.date); if (m) monthSet.add(m); });
  const months = Array.from(monthSet).sort().reverse();
  mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('');
  if (activeProfitMonth !== 'all' && !months.includes(activeProfitMonth)) activeProfitMonth = curMonth;
  mSel.value = activeProfitMonth;

  const matchMonth = d => activeProfitMonth === 'all' || extractProfitMonth(d) === activeProfitMonth;
  const scopedOrders = activeOrders.filter(o => matchMonth(o.date));
  const scopedExpenses = activeExpenses
    .filter(e => matchMonth(e.date))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || ((b.updatedAt || 0) - (a.updatedAt || 0)));
  const rate = getProfitSafeRate();

  // Keep deleted products in ID map to preserve historical COGS; scope name lookup by storeId to prevent cross-store leaks
  const allProductsRaw = Array.isArray(state.products) ? state.products : [];
  const activeProducts = activeItems(allProductsRaw);
  const prodById = new Map(allProductsRaw.map(p => [p.id, p]));
  const prodByStoreAndName = new Map();
  activeProducts.forEach(p => {
    const nm = (p.name || '').trim().toLowerCase();
    if (!nm) return;
    prodByStoreAndName.set(`${p.storeId || ''}|${nm}`, p);
  });

  let deliveredSalesIqd = 0;
  let totalCogsIqd = 0;
  let uncostedItems = 0;
  const prodStats = new Map();

  scopedOrders.forEach(o => {
    const qtyRaw = Number(o.qty);
    const qty = (Number.isFinite(qtyRaw) && qtyRaw >= 1) ? Math.floor(qtyRaw) : 1;
    const price = Math.max(0, Number(o.price) || 0);
    const discount = Math.max(0, Number(o.discount) || 0);
    const sub = Math.max(0, (price * qty) - discount);

    const itemNameNorm = (o.item || '').trim().toLowerCase();
    const prod = (o.productId && prodById.get(o.productId))
      || (itemNameNorm ? prodByStoreAndName.get(`${o.storeId || ''}|${itemNameNorm}`) : null)
      || null;
    const unitCost = Number(o.unitCost) > 0 ? Number(o.unitCost) : (prod ? Math.max(0, Number(prod.cost) || 0) : 0);
    const hasCost = unitCost > 0;
    const key = prod ? prod.id : ('name:' + (itemNameNorm || 'غير محدد'));
    if (!prodStats.has(key)) {
      prodStats.set(key, {
        name: prod ? prod.name : (o.item || 'غير محدد'),
        deliveredQty: 0, returnedCount: 0, revenue: 0, cogs: 0, hasCost
      });
    }
    const row = prodStats.get(key);
    if (o.status === 'تم التوصيل') {
      deliveredSalesIqd += sub;
      row.deliveredQty += qty;
      row.revenue += sub;
      if (hasCost) {
        const cogs = unitCost * qty;
        totalCogsIqd += cogs;
        row.cogs += cogs;
        row.hasCost = true;
      } else {
        uncostedItems++;
      }
    } else if (o.status === 'راجع') {
      row.returnedCount++;
    }
  });

  deliveredSalesIqd = Math.round(deliveredSalesIqd);
  totalCogsIqd = Math.round(totalCogsIqd);

  const totalExpensesIqd = Math.round(scopedExpenses.reduce((s, e) => {
    const amt = Math.max(0, Number(e.amount) || 0);
    return s + (e.currency === 'USD' ? (amt * rate) : amt);
  }, 0));

  const netProfitIqd = Math.round(deliveredSalesIqd - totalCogsIqd - totalExpensesIqd);
  const netProfitUsd = netProfitIqd / rate;
  const marginPct = deliveredSalesIqd > 0 ? Math.round((netProfitIqd / deliveredSalesIqd) * 100) : 0;

  if (document.getElementById('kpiNetSales')) animateOdometer('kpiNetSales', deliveredSalesIqd, v => Math.round(v).toLocaleString());
  if (document.getElementById('kpiNetCogs')) animateOdometer('kpiNetCogs', totalCogsIqd, v => Math.round(v).toLocaleString());
  if (document.getElementById('kpiNetExpenses')) animateOdometer('kpiNetExpenses', totalExpensesIqd, v => Math.round(v).toLocaleString());
  const profitEl = document.getElementById('kpiNetProfit');
  if (profitEl) {
    animateOdometer('kpiNetProfit', netProfitIqd, v => Math.round(v).toLocaleString());
    profitEl.style.color = netProfitIqd >= 0 ? 'var(--success)' : 'var(--danger)';
  }
  const marginEl = document.getElementById('kpiNetMargin');
  if (marginEl) marginEl.textContent = marginPct + '%';
  const usdEl = document.getElementById('kpiNetProfitUsd');
  if (usdEl) usdEl.textContent = `≈ $${netProfitUsd.toFixed(1)}`;

  const noteEl = document.getElementById('cogsCoverageNote');
  if (noteEl) {
    if (uncostedItems > 0) {
      noteEl.innerHTML = `<span>💡</span><span>يوجد <strong>${uncostedItems}</strong> طلب واصل لم يُضبط له «سعر الجملة / التكلفة» في كتالوج المنتجات. أضف التكلفة داخل «🏷️ المنتجات» لدقة 100%.</span>`;
      noteEl.classList.remove('hidden');
    } else {
      noteEl.classList.add('hidden');
    }
  }

  // Product Profitability Table
  const tbody = document.getElementById('productProfitBody');
  if (tbody) {
    const rows = Array.from(prodStats.values())
      .filter(r => r.deliveredQty > 0 || r.returnedCount > 0)
      .sort((a, b) => {
        if (a.hasCost !== b.hasCost) return a.hasCost ? -1 : 1;
        return a.hasCost ? ((b.revenue - b.cogs) - (a.revenue - a.cogs)) : (b.revenue - a.revenue);
      });
    tbody.innerHTML = rows.length ? rows.map(r => {
      const rev = Math.round(r.revenue);
      const cogs = Math.round(r.cogs);
      const prof = rev - cogs;
      const m = rev > 0 ? Math.round((prof / rev) * 100) : 0;
      return `<tr>
        <td><strong>${escapeHTML(r.name)}</strong>${!r.hasCost ? ' <span style="font-size:10px;color:var(--warning)">(بلا تكلفة)</span>' : ''}</td>
        <td>${r.deliveredQty}</td>
        <td style="color:${r.returnedCount > 0 ? 'var(--danger)' : 'var(--text-3)'}">${r.returnedCount}</td>
        <td>${rev.toLocaleString()}</td>
        <td>${r.hasCost ? cogs.toLocaleString() : '—'}</td>
        <td class="${r.hasCost ? (prof >= 0 ? 'profit-pos' : 'profit-neg') : ''}" ${!r.hasCost ? 'style="color:var(--warning)"' : ''}>${r.hasCost ? prof.toLocaleString() : '—'}</td>
        <td class="${r.hasCost ? (prof >= 0 ? 'profit-pos' : 'profit-neg') : ''}" ${!r.hasCost ? 'style="color:var(--warning)"' : ''}>${r.hasCost ? m + '%' : '—'}</td>
      </tr>`;
    }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:14px">لا توجد طلبات واصلة في هذه الفترة لعرض ربحية المنتجات.</td></tr>`;
  }

  // Expenses List
  const badge = document.getElementById('expensesTotalBadge');
  if (badge) badge.textContent = `إجمالي الفترة: ${totalExpensesIqd.toLocaleString()} د.ع (≈ $${(totalExpensesIqd / rate).toFixed(1)})`;

  const listEl = document.getElementById('expensesList');
  if (listEl) {
    listEl.innerHTML = scopedExpenses.length ? scopedExpenses.map(ex => {
      const amt = Math.max(0, Number(ex.amount) || 0);
      const iqd = ex.currency === 'USD' ? Math.round(amt * rate) : Math.round(amt);
      const orig = ex.currency === 'USD' ? `$${amt.toLocaleString()}` : `${amt.toLocaleString()} د.ع`;
      const stName = (!ex.storeId || ex.storeId === 'all') ? 'عام' : getStoreName(ex.storeId);
      return `<div class="card-soft flex-between" style="font-size:12.5px; border-right:3px solid var(--danger)">
        <div>
          <strong style="color:var(--danger)">− ${orig}</strong>
          ${ex.currency === 'USD' ? `<span class="pill pill-danger" style="margin-right:4px">≈ ${iqd.toLocaleString()} د.ع</span>` : ''}
          <span> • <strong>${escapeHTML(ex.category || 'مصروف')}</strong> (${escapeHTML(stName)})</span>
          ${ex.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(ex.note)}</span>` : ''}
        </div>
        <div class="flex-row">
          <span style="font-size:11px; color:var(--text-3)">${escapeHTML(ex.date || '—')}</span>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-expense" data-id="${escapeHTML(ex.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-expense" data-id="${escapeHTML(ex.id)}">حذف</button>
        </div>
      </div>`;
    }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي مصروفات أو إعلانات في هذه الفترة.</div>`;
  }
}

/* ---------- Modal Helpers for Keyboard Shortcuts ---------- */
function getOpenModalsSorted() {
  return Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)')).sort((a, b) => {
    const za = parseInt(getComputedStyle(a).zIndex, 10) || 0;
    const zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
    return za - zb;
  });
}

function hideOneModal(modalEl) {
  if (!modalEl) return;
  if (modalEl.id && typeof closeModal === 'function') closeModal(modalEl.id);
  else modalEl.classList.add('hidden');
}

function closeTopAppModal() {
  const fabMenu = document.getElementById('fabMenu');
  if (fabMenu && !fabMenu.classList.contains('hidden')) {
    fabMenu.classList.add('hidden');
    return;
  }
  const open = getOpenModalsSorted();
  if (open.length) hideOneModal(open[open.length - 1]);
  if (typeof hideAllChartTooltips === 'function') hideAllChartTooltips();
}

function closeAllAppModals() {
  document.getElementById('fabMenu')?.classList.add('hidden');
  const open = getOpenModalsSorted();
  for (let i = open.length - 1; i >= 0; i--) hideOneModal(open[i]);
  if (typeof hideAllChartTooltips === 'function') hideAllChartTooltips();
}

/* ---------- Batch 2 Event Listeners & Keyboard Shortcuts ---------- */
document.getElementById('todayGoalInput')?.addEventListener('change', e => {
  state.dailyOrderGoal = Math.max(1, parseInt(e.target.value, 10) || 10);
  state.settingsUpdatedAt = Date.now();
  saveState(false); renderTodayCommandBar();
  showToast(`🎯 تم تحديث الهدف اليومي إلى ${state.dailyOrderGoal} طلب`);
});

document.getElementById('crmSearch')?.addEventListener('input', renderCustomersModal);
document.getElementById('profitMonthFilter')?.addEventListener('change', e => {
  activeProfitMonth = e.target.value;
  renderProfitabilityAndExpenses();
});

document.getElementById('crmMetaForm')?.addEventListener('submit', e => {
  e.preventDefault();
  const ph = document.getElementById('crmMetaPhone').value;
  if (!ph) return;
  const blacklisted = document.getElementById('crmMetaBlackCheck').checked;
  const vip = blacklisted ? false : document.getElementById('crmMetaVipCheck').checked;
  setCustomerMeta(ph, {
    blacklisted, vip,
    reason: document.getElementById('crmMetaReason').value,
    note: document.getElementById('crmMetaNote').value
  });
  closeCrmMetaEditor();
  renderCustomersModal();
  renderBlacklistBadge();
  checkFraudAndDuplicate();
  playSound('click');
  showToast('💾 تم حفظ حالة الزبون بنجاح');
});

document.getElementById('expenseForm')?.addEventListener('submit', e => {
  e.preventDefault();
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const editId = document.getElementById('editExpId')?.value || '';
  const amount = parseFloat(document.getElementById('expAmount')?.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast('أدخل مبلغ مصروف صحيح أكبر من صفر');
    document.getElementById('expAmount')?.focus();
    return;
  }
  const now = Date.now();
  const obj = {
    id: editId || ('exp_' + now + '_' + Math.random().toString(36).slice(2, 6)),
    amount,
    currency: document.getElementById('expCurrency')?.value || 'IQD',
    category: document.getElementById('expCategory')?.value || 'تمويل إعلانات',
    storeId: document.getElementById('expStore')?.value || 'all',
    date: document.getElementById('expDate')?.value || getLocalDateStr(),
    note: (document.getElementById('expNote')?.value || '').trim(),
    updatedAt: now,
    deleted: false
  };
  if (editId) {
    const idx = state.expenses.findIndex(x => x.id === editId && !x.deleted);
    if (idx === -1) {
      resetExpenseForm();
      showToast('تعذّر تحديث المصروف لأنه غير موجود أو تم حذفه');
      return;
    }
    state.expenses[idx] = { ...state.expenses[idx], ...obj };
  } else {
    state.expenses.unshift({ ...obj, createdAt: now });
  }
  resetExpenseForm();
  saveState();
  renderProfitabilityAndExpenses();
  playSound('click');
  showToast(editId ? 'تم تحديث المصروف' : '💸 تم تسجيل المصروف وتحديث صافي الربح');
});

// Keyboard Shortcuts (Alt+1..4, Alt+N, Alt+P, Alt+C, Esc) — works on Arabic & English layouts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!e.isComposing) closeTopAppModal();
    return;
  }
  if (e.repeat || e.isComposing || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const code = e.code || '';
  const key = (e.key || '').toLowerCase();

  if (code === 'Digit1' || code === 'Numpad1' || key === '1') {
    e.preventDefault(); closeAllAppModals(); switchTab('roadmap');
  } else if (code === 'Digit2' || code === 'Numpad2' || key === '2') {
    e.preventDefault(); closeAllAppModals(); switchTab('orders');
  } else if (code === 'Digit3' || code === 'Numpad3' || key === '3') {
    e.preventDefault(); closeAllAppModals(); switchTab('leads');
  } else if (code === 'Digit4' || code === 'Numpad4' || key === '4') {
    e.preventDefault(); closeAllAppModals(); switchTab('wallet');
  } else if (code === 'KeyN' || key === 'n' || key === 'ى') {
    e.preventDefault();
    closeAllAppModals();
    switchTab('orders');
    const inp = document.getElementById('parserInput');
    if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  } else if (code === 'KeyP' || key === 'p' || key === 'ح') {
    e.preventDefault();
    closeAllAppModals();
    resetProductForm(); renderProductsModalList(); openModal('productsModal');
  } else if (code === 'KeyC' || key === 'c' || key === 'ؤ') {
    e.preventDefault();
    closeAllAppModals();
    closeCrmMetaEditor(); renderCustomersModal(); openModal('customersModal');
  }
});
