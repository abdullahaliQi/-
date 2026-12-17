/* =========================================================
   15. RENDER FUNCTIONS: HESITANT QUEUE, OBJECTIONS & B2B CRM
   ========================================================= */
function convertLeadToOrder(id) {
  const l = activeItems(state.followUps).find(x => x.id === id);
  if (!l) return;
  resetOrderForm();
  document.getElementById('ordCustomer').value = l.name;
  document.getElementById('ordPhone').value = l.phone || '';
  document.getElementById('ordItem').value = l.product;
  if (getStoreById(l.storeId)) document.getElementById('ordStore').value = l.storeId;
  renderOrderProductSelect();
  applyAutoDeliveryFee(); checkFraudAndDuplicate();
  softDeleteRecord('followUps', l.id, 'تم نقل المتردد لنموذج الطلب المؤكد!', renderFollowupQueue);
  playSound('chime'); triggerHaptic(25); launchConfetti();
  switchTab('orders');
  showToast('✅ تم نقل المتردد لنموذج الطلب المؤكد!');
}

function resetLeadForm() {
  document.getElementById('leadForm').reset();
  document.getElementById('editLeadId').value = '';
  document.getElementById('saveLeadBtn').textContent = '+ إضافة للطابور';
  document.getElementById('cancelLeadBtn').classList.add('hidden');
  renderStoreSelects();
}

function renderFollowupQueue() {
  const now = Date.now();
  let list = activeItems(state.followUps).filter(l => state.activeStoreId === 'all' || l.storeId === state.activeStoreId);
  const dueCount = list.filter(l => (now - l.createdAt) >= 24 * 3600000).length;
  document.getElementById('dueQueueCount').textContent = dueCount;
  document.getElementById('dueOnlyBtn').className = 'btn btn-sm ' + (showDueOnly ? 'btn-orange' : 'btn-warning-soft');
  if (showDueOnly) list = list.filter(l => (now - l.createdAt) >= 24 * 3600000);
  list.sort((a, b) => a.createdAt - b.createdAt);
  renderNav();

  document.getElementById('followupQueueList').innerHTML = list.length ? list.map(l => {
    const hrs = Math.floor((now - l.createdAt) / 3600000);
    const isDue = hrs >= 24;
    const msg = `السلام عليكم أستاذ ${l.name}، إن شاء الله تكون بخير. حبيت أذكرك بخصوص (${l.product}) اللي سألت عنه، بعده متوفر حالياً إذا تحب نثبتلك طلب قبل نفاد الكمية!`;
    const wa = buildWhatsAppUrl(l.phone, msg);
    return `<div class="swipe-outer">
      <div class="swipe-bg"><span class="swipe-bg-right">✅ تحويل لطلب مؤكد</span></div>
      <div class="swipe-inner stack-sm" data-swipe-kind="lead" data-id="${escapeHTML(l.id)}" style="${isDue ? 'border:1.5px solid var(--orange); background:var(--orange-soft)' : ''}">
        <div class="flex-between">
          <div><strong style="font-size:13.5px">${escapeHTML(l.name)}</strong><div style="font-size:11.5px; color:var(--text-3)">${escapeHTML(l.product)} • ${escapeHTML(getStoreName(l.storeId))} ${l.phone ? '• ' + escapeHTML(l.phone) : ''}</div></div>
          <span class="pill ${isDue ? 'pill-orange' : 'pill-neutral'}">${isDue ? `🔥 مستحق اليوم (${hrs}س)` : `منذ ${hrs}س`}</span>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-lead-msg" data-id="${escapeHTML(l.id)}">نسخ المتابعة</button>
          ${wa ? `<a href="${escapeHTML(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">واتساب 📲</a>` : ''}
          <button type="button" class="btn btn-sm btn-primary" data-action="lead-to-order" data-id="${escapeHTML(l.id)}">تحويل لطلب ✅</button>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-lead" data-id="${escapeHTML(l.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-lead" data-id="${escapeHTML(l.id)}">حذف</button>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft col-span-full" style="text-align:center;color:var(--text-3)">لا يوجد مترددون في هذه القائمة.</div>`;
  renderTodayCommandBar();
}

// Refresh today command bar lead counter when queue changes
function renderObjections() {
  const list = activeItems(state.replies);
  document.getElementById('objectionsGrid').innerHTML = list.map(r => `
    <div class="card-soft stack-sm" style="justify-content:space-between">
      <div class="stack-sm">
        <div class="flex-between"><strong style="font-size:13px; color:var(--cyan)">${escapeHTML(r.title)}</strong></div>
        <div style="font-size:12.5px; color:var(--text-2); white-space:pre-line">${escapeHTML(r.text)}</div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-primary" style="flex:1" data-action="copy-reply" data-id="${escapeHTML(r.id)}">نسخ الرد 📋</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-reply" data-id="${escapeHTML(r.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-reply" data-id="${escapeHTML(r.id)}">حذف</button>
      </div>
    </div>
  `).join('');
}

function buildProspectPitch(p, type = 'initial') {
  const me = state.userName || 'أحمد';
  if (type === 'followup') return `السلام عليكم أستاذنا في ${p.name}، يعطيك العافية. حبيت أتأكد إذا وصلتك رسالتي السابقة بخصوص تنظيم رسائل وطلبات الصفحة وتجربة الـ 48 ساعة المجانية. بالتوفيق دائماً!`;
  return `السلام عليكم أستاذنا في ${p.name}، يعطيك العافية.\nلاحظت في إعلانكم الأخير وجود (${p.issue})، وهذا يضيع جزءاً كبيراً من ميزانية الإعلان.\nأنا ${me}، طالب برمجة وأعمل في إدارة مبيعات الصفحات وتنظيم الطلبات:\n1. رد سريع ومقنع لتحويل الرسائل لمبيعات.\n2. متابعة الزبائن المترددين بعد 24 ساعة.\n3. جدول Google Sheets مشترك يحسب المبيعات والراجع حسب المحافظة تلقائياً.\nجاهز أعمل معكم تجربة 48 ساعة مجاناً لتشوف الفرق بنفسك. متى يناسبك نتكلم 5 دقائق؟`;
}

function renderProspects() {
  document.getElementById('profileNameInput').value = state.userName || '';
  const active = activeItems(state.prospects);
  document.getElementById('prosGoalText').textContent = `${active.length} / 30`;
  document.getElementById('prosFilterStrip').innerHTML = ['الكل', ...PROSPECT_STAGES].map(st =>
    `<button type="button" class="chip ${activeProsFilter === st ? 'active' : ''}" data-action="filter-pros" data-status="${escapeHTML(st)}">${escapeHTML(st)}</button>`
  ).join('');

  const list = active.filter(p => activeProsFilter === 'الكل' || p.status === activeProsFilter);
  const pillCls = s => s === 'عميل فعلي' ? 'pill-success' : s === 'فترة تجربة' ? 'pill-orange' : s === 'متابعة 48 ساعة' ? 'pill-warning' : s === 'تم الإرسال' ? 'pill-primary' : 'pill-neutral';

  document.getElementById('prospectsList').innerHTML = list.length ? list.map(p => `
    <div class="card-soft stack-sm">
      <div class="flex-between">
        <div><strong style="font-size:14px">${escapeHTML(p.name)}</strong> <span class="pill pill-neutral">${escapeHTML(p.platform || 'فيسبوك')}</span><div style="font-size:11.5px; color:var(--text-3)">${escapeHTML(p.phone || '')} ${p.notes ? '• ' + escapeHTML(p.notes) : ''}</div></div>
        <button type="button" class="pill ${pillCls(p.status)}" style="border:none; cursor:pointer" data-action="cycle-pros-status" data-id="${escapeHTML(p.id)}">${escapeHTML(p.status)} ↻</button>
      </div>
      <div style="font-size:12px; background:var(--danger-soft); color:var(--danger); padding:7px 10px; border-radius:9px"><strong>المشكلة:</strong> ${escapeHTML(p.issue)}</div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-success" style="flex:1" data-action="open-pitch" data-id="${escapeHTML(p.id)}">📲 مولّد الرسائل وواتساب</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-pros" data-id="${escapeHTML(p.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-pros" data-id="${escapeHTML(p.id)}">حذف</button>
      </div>
    </div>
  `).join('') : `<div class="card-soft col-span-full" style="text-align:center;color:var(--text-3)">لا توجد صفحات في هذه المرحلة.</div>`;
}

function openPitchModal(id) {
  const p = activeItems(state.prospects).find(x => x.id === id);
  if (!p) return;
  const m1 = buildProspectPitch(p, 'initial'), m2 = buildProspectPitch(p, 'followup');
  const w1 = buildWhatsAppUrl(p.phone, m1), w2 = buildWhatsAppUrl(p.phone, m2);
  document.getElementById('pitchModalTitle').textContent = `رسائل العرض: ${p.name}`;
  document.getElementById('pitchModalBody').innerHTML = `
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

