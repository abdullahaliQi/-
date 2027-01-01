/* Store-owner account administration (Phase 2).
 * Uses the existing owner-only Apps Script connection. No credentials are cached.
 */
let storeAccountsCache = [];
let editingStoreAccountId = '';

function storeAccountStatus(message, isError = false) {
  const el = document.getElementById('storeAccountsStatus');
  if (!el) return;
  el.textContent = message;
  el.style.color = isError ? 'var(--danger)' : 'var(--text-3)';
}

async function ensureStoreAccountStateSynced() {
  if (typeof businessDirty !== 'undefined' && businessDirty && typeof saveBusinessNow === 'function') {
    const saved = await saveBusinessNow(true);
    if (!saved) throw Error('تعذر حفظ تغييرات المتاجر أولاً. عالج حالة المزامنة ثم أعد المحاولة.');
  }
}

function storeAccountConfig() {
  if (typeof connectionConfig !== 'function') throw Error('إعدادات الاتصال غير متاحة');
  const cfg = connectionConfig().business;
  if (!cfg?.url || !cfg?.secret) throw Error('اربط لوحة الإدارة بالسحابة أولاً');
  return cfg;
}

function renderStoreAccountStoreOptions(selectedId = '') {
  const select = document.getElementById('storeAccountStore');
  if (!select) return;
  const stores = typeof getActiveStores === 'function' ? getActiveStores() : [];
  select.innerHTML = stores.map(store => `<option value="${escapeHTML(store.id)}">${escapeHTML(store.name)}</option>`).join('');
  if (selectedId && stores.some(store => store.id === selectedId)) select.value = selectedId;
}

function renderStoreAccountsList() {
  const host = document.getElementById('storeAccountsList');
  if (!host) return;
  if (!storeAccountsCache.length) {
    host.innerHTML = '<p class="muted" style="font-size:12px">لا توجد حسابات منشأة حتى الآن.</p>';
    return;
  }
  host.innerHTML = storeAccountsCache.map(account => {
    const liveStore = typeof getStoreById === 'function' ? getStoreById(account.storeId) : null;
    const storeInactive = !liveStore || liveStore.deleted;
    const active = account.active && !storeInactive;
    return `<article class="card-soft flex-between" style="gap:12px;flex-wrap:wrap">
      <div style="min-width:0">
        <strong>${escapeHTML(account.storeName || liveStore?.name || 'متجر غير موجود')}</strong>
        <div style="font-size:12px;color:var(--text-3);direction:ltr;text-align:right">${escapeHTML(account.username)}</div>
        <div style="font-size:11px;color:${active ? 'var(--success)' : 'var(--danger)'}">${storeInactive ? 'المتجر غير نشط' : (active ? 'الحساب نشط' : 'الحساب معطّل')}</div>
      </div>
      <div class="flex-row" style="flex-wrap:wrap">
        <button type="button" class="btn btn-sm btn-soft" data-action="store-account-edit" data-store-id="${escapeHTML(account.storeId)}">تعديل</button>
        <button type="button" class="btn btn-sm ${active ? 'btn-danger-soft' : 'btn-success'}" data-action="store-account-toggle" data-store-id="${escapeHTML(account.storeId)}" data-active="${active ? 'false' : 'true'}" ${storeInactive ? 'disabled' : ''}>${active ? 'تعطيل' : 'تفعيل'}</button>
      </div>
    </article>`;
  }).join('');
}

function resetStoreAccountForm() {
  const form = document.getElementById('storeAccountForm');
  if (!form) return;
  const storeId = document.getElementById('storeAccountStore')?.value || '';
  form.reset();
  editingStoreAccountId = '';
  document.getElementById('storeAccountId').value = '';
  document.getElementById('storeAccountActive').checked = true;
  document.getElementById('storeAccountPassword').required = true;
  document.getElementById('storeAccountPassword').placeholder = '••••••••••';
  document.getElementById('storeAccountPasswordHint').textContent = '(10 أحرف على الأقل)';
  document.getElementById('storeAccountStore').disabled = false;
  document.getElementById('saveStoreAccountBtn').textContent = 'إنشاء الحساب';
  document.getElementById('cancelStoreAccountEdit').classList.add('hidden');
  renderStoreAccountStoreOptions(storeId);
}

async function loadStoreAccounts({ silent = false } = {}) {
  try {
    if (typeof cloudReady === 'undefined' || !cloudReady) throw Error('اربط لوحة الإدارة بالسحابة أولاً');
    await ensureStoreAccountStateSynced();
    renderStoreAccountStoreOptions(document.getElementById('storeAccountStore')?.value || '');
    storeAccountStatus('جارٍ تحميل حسابات المتاجر…');
    const result = await cloudRequest(storeAccountConfig(), 'POST', { action: 'storeAccounts.list' });
    storeAccountsCache = Array.isArray(result.accounts) ? result.accounts : [];
    renderStoreAccountsList();
    if (!editingStoreAccountId) resetStoreAccountForm();
    storeAccountStatus(`تم تحميل ${storeAccountsCache.length} حساباً.`);
    return true;
  } catch (error) {
    storeAccountStatus(error.message || 'تعذر تحميل الحسابات', true);
    if (!silent && typeof showToast === 'function') showToast(error.message || 'تعذر تحميل حسابات المتاجر');
    return false;
  }
}

function renderStoreAccountsPanel() {
  renderStoreAccountStoreOptions(document.getElementById('storeAccountStore')?.value || '');
  loadStoreAccounts({ silent: true });
}

function editStoreAccount(storeId) {
  const account = storeAccountsCache.find(item => item.storeId === storeId);
  if (!account) return;
  editingStoreAccountId = account.accountId;
  renderStoreAccountStoreOptions(storeId);
  document.getElementById('storeAccountId').value = account.accountId;
  document.getElementById('storeAccountStore').value = storeId;
  document.getElementById('storeAccountStore').disabled = true;
  document.getElementById('storeAccountUsername').value = account.username;
  document.getElementById('storeAccountPassword').value = '';
  document.getElementById('storeAccountPassword').required = false;
  document.getElementById('storeAccountPassword').placeholder = 'اتركه فارغاً للاحتفاظ بالحالية';
  document.getElementById('storeAccountPasswordHint').textContent = '(اختياري عند التعديل)';
  document.getElementById('storeAccountActive').checked = !!account.active;
  document.getElementById('saveStoreAccountBtn').textContent = 'حفظ تعديلات الحساب';
  document.getElementById('cancelStoreAccountEdit').classList.remove('hidden');
  document.getElementById('storeAccountUsername').focus();
}

async function submitStoreAccountForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.getElementById('saveStoreAccountBtn');
  const payload = {
    action: 'storeAccounts.save',
    storeId: document.getElementById('storeAccountStore').value,
    username: document.getElementById('storeAccountUsername').value.trim(),
    password: document.getElementById('storeAccountPassword').value,
    active: document.getElementById('storeAccountActive').checked
  };
  if (!payload.storeId) return storeAccountStatus('أضف متجراً نشطاً أولاً.', true);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{3,31}$/.test(payload.username)) return storeAccountStatus('اسم المستخدم يجب أن يكون من 4 إلى 32 حرفاً إنجليزياً أو رقماً.', true);
  if (!editingStoreAccountId && payload.password.length < 10) return storeAccountStatus('كلمة المرور يجب أن تتكون من 10 أحرف على الأقل.', true);
  if (payload.password && (payload.password.length < 10 || payload.password.length > 128)) return storeAccountStatus('كلمة المرور يجب أن تتراوح بين 10 و128 حرفاً.', true);
  button.disabled = true;
  storeAccountStatus('جارٍ حفظ الحساب بشكل آمن…');
  try {
    await ensureStoreAccountStateSynced();
    const result = await cloudRequest(storeAccountConfig(), 'POST', payload);
    if (!result.account) throw Error('لم يُرجع الخادم بيانات الحساب');
    document.getElementById('storeAccountPassword').value = '';
    await loadStoreAccounts({ silent: true });
    resetStoreAccountForm();
    storeAccountStatus('تم حفظ حساب المتجر. لم يتم عرض كلمة المرور أو تخزينها في المتصفح.');
    if (typeof showToast === 'function') showToast('تم حفظ حساب صاحب المتجر');
  } catch (error) {
    storeAccountStatus(error.message || 'تعذر حفظ الحساب', true);
  } finally {
    button.disabled = false;
  }
}

async function toggleStoreAccount(storeId, active) {
  const button = Array.from(document.querySelectorAll('[data-action="store-account-toggle"]')).find(item => item.dataset.storeId === storeId);
  if (button) button.disabled = true;
  try {
    await cloudRequest(storeAccountConfig(), 'POST', { action: 'storeAccounts.toggle', storeId, active });
    await loadStoreAccounts({ silent: true });
    storeAccountStatus(active ? 'تم تفعيل الحساب.' : 'تم تعطيل الحساب.');
  } catch (error) {
    storeAccountStatus(error.message || 'تعذر تغيير حالة الحساب', true);
  } finally {
    if (button) button.disabled = false;
  }
}

document.getElementById('storeAccountForm')?.addEventListener('submit', submitStoreAccountForm);
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-action^="store-account-"]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'store-account-refresh') loadStoreAccounts();
  if (action === 'store-account-cancel') resetStoreAccountForm();
  if (action === 'store-account-edit') editStoreAccount(button.dataset.storeId);
  if (action === 'store-account-toggle') toggleStoreAccount(button.dataset.storeId, button.dataset.active === 'true');
});
