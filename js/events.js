/* =========================================================
   17. EVENT DELEGATION & FORM HANDLERS
   ========================================================= */
function openModal(id) { document.getElementById(id).classList.remove('hidden'); playSound('click'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function openConfirm(title, msg, onOk) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMsg').textContent = msg;
  confirmCallback = onOk; openModal('confirmModal');
}

document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-backdrop')) { e.target.classList.add('hidden'); return; }
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action, id = btn.dataset.id;

  switch (action) {
    case 'switch-tab': switchTab(btn.dataset.tab); break;
    case 'cycle-theme': {
      const idx = (THEMES.findIndex(t => t.id === state.theme) + 1) % THEMES.length;
      state.theme = THEMES[idx].id;
      applyThemeAndAudio(); saveState(false); renderAll();
      playSound('click'); triggerHaptic(12);
      showToast(`السمة: ${THEMES[idx].label}`);
      break;
    }
    case 'toggle-sound': state.soundEnabled = !state.soundEnabled; applyThemeAndAudio(); saveState(false); if (state.soundEnabled) playSound('chime'); break;
    case 'close-modal': closeModal(btn.dataset.modal); break;
    case 'perform-undo': performUndo(); break;
    case 'export-json': exportBackupJSON(); break;
    case 'snooze-backup': state.backupSnoozeUntil = Date.now() + 24 * 3600000; saveState(false); renderBackupBanner(); showToast('تم تأجيل التذكير 24 ساعة'); break;
    case 'quick-cloud-sync': case 'cloud-sync-two-way': cloudTwoWaySync(); break;
    case 'cloud-push': cloudPush(false); break;
    case 'cloud-pull': cloudPull(false); break;
    case 'open-gas-modal': document.getElementById('gasCodePre').textContent = GAS_CODE_SCRIPT; openModal('gasModal'); break;
    case 'copy-gas-code': copyText(GAS_CODE_SCRIPT, 'تم نسخ كود Google Apps Script v4.2!'); break;

    case 'toggle-pwd': {
      const inp = document.getElementById(btn.dataset.target);
      if (inp) { inp.type = inp.type === 'password' ? 'text' : 'password'; btn.textContent = inp.type === 'password' ? '👁️' : '🙈'; }
      break;
    }
    case 'toggle-fab': document.getElementById('fabMenu').classList.toggle('hidden'); playSound('click'); break;
    case 'fab-quick-order': switchTab('orders'); document.getElementById('parserInput').focus(); break;
    case 'fab-quick-lead': switchTab('leads'); document.getElementById('leadName').focus(); break;

    // Roadmap & Compass
    case 'adj-hours': state.compass[btn.dataset.type] = Math.max(0, Number((state.compass[btn.dataset.type] + parseFloat(btn.dataset.delta)).toFixed(1))); state.settingsUpdatedAt = Date.now(); playSound('click'); triggerHaptic(10); saveState(); renderCompass(); break;
    case 'reset-compass': state.compass = { work: 0, tech: 0 }; state.settingsUpdatedAt = Date.now(); saveState(); renderCompass(); showToast('تم تصفير الأسبوع'); break;
    case 'filter-day': activeDayFilter = btn.dataset.day === 'all' ? 'all' : Number(btn.dataset.day); renderRoadmap(); break;
    case 'jump-next-task': jumpToNextUnfinishedTask(); break;
    case 'open-guide': openGuideModal(btn.dataset.day, id); break;
    case 'copy-guide-tpl': { const tpl = currentGuideTemplates[Number(btn.dataset.idx)]; if (tpl) copyText(tpl.content, 'تم نسخ القالب!'); break; }
    case 'copy-guide-diag': { const dg = currentGuideDialogues[Number(btn.dataset.idx)]; if (dg) copyText(dg.you, 'تم نسخ الرد المقترح!'); break; }
    case 'toggle-task-modal': {
      const d = state.days.find(x => x.id === Number(btn.dataset.day)), t = d?.tasks.find(x => x.id === id);
      if (t) { t.done = !t.done; if (t.done) { playSound('chime'); triggerHaptic(22); launchConfetti(); } saveState(); renderRoadmap(); closeModal('guideModal'); }
      break;
    }
    case 'toggle-timer': {
      const mins = Number(btn.dataset.min);
      if (!timers[id]) timers[id] = { remainingMs: mins * 60000, endTime: null, running: false };
      const tm = timers[id];
      if (tm.running) { tm.remainingMs = Math.max(0, tm.endTime - Date.now()); tm.running = false; tm.endTime = null; }
      else { if (tm.remainingMs <= 0) tm.remainingMs = mins * 60000; tm.endTime = Date.now() + tm.remainingMs; tm.running = true; }
      playSound('click'); renderRoadmap(); break;
    }
    case 'reset-timer': timers[id] = { remainingMs: Number(btn.dataset.min) * 60000, endTime: null, running: false }; renderRoadmap(); break;
    case 'open-custom-task':
      document.getElementById('ctDay').innerHTML = state.days.map(d => `<option value="${d.id}" ${d.id === activeDayFilter ? 'selected' : ''}>اليوم ${d.id}</option>`).join('');
      document.getElementById('customTaskForm').reset(); openModal('customTaskModal'); break;
    case 'del-custom-task': {
      const d = state.days.find(x => x.id === Number(btn.dataset.day));
      const idx = d ? d.tasks.findIndex(t => t.id === id) : -1;
      if (idx !== -1) { d.tasks.splice(idx, 1); saveState(); renderRoadmap(); showToast('تم حذف المهمة'); }
      break;
    }

    // Orders, Catalog, Commissions & Bulk/Invoices
    case 'try-parser-example': document.getElementById('parserInput').value = 'حسين كريم ٠٧٧١٢٣٤٥٦٧٨ / 07809998877 الناصرية الشطرة قرب السوق قطعتين ساعة ذكية Ultra 2 بسعر 35 ألف'; parseSmartOrder(); break;
    case 'open-products-manager': resetProductForm(); renderProductsModalList(); openModal('productsModal'); break;
    case 'adj-prod-stock': {
      const p = getProductById(id);
      if (p) {
        p.stock = Math.max(0, Number(p.stock || 0) + Number(btn.dataset.delta || 0));
        p.updatedAt = Date.now();
        saveState(); renderProductsModalList(); renderLowStockAlert(); renderOrderProductSelect();
        playSound('click');
      }
      break;
    }
    case 'edit-prod': {
      const p = getProductById(id);
      if (p) {
        document.getElementById('editProdId').value = p.id;
        document.getElementById('prodStore').value = p.storeId;
        document.getElementById('prodName').value = p.name;
        document.getElementById('prodPrice').value = p.price;
        document.getElementById('prodCost').value = p.cost || 0;
        document.getElementById('prodStock').value = p.stock;
        document.getElementById('prodMinStock').value = p.minStock ?? 3;
        document.getElementById('prodVariants').value = p.variants || '';
        document.getElementById('saveProdBtn').textContent = 'تحديث المنتج';
        document.getElementById('cancelProdEditBtn').classList.remove('hidden');
      }
      break;
    }
    case 'cancel-prod-edit': resetProductForm(); break;
    case 'del-prod': softDeleteRecord('products', id, 'تم حذف المنتج من الكتالوج', () => { renderProductsModalList(); renderLowStockAlert(); renderOrderProductSelect(); }); break;
    case 'transfer-commission': transferCommissionToWallet(id); break;
    case 'bulk-apply-status': applyBulkOrderStatus(); break;
    case 'bulk-copy-manifest': copyBulkDeliveryManifest(); break;
    case 'bulk-print-invoices': openInvoiceModal(Array.from(selectedOrderIds)); break;
    case 'bulk-clear-selection': selectedOrderIds.clear(); renderOrders(); break;
    case 'print-single-ord': openInvoiceModal([id]); break;
    case 'set-invoice-mode': currentInvoiceMode = btn.dataset.mode || 'a4'; renderInvoiceModalBody(); break;
    case 'trigger-print-invoices': window.print(); break;
    case 'export-products-csv': exportProductsCSV(); break;
    case 'open-customers-manager': closeCrmMetaEditor(); renderCustomersModal(); openModal('customersModal'); break;
    case 'filter-crm': activeCrmFilter = btn.dataset.filter || 'all'; renderCustomersModal(); break;
    case 'export-customers-csv': exportCustomersCSV(); break;
    case 'quick-toggle-vip': {
      const ph = btn.dataset.phone;
      if (ph) {
        const cur = getCustomerMeta(ph) || {};
        setCustomerMeta(ph, { ...cur, vip: !cur.vip, blacklisted: !cur.vip ? false : !!cur.blacklisted });
        renderCustomersModal(); renderBlacklistBadge(); checkFraudAndDuplicate();
        showToast(!cur.vip ? '🌟 تم تصنيف الزبون كـ VIP' : 'تم إلغاء تصنيف VIP اليدوي');
      }
      break;
    }
    case 'quick-toggle-blacklist': {
      const ph = btn.dataset.phone;
      if (ph) {
        const cur = getCustomerMeta(ph) || {};
        setCustomerMeta(ph, { ...cur, blacklisted: !cur.blacklisted, vip: !cur.blacklisted ? false : !!cur.vip });
        renderCustomersModal(); renderBlacklistBadge(); checkFraudAndDuplicate();
        showToast(!cur.blacklisted ? '🚫 تم إدراج الرقم في القائمة السوداء' : '✅ تم رفع الحظر عن الرقم');
      }
      break;
    }
    case 'edit-crm-meta': {
      const ph = btn.dataset.phone;
      const name = btn.dataset.name || ph;
      if (ph) openCrmMetaEditor(ph, name);
      break;
    }
    case 'cancel-crm-meta': closeCrmMetaEditor(); break;
    case 'crm-view-orders': {
      const ph = btn.dataset.phone || '';
      closeModal('customersModal');
      switchTab('orders');
      activeOrdFilter = 'الكل'; activeOrdMonth = 'all';
      document.getElementById('ordSearch').value = ph;
      ordersPageLimit = 30; renderOrders();
      document.getElementById('ordersList')?.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'quick-filter-pending': {
      activeOrdFilter = 'بانتظار التأكيد';
      ordersPageLimit = 30;
      renderOrders();
      document.getElementById('ordersList')?.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'quick-jump-due-leads': {
      showDueOnly = true;
      switchTab('leads');
      renderFollowupQueue();
      break;
    }
    case 'edit-expense': {
      const ex = activeItems(state.expenses).find(x => x.id === id);
      if (ex) {
        document.getElementById('editExpId').value = ex.id;
        document.getElementById('expAmount').value = ex.amount;
        document.getElementById('expCurrency').value = ex.currency || 'IQD';
        document.getElementById('expCategory').value = ex.category || 'تمويل إعلانات';
        document.getElementById('expStore').value = ex.storeId || 'all';
        document.getElementById('expDate').value = ex.date;
        document.getElementById('expNote').value = ex.note || '';
        document.getElementById('saveExpBtn').textContent = 'تحديث المصروف';
        document.getElementById('cancelExpEditBtn').classList.remove('hidden');
        document.getElementById('expenseForm')?.scrollIntoView({ behavior: 'smooth' });
      }
      break;
    }
    case 'cancel-exp-edit': resetExpenseForm(); break;
    case 'del-expense': softDeleteRecord('expenses', id, 'تم حذف المصروف', () => { renderProfitabilityAndExpenses(); }); break;
    case 'parse-order': parseSmartOrder(); break;
    case 'filter-ord': activeOrdFilter = btn.dataset.status; ordersPageLimit = 30; renderOrders(); break;
    case 'load-more-orders': ordersPageLimit += 30; renderOrders(); break;
    case 'edit-ord': {
      const o = activeItems(state.orders).find(x => x.id === id);
      if (o) {
        document.getElementById('editOrdId').value = o.id; document.getElementById('orderFormTitle').textContent = '✏️ تعديل الطلب';
        document.getElementById('ordDate').value = o.date; if (getStoreById(o.storeId)) document.getElementById('ordStore').value = o.storeId;
        document.getElementById('ordCustomer').value = o.customer; document.getElementById('ordPhone').value = o.phone;
        document.getElementById('ordAltPhone').value = o.altPhone || ''; document.getElementById('ordGov').value = o.gov;
        document.getElementById('ordArea').value = o.area; document.getElementById('ordItem').value = o.item;
        document.getElementById('ordProductId').value = o.productId || '';
        renderOrderProductSelect();
        document.getElementById('ordPrice').value = o.price;
        document.getElementById('ordQty').value = o.qty || 1;
        document.getElementById('ordDiscount').value = o.discount || 0;
        document.getElementById('ordDelivery').value = o.delivery;
        document.getElementById('ordTrackingNo').value = o.trackingNo || '';
        document.getElementById('ordStatus').value = o.status; document.getElementById('ordNotes').value = o.notes || '';
        calcOrderTotal(); checkFraudAndDuplicate();
        document.getElementById('saveOrdBtn').textContent = 'حفظ التعديلات'; document.getElementById('cancelOrdEditBtn').classList.remove('hidden');
        document.getElementById('orderForm').scrollIntoView({ behavior: 'smooth' });
      }
      break;
    }
    case 'cancel-ord-edit': resetOrderForm(); break;
    case 'del-ord': softDeleteRecord('orders', id, 'تم حذف الطلب', () => { renderOrders(); renderWallet(); }); break;
    case 'export-csv': exportOrdersCSV(); break;
    case 'copy-weekly-report': copyText(document.getElementById('weeklyReportBox').value, 'تم نسخ التقرير الأسبوعي!'); break;

    // Leads, Objections & B2B Prospects
    case 'toggle-due-only': showDueOnly = !showDueOnly; renderFollowupQueue(); break;
    case 'copy-lead-msg': { const l = activeItems(state.followUps).find(x => x.id === id); if (l) copyText(`السلام عليكم أستاذ ${l.name}، إن شاء الله تكون بخير. حبيت أذكرك بخصوص (${l.product}) اللي سألت عنه، بعده متوفر حالياً إذا تحب نثبتلك طلب قبل نفاد الكمية!`, 'تم نسخ رسالة المتابعة!'); break; }
    case 'lead-to-order': convertLeadToOrder(id); break;
    case 'edit-lead': {
      const l = activeItems(state.followUps).find(x => x.id === id);
      if (l) {
        document.getElementById('editLeadId').value = l.id;
        document.getElementById('leadName').value = l.name;
        document.getElementById('leadPhone').value = l.phone || '';
        document.getElementById('leadProduct').value = l.product;
        if (getStoreById(l.storeId)) document.getElementById('leadStore').value = l.storeId;
        document.getElementById('saveLeadBtn').textContent = 'حفظ التعديل';
        document.getElementById('cancelLeadBtn').classList.remove('hidden');
        document.getElementById('leadForm').scrollIntoView({ behavior: 'smooth' });
      }
      break;
    }
    case 'cancel-lead-edit': resetLeadForm(); break;
    case 'del-lead': softDeleteRecord('followUps', id, 'تم حذف الزبون من الطابور', renderFollowupQueue); break;
    case 'copy-reply': { const r = activeItems(state.replies).find(x => x.id === id); if (r) copyText(r.text, 'تم نسخ الرد!'); break; }
    case 'open-reply-modal': document.getElementById('replyForm').reset(); document.getElementById('editReplyId').value = ''; openModal('replyModal'); break;
    case 'edit-reply': { const r = activeItems(state.replies).find(x => x.id === id); if (r) { document.getElementById('editReplyId').value = r.id; document.getElementById('repTitle').value = r.title; document.getElementById('repText').value = r.text; openModal('replyModal'); } break; }
    case 'del-reply': softDeleteRecord('replies', id, 'تم حذف الرد', renderObjections); break;

    case 'open-call-script': {
      const me = state.userName || 'أحمد';
      document.getElementById('callScriptPre').textContent = `السلام عليكم أستاذ [اسم صاحب المتجر]، معاك ${me}.\nلاحظت تفاعل ممتاز على إعلانكم الأخير، لكن في تعليقات ورسائل تتأخر بالرد لساعات.\nأنا طالب برمجة وأعمل في إدارة مبيعات الصفحات؛ أرد على الزبائن خلال دقائق، أتابع المترددين بعد 24 ساعة، وأنظم كل الطلبات بجدول Google Sheets مرتبط بنظامي يحسب المبيعات والراجع حسب المحافظة تلقائياً.\nخلينا نجرب 48 ساعة مجاناً على صفحتكم لتشوف الفرق بالمبيعات بنفسك — متى يناسبك نبدأ؟`;
      openModal('callScriptModal'); break;
    }
    case 'copy-call-script': copyText(document.getElementById('callScriptPre').textContent, 'تم نسخ نص مكالمة الـ 60 ثانية!'); break;
    case 'filter-pros': activeProsFilter = btn.dataset.status; renderProspects(); break;
    case 'cycle-pros-status': {
      const p = activeItems(state.prospects).find(x => x.id === id);
      if (p) { p.status = PROSPECT_STAGES[(PROSPECT_STAGES.indexOf(p.status) + 1) % PROSPECT_STAGES.length]; p.updatedAt = Date.now(); playSound('click'); saveState(); renderProspects(); }
      break;
    }
    case 'open-pitch': openPitchModal(id); break;
    case 'copy-pitch': { const p = activeItems(state.prospects).find(x => x.id === id); if (p) copyText(buildProspectPitch(p, btn.dataset.type), 'تم نسخ الرسالة!'); break; }
    case 'mark-pros-sent': { const p = activeItems(state.prospects).find(x => x.id === id); if (p && p.status === 'لم يُراسل') { p.status = 'تم الإرسال'; p.updatedAt = Date.now(); saveState(); renderProspects(); } break; }
    case 'edit-pros': {
      const p = activeItems(state.prospects).find(x => x.id === id);
      if (p) {
        document.getElementById('editProsId').value = p.id; document.getElementById('prosName').value = p.name;
        document.getElementById('prosPlatform').value = p.platform || 'فيسبوك'; document.getElementById('prosPhone').value = p.phone;
        document.getElementById('prosStatus').value = p.status; document.getElementById('prosNotes').value = p.notes || '';
        document.getElementById('prosIssue').value = p.issue; document.getElementById('saveProsBtn').textContent = 'حفظ التعديلات';
        document.getElementById('cancelProsEditBtn').classList.remove('hidden');
      }
      break;
    }
    case 'cancel-pros-edit': document.getElementById('prospectForm').reset(); document.getElementById('editProsId').value = ''; document.getElementById('saveProsBtn').textContent = '+ إضافة الصفحة للرادار'; document.getElementById('cancelProsEditBtn').classList.add('hidden'); break;
    case 'del-pros': softDeleteRecord('prospects', id, 'تم حذف الصفحة من الرادار', renderProspects); break;

    // Wallet & Stores
    case 'open-goal-modal': document.getElementById('goalInput').value = state.laptopGoalUsd; openModal('goalModal'); break;
    case 'edit-income': {
      const i = activeItems(state.finances).find(x => x.id === id);
      if (i) {
        document.getElementById('editIncId').value = i.id; document.getElementById('incAmount').value = i.amount;
        document.getElementById('incCurrency').value = i.currency || 'USD'; document.getElementById('incCategory').value = i.category || 'راتب ثابت';
        document.getElementById('incSource').value = i.source; document.getElementById('incDate').value = i.date;
        document.getElementById('incNote').value = i.note || ''; document.getElementById('saveIncBtn').textContent = 'تحديث';
        document.getElementById('cancelIncBtn').classList.remove('hidden');
      }
      break;
    }
    case 'cancel-inc-edit': document.getElementById('incomeForm').reset(); document.getElementById('editIncId').value = ''; document.getElementById('incDate').value = getLocalDateStr(); document.getElementById('saveIncBtn').textContent = '+ تسجيل دخل'; document.getElementById('cancelIncBtn').classList.add('hidden'); break;
    case 'del-income': softDeleteRecord('finances', id, 'تم حذف قيد الدخل', renderWallet); break;
    case 'open-stores-manager': renderStoresModalList(); openModal('storesModal'); break;
    case 'edit-store': {
      const s = getStoreById(id);
      if (s) {
        document.getElementById('editStoreId').value = s.id; document.getElementById('stName').value = s.name;
        document.getElementById('stLocalGov').value = s.localGov; document.getElementById('stLocalFee').value = s.localFee;
        document.getElementById('stOutsideFee').value = s.outsideFee;
        document.getElementById('stSalary').value = s.monthlySalary || 0;
        document.getElementById('stSalaryCurr').value = s.salaryCurrency || 'USD';
        document.getElementById('stCommPerOrder').value = s.commPerOrder || 0;
        document.getElementById('stCommPct').value = s.commPct || 0;
        document.getElementById('saveStoreBtn').textContent = 'تحديث المتجر';
        document.getElementById('cancelStoreEditBtn').classList.remove('hidden');
      }
      break;
    }
    case 'cancel-store-edit': document.getElementById('storeForm').reset(); document.getElementById('editStoreId').value = ''; document.getElementById('saveStoreBtn').textContent = '+ حفظ المتجر'; document.getElementById('cancelStoreEditBtn').classList.add('hidden'); break;
    case 'del-store': {
      if (getActiveStores().length <= 1) { showToast('⚠️ لا يمكن حذف آخر متجر متبقٍ.'); break; }
      const s = getStoreById(id);
      if (s) { s.deleted = true; s.updatedAt = Date.now(); if (state.activeStoreId === id) state.activeStoreId = 'all'; saveState(); renderAll(); renderStoresModalList(); showToast('تم حذف المتجر'); }
      break;
    }
    case 'confirm-reset': openConfirm('إعادة ضبط المصنع', 'هل أنت متأكد من مسح جميع بياناتك المحلية واستعادة الإعدادات الافتراضية؟', () => { state = getDefaultState(); saveState(false); renderAll(); showToast('تمت إعادة الضبط'); }); break;
  }
});

function resetOrderForm() {
  document.getElementById('orderForm').reset();
  document.getElementById('editOrdId').value = '';
  document.getElementById('ordProductId').value = '';
  document.getElementById('ordQty').value = 1;
  document.getElementById('ordDiscount').value = 0;
  document.getElementById('orderFormTitle').textContent = '📦 تسجيل طلب جديد';
  document.getElementById('saveOrdBtn').textContent = '+ حفظ الطلب';
  document.getElementById('cancelOrdEditBtn').classList.add('hidden');
  document.getElementById('ordDate').value = getLocalDateStr();
  document.getElementById('fraudAlertsWrap').classList.add('hidden');
  renderStoreSelects(); renderOrderProductSelect(); applyAutoDeliveryFee();
}

document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.action === 'toggle-task') {
    const d = state.days.find(x => x.id === Number(el.dataset.day)), t = d?.tasks.find(x => x.id === el.dataset.id);
    if (t) {
      t.done = el.checked;
      if (t.done) { playSound('chime'); triggerHaptic(22); launchConfetti(); }
      saveState(); renderRoadmap();
    }
  } else if (el.dataset.action === 'change-ord-status') {
    const o = activeItems(state.orders).find(x => x.id === el.dataset.id);
    if (o) {
      o.status = el.value; o.updatedAt = Date.now();
      syncOrderStockState(o, o.status !== 'راجع');
      if (o.status === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
      saveState(); renderOrders(); renderWallet();
    }
  } else if (el.dataset.action === 'toggle-ord-select') {
    if (el.checked) selectedOrderIds.add(el.dataset.id);
    else selectedOrderIds.delete(el.dataset.id);
    updateBulkOrdersBar();
  }
});

document.getElementById('globalStoreSelect').addEventListener('change', e => { state.activeStoreId = e.target.value; saveState(false); renderAll(); });
document.getElementById('planSearch').addEventListener('input', renderRoadmap);
document.getElementById('ordSearch').addEventListener('input', () => { ordersPageLimit = 30; renderOrders(); });
document.getElementById('ordMonthFilter').addEventListener('change', e => { activeOrdMonth = e.target.value; ordersPageLimit = 30; renderOrders(); });
document.getElementById('profileNameInput').addEventListener('input', e => { state.userName = e.target.value.trim() || 'أحمد'; saveState(false); });
document.getElementById('ordStore').addEventListener('change', () => { renderOrderProductSelect(); applyAutoDeliveryFee(); });
document.getElementById('ordGov').addEventListener('change', applyAutoDeliveryFee);
document.getElementById('ordPrice').addEventListener('input', calcOrderTotal);
document.getElementById('ordQty').addEventListener('input', calcOrderTotal);
document.getElementById('ordDiscount').addEventListener('input', calcOrderTotal);
document.getElementById('ordDelivery').addEventListener('input', calcOrderTotal);
document.getElementById('ordProductSelect').addEventListener('change', e => {
  const pid = e.target.value;
  document.getElementById('ordProductId').value = pid;
  const prod = getProductById(pid);
  if (prod) {
    document.getElementById('ordItem').value = prod.name;
    document.getElementById('ordPrice').value = prod.price;
    calcOrderTotal();
  }
});
document.getElementById('prodFilterStore').addEventListener('change', renderProductsModalList);
document.getElementById('commMonthFilter').addEventListener('change', e => { activeCommMonth = e.target.value; renderCommissions(); });
document.getElementById('selectAllOrdersCb').addEventListener('change', e => {
  const cbs = document.querySelectorAll('#ordersList input[data-action="toggle-ord-select"]');
  cbs.forEach(cb => {
    cb.checked = e.target.checked;
    if (e.target.checked) selectedOrderIds.add(cb.dataset.id);
    else selectedOrderIds.delete(cb.dataset.id);
  });
  updateBulkOrdersBar();
});
document.getElementById('ordPhone').addEventListener('input', checkFraudAndDuplicate);
document.getElementById('ordAltPhone').addEventListener('input', checkFraudAndDuplicate);
document.getElementById('exchangeRateInput').addEventListener('change', e => { state.exchangeRate = Math.max(1, parseInt(e.target.value, 10) || 1500); state.settingsUpdatedAt = Date.now(); saveState(); renderWallet(); });
document.getElementById('hapticsCheck').addEventListener('change', e => { state.hapticsEnabled = e.target.checked; saveState(false); if (state.hapticsEnabled) triggerHaptic(20); });

['gasUrlInput', 'gasSecretInput', 'gasSheetLinkInput', 'gasAutoSyncCheck'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => {
    state.sheetConfig.url = document.getElementById('gasUrlInput').value.trim();
    state.sheetConfig.secret = document.getElementById('gasSecretInput').value.trim();
    state.sheetConfig.sheetLink = document.getElementById('gasSheetLinkInput').value.trim();
    state.sheetConfig.autoSync = document.getElementById('gasAutoSyncCheck').checked;
    saveState(false); renderWallet();
  });
});

document.getElementById('confirmOkBtn').addEventListener('click', () => { const cb = confirmCallback; confirmCallback = null; closeModal('confirmModal'); if (cb) cb(); });
document.getElementById('importJsonFile').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!parsed || !parsed.days || !parsed.stores) throw new Error();
      const stats = smartMergeState(parsed);
      saveState(false); renderAll();
      playSound('chime'); showToast(`✅ تم الدمج الذكي: +${stats.added} جديد، ${stats.updated} محدث`);
    } catch { showToast('ملف JSON غير صالح'); }
  };
  r.readAsText(f); e.target.value = '';
});

// Forms
document.getElementById('customTaskForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = state.days.find(x => x.id === Number(document.getElementById('ctDay').value));
  if (d) { d.tasks.push({ id: 'ct_' + Date.now(), type: document.getElementById('ctType').value, title: document.getElementById('ctTitle').value.trim(), min: parseInt(document.getElementById('ctMin').value, 10) || 30, note: document.getElementById('ctNote').value.trim(), done: false, custom: true }); saveState(); closeModal('customTaskModal'); renderRoadmap(); showToast('تمت إضافة المهمة'); }
});

document.getElementById('orderForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editOrdId').value;
  const price = Math.max(0, parseFloat(document.getElementById('ordPrice').value) || 0);
  const qty = Math.max(1, parseInt(document.getElementById('ordQty').value, 10) || 1);
  const discount = Math.max(0, parseFloat(document.getElementById('ordDiscount').value) || 0);
  const delivery = Math.max(0, parseFloat(document.getElementById('ordDelivery').value) || 0);
  const total = Math.max(0, (price * qty) - discount) + delivery;
  const existing = editId ? state.orders.find(x => x.id === editId) : null;
  if (existing && existing.stockDeducted) {
    syncOrderStockState(existing, false);
  }
  const status = document.getElementById('ordStatus').value;
  const obj = {
    id: editId || 'o_' + Date.now(),
    date: document.getElementById('ordDate').value,
    storeId: document.getElementById('ordStore').value,
    productId: document.getElementById('ordProductId').value || '',
    customer: document.getElementById('ordCustomer').value.trim(),
    phone: document.getElementById('ordPhone').value.trim(),
    altPhone: document.getElementById('ordAltPhone').value.trim(),
    gov: document.getElementById('ordGov').value,
    area: document.getElementById('ordArea').value.trim(),
    item: document.getElementById('ordItem').value.trim(),
    price, qty, discount, delivery, total,
    trackingNo: document.getElementById('ordTrackingNo').value.trim(),
    status,
    notes: document.getElementById('ordNotes').value.trim(),
    stockDeducted: false,
    createdAt: existing ? existing.createdAt : Date.now(),
    updatedAt: Date.now(),
    deleted: false
  };
  syncOrderStockState(obj, status !== 'راجع');

  if (editId) { const idx = state.orders.findIndex(x => x.id === editId); if (idx !== -1) state.orders[idx] = obj; }
  else state.orders.unshift(obj);

  document.getElementById('parserInput').value = ''; document.getElementById('parserFeedback').textContent = '';
  resetOrderForm(); saveState(); renderOrders(); renderWallet(); renderBackupBanner();
  playSound('chime'); triggerHaptic(22);
  if (!editId || status === 'تم التثبيت' || status === 'تم التوصيل') launchConfetti();
  showToast(editId ? 'تم تحديث الطلب بنجاح!' : '🎉 تم تسجيل الطلب وتحديث المخزون!');
});

document.getElementById('leadForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editLeadId').value;
  const offsetHrs = Number(document.getElementById('leadTiming').value || 0);
  if (editId) {
    const idx = state.followUps.findIndex(x => x.id === editId);
    if (idx !== -1) {
      state.followUps[idx] = {
        ...state.followUps[idx],
        name: document.getElementById('leadName').value.trim(),
        phone: document.getElementById('leadPhone').value.trim(),
        product: document.getElementById('leadProduct').value.trim(),
        storeId: document.getElementById('leadStore').value,
        updatedAt: Date.now()
      };
    }
  } else {
    state.followUps.unshift({
      id: 'fq_' + Date.now(),
      name: document.getElementById('leadName').value.trim(),
      phone: document.getElementById('leadPhone').value.trim(),
      product: document.getElementById('leadProduct').value.trim(),
      storeId: document.getElementById('leadStore').value,
      createdAt: Date.now() - (offsetHrs * 3600000),
      updatedAt: Date.now(),
      deleted: false
    });
  }
  resetLeadForm(); saveState(); renderFollowupQueue();
  playSound('click'); showToast(editId ? 'تم تحديث بيانات المتردد' : 'تمت الإضافة لطابور المترددين');
});

document.getElementById('replyForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editReplyId').value;
  const obj = { id: editId || 'obj_' + Date.now(), title: document.getElementById('repTitle').value.trim(), text: document.getElementById('repText').value.trim(), updatedAt: Date.now(), deleted: false };
  if (editId) { const idx = state.replies.findIndex(x => x.id === editId); if (idx !== -1) state.replies[idx] = obj; }
  else state.replies.unshift(obj);
  saveState(); closeModal('replyModal'); renderObjections(); showToast('تم حفظ الرد');
});

document.getElementById('prospectForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editProsId').value;
  const obj = { id: editId || 'p_' + Date.now(), name: document.getElementById('prosName').value.trim(), platform: document.getElementById('prosPlatform').value, phone: document.getElementById('prosPhone').value.trim(), status: document.getElementById('prosStatus').value, notes: document.getElementById('prosNotes').value.trim(), issue: document.getElementById('prosIssue').value.trim(), updatedAt: Date.now(), deleted: false };
  if (editId) { const idx = state.prospects.findIndex(x => x.id === editId); if (idx !== -1) state.prospects[idx] = obj; }
  else state.prospects.unshift(obj);
  e.target.reset(); document.getElementById('editProsId').value = ''; document.getElementById('saveProsBtn').textContent = '+ إضافة الصفحة للرادار'; document.getElementById('cancelProsEditBtn').classList.add('hidden');
  saveState(); renderProspects(); playSound('click'); showToast(editId ? 'تم التحديث' : 'تمت الإضافة للرادار');
});

document.getElementById('incomeForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editIncId').value;
  const obj = { id: editId || 'inc_' + Date.now(), amount: Math.max(0, parseFloat(document.getElementById('incAmount').value) || 0), currency: document.getElementById('incCurrency').value, category: document.getElementById('incCategory').value, source: document.getElementById('incSource').value.trim(), date: document.getElementById('incDate').value, note: document.getElementById('incNote').value.trim(), updatedAt: Date.now(), deleted: false };
  if (editId) { const idx = state.finances.findIndex(x => x.id === editId); if (idx !== -1) state.finances[idx] = obj; }
  else state.finances.unshift(obj);
  e.target.reset(); document.getElementById('editIncId').value = ''; document.getElementById('incDate').value = getLocalDateStr();
  document.getElementById('saveIncBtn').textContent = '+ تسجيل دخل'; document.getElementById('cancelIncBtn').classList.add('hidden');
  saveState(); renderWallet(); playSound('coin'); triggerHaptic(25); launchConfetti();
  showToast('💰 تم تسجيل الدخل وتحديث هدف اللابتوب!');
});

document.getElementById('storeForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editStoreId').value;
  const obj = {
    id: editId || 'st_' + Date.now(),
    name: document.getElementById('stName').value.trim(),
    localGov: document.getElementById('stLocalGov').value,
    localFee: Math.max(0, parseFloat(document.getElementById('stLocalFee').value) || 0),
    outsideFee: Math.max(0, parseFloat(document.getElementById('stOutsideFee').value) || 0),
    monthlySalary: Math.max(0, parseFloat(document.getElementById('stSalary').value) || 0),
    salaryCurrency: document.getElementById('stSalaryCurr').value || 'USD',
    commPerOrder: Math.max(0, parseFloat(document.getElementById('stCommPerOrder').value) || 0),
    commPct: Math.max(0, parseFloat(document.getElementById('stCommPct').value) || 0),
    updatedAt: Date.now(), deleted: false
  };
  if (editId) { const idx = state.stores.findIndex(x => x.id === editId); if (idx !== -1) state.stores[idx] = obj; }
  else state.stores.push(obj);
  e.target.reset(); document.getElementById('editStoreId').value = ''; document.getElementById('saveStoreBtn').textContent = '+ حفظ المتجر'; document.getElementById('cancelStoreEditBtn').classList.add('hidden');
  saveState(); renderAll(); renderStoresModalList(); showToast('تم حفظ المتجر وقواعد العمولة');
});

document.getElementById('productForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!Array.isArray(state.products)) state.products = [];
  const editId = document.getElementById('editProdId').value;
  const obj = {
    id: editId || 'pr_' + Date.now(),
    storeId: document.getElementById('prodStore').value,
    name: document.getElementById('prodName').value.trim(),
    price: Math.max(0, parseFloat(document.getElementById('prodPrice').value) || 0),
    cost: Math.max(0, parseFloat(document.getElementById('prodCost').value) || 0),
    stock: Math.max(0, parseInt(document.getElementById('prodStock').value, 10) || 0),
    minStock: (() => { const raw = parseInt(document.getElementById('prodMinStock').value, 10); return Number.isNaN(raw) ? 3 : Math.max(0, raw); })(),
    variants: document.getElementById('prodVariants').value.trim(),
    updatedAt: Date.now(), deleted: false
  };
  if (editId) { const idx = state.products.findIndex(x => x.id === editId); if (idx !== -1) state.products[idx] = obj; }
  else state.products.unshift(obj);
  resetProductForm(); saveState(); renderProductsModalList(); renderLowStockAlert(); renderOrderProductSelect();
  playSound('click'); showToast(editId ? 'تم تحديث المنتج' : '🏷️ تمت إضافة المنتج للكتالوج!');
});

document.getElementById('goalForm').addEventListener('submit', e => { e.preventDefault(); state.laptopGoalUsd = Math.max(1, parseFloat(document.getElementById('goalInput').value) || 400); state.settingsUpdatedAt = Date.now(); saveState(); closeModal('goalModal'); renderWallet(); showToast('تم تحديث هدف اللابتوب'); });


