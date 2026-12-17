/* =========================================================
   19. BATCH 2 (v4.2): DAILY COMMAND BAR, CUSTOMER CRM,
       EXPENSES, COGS NET PROFIT & KEYBOARD SHORTCUTS
   ========================================================= */
let activeCrmFilter = 'all';
let activeProfitMonth = getLocalMonthStr();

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
  const headers = ['الاسم','رقم الهاتف','المحافظة','العنوان','إجمالي الطلبات','الواصلة','الراجعة','قيمة الواصل (د.ع)','التصنيف','السبب / الملاحظة','آخر طلب'];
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
  const headers = ['المتجر','اسم المنتج','سعر البيع','التكلفة (الجملة)','الربح للقطعة','المخزون','حد التنبيه','الألوان / القياسات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(p => [
    getStoreName(p.storeId), p.name, Number(p.price||0), Number(p.cost||0),
    Number(p.price||0) - Number(p.cost||0), Number(p.stock||0), Number(p.minStock??3), p.variants || ''
  ].map(safeCell).join(','))];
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
  document.getElementById('editExpId').value = '';
  document.getElementById('expDate').value = getLocalDateStr();
  document.getElementById('saveExpBtn').textContent = '+ تسجيل مصروف';
  document.getElementById('cancelExpEditBtn').classList.add('hidden');
  const expSt = document.getElementById('expStore');
  if (expSt && state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) expSt.value = state.activeStoreId;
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
  activeOrders.forEach(o => { if (o.date) monthSet.add(o.date.slice(0, 7)); });
  activeExpenses.forEach(e => { if (e.date) monthSet.add(e.date.slice(0, 7)); });
  const months = Array.from(monthSet).sort().reverse();
  mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${m}">${m}</option>`).join('');
  if (activeProfitMonth !== 'all' && !months.includes(activeProfitMonth)) activeProfitMonth = curMonth;
  mSel.value = activeProfitMonth;

  const matchMonth = d => activeProfitMonth === 'all' || (d || '').startsWith(activeProfitMonth);
  const scopedOrders = activeOrders.filter(o => matchMonth(o.date));
  const scopedExpenses = activeExpenses.filter(e => matchMonth(e.date));
  const rate = Number(state.exchangeRate) || 1500;

  // Build product lookup by id and normalized name
  const allProducts = activeItems(state.products || []);
  const prodById = new Map(allProducts.map(p => [p.id, p]));
  const prodByName = new Map(allProducts.map(p => [(p.name || '').trim().toLowerCase(), p]));

  let deliveredSalesIqd = 0;
  let totalCogsIqd = 0;
  let uncostedItems = 0;
  const prodStats = new Map();

  scopedOrders.forEach(o => {
    const qty = Math.max(1, Number(o.qty || 1));
    const sub = Math.max(0, (Number(o.price || 0) * qty) - Number(o.discount || 0));
    const prod = (o.productId && prodById.get(o.productId)) || prodByName.get((o.item || '').trim().toLowerCase()) || null;
    const key = prod ? prod.id : ('name:' + (o.item || 'غير محدد').trim().toLowerCase());
    if (!prodStats.has(key)) {
      prodStats.set(key, {
        name: prod ? prod.name : (o.item || 'غير محدد'),
        deliveredQty: 0, returnedCount: 0, revenue: 0, cogs: 0, hasCost: !!(prod && Number(prod.cost) > 0)
      });
    }
    const row = prodStats.get(key);
    if (o.status === 'تم التوصيل') {
      deliveredSalesIqd += sub;
      row.deliveredQty += qty;
      row.revenue += sub;
      if (prod && Number(prod.cost) > 0) {
        const cogs = Number(prod.cost) * qty;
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

  const totalExpensesIqd = scopedExpenses.reduce((s, e) => {
    const amt = Number(e.amount || 0);
    return s + (e.currency === 'USD' ? Math.round(amt * rate) : amt);
  }, 0);

  const netProfitIqd = deliveredSalesIqd - totalCogsIqd - totalExpensesIqd;
  const netProfitUsd = netProfitIqd / rate;
  const marginPct = deliveredSalesIqd > 0 ? Math.round((netProfitIqd / deliveredSalesIqd) * 100) : 0;

  animateOdometer('kpiNetSales', deliveredSalesIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetCogs', totalCogsIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetExpenses', totalExpensesIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetProfit', netProfitIqd, v => Math.round(v).toLocaleString());
  document.getElementById('kpiNetProfit').style.color = netProfitIqd >= 0 ? 'var(--success)' : 'var(--danger)';
  document.getElementById('kpiNetMargin').textContent = marginPct + '%';
  document.getElementById('kpiNetProfitUsd').textContent = `≈ $${netProfitUsd.toFixed(1)}`;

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
      .sort((a, b) => (b.revenue - b.cogs) - (a.revenue - a.cogs));
    tbody.innerHTML = rows.length ? rows.map(r => {
      const prof = r.revenue - r.cogs;
      const m = r.revenue > 0 ? Math.round((prof / r.revenue) * 100) : 0;
      return `<tr>
        <td><strong>${escapeHTML(r.name)}</strong>${!r.hasCost ? ' <span style="font-size:10px;color:var(--warning)">(بلا تكلفة)</span>' : ''}</td>
        <td>${r.deliveredQty}</td>
        <td style="color:${r.returnedCount > 0 ? 'var(--danger)' : 'var(--text-3)'}">${r.returnedCount}</td>
        <td>${r.revenue.toLocaleString()}</td>
        <td>${r.cogs.toLocaleString()}</td>
        <td class="${prof >= 0 ? 'profit-pos' : 'profit-neg'}">${prof.toLocaleString()}</td>
        <td class="${prof >= 0 ? 'profit-pos' : 'profit-neg'}">${m}%</td>
      </tr>`;
    }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:14px">لا توجد طلبات واصلة في هذه الفترة لعرض ربحية المنتجات.</td></tr>`;
  }

  // Expenses List
  const badge = document.getElementById('expensesTotalBadge');
  if (badge) badge.textContent = `إجمالي الفترة: ${totalExpensesIqd.toLocaleString()} د.ع (≈ $${(totalExpensesIqd / rate).toFixed(1)})`;

  const listEl = document.getElementById('expensesList');
  if (listEl) {
    listEl.innerHTML = scopedExpenses.length ? scopedExpenses.map(ex => {
      const iqd = ex.currency === 'USD' ? Math.round(Number(ex.amount || 0) * rate) : Number(ex.amount || 0);
      const orig = ex.currency === 'USD' ? `$${Number(ex.amount).toLocaleString()}` : `${Number(ex.amount).toLocaleString()} د.ع`;
      const stName = (!ex.storeId || ex.storeId === 'all') ? 'عام' : getStoreName(ex.storeId);
      return `<div class="card-soft flex-between" style="font-size:12.5px; border-right:3px solid var(--danger)">
        <div>
          <strong style="color:var(--danger)">− ${orig}</strong>
          ${ex.currency === 'USD' ? `<span class="pill pill-danger" style="margin-right:4px">≈ ${iqd.toLocaleString()} د.ع</span>` : ''}
          <span> • <strong>${escapeHTML(ex.category || 'مصروف')}</strong> (${escapeHTML(stName)})</span>
          ${ex.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(ex.note)}</span>` : ''}
        </div>
        <div class="flex-row">
          <span style="font-size:11px; color:var(--text-3)">${escapeHTML(ex.date)}</span>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-expense" data-id="${escapeHTML(ex.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-expense" data-id="${escapeHTML(ex.id)}">حذف</button>
        </div>
      </div>`;
    }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي مصروفات أو إعلانات في هذه الفترة.</div>`;
  }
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
  const editId = document.getElementById('editExpId').value;
  const obj = {
    id: editId || 'exp_' + Date.now(),
    amount: Math.max(0, parseFloat(document.getElementById('expAmount').value) || 0),
    currency: document.getElementById('expCurrency').value || 'IQD',
    category: document.getElementById('expCategory').value || 'تمويل إعلانات',
    storeId: document.getElementById('expStore').value || 'all',
    date: document.getElementById('expDate').value,
    note: document.getElementById('expNote').value.trim(),
    updatedAt: Date.now(),
    deleted: false
  };
  if (editId) {
    const idx = state.expenses.findIndex(x => x.id === editId);
    if (idx !== -1) state.expenses[idx] = obj;
  } else {
    state.expenses.unshift(obj);
  }
  resetExpenseForm();
  saveState();
  renderProfitabilityAndExpenses();
  playSound('click');
  showToast(editId ? 'تم تحديث المصروف' : '💸 تم تسجيل المصروف وتحديث صافي الربح');
});

// Keyboard Shortcuts (Alt+1..4, Alt+N, Alt+P, Alt+C, Esc)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(m => m.classList.add('hidden'));
    document.getElementById('fabMenu')?.classList.add('hidden');
    return;
  }
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const key = (e.key || '').toLowerCase();
  if (key === '1') { e.preventDefault(); switchTab('roadmap'); }
  else if (key === '2') { e.preventDefault(); switchTab('orders'); }
  else if (key === '3') { e.preventDefault(); switchTab('leads'); }
  else if (key === '4') { e.preventDefault(); switchTab('wallet'); }
  else if (key === 'n') {
    e.preventDefault();
    switchTab('orders');
    const inp = document.getElementById('parserInput');
    if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  } else if (key === 'p') {
    e.preventDefault();
    resetProductForm(); renderProductsModalList(); openModal('productsModal');
  } else if (key === 'c') {
    e.preventDefault();
    closeCrmMetaEditor(); renderCustomersModal(); openModal('customersModal');
  }
});

