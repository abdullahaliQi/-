/* =========================================================
   13. RENDER FUNCTIONS: ROADMAP, COMPASS & EXPANDED GUIDES (v4.5-perf)
   ========================================================= */
let prevPlanCompletionPct = null;
const prevDayCompletionMap = {};
const taskSearchCache = new WeakMap();
let lastCompassSig = '';

function getTaskSearchText(t) {
  const g = t.guide || {};
  const sig = `${t.title || ''}|${g.deliverable || ''}|${g.verify || ''}|${g.tip || ''}|${(g.steps || []).length}|${(g.templates || []).length}|${(g.dialogues || []).length}|${(g.mistakes || []).length}`;
  const cached = taskSearchCache.get(t);
  if (cached && cached.sig === sig) return cached.text;
  const diagText = (g.dialogues || []).map(x => `${x.title} ${x.client} ${x.you}`).join(' ');
  const tplText = (g.templates || []).map(x => `${x.label} ${x.content}`).join(' ');
  const text = [t.title, g.deliverable, g.verify, g.tip, ...(g.steps || []), ...(g.mistakes || []), diagText, tplText]
    .join(' ')
    .toLowerCase();
  taskSearchCache.set(t, { sig, text });
  return text;
}

function computeRoadmapStats() {
  let total = 0, done = 0;
  let newlyCompletedDay = null;
  const days = Array.isArray(state.days) ? state.days : [];
  const dayStats = [];

  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const tasks = Array.isArray(d.tasks) ? d.tasks : [];
    const dTotal = tasks.length;
    let dDone = 0;
    for (let j = 0; j < dTotal; j++) {
      if (tasks[j].done) dDone++;
    }
    const dPct = dTotal ? Math.round((dDone / dTotal) * 100) : 0;
    total += dTotal;
    done += dDone;

    if (prevDayCompletionMap[d.id] !== undefined && prevDayCompletionMap[d.id] < 100 && dPct === 100 && dTotal > 0) {
      newlyCompletedDay = d;
    }
    prevDayCompletionMap[d.id] = dPct;
    dayStats.push({ day: d, id: d.id, dDone, dTotal, dPct });
  }

  const pct = total ? Math.round((done / total) * 100) : 0;
  const completedPlan = prevPlanCompletionPct !== null && prevPlanCompletionPct < 100 && pct === 100 && total > 0;
  prevPlanCompletionPct = pct;

  return { total, done, pct, dayStats, newlyCompletedDay, completedPlan };
}

function renderDayFilterStrip(dayStats) {
  const strip = document.getElementById('dayFilterStrip');
  if (!strip) return;

  const expectedKeys = ['all', ...dayStats.map(s => String(s.id))];
  const existing = strip.querySelectorAll('button[data-action="filter-day"]');
  let canPatch = existing.length === expectedKeys.length;
  if (canPatch) {
    for (let i = 0; i < expectedKeys.length; i++) {
      if (existing[i].dataset.day !== expectedKeys[i]) {
        canPatch = false;
        break;
      }
    }
  }

  if (!canPatch) {
    strip.innerHTML =
      `<button type="button" class="chip ${activeDayFilter === 'all' ? 'active' : ''}" data-action="filter-day" data-day="all" aria-pressed="${activeDayFilter === 'all'}">الكل</button>` +
      dayStats.map(s => {
        const isAct = activeDayFilter === s.id;
        return `<button type="button" class="chip ${isAct ? 'active' : ''}" data-action="filter-day" data-day="${s.id}" aria-pressed="${isAct}">يوم ${s.id} (${s.dPct}%)</button>`;
      }).join('');
    return;
  }

  for (let i = 0; i < existing.length; i++) {
    const btn = existing[i];
    const key = btn.dataset.day;
    const isAct = key === 'all' ? activeDayFilter === 'all' : activeDayFilter === Number(key);
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    if (key !== 'all') {
      const s = dayStats[i - 1];
      const nextLabel = `يوم ${s.id} (${s.dPct}%)`;
      if (btn.textContent !== nextLabel) btn.textContent = nextLabel;
    }
  }
}

function updatePlanSummaryUI(stats) {
  const pctStr = stats.pct + '%';
  const hdrEl = document.getElementById('headerPlanPct');
  if (hdrEl && hdrEl.textContent !== pctStr) hdrEl.textContent = pctStr;
  const bigEl = document.getElementById('planPctBig');
  if (bigEl && bigEl.textContent !== pctStr) bigEl.textContent = pctStr;
  const subEl = document.getElementById('planCountSub');
  const subStr = `${stats.done} من ${stats.total} مهمة`;
  if (subEl && subEl.textContent !== subStr) subEl.textContent = subStr;

  const planBar = document.getElementById('planProgressBar');
  if (planBar) {
    if (planBar.style.width !== pctStr) planBar.style.width = pctStr;
    planBar.classList.toggle('is-complete', stats.pct === 100 && stats.total > 0);
  }

  if (stats.completedPlan) {
    pulseElement(planBar, 'is-pulsing', 1000);
    celebrateMilestone('أنجزت خارطة الـ 10 أيام! 🎉', 'جميع المهام مكتملة بنجاح', 'mega');
  } else if (stats.newlyCompletedDay) {
    pulseElement(planBar, 'is-pulsing', 900);
    celebrateMilestone(`أنجزت اليوم ${stats.newlyCompletedDay.id}! 🏆`, stats.newlyCompletedDay.title, 'normal');
  }
}

function renderCompass() {
  const w = Number(state.compass?.work || 0);
  const t = Number(state.compass?.tech || 0);
  const sig = `${w}|${t}`;
  if (sig === lastCompassSig) return;
  lastCompassSig = sig;

  const total = w + t;
  const pct = Math.min(100, Math.round((total / 40) * 100));

  const pillEl = document.getElementById('compassTotalPill');
  if (pillEl) pillEl.textContent = `${total} / 40 ساعة`;
  const ringPctEl = document.getElementById('compassRingPct');
  if (ringPctEl) ringPctEl.textContent = pct + '%';

  const circ = 289.03;
  const ringEl = document.getElementById('compassRingProg');
  if (ringEl) {
    ringEl.style.strokeDashoffset = circ - (pct / 100) * circ;
    ringEl.closest('.ring-wrap')?.classList.toggle('is-complete', pct >= 100 && w <= 25 && t >= 15);
  }

  const wLbl = document.getElementById('workHoursLabel');
  if (wLbl) wLbl.textContent = `${w} / 25 ساعة`;
  const tLbl = document.getElementById('techHoursLabel');
  if (tLbl) tLbl.textContent = `${t} / 15 ساعة`;

  const wBar = document.getElementById('workHoursBar');
  if (wBar) {
    wBar.style.width = Math.min(100, Math.round((w / 25) * 100)) + '%';
    wBar.classList.toggle('danger', w > 25);
  }
  const tBar = document.getElementById('techHoursBar');
  if (tBar) {
    tBar.style.width = Math.min(100, Math.round((t / 15) * 100)) + '%';
    tBar.classList.toggle('warning', t < 15);
    tBar.classList.toggle('success', t >= 15);
  }

  const alertEl = document.getElementById('goldenTrapAlert');
  if (alertEl) {
    if (w > 25 || t < 15) {
      const r = [];
      if (w > 25) r.push('تجاوزت 25 ساعة عمل');
      if (t < 15) r.push('الدراسة التقنية أقل من 15 ساعة');
      const txtEl = document.getElementById('goldenTrapText');
      if (txtEl) txtEl.textContent = `تحذير الفخ الذهبي: ${r.join(' و')}!`;
      alertEl.classList.remove('hidden');
    } else {
      alertEl.classList.add('hidden');
    }
  }
}

function updateTaskTimerUI(taskId, mins) {
  const digitsEl = document.getElementById('timer-' + taskId);
  const btnEl = document.getElementById('timer-btn-' + taskId);
  if (!digitsEl || !btnEl) return false;

  const tm = timers[taskId] || { remainingMs: mins * 60000, running: false, endTime: null };
  const remMs = tm.running ? Math.max(0, tm.endTime - Date.now()) : tm.remainingMs;
  const formatted = formatMs(remMs);
  if (digitsEl.textContent !== formatted) digitsEl.textContent = formatted;

  const label = tm.running ? 'إيقاف' : 'مؤقت';
  if (btnEl.textContent !== label) btnEl.textContent = label;
  btnEl.classList.toggle('btn-orange', !!tm.running);
  btnEl.classList.toggle('btn-soft', !tm.running);
  return true;
}

function syncTaskCompletionUI(dayId, taskId) {
  const targetDayId = Number(dayId);
  const day = (state.days || []).find(d => d.id === targetDayId);
  const task = day?.tasks.find(t => t.id === taskId);
  if (!day || !task) return null;

  const stats = computeRoadmapStats();
  updatePlanSummaryUI(stats);
  renderDayFilterStrip(stats.dayStats);

  const ds = stats.dayStats.find(s => s.id === targetDayId);
  if (ds) {
    const dayPill = document.getElementById('day-pill-' + targetDayId);
    if (dayPill) {
      dayPill.classList.toggle('pill-success', ds.dPct === 100);
      dayPill.classList.toggle('pill-primary', ds.dPct !== 100);
      dayPill.innerHTML = `${ds.dPct === 100 ? '<span class="pill-dot"></span>' : ''}${ds.dDone} / ${ds.dTotal} (${ds.dPct}%)`;
    }
    const dayBar = document.getElementById('day-bar-' + targetDayId);
    if (dayBar) {
      const w = ds.dPct + '%';
      if (dayBar.style.width !== w) dayBar.style.width = w;
      dayBar.classList.toggle('is-complete', ds.dPct === 100);
    }
  }

  const card = document.getElementById('task-card-' + taskId);
  if (card) {
    card.classList.toggle('done', !!task.done);
    const cb = card.querySelector('input[data-action="toggle-task"]');
    if (cb && cb.checked !== !!task.done) cb.checked = !!task.done;
  }

  return {
    done: !!task.done,
    completedDay: !!stats.newlyCompletedDay,
    completedPlan: !!stats.completedPlan
  };
}

function renderRoadmap() {
  const stats = computeRoadmapStats();
  updatePlanSummaryUI(stats);
  renderDayFilterStrip(stats.dayStats);

  const container = document.getElementById('planTasksContainer');
  if (!container) return;

  const q = (document.getElementById('planSearch')?.value || '').trim().toLowerCase();
  const daysToShow = q
    ? stats.dayStats
    : (activeDayFilter === 'all' ? stats.dayStats : stats.dayStats.filter(s => s.id === activeDayFilter));

  const now = Date.now();
  let html = '';
  for (let i = 0; i < daysToShow.length; i++) {
    const { day, dDone, dTotal, dPct } = daysToShow[i];
    const matched = q
      ? (day.tasks || []).filter(t => getTaskSearchText(t).includes(q))
      : (day.tasks || []);
    if (!matched.length) continue;

    html += `<div class="stack-sm">
      <div class="day-header-box stack-sm">
        <div class="flex-between">
          <div><strong style="font-size:14.5px; color:var(--cyan)">${escapeHTML(day.title)}</strong><div style="font-size:12px; color:var(--text-3)">${escapeHTML(day.subtitle)}</div></div>
          <span id="day-pill-${day.id}" class="pill ${dPct === 100 ? 'pill-success' : 'pill-primary'}">${dPct === 100 ? '<span class="pill-dot"></span>' : ''}${dDone} / ${dTotal} (${dPct}%)</span>
        </div>
        <div class="progress-track" style="height:6px"><div id="day-bar-${day.id}" class="progress-fill ${dPct === 100 ? 'is-complete' : ''}" style="width:${dPct}%"></div></div>
      </div>
      ${matched.map(t => {
        const tm = timers[t.id] || { remainingMs: t.min * 60000, running: false, endTime: null };
        const remMs = tm.running ? Math.max(0, tm.endTime - now) : tm.remainingMs;
        const g = t.guide || {};
        const hasExtras = ((g.templates || []).length + (g.dialogues || []).length);
        const safeId = escapeHTML(t.id);
        return `<div id="task-card-${safeId}" class="task-card ${t.done ? 'done' : ''}">
          <div class="task-row">
            <input type="checkbox" class="task-check" ${t.done ? 'checked' : ''} data-action="toggle-task" data-day="${day.id}" data-id="${safeId}" />
            <div style="flex:1; min-width:0" class="stack-sm">
              <div class="flex-between"><p class="task-title">${escapeHTML(t.title)}</p><span class="pill ${t.type === 'side' ? 'pill-warning' : 'pill-primary'}">${t.type === 'side' ? 'جانبية' : 'أساسية'} • ${t.min} د</span></div>
              ${g.deliverable ? `<p class="task-preview-line">🎯 ${escapeHTML(g.deliverable)}</p>` : ''}
              <div class="flex-between">
                <div class="flex-row">
                  <button type="button" class="btn btn-sm btn-primary" data-action="open-guide" data-day="${day.id}" data-id="${safeId}">📖 الدليل الشامل${hasExtras ? ` (${hasExtras} قوالب)` : ''}</button>
                  <div class="timer-box">
                    <span id="timer-${safeId}" class="timer-digits">${formatMs(remMs)}</span>
                    <button type="button" id="timer-btn-${safeId}" class="btn btn-sm ${tm.running ? 'btn-orange' : 'btn-soft'}" data-action="toggle-timer" data-id="${safeId}" data-min="${t.min}">${tm.running ? 'إيقاف' : 'مؤقت'}</button>
                    <button type="button" class="btn btn-sm btn-soft" data-action="reset-timer" data-id="${safeId}" data-min="${t.min}">↺</button>
                  </div>
                </div>
                ${t.custom ? `<button type="button" class="btn btn-sm btn-danger-soft" data-action="del-custom-task" data-day="${day.id}" data-id="${safeId}">حذف</button>` : ''}
              </div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  }
  container.innerHTML = html || `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد مهام مطابقة.</div>`;
}

function openGuideModal(dayId, taskId) {
  const day = state.days.find(d => d.id === Number(dayId));
  const task = day?.tasks.find(t => t.id === taskId);
  if (!task) return;
  const g = task.guide || { deliverable: 'إنجاز المهمة.', device: 'الهاتف/التابلت', steps: [task.note || 'نفّذ المهمة.'], templates: [], dialogues: [], mistakes: [], verify: 'التحقق من الإنجاز.', tip: 'الاستمرارية سر النجاح.' };
  currentGuideTemplates = g.templates || [];
  currentGuideDialogues = g.dialogues || [];

  const metaEl = document.getElementById('guideMeta');
  if (metaEl) metaEl.textContent = `اليوم ${day.id} • ${task.min} دقيقة • الدليل التنفيذي الشامل`;
  const titleEl = document.getElementById('guideTitle');
  if (titleEl) titleEl.textContent = task.title;

  let html = `
    <div class="grid-2">
      <div class="card-soft"><div class="kpi-label" style="color:var(--cyan)">🎯 المخرج العملي النهائي</div><div style="font-size:13px;font-weight:700;margin-top:4px">${escapeHTML(g.deliverable)}</div></div>
      <div class="card-soft"><div class="kpi-label">📱 الجهاز وطريقة العمل الأنسب</div><div style="font-size:13px;font-weight:700;margin-top:4px">${escapeHTML(g.device)}</div></div>
    </div>
    <div class="stack-sm">
      <strong style="font-size:13.5px; color:var(--cyan)">🪜 الخطوات التطبيقية التفصيلية:</strong>
      ${(g.steps || []).map((s, i) => `<div class="step-item"><span class="step-num">${i + 1}</span><span>${escapeHTML(s)}</span></div>`).join('')}
    </div>`;

  if (currentGuideDialogues.length) {
    html += `<div class="stack-sm"><strong style="font-size:13.5px; color:var(--cyan)">💬 محاكاة حوار عملي (كيف تتصرف في الواقع):</strong>` + currentGuideDialogues.map((dg, i) => `
      <div class="dialogue-card">
        <div class="dialogue-head">
          <span>${escapeHTML(dg.title)}</span>
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-guide-diag" data-idx="${i}">نسخ ردك 📋</button>
        </div>
        <div class="dialogue-body">
          <div class="chat-bubble-client">${escapeHTML(dg.client)}</div>
          <div class="chat-bubble-you" style="white-space:pre-line">${escapeHTML(dg.you)}</div>
        </div>
      </div>
    `).join('') + `</div>`;
  }

  if (currentGuideTemplates.length) {
    html += `<div class="stack-sm"><strong style="font-size:13.5px; color:var(--cyan)">📋 نصوص ومعادلات جاهزة للنسخ المباشر:</strong>` + currentGuideTemplates.map((tpl, i) => `
      <div class="template-block"><div class="template-head"><span>${escapeHTML(tpl.label)}</span><button type="button" class="btn btn-sm btn-primary" data-action="copy-guide-tpl" data-idx="${i}">نسخ 📋</button></div><pre class="template-pre" dir="auto">${escapeHTML(tpl.content)}</pre></div>
    `).join('') + `</div>`;
  }

  if (g.mistakes && g.mistakes.length) {
    html += `<div class="card-soft stack-sm" style="background:var(--danger-soft); border-color:rgba(244,63,94,0.35)">
      <div class="kpi-label" style="color:var(--danger)">🚫 أخطاء شائعة تجنبها في هذه المهمة:</div>
      ${g.mistakes.map(m => `<div style="font-size:12.5px">• ${escapeHTML(m)}</div>`).join('')}
    </div>`;
  }

  html += `<div class="grid-2">
    <div class="card-soft" style="background:var(--success-soft)"><div class="kpi-label" style="color:var(--success)">✅ معيار التحقق من الإنجاز</div><div style="font-size:12.5px;margin-top:4px">${escapeHTML(g.verify)}</div></div>
    <div class="card-soft" style="background:var(--warning-soft)"><div class="kpi-label" style="color:var(--warning)">💡 خلاصة الخبرة العملية</div><div style="font-size:12.5px;margin-top:4px">${escapeHTML(g.tip)}</div></div>
  </div>`;

  const bodyEl = document.getElementById('guideBody');
  if (bodyEl) bodyEl.innerHTML = html;
  const doneBtn = document.getElementById('guideDoneBtn');
  if (doneBtn) {
    doneBtn.textContent = task.done ? '✓ مكتملة (إلغاء الإكمال)' : '✓ إتمام المهمة الآن';
    doneBtn.className = task.done ? 'btn btn-soft' : 'btn btn-success';
    doneBtn.dataset.action = 'toggle-task-modal'; doneBtn.dataset.day = day.id; doneBtn.dataset.id = task.id;
  }
  openModal('guideModal');
}

function jumpToNextUnfinishedTask() {
  for (const d of state.days) {
    const nextTask = d.tasks.find(t => !t.done);
    if (nextTask) {
      const searchEl = document.getElementById('planSearch');
      const hadSearch = !!(searchEl && searchEl.value !== '');
      const needsRender = activeDayFilter !== d.id || hadSearch || !document.getElementById('task-card-' + nextTask.id);
      activeDayFilter = d.id;
      if (searchEl) searchEl.value = '';
      if (typeof cancelPendingSearchDebounce === 'function') cancelPendingSearchDebounce('plan');
      if (needsRender) renderRoadmap();
      const el = document.getElementById('task-card-' + nextTask.id);
      if (el) {
        const instant = (state && state.theme === 'lite') || (typeof prefersReducedMotion === 'function' && prefersReducedMotion());
        el.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'center' });
      }
      openGuideModal(d.id, nextTask.id);
      return;
    }
  }
  celebrateMilestone('أنجزت خارطة الـ 10 أيام! 🎉', 'جميع المهام مكتملة بنجاح', 'mega');
  showToast('🎉 مبروك! أكملت جميع مهام خارطة الـ 10 أيام!');
}
