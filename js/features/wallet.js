/* =========================================================
   16. RENDER FUNCTIONS: WALLET, SVG CHARTS, ANALYTICS & SYNC
   ========================================================= */
function toUsd(entry) {
  const rate = Number(state.exchangeRate) || 1500;
  return entry.currency === 'IQD' ? (Number(entry.amount || 0) / rate) : Number(entry.amount || 0);
}

function computeGovAnalytics(orders) {
  const groups = {};
  orders.forEach(o => {
    const g = o.gov || 'غير محدد';
    if (!groups[g]) groups[g] = { gov: g, count: 0, delivered: 0, returned: 0, sales: 0 };
    groups[g].count++;
    groups[g].sales += Number(o.total || 0);
    if (o.status === 'تم التوصيل') groups[g].delivered++;
    if (o.status === 'راجع') groups[g].returned++;
  });
  const rows = Object.values(groups).map(r => ({ ...r, retPct: r.count ? Math.round((r.returned / r.count) * 100) : 0 }));
  rows.sort((a, b) => b.sales - a.sales);
  const topSelling = rows[0] || null;
  const withReturns = rows.filter(r => r.returned > 0).sort((a, b) => b.retPct - a.retPct || b.returned - a.returned);
  const topReturn = withReturns[0] || null;
  return { rows, topSelling, topReturn };
}

function renderCharts(scopedOrders, govRows) {
  const byDate = {};
  scopedOrders.forEach(o => {
    const d = o.date || 'غير محدد';
    byDate[d] = (byDate[d] || 0) + Number(o.total || 0);
  });
  const dates = Object.keys(byDate).sort().slice(-7);
  const sparkWrap = document.getElementById('salesSparklineWrap');

  if (!dates.length) {
    sparkWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">سجّل طلبات لعرض المنحنى البياني</div>`;
  } else {
    const vals = dates.map(d => byDate[d]);
    const maxV = Math.max(...vals, 1);
    const w = 320, h = 115, pad = 18;
    const pts = vals.map((v, i) => {
      const x = dates.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (dates.length - 1);
      const y = h - pad - ((v / maxV) * (h - pad * 2));
      return { x, y, v, label: dates[i].slice(5) };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - pad} L ${pts[0].x.toFixed(1)} ${h - pad} Z`;

    sparkWrap.innerHTML = `<svg viewBox="0 0 ${w} ${h + 15}" style="width:100%;height:100%;overflow:visible">
      <defs><linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/></linearGradient></defs>
      <path d="${areaPath}" fill="url(#sparkGrad)"/>
      <path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
      ${pts.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#38bdf8" stroke="#030712" stroke-width="1.5"/>
        <text x="${p.x}" y="${h + 10}" text-anchor="middle" fill="var(--text-3)" font-size="9" font-weight="700">${escapeHTML(p.label)}</text>
      `).join('')}
    </svg>`;
  }

  const barWrap = document.getElementById('govBarChartWrap');
  const top5 = govRows.slice(0, 5);
  if (!top5.length) {
    barWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">لا توجد بيانات محافظات بعد</div>`;
  } else {
    const maxS = Math.max(...top5.map(r => r.sales), 1);
    barWrap.innerHTML = `<div class="stack-sm" style="gap:6px; justify-content:center; height:100%">` + top5.map(r => {
      const pct = Math.max(8, Math.round((r.sales / maxS) * 100));
      return `<div style="font-size:11px">
        <div class="flex-between" style="margin-bottom:2px"><strong>${escapeHTML(r.gov)}</strong><span style="color:var(--cyan);font-weight:700">${r.sales.toLocaleString()} (${r.count})</span></div>
        <div class="progress-track" style="height:7px"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>`;
    }).join('') + `</div>`;
  }
}

function renderWallet() {
  document.getElementById('exchangeRateInput').value = state.exchangeRate;
  const cfg = state.sheetConfig || {};
  document.getElementById('gasUrlInput').value = cfg.url || '';
  document.getElementById('gasSecretInput').value = cfg.secret || '';
  document.getElementById('gasSheetLinkInput').value = cfg.sheetLink || '';
  document.getElementById('gasAutoSyncCheck').checked = !!cfg.autoSync;
  const openBtn = document.getElementById('openSheetDirectBtn');
  const safeSheetUrl = /^https?:\/\//i.test((cfg.sheetLink || '').trim()) ? cfg.sheetLink.trim() : '';
  if (safeSheetUrl) { openBtn.href = safeSheetUrl; openBtn.classList.remove('hidden'); }
  else { openBtn.removeAttribute('href'); openBtn.classList.add('hidden'); }
  if (cfg.url) setCloudUiStatus('connected', cfg.lastSyncAt ? `مرتبط • آخر مزامنة: ${new Date(cfg.lastSyncAt).toLocaleString('ar-IQ')}` : 'مرتبط وجاهز للمزامنة');

  const activeFin = activeItems(state.finances);
  const totalUsd = activeFin.reduce((s, i) => s + toUsd(i), 0);
  const laptopUsd = totalUsd * 0.6;
  const goal = state.laptopGoalUsd || 400;
  const pct = Math.min(100, Math.round((laptopUsd / goal) * 100));

  animateOdometer('laptopSavedText', laptopUsd, v => '$' + v.toFixed(1));
  animateOdometer('bucket60', laptopUsd, v => '$' + v.toFixed(1));
  animateOdometer('bucket30', totalUsd * 0.3, v => '$' + v.toFixed(1));
  animateOdometer('bucket10', totalUsd * 0.1, v => '$' + v.toFixed(1));

  document.getElementById('totalUnifiedText').textContent = `إجمالي الدخل الموحد: $${totalUsd.toFixed(1)}`;
  document.getElementById('laptopGoalBtnText').textContent = '$' + goal;
  document.getElementById('laptopRingPct').textContent = pct + '%';
  const circ = 289.03;
  document.getElementById('laptopRingProg').style.strokeDashoffset = circ - (pct / 100) * circ;
  document.getElementById('laptopRemainingText').textContent = `متبقي للوصول للهدف: $${Math.max(0, goal - laptopUsd).toFixed(1)}`;

  document.getElementById('incomeList').innerHTML = activeFin.length ? activeFin.map(i => {
    const eq = toUsd(i).toFixed(1);
    const orig = i.currency === 'IQD' ? `${Number(i.amount).toLocaleString()} د.ع` : `$${Number(i.amount).toLocaleString()}`;
    return `<div class="card-soft flex-between" style="font-size:12.5px">
      <div>
        <strong style="color:var(--success)">${orig}</strong>
        ${i.currency === 'IQD' ? `<span class="pill pill-primary" style="margin-right:4px">≈ $${eq}</span>` : ''}
        <span> • ${escapeHTML(i.source)} (${escapeHTML(i.category || 'دخل')})</span>
        ${i.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(i.note)}</span>` : ''}
      </div>
      <div class="flex-row">
        <span style="font-size:11px; color:var(--text-3)">${escapeHTML(i.date)}</span>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-income" data-id="${escapeHTML(i.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-income" data-id="${escapeHTML(i.id)}">حذف</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي دخل بعد.</div>`;

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = scoped.reduce((s, o) => s + Number(o.total || 0), 0);
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = delivered.reduce((s, o) => s + Number(o.total || 0), 0);
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  const analytics = computeGovAnalytics(scoped);
  document.getElementById('topSellingGovText').textContent = analytics.topSelling
    ? `${analytics.topSelling.gov} (${analytics.topSelling.count} طلب • ${analytics.topSelling.sales.toLocaleString()})`
    : 'لا توجد بيانات';
  document.getElementById('topReturnGovText').textContent = analytics.topReturn
    ? `${analytics.topReturn.gov} (${analytics.topReturn.returned} راجع • ${analytics.topReturn.retPct}%)`
    : 'لا يوجد راجع 🎉';

  renderCharts(scoped, analytics.rows);

  document.getElementById('weeklyReportBox').value =
    `📊 التقرير الأسبوعي (${state.activeStoreId === 'all' ? 'كل المتاجر' : getStoreName(state.activeStoreId)}):\n` +
    `1. إجمالي الطلبات: ${total} طلب (المبيعات: ${totalSales.toLocaleString()}).\n` +
    `2. تم التوصيل: ${delivered.length} طلب (المحصّل: ${deliveredRev.toLocaleString()}).\n` +
    `3. الطلبات الراجعة: ${returned.length} طلب (نسبة الراجع: ${retPct}%).\n` +
    `4. أعلى محافظة مبيعاً: ${analytics.topSelling ? `${analytics.topSelling.gov} (${analytics.topSelling.sales.toLocaleString()})` : 'لا يوجد'}.\n` +
    `5. أعلى محافظة في نسبة الراجع: ${analytics.topReturn ? `${analytics.topReturn.gov} (${analytics.topReturn.retPct}%)` : 'لا يوجد راجع'}.`;
  renderCommissions();
  renderProfitabilityAndExpenses();
}

function renderBackupBanner() {
  const banner = document.getElementById('backupBanner');
  const now = Date.now();
  const lastSafe = Math.max(state.lastBackupAt || 0, state.sheetConfig?.lastSyncAt || 0);
  if (state.backupSnoozeUntil && now < state.backupSnoozeUntil) { banner.classList.add('hidden'); return; }
  const hasData = (activeItems(state.orders).length + activeItems(state.followUps).length + activeItems(state.prospects).length) >= 2;
  const daysSince = lastSafe ? Math.floor((now - lastSafe) / 86400000) : null;
  if ((daysSince !== null && daysSince >= 3) || (daysSince === null && hasData)) {
    document.getElementById('backupBannerMsg').textContent = daysSince === null
      ? 'لديك بيانات مسجلة ولم تحفظ نسخة احتياطية أو تزامنها مع Google Sheets بعد!'
      : `مرّ ${daysSince} أيام منذ آخر نسخة احتياطية أو مزامنة سحابية.`;
    banner.classList.remove('hidden');
  } else banner.classList.add('hidden');
}

function renderQuotaMonitor() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    const kb = +((raw.length * 2) / 1024).toFixed(1);
    const pct = Math.min(100, +((kb / 5120) * 100).toFixed(1));
    document.getElementById('quotaText').textContent = `${kb} KB / 5120 KB (${pct}%)`;
    const bar = document.getElementById('quotaBar');
    bar.style.width = pct + '%';
    bar.className = 'progress-fill ' + (pct > 80 ? 'danger' : pct > 50 ? 'warning' : 'success');
  } catch {}
}

function renderStoresModalList() {
  const stores = getActiveStores();
  document.getElementById('storesModalList').innerHTML = stores.map(s => `
    <div class="card-soft flex-between">
      <div>
        <strong style="font-size:13.5px">${escapeHTML(s.name)}</strong>
        <div style="font-size:11.5px; color:var(--text-3)">داخل ${escapeHTML(s.localGov)}: ${Number(s.localFee).toLocaleString()} • باقي المحافظات: ${Number(s.outsideFee).toLocaleString()}</div>
        <div style="font-size:11px; color:var(--cyan)">الراتب: ${Number(s.monthlySalary||0) ? (s.salaryCurrency === 'USD' ? '$' + s.monthlySalary : Number(s.monthlySalary).toLocaleString() + ' د.ع') : '—'} • عمولة/طلب: ${Number(s.commPerOrder||0).toLocaleString()} د.ع${Number(s.commPct||0) > 0 ? ` • نسبة: ${s.commPct}%` : ''}</div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-store" data-id="${escapeHTML(s.id)}">تعديل</button>
        ${stores.length > 1 ? `<button type="button" class="btn btn-sm btn-danger-soft" data-action="del-store" data-id="${escapeHTML(s.id)}">حذف</button>` : ''}
      </div>
    </div>
  `).join('');
}

function exportBackupJSON() {
  state.lastBackupAt = Date.now(); state.backupSnoozeUntil = 0;
  saveState(false); renderBackupBanner();
  const safeExport = buildSanitizedSyncPayload();
  const blob = new Blob([JSON.stringify(safeExport, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `sales_dashboard_v4_2_${getLocalDateStr()}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  playSound('click'); showToast('تم تصدير النسخة الاحتياطية JSON الآمنة!');
}


