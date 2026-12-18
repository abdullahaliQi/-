/* =========================================================
   15. RENDER FUNCTIONS: HESITANT QUEUE, OBJECTIONS & B2B CRM (v4.5)
   ========================================================= */
let pendingConvertedLead = null;
let isConvertingLead = false;

function getPendingConvertedLead() {
  return pendingConvertedLead;
}

function leadPhoneKey(raw) {
  if (typeof normalizeOrderPhone === 'function') return normalizeOrderPhone(raw);
  if (raw == null) return '';
  const converted = typeof toWesternDigits === 'function' ? toWesternDigits(String(raw)) : String(raw);
  let d = converted.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00964')) d = d.slice(5);
  else if (d.startsWith('964') && d.length >= 12) d = d.slice(3);
  if (d.length === 10 && d.startsWith('7')) d = '0' + d;
  return d;
}

function getLeadCreatedAtMs(record) {
  const c = Number(record?.createdAt);
  if (Number.isFinite(c) && c > 0) return c;
  if (record?.date && typeof parseLocalDateMs === 'function') {
    const parsed = Number(parseLocalDateMs(record.date));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

function bindLeadConversionHooks() {
  const form =
    document.getElementById('editOrdId')?.closest('form') ||
    document.getElementById('ordPhone')?.closest('form') ||
    document.getElementById('ordForm') ||
    document.getElementById('orderForm');
  if (!form || form.dataset.leadConvBound === '1') return;
  form.dataset.leadConvBound = '1';

  form.addEventListener('reset', () => {
    pendingConvertedLead = null;
  });

  // Capture phase runs before events.js submit handler so we snapshot orders before save
  form.addEventListener('submit', () => {
    const activePending = pendingConvertedLead;
    if (!activePending) return;
    const wasEditing = Boolean((document.getElementById('editOrdId')?.value || '').trim());
    if (wasEditing) {
      pendingConvertedLead = null;
      return;
    }

    const beforeIds = new Set(activeItems(state.orders).map(o => String(o.id)));
    setTimeout(() => {
      const created = activeItems(state.orders).find(o => !beforeIds.has(String(o.id)));
      if (!created) return; // Validation failed — keep the hesitant lead safely in queue

      const leadStillActive = activeItems(state.followUps).some(x => String(x.id) === String(activePending.leadId));
      if (!leadStillActive) {
        if (pendingConvertedLead && String(pendingConvertedLead.leadId) === String(activePending.leadId)) {
          pendingConvertedLead = null;
        }
        return;
      }

      const ordPhones = [leadPhoneKey(created.phone), leadPhoneKey(created.altPhone)].filter(p => p.length >= 7);
      const phoneMatched = Boolean(activePending.phoneKey.length >= 7 && ordPhones.includes(activePending.phoneKey));
      const ordName = String(created.customer || '').trim().toLowerCase();
      const leadName = String(activePending.name || '').trim().toLowerCase();
      const nameMatched = Boolean(leadName && ordName && (ordName === leadName || ordName.includes(leadName) || leadName.includes(ordName)));

      if (!phoneMatched && !nameMatched) {
        // User entered a completely different order — do not remove the pending lead
        if (pendingConvertedLead && String(pendingConvertedLead.leadId) === String(activePending.leadId)) {
          pendingConvertedLead = null;
        }
        if (typeof checkFraud
