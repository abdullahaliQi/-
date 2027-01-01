/* Cloud-first persistence. Only connection settings are stored in this browser. */
const CLOUD_CONFIG_KEY = 'dashboard_cloud_connections_v1';
let cloudReady = false, businessRevision = null, personalRevision = null, personalData = { tasks: [], records: [], jobs: [] };
let businessDirty = false, businessBusy = false, businessConflict = false, businessTimer = null, businessGeneration = 0, personalBusy = false;
const cloudEl = id => document.getElementById(id);
function cloudStatus(text, status = '') { setCloudUiStatus(status, text); }
function connectionConfig() { try {
    return JSON.parse(localStorage.getItem(CLOUD_CONFIG_KEY) || '{}') || {};
}
catch {
    return {};
} }
function validEndpoint(url) { return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?.*)?$/.test(url); }
async function cloudRequest(cfg, method = 'GET', payload) {
    if (!validEndpoint(cfg?.url) || !cfg?.secret)
        throw Error('أدخل رابط Web App والمفتاح الصحيحين');
    const url = new URL(cfg.url);
    let options = { method };
    if (method === 'GET')
        url.searchParams.set('token', cfg.secret);
    else
        options = { method, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: cfg.secret, ...payload }) };
    const result = await fetchCloudJson(url.toString(), options);
    if (!result?.ok) {
        const e = Error(result?.error || 'فشل الاتصال');
        e.conflict = !!result?.conflict;
        throw e;
    }
    if (typeof result.revision !== 'string')
        throw Error('حدّث كود Apps Script إلى الإصدار الجديد أولاً');
    return result;
}
function queueBusinessSave() {
    if (!cloudReady)
        return;
    businessDirty = true;
    businessGeneration++;
    clearTimeout(businessTimer);
    cloudStatus('تغييرات بانتظار الحفظ', 'pending');
    if (!businessConflict)
        businessTimer = setTimeout(() => saveBusinessNow(true), 800);
}
async function saveBusinessNow(silent = false) {
    if (!cloudReady || businessBusy || businessConflict)
        return false;
    if (!businessDirty) {
        cloudStatus('محفوظ في السحابة', 'connected');
        return true;
    }
    clearTimeout(businessTimer);
    businessBusy = true;
    cloudSyncInFlight = true;
    const generation = businessGeneration, cfg = connectionConfig().business, snapshot = buildSanitizedSyncPayload();
    cloudStatus('جارٍ الحفظ السحابي', 'syncing');
    try {
        const r = await cloudRequest(cfg, 'POST', { state: snapshot, revision: businessRevision });
        businessRevision = r.revision;
        state.sheetConfig.lastSyncAt = Date.now();
        if (generation === businessGeneration)
            businessDirty = false;
        cloudStatus(r.warning || (businessDirty ? 'تغييرات بانتظار الحفظ' : 'محفوظ في السحابة'), businessDirty ? 'pending' : 'connected');
        if (!silent && typeof showToast === 'function')
            showToast(r.warning || 'تم الحفظ في Google Sheets');
        // Reports are separate from the critical save; older deployments still save normally.
        if (r.reportsPending) queueCloudReports(cfg, r.revision);
        return true;
    }
    catch (e) {
        // A timed-out POST may already have committed. Verify before retrying.
        try {
            const remote = await cloudRequest(cfg);
            if (remote.state && JSON.stringify(remote.state) === JSON.stringify(snapshot)) {
                businessRevision = remote.revision;
                if (generation === businessGeneration) businessDirty = false;
                cloudStatus(businessDirty ? 'تغييرات بانتظار الحفظ' : 'محفوظ في السحابة', businessDirty ? 'pending' : 'connected');
                return true;
            }
            if (remote.revision !== businessRevision) e.conflict = true;
        } catch (verificationError) { /* Keep local changes pending. */ }
        businessConflict = !!e.conflict;
        cloudStatus(businessConflict ? 'تعارض: صدّر نسخة ثم أعد التحميل' : 'فشل الحفظ: ' + e.message, 'error');
        if (!silent)
            showToast('لم يتم الحفظ: ' + e.message);
        return false;
    }
    finally {
        businessBusy = false;
        cloudSyncInFlight = false;
        if (businessDirty && generation !== businessGeneration && !businessConflict)
            businessTimer = setTimeout(() => saveBusinessNow(true), 800);
    }
}
function updateCloudStatus() { if (!cloudReady)
    return; const el = cloudEl('cloudFirstStatus'); if (el)
    el.textContent = syncUi.text; }
async function reloadBusiness(silent = false) {
    if (!cloudReady || businessBusy)
        return false;
    if (businessDirty && !confirm('توجد تغييرات غير محفوظة. صدّر نسخة أولاً. هل تريد تجاهلها وتحميل السحابة؟'))
        return false;
    businessBusy = true;
    cloudSyncInFlight = true;
    clearTimeout(businessTimer);
    try {
        const cfg = { ...connectionConfig().business, autoSync: true, sheetLink: state.sheetConfig?.sheetLink || '' };
        const r = await cloudRequest(cfg);
        if (!r.state)
            throw Error('ملف المتجر فارغ');
        state = migrateState(r.state);
        state.sheetConfig = cfg;
        businessRevision = r.revision;
        businessDirty = false;
        businessConflict = false;
        cloudStatus('تم تحميل بيانات السحابة', 'connected');
        renderAll();
        document.dispatchEvent(new CustomEvent('dashboard:rendered'));
        queueCloudReports(cfg, r.revision);
        return true;
    }
    catch (e) {
        cloudStatus('فشل التحميل: ' + e.message, 'error');
        if (!silent)
            showToast(e.message);
        return false;
    }
    finally {
        businessBusy = false;
        cloudSyncInFlight = false;
    }
}
async function savePersonalPart(key, value) {
    if (!cloudReady || personalBusy)
        throw Error('الاتصال الشخصي غير جاهز');
    personalBusy = true;
    const next = { ...personalData, [key]: value };
    const overlay = cloudEl('personalSaving');
    overlay.hidden = false;
    try {
        const r = await cloudRequest(connectionConfig().personal, 'POST', { state: next, revision: personalRevision });
        personalRevision = r.revision;
        personalData = next;
        return true;
    }
    catch (e) {
        throw Error(e.conflict ? 'تغير السجل في جهاز آخر؛ صدّر نسخة ثم أعد تحميل الصفحة' : e.message);
    }
    finally {
        personalBusy = false;
        overlay.hidden = true;
    }
}
window.addEventListener('beforeunload', e => { if (businessDirty || businessBusy || personalBusy) {
    e.preventDefault();
    e.returnValue = '';
} });
window.addEventListener('online', () => { if (cloudReady && businessDirty && !businessConflict)
    queueBusinessSave(); });
// Retry transient failures, never overwrite a conflicting revision.
setInterval(() => { if (cloudReady && businessDirty && !businessBusy && !businessConflict && navigator.onLine)
    saveBusinessNow(true); }, 30000);
// Set before a reload when the user wants the connection form instead of auto-connect.
const CLOUD_SHOW_SETUP_KEY = 'dashboard_cloud_show_setup';
function openCloudSetup(question) {
    if (!confirm(question))
        return;
    try { sessionStorage.setItem(CLOUD_SHOW_SETUP_KEY, '1'); } catch { }
    location.reload();
}
function shouldAutoConnect(cfg) {
    try {
        if (sessionStorage.getItem(CLOUD_SHOW_SETUP_KEY)) {
            sessionStorage.removeItem(CLOUD_SHOW_SETUP_KEY);
            return false;
        }
    } catch { }
    return !!(cfg.business?.url && cfg.business?.secret && cfg.personal?.url && cfg.personal?.secret);
}
async function startCloud({ auto = false } = {}) {
    const button = cloudEl('cloudConnect'), message = cloudEl('cloudSetupMessage');
    const business = { url: cloudEl('businessUrl').value.trim(), secret: cloudEl('businessKey').value.trim(), sheetLink: state.sheetConfig?.sheetLink || connectionConfig().business?.sheetLink || '', autoSync: true };
    const personal = { url: cloudEl('personalUrl').value.trim(), secret: cloudEl('personalKey').value.trim() };
    if (!validEndpoint(business.url) || !validEndpoint(personal.url) || !business.secret || !personal.secret || business.url === personal.url) {
        message.textContent = 'أدخل رابطين مختلفين ومفتاحين للمتجر والملف الشخصي.';
        return;
    }
    button.disabled = true;
    message.textContent = auto ? 'جارٍ الاتصال التلقائي…' : 'جارٍ قراءة الملفين…';
    try {
        const [b, p] = await Promise.all([cloudRequest(business), cloudRequest(personal)]);
        // Initialising an empty cloud file is only done on an explicit click.
        if (auto && (b.state === null || p.state === null))
            throw Error('أحد الملفين فارغ؛ راجع الإعدادات ثم اضغط «اتصال وتحميل»');
        const importLegacy = cloudEl('cloudImportLegacy').checked;
        const legacyBusiness = state, legacyTasks = workspaceCloud.snapshot(), legacyRecords = followupCloud.snapshot(), legacyJobs = jobsCloud.snapshot();
        let bs = b.state, ps = p.state;
        if (bs !== null && (!bs || typeof bs !== 'object' || Array.isArray(bs)))
            throw Error('بيانات المتجر غير صالحة');
        if (ps !== null && (!Array.isArray(ps.tasks) || !Array.isArray(ps.records) || (ps.jobs !== undefined && !Array.isArray(ps.jobs))))
            throw Error('الملف الشخصي غير صالح');
        // Reject malformed records instead of silently dropping them on the next save.
        if (ps !== null) {
            const validRows = (rows, field) => rows.every(row => row && typeof row === 'object' && typeof row[field] === 'string' && row[field].trim());
            if (!validRows(ps.tasks, 'title') || !validRows(ps.records, 'subject') || (ps.jobs && !validRows(ps.jobs, 'name')))
                throw Error('توجد سجلات شخصية غير صالحة؛ لم يتم تعديلها');
        }
        // Never replace existing cloud data with legacy browser data.
        if (bs === null) {
            bs = importLegacy ? legacyBusiness : getDefaultState();
            const copy = JSON.parse(JSON.stringify(bs));
            delete copy.sheetConfig;
            delete copy.lastBackupAt;
            delete copy.backupSnoozeUntil;
            const r = await cloudRequest(business, 'POST', { state: copy, revision: b.revision });
            b.revision = r.revision;
        }
        if (ps === null) {
            ps = { tasks: importLegacy ? legacyTasks : [], records: importLegacy ? legacyRecords : [], jobs: importLegacy ? legacyJobs : [] };
            const r = await cloudRequest(personal, 'POST', { state: ps, revision: p.revision });
            p.revision = r.revision;
        }
        // Persist connection settings only, never business or personal records.
        localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify({ business, personal }));
        state = migrateState(bs);
        state.sheetConfig = { ...business, lastSyncAt: Date.now() };
        businessRevision = b.revision;
        personalRevision = p.revision;
        personalData = ps;
        workspaceCloud.load(ps.tasks);
        followupCloud.load(ps.records);
        jobsCloud.load(ps.jobs || []);
        cloudReady = true;
        businessDirty = false;
        businessConflict = false;
        cloudEl('cloudSetup').hidden = true;
        cloudStatus('محفوظ في السحابة', 'connected');
        renderAll();
        document.dispatchEvent(new CustomEvent('dashboard:rendered'));
    }
    catch (e) {
        message.textContent = 'تعذر الاتصال: ' + e.message + ' — لم تُستبدل البيانات السحابية الموجودة.';
    }
    finally {
        button.disabled = false;
    }
}
document.addEventListener('DOMContentLoaded', () => {
    const cfg = connectionConfig(), legacy = state.sheetConfig || {};
    cloudEl('businessUrl').value = cfg.business?.url || legacy.url || '';
    cloudEl('businessKey').value = cfg.business?.secret || legacy.secret || '';
    cloudEl('personalUrl').value = cfg.personal?.url || '';
    cloudEl('personalKey').value = cfg.personal?.secret || '';
    cloudEl('cloudConnect').addEventListener('click', () => startCloud());
    cloudEl('cloudReload').addEventListener('click', () => openCloudSetup('إعادة تحميل الصفحة وفتح شاشة الربط؟ تأكد من حفظ أو تصدير التغييرات المعلقة.'));
    cloudEl('cloudSettings').addEventListener('click', () => openCloudSetup('تغيير إعدادات الربط؟ سيعاد تحميل الصفحة.'));
    ['gasUrlInput', 'gasSecretInput', 'gasAutoSyncCheck'].forEach(id => { const e = cloudEl(id); if (e)
        e.disabled = true; });
    cloudEl('cloudSetup').hidden = false;
    // Deferred so every feature module finishes its own start-up first.
    if (shouldAutoConnect(cfg))
        setTimeout(() => startCloud({ auto: true }), 0);
});

// Reporting is best effort; it must never block or invalidate a saved snapshot.
let reportTimer = null;
function queueCloudReports(cfg, revision) {
    clearTimeout(reportTimer);
    reportTimer = setTimeout(async () => {
        if (businessBusy || businessDirty || revision !== businessRevision) return;
        try { await cloudRequest(cfg, 'POST', { action: 'reports', revision }); }
        catch (e) { console.warn('Report refresh failed', e.message); }
    }, 1500);
}
