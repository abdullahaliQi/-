/* =========================================================
   6. SECURITY, SANITIZATION, SOFT DELETE & UNDO
   ========================================================= */
function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Search text: ignores diacritics and treats common Arabic letter forms as equal.
function normalizeSearchText(value) {
  return toWesternDigits(value).toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}

function sanitizeFormulaValue(val) {
  const s = String(val ?? '');
  return /^\s*[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function toWesternDigits(str) {
  return String(str ?? '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776));
}

function sanitizePhone(rawPhone, countryCode = (state && state.countryCode) || '964') {
  const cc = toWesternDigits(countryCode).replace(/[^\d]/g, '') || '964';
  let digits = toWesternDigits(rawPhone).replace(/[^\d]/g, '');
  if (digits.startsWith('9640')) { digits = '964' + digits.slice(4); }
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
  let ta = null;
  let copied = false;
  try {
    ta = document.createElement('textarea');
    ta.value = String(text ?? '');
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    copied = !!(document.execCommand && document.execCommand('copy'));
  } catch {
    copied = false;
  } finally {
    if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
  }
  if (copied) {
    if (typeof onSuccess === 'function') onSuccess();
  } else {
    showToast('تعذر النسخ التلقائي');
  }
}

function copyText(text, successMsg = 'تم النسخ بنجاح!') {
  const safeText = String(text ?? '');
  const onSuccess = () => {
    if (typeof playSound === 'function') playSound('click');
    if (typeof triggerHaptic === 'function') triggerHaptic(12);
    showToast(successMsg);
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(safeText).then(onSuccess).catch(() => fallbackCopyText(safeText, onSuccess));
  } else {
    fallbackCopyText(safeText, onSuccess);
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = String(msg ?? '');
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const cur = document.getElementById('toast');
    if (cur) cur.classList.add('hidden');
  }, 2800);
}

let undoStack = [], undoTimer = null;
function showUndoToastForTop() {
  const box = document.getElementById('undoToast');
  const bar = document.getElementById('undoBar');
  const msgEl = document.getElementById('undoToastMsg');
  if (!box || !msgEl) return;
  if (!undoStack.length) { box.classList.add('hidden'); return; }
  const top = undoStack[undoStack.length - 1];
  const suffix = undoStack.length > 1 ? ` (${undoStack.length} في الانتظار)` : '';
  msgEl.textContent = String(top.label || 'تم الحذف') + suffix;
  box.classList.remove('hidden');
  if (bar) {
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = 'undoShrink 5s linear forwards';
  }
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    const curBox = document.getElementById('undoToast');
    if (curBox) curBox.classList.add('hidden');
    undoStack = [];
  }, 5000);
}

function softDeleteRecord(collectionKey, id, label, afterRenderFn) {
  const list = state[collectionKey];
  if (!Array.isArray(list)) return;
  const item = list.find(x => x && x.id === id && !x.deleted);
  if (!item) return;
  const wasStockDeducted = (collectionKey === 'orders' && !!item.stockDeducted);
  if (wasStockDeducted && typeof syncOrderStockState === 'function') syncOrderStockState(item, false);
  item.deleted = true;
  item.updatedAt = Date.now();
  if (typeof triggerHaptic === 'function') triggerHaptic([20, 30, 20]);
  saveState();
  if (typeof afterRenderFn === 'function') afterRenderFn();
  if (typeof renderNav === 'function') renderNav();

  undoStack.push({
    label,
    restoreFn: () => {
      const liveItem = (state[collectionKey] || []).find(x => x && x.id === id);
      if (!liveItem) return false;
      if (wasStockDeducted && orderNeedsStock(liveItem.status) && !checkOrderStockChanges([{ order: liveItem, deduct: true }])) return false;
      liveItem.deleted = false;
      liveItem.updatedAt = Date.now();
      if (wasStockDeducted && orderNeedsStock(liveItem.status) && typeof syncOrderStockState === 'function') {
        syncOrderStockState(liveItem, true);
      }
      saveState();
      if (typeof afterRenderFn === 'function') afterRenderFn();
      if (typeof renderNav === 'function') renderNav();
      return true;
    }
  });
  if (undoStack.length > 20) undoStack.shift();
  showUndoToastForTop();
}

function performUndo() {
  if (!undoStack.length) return;
  clearTimeout(undoTimer);
  const entry = undoStack.pop();
  const restored = typeof entry.restoreFn === 'function' ? entry.restoreFn() !== false : false;
  if (restored) {
    if (typeof playSound === 'function') playSound('chime');
    showToast('↩ تم التراجع واستعادة السجل!');
  } else {
    showToast('⚠️ تعذرت استعادة السجل لأن البيانات تغيرت');
  }
  if (undoStack.length) {
    showUndoToastForTop();
  } else {
    const box = document.getElementById('undoToast');
    if (box) box.classList.add('hidden');
  }
}
