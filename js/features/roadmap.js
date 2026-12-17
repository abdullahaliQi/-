/* =========================================================
   13. RENDER FUNCTIONS: ROADMAP, COMPASS & EXPANDED GUIDES (v4.5)
   ========================================================= */
let prevPlanCompletionPct = null;
const prevDayCompletionMap = {};

function renderCompass() {
  const w = Number(state.compass.work || 0), t = Number(state.compass.tech || 0);
  const total = w + t;
  const pct = Math.min(100, Math.round((total / 40) * 100));
  document.getElementById('compassTotalPill').textContent = `${total} / 40 ساعة`;
  document.getElementById('compassRingPct').textContent = pct + '%';
  const circ = 289.03;
  const ringEl = document.getElementById('compassRingProg');
  ringEl.style.strokeDashoffset = circ - (pct / 100) * circ;
  ringEl.closest('.ring-wrap')?.classList.toggle('is-complete', pct >= 100 && w <= 25 && t >= 15);

  document.getElementById('workHoursLabel').textContent = `${w} / 25 ساعة`;
  document.getElementById('techHoursLabel').textContent = `${t} / 15 ساعة`;
  const wBar = document.getElementById('workHoursBar');
  wBar.style.width = Math.min(100, Math.round((w / 25) * 100)) + '%';
  wBar.className = 'progress-fill' + (w > 25 ? ' danger' : '');
  const tBar = document.getElementById('techHoursBar');
  tBar.style.width = Math.min(100, Math.round((t / 15) * 100)) + '%';
  tBar.className = 'progress-fill ' + (t < 15 ? 'warning' : 'success');

  const alertEl = document.getElementById('goldenTrapAlert');
  if (w > 25 || t < 15) {
    const r = [];
    if (w > 25) r.push('تجاوزت 25 ساعة عمل');
    if (t < 15) r.push('الدراسة التقنية أقل من 15 ساعة');
    document.getElementById('goldenTrapText').textContent = `تحذير الفخ الذهبي: ${r.join(' و')}!`;
    alertEl.classList.remove('hidden');
  } else alertEl.classList.add('hidden');
}

function renderRoadmap() {
  let total = 0, done = 0;
  let newlyCompletedDay = null;

  state.days.forEach(d => {
    const dTotal = d.tasks.length;
    const dDone = d.tasks.filter(t => t.done).length;
    const dPct = dTotal ? Math.round((dDone / dTotal) * 100) : 0;
    total += dTotal;
    done += dDone;

    if (prevDayCompletionMap[d.id] !== undefined && prevDayCompletionMap[d.id] < 100 && dPct === 100 && dTotal > 0) {
      newlyCompletedDay = d;
    }
    prevDayCompletionMap[d.id] = dPct;
  });

  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('headerPlanPct').textContent = pct + '%';
  document.getElementById('planPctBig').textContent = pct + '%';
  document.getElementById('planCountSub').textContent = `${done} من ${total} مهمة`;

  const planBar = document.getElementById('planProgressBar');
  planBar.style.width = pct + '%';
  planBar.className = 'progress-fill' + (pct === 100 && total > 0 ? ' is-complete' : '');

  if (prevPlanCompletionPct !== null) {
    if (prevPlanCompletionPct < 100 && pct === 100 && total > 0) {
      pulseElement(planBar, 'is-pulsing', 1000);
      celebrateMilestone('أنجزت خارطة الـ 10 أيام! 🎉', 'جميع المهام مكتملة بنجاح', 'mega');
    } else if (newlyCompletedDay) {
      pulseElement(planBar, 'is-pulsing', 900);
      celebrateMilestone(`أنجزت اليوم ${newlyCompletedDay.id}! 🏆`, newlyCompletedDay.title, 'normal');
    }
  }
  prevPlanCompletionPct = pct;

  document.getElementById('dayFilterStrip').innerHTML =
    `<button type="button" class="chip ${activeDayFilter === 'all' ? 'active' : ''}" data-action="filter-day" data-day="all">الكل</button>` +
    state.days.map(d => {
      const dp = d.tasks.length ? Math.round((d.tasks.filter(t => t.done).length / d.tasks.length) * 100) : 0;
      return `<button type="button" class="chip ${activeDayFilter === d.id ? 'active' : ''}" data-action="filter-day" data-day="${d.id}">يوم ${d.id} (${dp}%)</button>`;
    }).join('');

  const q = (document.getElementById('planSearch').value || '').trim().toLowerCase();
  const daysToShow = q ? state.days : (activeDayFilter === 'all' ? state.days : state.days.filter(d => d.id === activeDayFilter));

  let html = '';
  daysToShow.forEach(day => {
    const matched = day.tasks.filter(t => {
      if (!q) return true;
      const g = t.guide || {};
      const diagText = (g.dialogues || []).map(x => `${x.title} ${x.client} ${x.you}`).join(' ');
      const tplText = (g.templates || []).map(x => `${x.label} ${x.content}`).join(' ');
      return [t.title, g.deliverable, g.verify, g.tip, ...(g.steps || []), ...(g.mistakes || []), diagText, tplText].join(' ').toLowerCase().includes(q);
    });
    if (!matched.length) return;
    const dDone = day.tasks.filter(t => t.done).length;
    const dPct = day.tasks.length ? Math.round((dDone / day.tasks.length) * 100) : 0;

    html += `<div class="stack-sm">
      <div class="day-header-box stack-sm">
        <div class="flex-between">
          <div><strong style="font-size:14.5px; color:var(--cyan)">${escapeHTML(day.title)}</strong><div style="font-size:12px; color:var(--text-3)">${escapeHTML(day.subtitle)}</div></div>
          <span class="pill ${dPct === 100 ? 'pill-success' : 'pill-primary'}">${dPct === 100 ? '<span class="pill-dot"></span>' : ''}${dDone} / ${day.tasks.length} (${dPct}%)</span>
        </div>
        <div class="progress-track" style="height:6px"><div class="progress-fill ${dPct === 100 ? 'is-complete' : ''}" style="width:${dPct}%"></div></div>
      </div>
      ${matched.map(t => {
        const tm = timers[t.id] || { remainingMs: t.min * 60000, running: false, endTime: null };
        const remMs = tm.running ? Math.max(0, tm.endTime - Date.now()) : tm.remainingMs;
        const g = t.guide || {};
        const hasExtras = ((g.templates || []).length + (g.dialogues || []).length);
        return `<div id="task-card-${escapeHTML(t.id)}" class="task-card ${t.done ? 'done' : ''}">
          <div class="task-row">
            <input type="checkbox" class="task-check" ${t.done ? 'checked' : ''} data-action="toggle-task" data-day="${day.id}" data-id="${escapeHTML(t.id)}" />
            <div style="flex:1; min-width:0" class="stack-sm">
              <div class="flex-between"><p class="task-title">${escapeHTML(t.title)}</p><span class="pill ${t.type === 'side' ? 'pill-warning' : 'pill-primary'}">${t.type === 'side' ? 'جانبية' : 'أساسية'} • ${t.min} د</span></div>
              ${g.deliverable ? `<p class="task-preview-line">🎯 ${escapeHTML(g.deliverable)}</p>` : ''}
              <div class="flex-between">
                <div class="flex-row">
                  <button type="button" class="btn btn-sm btn-primary" data-action="open-guide" data-day="${day.id}" data-id="${escapeHTML(t.id)}">📖 الدليل الشامل${hasExtras ? ` (${hasExtras} قوالب)` : ''}</button>
                  <div class="timer-box">
                    <span id="timer-${escapeHTML(t.id)}" class="timer-digits">${formatMs(remMs)}</span>
                    <button type="button" class="btn btn-sm ${tm.running ? 'btn-orange' : 'btn-soft'}" data-action="toggle-timer" data-id="${escapeHTML(t.id)}" data-min="${t.min}">${tm.running ? 'إيقاف' : 'مؤقت'}</button>
                    <button type="button" class="btn btn-sm btn-soft" data-action="reset-timer" data-id="${escapeHTML(t.id)}" data-min="${t.min}">↺</button>
                  </div>
                </div>
                ${t.custom ? `<button type="button" class="btn btn-sm btn-danger-soft" data-action="del-custom-task" data-day="${day.id}" data-id="${escapeHTML(t.id)}">حذف</button>` : ''}
              </div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  });
  document.getElementById('planTasksContainer').innerHTML = html || `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد مهام مطابقة.</div>`;
}

function openGuideModal(dayId, taskId) {
  const day = state.days.find(d => d.id === Number(dayId));
  const task = day?.tasks.find(t => t.id === taskId);
  if (!task) return;
  const g = task.guide || { deliverable: 'إنجاز المهمة.', device: 'الهاتف/التابلت', steps: [task.note || 'نفّذ المهمة.'], templates: [], dialogues: [], mistakes: [], verify: 'التحقق من الإنجاز.', tip: 'الاستمرارية سر النجاح.' };
  currentGuideTemplates = g.templates || [];
  currentGuideDialogues = g.dialogues || [];

  document.getElementById('guideMeta').textContent = `اليوم ${day.id} • ${task.min} دقيقة • الدليل التنفيذي الشامل`;
  document.getElementById('guideTitle').textContent = task.title;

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

  document.getElementById('guideBody').innerHTML = html;
  const doneBtn = document.getElementById('guideDoneBtn');
  doneBtn.textContent = task.done ? '✓ مكتملة (إلغاء الإكمال)' : '✓ إتمام المهمة الآن';
  doneBtn.className = task.done ? 'btn btn-soft' : 'btn btn-success';
  doneBtn.dataset.action = 'toggle-task-modal'; doneBtn.dataset.day = day.id; doneBtn.dataset.id = task.id;
  openModal('guideModal');
}

function jumpToNextUnfinishedTask() {
  for (const d of state.days) {
    const nextTask = d.tasks.find(t => !t.done);
    if (nextTask) {
      activeDayFilter = d.id;
      document.getElementById('planSearch').value = '';
      renderRoadmap();
      const el = document.getElementById('task-card-' + nextTask.id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      openGuideModal(d.id, nextTask.id);
      return;
    }
  }
  celebrateMilestone('أنجزت خارطة الـ 10 أيام! 🎉', 'جميع المهام مكتملة بنجاح', 'mega');
  showToast('🎉 مبروك! أكملت جميع مهام خارطة الـ 10 أيام!');
}
