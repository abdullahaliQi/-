/* =========================================================
   16. RENDER FUNCTIONS: WALLET, INTERACTIVE CHARTS, ANALYTICS & SYNC (v4.5)
   ========================================================= */
let latestSparkPoints = [];
let latestGovChartRows = [];
let walletChartDocBound = false;
let prevLaptopGoalPct = null;

function getWalletSafeRate() {
  const r = Number(state.exchangeRate);
  return (Number.isFinite(r) && r > 0) ? r : 1500;
}

function normalizeChartDate(dateStr) {
  const s = String(dateStr || '').trim().replace(/\//g, '-');
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return '';
  const mo = Number(m[2]);
  const day = Number(m[3]);
  if (mo < 1 || mo > 12 || day < 1 || day > 31) return '';
  return `${m[1]}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toUsd(entry) {
  const rate = getWalletSafeRate();
  const amt = Number(entry?.amount);
  const safeAmt = Number.isFinite(amt) ? amt : 0;
  return entry?.currency === 'IQD' ? (safeAmt / rate) : safeAmt;
}

function computeGovAnalytics(orders) {
  const groups = {};
  (orders || []).forEach(o => {
    const g = (o.gov || '').trim() || 'غير محدد';
    if (!groups[g]) groups[g] = { gov: g, count: 0, delivered: 0, returned: 0, sales: 0 };
    groups[g].count++;
    groups[g].sales += Math.max(0, Number(o.total) || 0);
    if (o.status === 'تم التوصيل') groups[g].delivered++;
    if (o.status === 'راجع') groups[g].returned++;
  });
  const rows = Object.values(groups).map(r => ({
    ...r,
    sales: Math.round(r.sales),
    retPct: r.count ? Math.round((r.returned / r.count) * 100) : 0
  }));
  rows.sort((a, b) => b.sales - a.sales);
  const topSelling = rows[0] || null;
  const withReturns = rows.filter(r => r.returned > 0).sort((a, b) => b.retPct - a.retPct || b.returned - a.returned);
  const topReturn = withReturns[0] || null;
  return { rows, topSelling, topReturn };
}

function ensureChartTooltip(wrap) {
  let tt = wrap.querySelector('.chart-tooltip');
  if (!tt) {
    tt = document.createElement('div');
    tt.className = 'chart-tooltip';
    tt.setAttribute('role', 'tooltip');
    wrap.appendChild(tt);
  }
  return tt;
}

function positionChartTooltip(wrap, tt, anchorX, anchorY) {
  const wRect = wrap.getBoundingClientRect();
  const ttW = tt.offsetWidth || 168;
  const ttH = tt.offsetHeight || 66;
  const left = Math.max(4, Math.min(wRect.width - ttW - 4, anchorX - ttW / 2));
  let top = anchorY - ttH - 12;
  if (top < 0) top = Math.min(Math.max(4, wRect.height - ttH - 4), anchorY + 12);
  tt.style.left = `${left}px`;
  tt.style.top = `${top}px`;
}

function hideWrapTooltip(wrap) {
  if (!wrap) return;
  wrap.querySelector('.chart-tooltip')?.classList.remove('is-visible');
  wrap.querySelectorAll('.spark-hit-group.is-active, .gov-bar-row.is-active').forEach(el => el.classList.remove('is-active'));
  wrap.querySelector('.spark-crosshair')?.classList.remove('is-visible');
}

function hideOtherChartTooltips(exceptWrap) {
  document.querySelectorAll('#salesSparklineWrap, #govBarChartWrap').forEach(w => {
    if (w !== exceptWrap) hideWrapTooltip(w);
  });
}

function hideAllChartTooltips() {
  document.querySelectorAll('.chart-tooltip.is-visible').forEach(el => el.classList.remove('is-visible'));
  document.querySelectorAll('.spark-hit-group.is-active, .gov-bar-row.is-active').forEach(el => el.classList.remove('is-active'));
  document.querySelectorAll('.spark-crosshair.is-visible').forEach(el => el.classList.remove('is-visible'));
}

function ensureWalletChartDocListener() {
  if (walletChartDocBound) return;
  walletChartDocBound = true;
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#salesSparklineWrap, #govBarChartWrap')) hideAllChartTooltips();
  });
}

function buildSmoothSparkPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cpX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cpX} ${p0.y.toFixed(1)}, ${cpX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function bindSparklineInteractions(wrap) {
  if (wrap.dataset.chartBound === '1') return;
  wrap.dataset.chartBound = '1';
  let lastPointerType = 'mouse';

  const activate = (idx, groupEl) => {
    const p = latestSparkPoints[idx];
    if (!p) return;
    hideOtherChartTooltips(wrap);
    wrap.querySelectorAll('.spark-hit-group.is-active').forEach(el => el.classList.remove('is-active'));
    groupEl.classList.add('is-active');

    const cross = wrap.querySelector('.spark-crosshair');
    if (cross) {
      cross.setAttribute('x1', p.x.toFixed(1));
      cross.setAttribute('x2', p.x.toFixed(1));
      cross.classList.add('is-visible');
    }

    const tt = ensureChartTooltip(wrap);
    tt.innerHTML =
      `<div class="chart-tt-head"><span>📅 <span dir="ltr">${escapeHTML(p.date)}</span></span><span class="pill pill-primary" style="padding:1px 7px;font-size:12px">${p.count} طلب</span></div>` +
      `<div class="chart-tt-val">${p.v.toLocaleString()} د.ع</div>` +
      `<div class="chart-tt-meta">✅ واصل: ${p.delivered} • ↩️ راجع: ${p.returned}</div>`;
    tt.classList.add('is-visible');

    const svg = wrap.querySelector('svg');
    const wRect = wrap.getBoundingClientRect();
    const sRect = svg ? svg.getBoundingClientRect() : wRect;
    let anchorX = ((p.x / 320) * sRect.width) + (sRect.left - wRect.left);
    let anchorY = ((p.y / 130) * sRect.height) + (sRect.top - wRect.top);
    if (svg && typeof svg.createSVGPoint === 'function' && typeof svg.getScreenCTM === 'function') {
      const ctm = svg.getScreenCTM();
      if (ctm) {
        const pt = svg.createSVGPoint();
        pt.x = p.x;
        pt.y = p.y;
        const sp = pt.matrixTransform(ctm);
        anchorX = sp.x - wRect.left;
        anchorY = sp.y - wRect.top;
      }
    }
    positionChartTooltip(wrap, tt, anchorX, anchorY);
  };

  wrap.addEventListener('pointerdown', e => {
    lastPointerType = e.pointerType || 'mouse';
  });
  wrap.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const g = e.target.closest('.spark-hit-group');
    if (g) activate(Number(g.dataset.idx), g);
  });
  wrap.addEventListener('focusin', e => {
    const g = e.target.closest('.spark-hit-group');
    if (!g) return;
    try { if (!g.matches(':focus-visible')) return; } catch { }
    activate(Number(g.dataset.idx), g);
  });
  wrap.addEventListener('focusout', e => {
    if (!wrap.contains(e.relatedTarget)) hideWrapTooltip(wrap);
  });
  wrap.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const g = e.target.closest('.spark-hit-group');
    if (!g) return;
    e.preventDefault();
    activate(Number(g.dataset.idx), g);
  });
  wrap.addEventListener('click', e => {
    const g = e.target.closest('.spark-hit-group');
    if (!g) return;
    const wasActive = g.classList.contains('is-active') && wrap.querySelector('.chart-tooltip.is-visible');
    if (wasActive && lastPointerType === 'touch') hideWrapTooltip(wrap);
    else activate(Number(g.dataset.idx), g);
  });
  wrap.addEventListener('pointerleave', e => {
    if (e.pointerType === 'touch') return;
    hideWrapTooltip(wrap);
  });
}

function bindGovBarInteractions(wrap) {
  if (wrap.dataset.chartBound === '1') return;
  wrap.dataset.chartBound = '1';
  let lastPointerType = 'mouse';

  const activate = rowEl => {
    const idx = Number(rowEl.dataset.idx);
    const r = latestGovChartRows[idx];
    if (!r) return;
    hideOtherChartTooltips(wrap);
    wrap.querySelectorAll('.gov-bar-row.is-active').forEach(el => el.classList.remove('is-active'));
    rowEl.classList.add('is-active');

    const tt = ensureChartTooltip(wrap);
    const retColor = r.retPct >= 40 ? 'var(--danger)' : r.retPct >= 25 ? 'var(--warning)' : 'var(--success)';
    tt.innerHTML =
      `<div class="chart-tt-head"><span>🗺️ ${escapeHTML(r.gov)}</span><span class="pill pill-primary" style="padding:1px 7px;font-size:12px">${r.share}%</span></div>` +
      `<div class="chart-tt-val">${r.sales.toLocaleString()} د.ع</div>` +
      `<div class="chart-tt-meta">الطلبات: ${r.count} • ✅ واصل: ${r.delivered} • <span style="color:${retColor};font-weight:700">↩️ راجع: ${r.returned} (${r.retPct}%)</span></div>`;
    tt.classList.add('is-visible');

    const wRect = wrap.getBoundingClientRect();
    const rRect = rowEl.getBoundingClientRect();
    const anchorX = wRect.width / 2;
    const anchorY = rRect.top - wRect.top + rRect.height / 2;
    positionChartTooltip(wrap, tt, anchorX, anchorY);
  };

  wrap.addEventListener('pointerdown', e => {
    lastPointerType = e.pointerType || 'mouse';
  });
  wrap.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const row = e.target.closest('.gov-bar-row');
    if (row) activate(row);
  });
  wrap.addEventListener('focusin', e => {
    const row = e.target.closest('.gov-bar-row');
    if (!row) return;
    try { if (!row.matches(':focus-visible')) return; } catch { }
    activate(row);
  });
  wrap.addEventListener('focusout', e => {
    if (!wrap.contains(e.relatedTarget)) hideWrapTooltip(wrap);
  });
  wrap.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('.gov-bar-row');
    if (!row) return;
    e.preventDefault();
    activate(row);
  });
  wrap.addEventListener('click', e => {
    const row = e.target.closest('.gov-bar-row');
    if (!row) return;
    const wasActive = row.classList.contains('is-active') && wrap.querySelector('.chart-tooltip.is-visible');
    if (wasActive && lastPointerType === 'touch') hideWrapTooltip(wrap);
    else activate(row);
  });
  wrap.addEventListener('pointerleave', e => {
    if (e.pointerType === 'touch') return;
    hideWrapTooltip(wrap);
  });
}

function renderCharts(scopedOrders, govRows) {
  ensureWalletChartDocListener();

  const sparkWrap = document.getElementById('salesSparklineWrap');
  if (sparkWrap) {
    const byDate = {};
    const undated = { total: 0, count: 0, delivered: 0, returned: 0 };
    (scopedOrders || []).forEach(o => {
      const d = normalizeChartDate(o.date);
      const bucket = d ? (byDate[d] || (byDate[d] = { total: 0, count: 0, delivered: 0, returned: 0 })) : undated;
      bucket.total += Math.max(0, Number(o.total) || 0);
      bucket.count++;
      if (o.status === 'تم التوصيل') bucket.delivered++;
      if (o.status === 'راجع') bucket.returned++;
    });

    const validDates = Object.keys(byDate).sort().slice(-7);
    const useUndatedOnly = !validDates.length && undated.count > 0;
    const dates = useUndatedOnly ? ['غير محدد'] : validDates;
    if (useUndatedOnly) byDate['غير محدد'] = undated;

    if (!dates.length) {
      latestSparkPoints = [];
      sparkWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">سجّل طلبات لعرض المنحنى البياني</div>`;
    } else {
      const vals = dates.map(d => Math.round(byDate[d].total));
      const maxV = Math.max(...vals, 1);
      const w = 320, h = 115, pad = 20;
      const pts = dates.map((d, i) => {
        const info = byDate[d];
        const total = Math.round(info.total);
        const x = dates.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (dates.length - 1);
        const y = h - pad - ((total / maxV) * (h - pad * 2));
        return {
          x, y, v: total, date: d,
          label: d === 'غير محدد' ? 'غير محدد' : d.slice(5),
          count: info.count, delivered: info.delivered, returned: info.returned
        };
      });
      latestSparkPoints = pts;

      const linePath = buildSmoothSparkPath(pts);
      const areaHtml = pts.length === 1
        ? `<rect x="${(pts[0].x - 18).toFixed(1)}" y="${pts[0].y.toFixed(1)}" width="36" height="${Math.max(0, (h - pad) - pts[0].y).toFixed(1)}" rx="6" fill="url(#sparkGrad)"/>`
        : `<path d="${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - pad} L ${pts[0].x.toFixed(1)} ${h - pad} Z" fill="url(#sparkGrad)"/>
           <path d="${linePath}" class="spark-line-anim" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      const midY = (pad + (h - pad)) / 2;
      const colW = dates.length === 1 ? w : (w - pad * 2) / Math.max(1, dates.length - 1);

      sparkWrap.innerHTML = `<svg viewBox="0 0 ${w} ${h + 15}" class="spark-svg" style="direction:ltr" aria-label="منحنى المبيعات لآخر 7 أيام نشطة">
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="${pad}" y1="${pad}" x2="${w - pad}" y2="${pad}" class="spark-gridline"/>
        <line x1="${pad}" y1="${midY.toFixed(1)}" x2="${w - pad}" y2="${midY.toFixed(1)}" class="spark-gridline"/>
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" class="spark-gridline"/>
        <text x="${w - pad}" y="${pad - 5}" text-anchor="end" fill="var(--text-3)" font-size="8.5" font-weight="700">${maxV.toLocaleString()}</text>
        ${areaHtml}
        <line class="spark-crosshair" x1="0" y1="${pad}" x2="0" y2="${h - pad}"/>
        ${pts.map((p, i) => {
        const left = Math.max(0, p.x - colW / 2);
        const right = Math.min(w, p.x + colW / 2);
        const rectW = Math.max(16, right - left);
        return `
          <g class="spark-hit-group" data-idx="${i}" tabindex="0" role="button" aria-label="${escapeHTML(p.date)}: ${p.v.toLocaleString()} دينار (${p.count} طلب)">
            <rect class="spark-hit-rect" x="${left.toFixed(1)}" y="0" width="${rectW.toFixed(1)}" height="${h + 14}"/>
            <circle class="spark-active-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7"/>
            <circle class="spark-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#38bdf8" stroke="#030712" stroke-width="1.5"/>
            <text x="${p.x.toFixed(1)}" y="${h + 10}" text-anchor="middle" fill="var(--text-3)" font-size="9" font-weight="700">${escapeHTML(p.label)}</text>
          </g>`;
      }).join('')}
      </svg>`;
      bindSparklineInteractions(sparkWrap);
    }
  }

  const barWrap = document.getElementById('govBarChartWrap');
  if (barWrap) {
    const safeRows = Array.isArray(govRows) ? govRows : [];
    const top5 = safeRows.slice(0, 5);
    if (!top5.length) {
      latestGovChartRows = [];
      barWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">لا توجد بيانات محافظات بعد</div>`;
    } else {
      const maxS = Math.max(...top5.map(r => r.sales), 1);
      const totalSalesAll = safeRows.reduce((s, r) => s + r.sales, 0);
      latestGovChartRows = top5.map(r => ({
        ...r,
        share: totalSalesAll > 0 ? Math.round((r.sales / totalSalesAll) * 100) : 0
      }));

      barWrap.innerHTML = `<div class="gov-bar-list">` + latestGovChartRows.map((r, i) => {
        const pct = r.sales > 0 ? Math.max(6, Math.round((r.sales / maxS) * 100)) : 0;
        const fillTone = r.retPct >= 40 ? 'danger' : r.retPct >= 25 ? 'warning' : '';
        return `<div class="gov-bar-row" data-idx="${i}" tabindex="0" role="button" aria-label="${escapeHTML(r.gov)}: ${r.sales.toLocaleString()} دينار، ${r.count} طلب، نسبة الراجع ${r.retPct}%">
          <div class="flex-between" style="margin-bottom:2px"><strong>${escapeHTML(r.gov)}</strong><span style="color:var(--cyan);font-weight:700">${r.sales.toLocaleString()} (${r.count})</span></div>
          <div class="progress-track" style="height:7px"><div class="progress-fill ${fillTone}" style="width:${pct}%"></div></div>
        </div>`;
      }).join('') + `</div>`;
      bindGovBarInteractions(barWrap);
    }
  }
}

function renderWallet() {
  document.getElementById('exchangeRateInput').value = getWalletSafeRate();
  const cfg = state.sheetConfig || {};
  document.getElementById('gasUrlInput').value = cfg.url || '';
  document.getElementById('gasSecretInput').value = cfg.secret || '';
  document.getElementById('gasSheetLinkInput').value = cfg.sheetLink || '';
  document.getElementById('gasAutoSyncCheck').checked = !!cfg.autoSync;
  const openBtn = document.getElementById('openSheetDirectBtn');
  const safeSheetUrl = /^https?:\/\//i.test((cfg.sheetLink || '').trim()) ? cfg.sheetLink.trim() : '';
  if (safeSheetUrl) { openBtn.href = safeSheetUrl; openBtn.classList.remove('hidden'); }
  else { openBtn.removeAttribute('href'); openBtn.classList.add('hidden'); }
  if (typeof refreshSyncIndicator === 'function') refreshSyncIndicator();

  const activeFin = activeItems(state.finances);
  const totalUsd = activeFin.reduce((s, i) => s + toUsd(i), 0);
  const laptopUsd = totalUsd * 0.6;
  const rawGoal = Number(state.laptopGoalUsd);
  const goal = (Number.isFinite(rawGoal) && rawGoal > 0) ? rawGoal : 400;
  const pct = Math.max(0, Math.min(100, Math.round((laptopUsd / goal) * 100)));

  if (document.getElementById('laptopSavedText')) animateOdometer('laptopSavedText', laptopUsd, v => '$' + v.toFixed(1));
  if (document.getElementById('bucket60')) animateOdometer('bucket60', laptopUsd, v => '$' + v.toFixed(1));
  if (document.getElementById('bucket30')) animateOdometer('bucket30', totalUsd * 0.3, v => '$' + v.toFixed(1));
  if (document.getElementById('bucket10')) animateOdometer('bucket10', totalUsd * 0.1, v => '$' + v.toFixed(1));

  const totalUnifiedEl = document.getElementById('totalUnifiedText');
  if (totalUnifiedEl) totalUnifiedEl.textContent = `إجمالي الدخل الموحد: $${totalUsd.toFixed(1)}`;
  const goalBtnEl = document.getElementById('laptopGoalBtnText');
  if (goalBtnEl) goalBtnEl.textContent = '$' + goal;
  const ringPctEl = document.getElementById('laptopRingPct');
  if (ringPctEl) ringPctEl.textContent = pct + '%';

  const circ = 289.03;
  const laptopRingEl = document.getElementById('laptopRingProg');
  if (laptopRingEl) {
    laptopRingEl.style.strokeDashoffset = circ - (pct / 100) * circ;
    laptopRingEl.closest('.ring-wrap')?.classList.toggle('is-complete', pct >= 100);
  }
  const remEl = document.getElementById('laptopRemainingText');
  if (remEl) {
    remEl.textContent = pct >= 100
      ? 'تم الوصول إلى هدف اللابتوب بالكامل! 🎉'
      : `متبقي للوصول للهدف: $${Math.max(0, goal - laptopUsd).toFixed(1)}`;
  }

  if (prevLaptopGoalPct !== null && prevLaptopGoalPct < 100 && pct >= 100) {
    celebrateMilestone('حقّقت هدف اللابتوب! 💻', `ادّخرت $${laptopUsd.toFixed(1)} من أصل $${goal}`, 'mega');
  }
  prevLaptopGoalPct = pct;

  const incListEl = document.getElementById('incomeList');
  if (incListEl) {
    incListEl.innerHTML = activeFin.length ? activeFin.map(i => {
      const amt = Number.isFinite(Number(i.amount)) ? Number(i.amount) : 0;
      const eq = toUsd(i).toFixed(1);
      const orig = i.currency === 'IQD' ? `${amt.toLocaleString()} د.ع` : `$${amt.toLocaleString()}`;
      return `<div class="card-soft flex-between" style="font-size:12.5px">
        <div>
          <strong style="color:var(--success)">${orig}</strong>
          ${i.currency === 'IQD' ? `<span class="pill pill-primary" style="margin-right:4px">≈ $${eq}</span>` : ''}
          <span> • ${escapeHTML(i.source)} (${escapeHTML(i.category || 'دخل')})</span>
          ${i.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(i.note)}</span>` : ''}
        </div>
        <div class="flex-row">
          <span style="font-size:12px; color:var(--text-3)">${escapeHTML(i.date)}</span>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-income" data-id="${escapeHTML(i.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-income" data-id="${escapeHTML(i.id)}">حذف</button>
        </div>
      </div>`;
    }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي دخل بعد.</div>`;
  }

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = Math.round(scoped.reduce((s, o) => s + Math.max(0, Number(o.total) || 0), 0));
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = Math.round(delivered.reduce((s, o) => s + Math.max(0, Number(o.total) || 0), 0));
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  const analytics = computeGovAnalytics(scoped);
  const topSellEl = document.getElementById('topSellingGovText');
  if (topSellEl) {
    topSellEl.textContent = analytics.topSelling
      ? `${analytics.topSelling.gov} (${analytics.topSelling.count} طلب • ${analytics.topSelling.sales.toLocaleString()})`
      : 'لا توجد بيانات';
  }
  const topRetEl = document.getElementById('topReturnGovText');
  if (topRetEl) {
    topRetEl.textContent = analytics.topReturn
      ? `${analytics.topReturn.gov} (${analytics.topReturn.returned} راجع • ${analytics.topReturn.retPct}%)`
      : 'لا يوجد راجع 🎉';
  }

  renderCharts(scoped, analytics.rows);

  const reportEl = document.getElementById('weeklyReportBox');
  if (reportEl) {
    reportEl.value = buildWeeklyReport();
  }
  if (typeof renderCommissions === 'function') renderCommissions();
  if (typeof renderProfitabilityAndExpenses === 'function') renderProfitabilityAndExpenses();
}

// Orders dated within the last 7 days (today included), independent of the month filter.
function buildWeeklyReport() {
  const to = getLocalDateStr();
  const start = new Date();
  start.setDate(start.getDate() - 6);
  const from = getLocalDateStr(start);
  const week = activeItems(state.orders).filter(o =>
    (state.activeStoreId === 'all' || o.storeId === state.activeStoreId) &&
    o.date >= from && o.date <= to
  );
  const sum = list => Math.round(list.reduce((s, o) => s + Math.max(0, Number(o.total) || 0), 0));
  const delivered = week.filter(o => o.status === 'تم التوصيل');
  const returned = week.filter(o => o.status === 'راجع');
  const retPct = week.length ? Math.round((returned.length / week.length) * 100) : 0;
  const analytics = computeGovAnalytics(week);
  return `📊 التقرير الأسبوعي (${state.activeStoreId === 'all' ? 'كل المتاجر' : getStoreName(state.activeStoreId)}):\n` +
    `الفترة: ${from} إلى ${to}\n` +
    `1. إجمالي الطلبات: ${week.length} طلب (المبيعات: ${sum(week).toLocaleString()}).\n` +
    `2. تم التوصيل: ${delivered.length} طلب (المحصّل: ${sum(delivered).toLocaleString()}).\n` +
    `3. الطلبات الراجعة: ${returned.length} طلب (نسبة الراجع: ${retPct}%).\n` +
    `4. أعلى محافظة مبيعاً: ${analytics.topSelling ? `${analytics.topSelling.gov} (${analytics.topSelling.sales.toLocaleString()})` : 'لا يوجد'}.\n` +
    `5. أعلى محافظة في نسبة الراجع: ${analytics.topReturn ? `${analytics.topReturn.gov} (${analytics.topReturn.retPct}%)` : 'لا يوجد راجع'}.`;
}

function renderBackupBanner() {
  const banner = document.getElementById('backupBanner');
  const now = Date.now();
  const lastSafe = Math.max(state.lastBackupAt || 0, state.sheetConfig?.lastSyncAt || 0);
  if (state.backupSnoozeUntil && now < state.backupSnoozeUntil) { banner.classList.add('hidden'); return; }
  const hasData = ['orders', 'followUps', 'prospects', 'products', 'finances', 'expenses'].some(k => activeItems(state[k]).length > 0);
  const daysSince = lastSafe ? Math.floor((now - lastSafe) / 86400000) : null;
  if ((daysSince !== null && daysSince >= 3) || (daysSince === null && hasData)) {
    document.getElementById('backupBannerMsg').textContent = daysSince === null
      ? 'لديك بيانات مسجلة ولم تحفظ نسخة احتياطية أو تزامنها مع Google Sheets بعد!'
      : `مرّ ${daysSince} أيام منذ آخر نسخة احتياطية محلية.`;
    banner.classList.remove('hidden');
  } else banner.classList.add('hidden');
}

function renderQuotaMonitor() {
  const label = document.getElementById('quotaText'), bar = document.getElementById('quotaBar');
  if (label) label.textContent = 'الحفظ سحابي — لا تُخزن السجلات في المتصفح';
  if (bar) bar.style.width = '0%';
}

function renderStoresModalList() {
  const stores = getActiveStores();
  document.getElementById('storesModalList').innerHTML = stores.map(s => `
    <div class="card-soft flex-between">
      <div>
        <strong style="font-size:13.5px">${escapeHTML(s.name)}</strong>
        <div style="font-size:12px; color:var(--text-3)">داخل ${escapeHTML(s.localGov)}: ${Number(s.localFee).toLocaleString()} • باقي المحافظات: ${Number(s.outsideFee).toLocaleString()}</div>
        <div style="font-size:12px; color:var(--cyan)">الراتب: ${Number(s.monthlySalary || 0) ? (s.salaryCurrency === 'USD' ? '$' + s.monthlySalary : Number(s.monthlySalary).toLocaleString() + ' د.ع') : '—'} • عمولة/طلب: ${Number(s.commPerOrder || 0).toLocaleString()} د.ع${Number(s.commPct || 0) > 0 ? ` • نسبة: ${s.commPct}%` : ''}</div>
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
  const a = document.createElement('a'); a.href = url; a.download = `sales_dashboard_backup_${getLocalDateStr()}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  playSound('click'); showToast('تم تصدير النسخة الاحتياطية JSON الآمنة!');
}
