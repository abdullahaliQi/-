/* =========================================================
   15. RENDER FUNCTIONS: HESITANT QUEUE, OBJECTIONS & B2B CRM (v5.1)
   ========================================================= */
let _salesPendingLeadConv = null;
let _salesLastConvertClick = { id: '', ts: 0 };

function _salesLeadCreatedMs(lead) {
  if (typeof _salesParseMs === 'function') return _salesParseMs(lead?.createdAt, lead?.date);
  const v = lead?.createdAt;
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
  if (typeof v === 'string' && v.trim()) {
    const t = Date.parse(v.trim());
    if (Number.isFinite(t) && t > 0) return t;
  }
  return 0;
}

function convertLeadToOrder(id) {
  const now = Date.now();
  const targetId = String(id ?? '');
  if (!targetId) return;
  if (_salesLastConvertClick.id === targetId && (now - _salesLastConvertClick.ts) < 600) return;
  _salesLastConvertClick = { id: targetId, ts: now };

  const l = activeItems(state.followUps).find(x => String(x.id) === targetId);
  if (!l) { showToast('تعذّر العثور على المتردد (ربما حُذف بالفعل)'); return; }

  // التأكد من تعبئة قائمة المتاجر قبل تعيين متجر المتردد
  const ordStoreCheck = document.getElementById('ordStore');
  if (ordStoreCheck && !ordStoreCheck.options.length && typeof renderStoreSelects === 'function') {
    renderStoreSelects();
  }

  if (typeof resetOrderForm === 'function') resetOrderForm();
  const editOrdEl = document.getElementById('editOrdId');
  if (editOrdEl) editOrdEl.value = '';

  const custEl = document.getElementById('ordCustomer');
  const phoneEl = document.getElementById('ordPhone');
  const altPhoneEl = document.getElementById('ordAltPhone');
  const itemEl = document.getElementById('ordItem');
  const storeEl = document.getElementById('ordStore');
  const govEl = document.getElementById('ordGov');
  const areaEl = document.getElementById('ordArea');
  const notesEl = document.getElementById('ordNotes');

  const cleanPhone = l.phone
    ? (typeof _salesFormatIraqiPhone === 'function' ? _salesFormatIraqiPhone(l.phone) : String(l.phone).trim())
    : '';

  if (custEl) custEl.value = l.name || '';
  if (phoneEl) phoneEl.value = cleanPhone;
  if (altPhoneEl) altPhoneEl.value = '';
  if (itemEl) itemEl.value = l.product || '';
  if (storeEl && l.storeId && getStoreById(l.storeId)) storeEl.value = l.storeId;
  if (govEl && l.gov && Array.from(govEl.options).some(opt => opt.value === l.gov)) govEl.value = l.gov;
  if (areaEl && l.area) areaEl.value = l.area;
  if (notesEl && l.notes) notesEl.value = l.notes;

  if (typeof renderOrderProductSelect === 'function') renderOrderProductSelect();
  if (typeof applyAutoDeliveryFee === 'function') applyAutoDeliveryFee();
  if (typeof checkFraudAndDuplicate === 'function') checkFraudAndDuplicate();

  // إبقاء المتردد آمناً في الطابور حتى يُحفظ طلب جديد مطابق داخل state.orders
  const snapshotIds = new Set(activeItems(state.orders).map(o => String(o.id)));
  _salesPendingLeadConv = {
    leadId: String(l.id),
    name: String(l.name || '').trim(),
    phoneKey: typeof _salesPhoneKey === 'function'
      ? _salesPhoneKey(cleanPhone)
      : cleanPhone.replace(/\D/g, ''),
    storeId: l.storeId || '',
    startedAt: now,
    snapshotIds
  };
  if (typeof _salesRenderPendingLeadBanner === 'function') _salesRenderPendingLeadBanner();

  if (typeof playSound === 'function') playSound('chime');
  if (typeof triggerHaptic === 'function') triggerHaptic(20);
  if (typeof switchTab === 'function') switchTab('orders');
  if (custEl) {
    setTimeout(() => {
      try { custEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) { }
    }, 120);
  }
  showToast('📋 تم تعبئة نموذج الطلب — سيبقى المتردد في الطابور حتى تحفظ الطلب!');
}

// The reminder timing only applies when a lead is first added.
function setLeadTimingVisible(visible) {
  document.getElementById('leadTiming')?.parentElement.classList.toggle('hidden', !visible);
}

function resetLeadForm() {
  setLeadTimingVisible(true);
  const form = document.getElementById('leadForm');
  const editEl = document.getElementById('editLeadId');
  const saveBtn = document.getElementById('saveLeadBtn');
  const cancelBtn = document.getElementById('cancelLeadBtn');
  if (form) form.reset();
  if (editEl) editEl.value = '';
  if (saveBtn) saveBtn.textContent = '+ إضافة للطابور';
  if (cancelBtn) cancelBtn.classList.add('hidden');
  if (typeof renderStoreSelects === 'function') renderStoreSelects();
}

function renderFollowupQueue() {
  const now = Date.now();
  let list = activeItems(state.followUps).filter(l => state.activeStoreId === 'all' || l.storeId === state.activeStoreId);
  const dueCount = list.filter(l => {
    const ts = _salesLeadCreatedMs(l);
    return ts > 0 && (now - ts) >= 24 * 3600000;
  }).length;

  const dueCountEl = document.getElementById('dueQueueCount');
  if (dueCountEl) dueCountEl.textContent = dueCount;
  const dueBtn = document.getElementById('dueOnlyBtn');
  if (dueBtn) dueBtn.className = 'btn btn-sm ' + (showDueOnly ? 'btn-orange' : 'btn-warning-soft');

  if (showDueOnly) {
    list = list.filter(l => {
      const ts = _salesLeadCreatedMs(l);
      return ts > 0 && (now - ts) >= 24 * 3600000;
    });
  }
  list.sort((a, b) => _salesLeadCreatedMs(a) - _salesLeadCreatedMs(b));
  if (typeof renderNav === 'function') renderNav();

  // بناء فهرس سريع لأرقام الطلبات المسجلة لتمييز المتردد الذي لديه طلب مسبقاً
  const existingOrdPhoneKeys = new Set();
  if (typeof _salesPhoneKey === 'function') {
    activeItems(state.orders).forEach(o => {
      const k1 = _salesPhoneKey(o?.phone);
      const k2 = _salesPhoneKey(o?.altPhone);
      if (k1.length >= 7) existingOrdPhoneKeys.add(k1);
      if (k2.length >= 7) existingOrdPhoneKeys.add(k2);
    });
  }

  const checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="8.5 12.5 11 15 16 9.5"/></svg>';
  const clockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';

  const emptyLeadsHtml = showDueOnly
    ? `<div class="empty-state">
        <div class="empty-state-icon is-success">${checkIcon}</div>
        <p class="empty-state-title">ممتاز! لا توجد متابعات متأخرة حالياً</p>
        <p class="empty-state-sub">تمت متابعة جميع الزبائن الذين مرّ عليهم أكثر من 24 ساعة.</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="toggle-due-only">عرض كامل الطابور</button>
        </div>
      </div>`
    : `<div class="empty-state">
        <div class="empty-state-icon">${clockIcon}</div>
        <p class="empty-state-title">طابور المترددين فارغ</p>
        <p class="empty-state-sub">سجّل أي زبون استفسر ولم يُثبّت طلبه، وستصلك إشارة تلقائية لمتابعته بعد 24 ساعة.</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-sm btn-primary" data-action="fab-quick-lead">+ إضافة زبون متردد</button>
        </div>
      </div>`;

  const queueEl = document.getElementById('followupQueueList');
  if (queueEl) {
    queueEl.innerHTML = list.length ? list.map(l => {
      const ts = _salesLeadCreatedMs(l);
      const hrs = ts > 0 ? Math.max(0, Math.floor((now - ts) / 3600000)) : 0;
      const isDue = ts > 0 && hrs >= 24;
      const leadPhoneKey = typeof _salesPhoneKey === 'function' ? _salesPhoneKey(l.phone) : '';
      const hasOrderAlready = leadPhoneKey.length >= 7 && existingOrdPhoneKeys.has(leadPhoneKey);
      const msg = `السلام عليكم أستاذ ${l.name || ''}، إن شاء الله تكون بخير. حبيت أذكرك بخصوص (${l.product || ''}) اللي سألت عنه، بعده متوفر حالياً إذا تحب نثبتلك طلب قبل نفاد الكمية!`;
      const wa = buildWhatsAppUrl(l.phone, msg);
      return `<div class="swipe-outer">
        <div class="swipe-bg"><span class="swipe-bg-right">✅ تحويل لطلب مؤكد</span></div>
        <div class="swipe-inner stack-sm" data-swipe-kind="lead" data-id="${escapeHTML(l.id)}" style="${isDue ? 'border:1.5px solid var(--orange); background:var(--orange-soft)' : ''}">
          <div class="flex-between">
            <div>
              <strong style="font-size:13.5px">${escapeHTML(l.name || '')}</strong>
              ${hasOrderAlready ? `<span class="pill pill-success" style="margin-right:4px">📦 يوجد طلب لهذا الرقم</span>` : ''}
              <div style="font-size:12px; color:var(--text-3)">${escapeHTML(l.product || '')} • ${escapeHTML(getStoreName(l.storeId))} ${l.phone ? '• ' + escapeHTML(l.phone) : ''}</div>
              ${l.portalStatus ? `<span class="pill pill-primary" style="display:inline-flex;margin-top:5px">حالة صاحب المتجر: ${escapeHTML(l.portalStatus)}</span>` : ''}
            </div>
            <span class="pill ${isDue ? 'pill-orange' : 'pill-neutral'}">${isDue ? `🔥 مستحق اليوم (${hrs}س)` : `منذ ${hrs}س`}</span>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-lead-msg" data-id="${escapeHTML(l.id)}">نسخ المتابعة</button>
            ${wa ? `<a href="${escapeHTML(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">واتساب 📲</a>` : ''}
            <button type="button" class="btn btn-sm btn-primary" data-action="lead-to-order" data-id="${escapeHTML(l.id)}">تحويل لطلب </button>
            <button type="button" class="btn btn-sm btn-soft" data-action="edit-lead" data-id="${escapeHTML(l.id)}">تعديل</button>
            <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-lead" data-id="${escapeHTML(l.id)}">حذف</button>
          </div>
        </div>
      </div>`;
    }).join('') : emptyLeadsHtml;
  }
  if (typeof renderTodayCommandBar === 'function') renderTodayCommandBar();
}

function renderObjections() {
  const list = activeItems(state.replies).filter(r => replyVisibleFor(r, state.activeStoreId));
  const gridEl = document.getElementById('objectionsGrid');
  if (!gridEl) return;

  const msgIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  gridEl.innerHTML = list.length ? list.map(r => `
    <div class="card-soft stack-sm" style="justify-content:space-between">
      <div class="stack-sm">
        <div class="flex-between"><strong style="font-size:13px; color:var(--cyan)">${escapeHTML(r.title || '')}</strong></div>
        <div style="font-size:12.5px; color:var(--text-2); white-space:pre-line">${escapeHTML(r.text || '')}</div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-primary" style="flex:1" data-action="copy-reply" data-id="${escapeHTML(r.id)}">نسخ الرد </button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-reply" data-id="${escapeHTML(r.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-reply" data-id="${escapeHTML(r.id)}">حذف</button>
      </div>
    </div>
  `).join('') : `<div class="empty-state">
    <div class="empty-state-icon">${msgIcon}</div>
    <p class="empty-state-title">لا توجد ردود محفوظة</p>
    <p class="empty-state-sub">أضف ردودك الجاهزة على اعتراضات السعر والتوصيل لنسخها بنقرة واحدة.</p>
    <div class="empty-state-actions">
      <button type="button" class="btn btn-sm btn-primary" data-action="open-reply-modal">+ إضافة رد جديد</button>
    </div>
  </div>`;
}

function buildProspectPitch(p, type = 'initial') {
  const me = state.userName || 'أحمد';
  const name = p?.name || '';
  const issue = p?.issue || '';
  if (type === 'followup') return `السلام عليكم أستاذنا في ${name}، يعطيك العافية. حبيت أتأكد إذا وصلتك رسالتي السابقة بخصوص تنظيم رسائل وطلبات الصفحة وتجربة الـ 48 ساعة المجانية. بالتوفيق دائماً!`;
  return `السلام عليكم أستاذنا في ${name}، يعطيك العافية.\nلاحظت في إعلانكم الأخير وجود (${issue})، وهذا يضيع جزءاً كبيراً من ميزانية الإعلان.\nأنا ${me}، طالب برمجة وأعمل في إدارة مبيعات الصفحات وتنظيم الطلبات:\n1. رد سريع ومقنع لتحويل الرسائل لمبيعات.\n2. متابعة الزبائن المترددين بعد 24 ساعة.\n3. جدول Google Sheets مشترك يحسب المبيعات والراجع حسب المحافظة تلقائياً.\nجاهز أعمل معكم تجربة 48 ساعة مجاناً لتشوف الفرق بنفسك. متى يناسبك نتكلم 5 دقائق؟`;
}

function renderProspects() {
  const profEl = document.getElementById('profileNameInput');
  if (profEl) profEl.value = state.userName || '';

  const active = activeItems(state.prospects);
  const goalEl = document.getElementById('prosGoalText');
  if (goalEl) goalEl.textContent = `${active.length} / 30`;

  const stripEl = document.getElementById('prosFilterStrip');
  if (stripEl) {
    stripEl.innerHTML = ['الكل', ...PROSPECT_STAGES].map(st =>
      `<button type="button" class="chip ${activeProsFilter === st ? 'active' : ''}" data-action="filter-pros" data-status="${escapeHTML(st)}">${escapeHTML(st)}</button>`
    ).join('');
  }

  const list = active.filter(p => activeProsFilter === 'الكل' || p.status === activeProsFilter);
  const pillCls = s => s === 'عميل فعلي' ? 'pill-success' : s === 'فترة تجربة' ? 'pill-orange' : s === 'متابعة 48 ساعة' ? 'pill-warning' : s === 'تم الإرسال' ? 'pill-primary' : 'pill-neutral';
  const targetIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>';

  const emptyProsHtml = activeProsFilter !== 'الكل'
    ? `<div class="empty-state">
        <div class="empty-state-icon">${targetIcon}</div>
        <p class="empty-state-title">لا توجد صفحات في مرحلة «${escapeHTML(activeProsFilter)}»</p>
        <p class="empty-state-sub">اعرض جميع الصفحات لمتابعة المراحل الأخرى أو تحديث حالة صفحة حالية.</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="filter-pros" data-status="الكل">عرض كل الصفحات</button>
        </div>
      </div>`
    : `<div class="empty-state">
        <div class="empty-state-icon">${targetIcon}</div>
        <p class="empty-state-title">ابدأ ببناء قائمة صفحات B2B المستهدفة</p>
        <p class="empty-state-sub">أضف أول صفحة من النموذج بالأعلى لتوليد رسائل عرض احترافية ومتابعة الـ 48 ساعة.</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="open-call-script">سكربت التواصل</button>
        </div>
      </div>`;

  const listEl = document.getElementById('prospectsList');
  if (listEl) {
    listEl.innerHTML = list.length ? list.map(p => `
      <div class="card-soft stack-sm">
        <div class="flex-between">
          <div><strong style="font-size:14px">${escapeHTML(p.name || '')}</strong> <span class="pill pill-neutral">${escapeHTML(p.platform || 'فيسبوك')}</span><div style="font-size:12px; color:var(--text-3)">${escapeHTML(p.phone || '')} ${p.notes ? '• ' + escapeHTML(p.notes) : ''}</div></div>
          <button type="button" class="pill ${pillCls(p.status)}" style="border:none; cursor:pointer" data-action="cycle-pros-status" data-id="${escapeHTML(p.id)}">${escapeHTML(p.status || '')} ↻</button>
        </div>
        <div style="font-size:12px; background:var(--danger-soft); color:var(--danger); padding:7px 10px; border-radius:9px"><strong>المشكلة:</strong> ${escapeHTML(p.issue || '')}</div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm btn-success" style="flex:1" data-action="open-pitch" data-id="${escapeHTML(p.id)}">مولّد الرسائل وواتساب</button>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-pros" data-id="${escapeHTML(p.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-pros" data-id="${escapeHTML(p.id)}">حذف</button>
        </div>
      </div>
    `).join('') : emptyProsHtml;
  }
}

function openPitchModal(id) {
  const p = activeItems(state.prospects).find(x => String(x.id) === String(id));
  if (!p) return;
  const titleEl = document.getElementById('pitchModalTitle');
  const bodyEl = document.getElementById('pitchModalBody');
  if (!bodyEl) return;

  const m1 = buildProspectPitch(p, 'initial'), m2 = buildProspectPitch(p, 'followup');
  const w1 = buildWhatsAppUrl(p.phone, m1), w2 = buildWhatsAppUrl(p.phone, m2);
  if (titleEl) titleEl.textContent = `رسائل العرض: ${p.name || ''}`;
  bodyEl.innerHTML = `
    <div class="template-block">
      <div class="template-head"><span>1. رسالة العرض الأولي (مع تجربة 48 ساعة)</span><div class="flex-row"><button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-pitch" data-id="${escapeHTML(p.id)}" data-type="initial">نسخ</button>${w1 ? `<a href="${escapeHTML(w1)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success" data-action="mark-pros-sent" data-id="${escapeHTML(p.id)}">واتساب 📲</a>` : ''}</div></div>
      <pre class="template-pre">${escapeHTML(m1)}</pre>
    </div>
    <div class="template-block">
      <div class="template-head"><span>2. رسالة المتابعة بعد 48 ساعة</span><div class="flex-row"><button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-pitch" data-id="${escapeHTML(p.id)}" data-type="followup">نسخ</button>${w2 ? `<a href="${escapeHTML(w2)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-orange">واتساب 📲</a>` : ''}</div></div>
      <pre class="template-pre">${escapeHTML(m2)}</pre>
    </div>`;
  openModal('pitchModal');
}
