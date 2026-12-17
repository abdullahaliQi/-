/* =========================================================
   6. SECURITY, SANITIZATION, SOFT DELETE & UNDO
   ========================================================= */
function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function sanitizeFormulaValue(val) {
  const s = String(val ?? '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function toWesternDigits(str) {
  return String(str ?? '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776));
}

function sanitizePhone(rawPhone, countryCode = (state && state.countryCode) || '964') {
  const cc = toWesternDigits(countryCode).replace(/[^\d]/g, '') || '964';
  let digits = toWesternDigits(rawPhone).replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = cc + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith('7')) digits = cc + digits;
  return digits;
}

function buildWhatsAppUrl(rawPhone, text = '') {
  const clean = sanitizePhone(rawPhone);
  return clean ? `https://wa.me/${clean}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';
}

function fallbackCopyText(text, onSuccess) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    onSuccess();
  } catch { showToast('تعذر النسخ التلقائي'); }
}

function copyText(text, successMsg = 'تم النسخ بنجاح!') {
  const onSuccess = () => { playSound('click'); triggerHaptic(12); showToast(successMsg); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopyText(text, onSuccess));
  } else {
    fallbackCopyText(text, onSuccess);
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

let undoStack = [], undoTimer = null;
function showUndoToastForTop() {
  const box = document.getElementById('undoToast'), bar = document.getElementById('undoBar');
  if (!undoStack.length) { box.classList.add('hidden'); return; }
  const top = undoStack[undoStack.length - 1];
  const suffix = undoStack.length > 1 ? ` (${undoStack.length} في الانتظار)` : '';
  document.getElementById('undoToastMsg').textContent = top.label + suffix;
  box.classList.remove('hidden');
  bar.style.animation = 'none'; void bar.offsetWidth;
  bar.style.animation = 'undoShrink 5s linear forwards';
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { box.classList.add('hidden'); undoStack = []; }, 5000);
}

function softDeleteRecord(collectionKey, id, label, afterRenderFn) {
  const item = (state[collectionKey] || []).find(x => x.id === id);
  if (!item) return;
  const wasStockDeducted = (collectionKey === 'orders' && item.stockDeducted);
  if (wasStockDeducted) syncOrderStockState(item, false);
  item.deleted = true; item.updatedAt = Date.now();
  triggerHaptic([20, 30, 20]);
  saveState(); if (afterRenderFn) afterRenderFn();

  undoStack.push({
    label,
    restoreFn: () => {
      item.deleted = false; item.updatedAt = Date.now();
      if (wasStockDeducted && item.status !== 'راجع') syncOrderStockState(item, true);
      saveState(); if (afterRenderFn) afterRenderFn(); renderNav();
    }
  });
  if (undoStack.length > 20) undoStack.shift();
  showUndoToastForTop();
}

function performUndo() {
  if (!undoStack.length) return;
  clearTimeout(undoTimer);
  const entry = undoStack.pop();
  entry.restoreFn();
  playSound('chime'); showToast('↩ تم التراجع واستعادة السجل!');
  if (undoStack.length) showUndoToastForTop();
  else document.getElementById('undoToast').classList.add('hidden');
}

