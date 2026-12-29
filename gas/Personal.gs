// Deploy in a DIFFERENT spreadsheet, under your own Google account.
// Set a long unique SECRET_KEY before deploying. Never share this file or key.
const SECRET_KEY = 'CHANGE_ME_PERSONAL';
const SHEET = '_PersonalCloud';
function output(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function rev(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s || '', Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function read() { const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET); return sh && sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0] || '').join('') : ''; }
function allowed(t) { return SECRET_KEY !== 'CHANGE_ME_PERSONAL' && !!SECRET_KEY && t === SECRET_KEY; }
function doGet(e) { const lock = LockService.getScriptLock(); try {
    if (!allowed(e && e.parameter && e.parameter.token))
        return output({ ok: false, error: 'Unauthorized' });
    lock.waitLock(15000);
    const raw = read();
    return output({ ok: true, state: raw ? JSON.parse(raw) : null, revision: rev(raw) });
}
catch (err) {
    return output({ ok: false, error: String(err) });
}
finally {
    try {
        lock.releaseLock();
    }
    catch (ignore) { }
} }
function doPost(e) { const lock = LockService.getScriptLock(); try {
    const b = JSON.parse(e.postData.contents);
    if (!allowed(b.token))
        return output({ ok: false, error: 'Unauthorized' });
    lock.waitLock(15000);
    const raw = read();
    if (b.revision !== rev(raw))
        return output({ ok: false, conflict: true, error: 'تعارض: تغيرت البيانات في جهاز آخر' });
    if (!b.state || !Array.isArray(b.state.tasks) || !Array.isArray(b.state.records))
        return output({ ok: false, error: 'Invalid state' });
    const text = JSON.stringify({ tasks: b.state.tasks, records: b.state.records, jobs: Array.isArray(b.state.jobs) ? b.state.jobs : [] });
    if (text.length > 5000000)
        return output({ ok: false, error: 'Too large' });
    const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
    const rows = [];
    for (let i = 0; i < text.length;) {
        let end = Math.min(i + 40000, text.length);
        if (end < text.length && /[\uD800-\uDBFF]/.test(text.charAt(end - 1)))
            end--;
        rows.push([text.substring(i, end)]);
        i = end;
    }
    sh.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
    if (sh.getLastRow() > rows.length)
        sh.getRange(rows.length + 1, 1, sh.getLastRow() - rows.length, 1).clearContent();
    return output({ ok: true, revision: rev(text) });
}
catch (err) {
    return output({ ok: false, error: String(err) });
}
finally {
    try {
        lock.releaseLock();
    }
    catch (ignore) { }
} }
