/**
 * Google Apps Script — Admin API, Store Accounts and Store Portal
 * 1. ضع المفتاح السري المطابق للوحة التحكم في SECRET_KEY
 * 2. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone)
 */
const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";
const STORE_SHEET = "_SyncStore";
const CHUNK_SIZE = 45000;
const IRAQ_GOV_LIST = ["بغداد", "البصرة", "نينوى", "أربيل", "النجف", "كربلاء", "بابل", "الأنبار", "ديالى", "ذي قار", "واسط", "ميسان", "المثنى", "القادسية", "كركوك", "صلاح الدين", "السليمانية", "دهوك"];

function sanitizeFormulaCell(val) {
  if (typeof val !== "string") return val;
  if (/^[=+\-@\t\r]/.test(val.trim())) return "'" + val;
  return val;
}

function doGet(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const token = (e && e.parameter && e.parameter.token) || "";
    if (!SECRET_KEY || SECRET_KEY === "CHANGE_ME_TO_YOUR_SECRET" || token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(STORE_SHEET);
    if (!sh) return jsonOut({ ok: true, state: null, revision: revisionOf("") });
    const lastRow = sh.getLastRow();
    if (lastRow < 1) return jsonOut({ ok: true, state: null, revision: revisionOf("") });
    const raw = sh.getRange(1, 1, lastRow, 1).getValues().map(r => r[0] || "").join("");
    return jsonOut({ ok: true, state: raw ? JSON.parse(raw) : null, revision: revisionOf(raw) });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally { try { lock.releaseLock(); } catch (ignore) { } }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    // Store-owner login/session actions are intentionally separate from the admin secret.
    // Every non-login portal action must present a server-issued session token.
    if (body.action && String(body.action).indexOf("storePortal.") === 0) {
      return handleStorePortalAction_(body, ssForReports());
    }
    if (!SECRET_KEY || SECRET_KEY === "CHANGE_ME_TO_YOUR_SECRET" || body.token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    if (body.action && String(body.action).indexOf("storeAccounts.") === 0) {
      return handleStoreAccountAction_(body, ssForReports());
    }
    if (body.action === "reports") {
      const raw = readBusinessSnapshot_();
      if (!raw || body.revision !== revisionOf(raw)) return jsonOut({ ok: false, conflict: true, error: "تغيرت البيانات" });
      // A lease serializes report writers, without holding the business-data lock.
      const lease = acquireReportLease_();
      if (!lease) return jsonOut({ ok: false, retryable: true, error: "تحديث التقارير قيد التنفيذ" });
      lock.releaseLock();
      try { return buildReportsFromSnapshot_(raw, body); }
      finally { releaseReportLease_(lease); }
    }
    const state = body.state;
    if (!state) return jsonOut({ ok: false, error: "Missing state" });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const existing = ss.getSheetByName(STORE_SHEET);
    const previous = existing && existing.getLastRow() ? existing.getRange(1, 1, existing.getLastRow(), 1).getValues().map(r => r[0] || "").join("") : "";
    if (typeof body.revision !== "string" || body.revision !== revisionOf(previous)) return jsonOut({ ok: false, conflict: true, error: "تعارض: تغيرت البيانات السحابية" });
    const rate = Number(state.exchangeRate) || 1500;

    // 1. حفظ الحالة المدمجة في ورقة مخفية _SyncStore
    let storeSh = ss.getSheetByName(STORE_SHEET) || ss.insertSheet(STORE_SHEET);
    // Write new snapshot before clearing obsolete trailing chunks.
    const raw = JSON.stringify(state);
    const chunks = [];
    for (let i = 0; i < raw.length;) {
      let end = Math.min(i + CHUNK_SIZE, raw.length);
      if (end < raw.length && /[\uD800-\uDBFF]/.test(raw.charAt(end - 1))) end--;
      chunks.push([raw.substring(i, end)]); i = end;
    }
    if (chunks.length) storeSh.getRange(1, 1, chunks.length, 1).setNumberFormat("@").setValues(chunks);
    if (storeSh.getLastRow() > chunks.length) storeSh.getRange(chunks.length + 1, 1, storeSh.getLastRow() - chunks.length, 1).clearContent();
    try { if (!storeSh.isSheetHidden()) storeSh.hideSheet(); } catch (ignore) { }

    return jsonOut({ ok: true, revision: revisionOf(raw), syncedAt: Date.now(), reportsPending: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) { }
  }
}




/* =========================================================
   STORE OWNER ACCOUNTS — Phase 2
   One account per store. Passwords are salted and stretched on
   the server; plaintext passwords and hashes are never returned.
   ========================================================= */
const STORE_ACCOUNTS_SHEET = "_StoreAccounts";
const STORE_ACCOUNT_AUDIT_SHEET = "_StoreAccountAudit";
// New accounts use the 120k profile. Both historical formats remain readable
// so deploying this revision does not invalidate previously-created accounts.
const STORE_ACCOUNT_HASH_VERSION = "pbkdf2-hmac-sha256-v3-120000";
const STORE_ACCOUNT_HASH_ROUNDS = 120000;
const STORE_ACCOUNT_HASH_ROUNDS_BY_VERSION = {
  "pbkdf2-hmac-sha256-v1": 120000,
  "pbkdf2-hmac-sha256-v2-10000": 10000,
  "pbkdf2-hmac-sha256-v3-120000": 120000
};
const STORE_ACCOUNT_LEGACY_HASH_VERSION = "pbkdf2-hmac-sha256-v2-10000";
const STORE_ACCOUNT_HEADERS = [
  "Account ID", "Store ID", "Username", "Username Key", "Password Salt",
  "Password Hash", "Hash Version", "Active", "Created At", "Updated At", "Last Login At"
];

function ensureStoreAccountsSheet_(ss) {
  let sh = ss.getSheetByName(STORE_ACCOUNTS_SHEET);
  if (!sh) sh = ss.insertSheet(STORE_ACCOUNTS_SHEET);
  if (sh.getLastRow() < 1) sh.getRange(1, 1, 1, STORE_ACCOUNT_HEADERS.length).setValues([STORE_ACCOUNT_HEADERS]);
  sh.setRightToLeft(true);
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (ignore) { }
  return sh;
}

function ensureStoreAccountAuditSheet_(ss) {
  let sh = ss.getSheetByName(STORE_ACCOUNT_AUDIT_SHEET);
  if (!sh) sh = ss.insertSheet(STORE_ACCOUNT_AUDIT_SHEET);
  if (sh.getLastRow() < 1) sh.getRange(1, 1, 1, 6).setValues([["Timestamp", "Action", "Account ID", "Store ID", "Username", "Active"]]);
  sh.setRightToLeft(true);
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (ignore) { }
  return sh;
}

function storePasswordPepper_() {
  const props = PropertiesService.getScriptProperties();
  let pepper = props.getProperty("STORE_PASSWORD_PEPPER");
  if (!pepper) {
    // Never silently rotate the pepper: existing password hashes cannot be
    // verified or migrated without the exact original value.
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const accounts = ss && ss.getSheetByName(STORE_ACCOUNTS_SHEET);
    if (accounts && accounts.getLastRow() > 1) {
      const hashes = accounts.getRange(2, 6, accounts.getLastRow() - 1, 1).getValues();
      if (hashes.some(row => String(row[0] || "").trim())) {
        throw new Error("إعداد STORE_PASSWORD_PEPPER مفقود بينما توجد حسابات محفوظة. استعد القيمة الأصلية من Script Properties قبل متابعة تسجيل الدخول أو إدارة الحسابات؛ لا تنشئ مفتاحاً جديداً.");
      }
    }
    pepper = Utilities.getUuid() + "-" + Utilities.getUuid() + "-" + Utilities.getUuid();
    props.setProperty("STORE_PASSWORD_PEPPER", pepper);
  }
  return pepper;
}

function storeAccountHashRounds_(version) {
  return Number(STORE_ACCOUNT_HASH_ROUNDS_BY_VERSION[String(version || "")]) || 0;
}

function hashStorePasswordWithRounds_(password, salt, rounds) {
  const workFactor = Number(rounds);
  if (!Number.isInteger(workFactor) || workFactor < 10000 || workFactor > 600000) {
    throw new Error("إعداد عدد جولات تجزئة كلمة المرور غير صالح.");
  }
  // PBKDF2-HMAC-SHA256, one 256-bit block. Keep the pepper in Script Properties.
  const keyBytes = Utilities.newBlob(String(password) + "|" + storePasswordPepper_(), "text/plain").getBytes();
  const saltBlock = Utilities.newBlob(String(salt), "text/plain").getBytes().concat([0, 0, 0, 1]);
  let u = Utilities.computeHmacSha256Signature(saltBlock, keyBytes);
  const derived = u.slice();
  for (let round = 1; round < workFactor; round++) {
    u = Utilities.computeHmacSha256Signature(u, keyBytes);
    for (let i = 0; i < derived.length; i++) derived[i] = derived[i] ^ u[i];
  }
  return Utilities.base64EncodeWebSafe(derived);
}

function hashStorePassword_(password, salt) {
  return hashStorePasswordWithRounds_(password, salt, STORE_ACCOUNT_HASH_ROUNDS);
}

// Run manually from the Apps Script editor to measure the selected work factor
// on the actual Google account/runtime. This function is not exposed by doPost.
function benchmarkStorePasswordHash_() {
  const startedAt = Date.now();
  hashStorePassword_("temporary-benchmark-password", "temporary-benchmark-salt");
  const result = {
    hashVersion: STORE_ACCOUNT_HASH_VERSION,
    rounds: STORE_ACCOUNT_HASH_ROUNDS,
    elapsedMs: Date.now() - startedAt
  };
  Logger.log(JSON.stringify(result));
  return result;
}

function readCentralStoreState_(ss) {
  const sh = ss.getSheetByName(STORE_SHEET);
  const raw = sh && sh.getLastRow()
    ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0] || "").join("")
    : "";
  return { raw: raw, state: raw ? JSON.parse(raw) : null, revision: revisionOf(raw) };
}

function storeAccountPublicRecord_(row, storeName) {
  return {
    accountId: String(row[0] || ""),
    storeId: String(row[1] || ""),
    username: String(row[2] || ""),
    storeName: String(storeName || "متجر غير موجود"),
    active: row[7] === true || String(row[7]).toLowerCase() === "true",
    createdAt: Number(row[8]) || 0,
    updatedAt: Number(row[9]) || 0,
    lastLoginAt: Number(row[10]) || 0,
    hasPassword: !!row[5]
  };
}

function logStoreAccountAction_(ss, action, record) {
  const sh = ensureStoreAccountAuditSheet_(ss);
  sh.appendRow([Date.now(), action, record.accountId || "", record.storeId || "", record.username || "", record.active === true]);
}

function handleStoreAccountAction_(body, ss) {
  try {
    const snapshot = readCentralStoreState_(ss);
    if (!snapshot.state || !Array.isArray(snapshot.state.stores)) {
      return jsonOut({ ok: false, error: "بيانات المتاجر المركزية غير متاحة" });
    }
    const accountsSheet = ensureStoreAccountsSheet_(ss);
    const action = String(body.action || "");
    const lastRow = accountsSheet.getLastRow();
    const rows = lastRow > 1
      ? accountsSheet.getRange(2, 1, lastRow - 1, STORE_ACCOUNT_HEADERS.length).getValues()
      : [];
    const storeById = {};
    (snapshot.state.stores || []).forEach(store => { storeById[String(store.id)] = store; });

    if (action === "storeAccounts.list") {
      const accounts = rows.filter(row => row[0] && row[1]).map(row => storeAccountPublicRecord_(row, storeById[String(row[1])] && storeById[String(row[1])].name));
      return jsonOut({ ok: true, revision: snapshot.revision, accounts: accounts });
    }

    const storeId = String(body.storeId || "").trim();
    const store = storeById[storeId];
    if (!store || store.deleted) return jsonOut({ ok: false, error: "المتجر غير موجود أو غير نشط" });

    let rowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][1] || "") === storeId) { rowIndex = i + 2; break; }
    }
    const existing = rowIndex > 0 ? rows[rowIndex - 2] : null;

    if (action === "storeAccounts.toggle") {
      if (!existing) return jsonOut({ ok: false, error: "لا يوجد حساب مرتبط بهذا المتجر" });
      const active = body.active === true;
      accountsSheet.getRange(rowIndex, 8).setValue(active);
      accountsSheet.getRange(rowIndex, 10).setValue(Math.max(Date.now(), (Number(existing[9]) || 0) + 1));
      const updatedRow = accountsSheet.getRange(rowIndex, 1, 1, STORE_ACCOUNT_HEADERS.length).getValues()[0];
      const record = storeAccountPublicRecord_(updatedRow, store.name);
      logStoreAccountAction_(ss, active ? "activate" : "deactivate", record);
      return jsonOut({ ok: true, revision: snapshot.revision, account: record });
    }

    if (action !== "storeAccounts.save") return jsonOut({ ok: false, error: "عملية الحساب غير معروفة" });

    const username = String(body.username || "").trim();
    const usernameKey = username.toLowerCase();
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{3,31}$/.test(username)) {
      return jsonOut({ ok: false, error: "اسم المستخدم يجب أن يكون من 4 إلى 32 حرفاً إنجليزياً أو رقماً، ويمكن استخدام النقطة والشرطة" });
    }
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][1] || "") !== storeId && String(rows[i][3] || "").toLowerCase() === usernameKey) {
        return jsonOut({ ok: false, error: "اسم المستخدم مستخدم لحساب متجر آخر" });
      }
    }

    const password = String(body.password || "");
    if (!existing && password.length < 10) return jsonOut({ ok: false, error: "كلمة المرور يجب أن تتكون من 10 أحرف على الأقل" });
    if (password && (password.length < 10 || password.length > 128)) {
      return jsonOut({ ok: false, error: "كلمة المرور يجب أن تتراوح بين 10 و128 حرفاً" });
    }

    // Ensure every account mutation changes the session version, even if two
    // administrative actions happen within the same millisecond.
    const now = Math.max(Date.now(), existing ? (Number(existing[9]) || 0) + 1 : 1);
    const accountId = existing ? String(existing[0]) : "sa_" + Utilities.getUuid().replace(/-/g, "");
    const salt = password ? Utilities.getUuid() + Utilities.getUuid() : (existing ? String(existing[4] || "") : "");
    const passwordHash = password ? hashStorePassword_(password, salt) : (existing ? String(existing[5] || "") : "");
    const record = [
      accountId, storeId, username, usernameKey, salt, passwordHash,
      password ? STORE_ACCOUNT_HASH_VERSION : (existing ? String(existing[6] || STORE_ACCOUNT_HASH_VERSION) : STORE_ACCOUNT_HASH_VERSION),
      body.active !== false, existing ? (Number(existing[8]) || now) : now, now,
      existing ? (Number(existing[10]) || 0) : 0
    ];
    if (rowIndex > 0) accountsSheet.getRange(rowIndex, 1, 1, STORE_ACCOUNT_HEADERS.length).setValues([record]);
    else accountsSheet.appendRow(record);

    const publicRecord = storeAccountPublicRecord_(record, store.name);
    logStoreAccountAction_(ss, existing ? (password ? "update-and-reset-password" : "update") : "create", publicRecord);
    return jsonOut({ ok: true, revision: snapshot.revision, account: publicRecord });
  } catch (err) {
    return jsonOut({ ok: false, error: "تعذر تنفيذ إدارة حساب المتجر: " + String(err) });
  }
}


/* =========================================================
   STORE OWNER PORTAL — Phase 3
   Public username/password login, server-side sessions and strict store scoping.
   The portal never receives the admin SECRET_KEY or another store's data.
   ========================================================= */
const STORE_PORTAL_SESSION_PREFIX = "STORE_PORTAL_SESSION_";
const STORE_PORTAL_SESSION_TTL_SECONDS = 21600; // 6 hours; CacheService max TTL.
const STORE_PORTAL_LOGIN_WINDOW_SECONDS = 900;
const STORE_PORTAL_MAX_LOGIN_ATTEMPTS = 7;
// Unknown usernames share a separate ceiling to slow username-enumeration scans
// without allowing failed guesses against one account to lock every other store.
const STORE_PORTAL_UNKNOWN_LOGIN_MAX_ATTEMPTS = 10;
const STORE_PORTAL_UNKNOWN_LOGIN_CACHE_KEY = "STORE_PORTAL_UNKNOWN_LOGIN";
const STORE_PORTAL_ORDER_STATUSES = ["بانتظار التأكيد", "تم التثبيت", "قيد التوصيل", "تم التوصيل", "راجع"];
const STORE_PORTAL_INQUIRY_STATUSES = ["جديد", "تم التواصل", "بانتظار الرد", "متابعة لاحقاً", "مغلق"];
const STORE_PORTAL_AUDIT_SHEET = "_StorePortalAudit";

function portalTokenDigest_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value || ""), Utilities.Charset.UTF_8)
    .map(b => ("0" + (b & 255).toString(16)).slice(-2)).join("");
}

function portalTimingSafeEqual_(left, right) {
  left = String(left || ""); right = String(right || "");
  let diff = left.length ^ right.length;
  const max = Math.max(left.length, right.length);
  for (let i = 0; i < max; i++) diff |= (left.charCodeAt(i) || 0) ^ (right.charCodeAt(i) || 0);
  return diff === 0;
}

function ensureStorePortalAuditSheet_(ss) {
  let sh = ss.getSheetByName(STORE_PORTAL_AUDIT_SHEET);
  if (!sh) sh = ss.insertSheet(STORE_PORTAL_AUDIT_SHEET);
  if (sh.getLastRow() < 1) sh.getRange(1, 1, 1, 7).setValues([[
    "Timestamp", "Account ID", "Store ID", "Username", "Action", "Record ID", "Details"
  ]]);
  sh.setRightToLeft(true);
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (ignore) {}
  return sh;
}

function logStorePortalAction_(ss, account, action, recordId, details) {
  try {
    ensureStorePortalAuditSheet_(ss).appendRow([
      Date.now(), account.accountId || "", account.storeId || "", account.username || "",
      String(action || ""), String(recordId || ""), String(details || "").slice(0, 300)
    ]);
  } catch (ignore) {}
}

function storePortalPublicStore_(store) {
  return { id: String(store.id || ""), name: String(store.name || "متجر") };
}

function storePortalSnapshot_(state, store, revision) {
  const storeId = String(store.id);
  const now = Date.now();
  const orders = (state.orders || []).filter(o => o && !o.deleted && String(o.storeId || "") === storeId).map(o => ({
    id: String(o.id || ""), date: String(o.date || ""), trackingNo: String(o.trackingNo || ""),
    customer: String(o.customer || ""), phone: String(o.phone || ""), altPhone: String(o.altPhone || ""),
    gov: String(o.gov || ""), area: String(o.area || ""), item: String(o.item || ""),
    price: Number(o.price || 0), qty: Math.max(1, Number(o.qty || 1)), discount: Number(o.discount || 0),
    delivery: Number(o.delivery || 0), total: Number(o.total || 0), status: String(o.status || "بانتظار التأكيد"),
    notes: String(o.notes || "")
  }));
  const inquiries = (state.followUps || []).filter(i => i && !i.deleted && String(i.storeId || "") === storeId).map(i => ({
    id: String(i.id || ""), name: String(i.name || ""), phone: String(i.phone || ""),
    product: String(i.product || ""), createdAt: Number(i.createdAt || 0),
    status: String(i.portalStatus || "جديد"), notes: String(i.notes || "")
  }));
  const inventory = (state.products || []).filter(p => p && !p.deleted && String(p.storeId || "") === storeId).map(p => ({
    id: String(p.id || ""), name: String(p.name || ""), price: Number(p.price || 0),
    stock: Math.max(0, Number(p.stock || 0)), minStock: Math.max(0, Number(p.minStock ?? 3)),
    variants: String(p.variants || "")
  }));
  return {
    ok: true, revision: revision, store: storePortalPublicStore_(store),
    summary: {
      orders: orders.length,
      pendingOrders: orders.filter(o => o.status === "بانتظار التأكيد").length,
      deliveredOrders: orders.filter(o => o.status === "تم التوصيل").length,
      inquiries: inquiries.length,
      dueInquiries: inquiries.filter(i => now - i.createdAt >= 86400000).length,
      products: inventory.length,
      lowStock: inventory.filter(p => p.stock <= p.minStock).length
    },
    orders: orders, inquiries: inquiries, inventory: inventory, serverTime: now
  };
}

function readStorePortalAccount_(ss, accountId) {
  const sh = ensureStoreAccountsSheet_(ss);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return null;
  const rows = sh.getRange(2, 1, lastRow - 1, STORE_ACCOUNT_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0] || "") === String(accountId || "")) return { rowIndex: i + 2, row: rows[i] };
  }
  return null;
}

function storePortalSessionContext_(ss, token) {
  token = String(token || "");
  if (token.length < 40 || token.length > 300) return { error: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };
  const cache = CacheService.getScriptCache();
  const key = STORE_PORTAL_SESSION_PREFIX + portalTokenDigest_(token);
  const rawSession = cache.get(key);
  if (!rawSession) return { error: "انتهت جلسة الدخول. سجّل الدخول مجدداً." };
  let session;
  try { session = JSON.parse(rawSession); } catch (ignore) { return { error: "جلسة الدخول غير صالحة." }; }
  const found = readStorePortalAccount_(ss, session.accountId);
  if (!found) { cache.remove(key); return { error: "الحساب غير متاح." }; }
  const row = found.row;
  const active = row[7] === true || String(row[7]).toLowerCase() === "true";
  if (!active || String(row[1] || "") !== String(session.storeId || "") ||
      Number(row[9] || 0) !== Number(session.accountUpdatedAt || 0)) {
    cache.remove(key);
    return { error: "تم إيقاف الحساب أو تغيير بياناته. سجّل الدخول مجدداً." };
  }
  const snapshot = readCentralStoreState_(ss);
  const store = (snapshot.state?.stores || []).find(s => String(s.id) === String(session.storeId) && !s.deleted);
  if (!store) { cache.remove(key); return { error: "المتجر غير نشط حالياً." }; }
  return {
    session: session, account: { accountId: String(row[0]), storeId: String(row[1]), username: String(row[2]) },
    state: snapshot.state, revision: snapshot.revision, store: store, cacheKey: key
  };
}

function saveCentralStoreState_(ss, state) {
  const raw = JSON.stringify(state);
  const sh = ss.getSheetByName(STORE_SHEET) || ss.insertSheet(STORE_SHEET);
  const chunks = [];
  for (let i = 0; i < raw.length;) {
    let end = Math.min(i + CHUNK_SIZE, raw.length);
    if (end < raw.length && /[\uD800-\uDBFF]/.test(raw.charAt(end - 1))) end--;
    chunks.push([raw.substring(i, end)]); i = end;
  }
  if (chunks.length) sh.getRange(1, 1, chunks.length, 1).setNumberFormat("@").setValues(chunks);
  if (sh.getLastRow() > chunks.length) sh.getRange(chunks.length + 1, 1, sh.getLastRow() - chunks.length, 1).clearContent();
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (ignore) {}
  return { raw: raw, revision: revisionOf(raw) };
}

function syncOneStoreReportAfterPortalChange_(ss, state, store, revision) {
  try {
    const registrySheet = ensureStoreFilesRegistry_(ss);
    const registry = readStoreFilesRegistry_(registrySheet);
    const record = registry[String(store.id || "")];
    if (!record || !record.spreadsheetId) return { ok: false, warning: "لم يُنشأ ملف تقارير هذا المتجر بعد؛ ستتم مزامنته لاحقاً." };
    const reportSpreadsheet = SpreadsheetApp.openById(record.spreadsheetId);
    syncOneStoreReportFile_(reportSpreadsheet, state, store);
    record.storeName = String(store.name || record.storeName || "متجر");
    record.spreadsheetUrl = reportSpreadsheet.getUrl();
    record.updatedAt = new Date();
    record.status = "متزامن";
    record.lastError = "";
    record.lastSyncedRevision = String(revision || "");
    saveStoreFilesRegistryRecord_(registrySheet, record);
    return { ok: true };
  } catch (err) {
    return { ok: false, warning: "تم حفظ التعديل، لكن تعذر تحديث ملف تقارير المتجر: " + String(err).slice(0, 180) };
  }
}

function portalFindRecord_(rows, id, storeId) {
  return (rows || []).find(record => record && String(record.id || "") === String(id || "") &&
    String(record.storeId || "") === String(storeId || "") && !record.deleted) || null;
}

function portalApplyOrderStockTransition_(state, order, nextStatus) {
  const shouldDeduct = nextStatus !== "راجع" && nextStatus !== "ملغي";
  const products = Array.isArray(state.products) ? state.products : (state.products = []);
  const ownerStoreId = String(order.storeId || "");
  const findProductRecord = id => products.find(p => p && String(p.id || "") === String(id || "")) || null;
  const resolveOwnedProduct = id => {
    const product = findProductRecord(id);
    if (product && String(product.storeId || "") !== ownerStoreId) {
      return { error: "تعذر تحديث الطلب: المنتج المرتبط لا يتبع متجرك." };
    }
    return { product };
  };

  if (!shouldDeduct) {
    if (order.stockDeducted) {
      const productId = order.stockDeductedProductId || order.productId;
      const resolved = resolveOwnedProduct(productId);
      if (resolved.error) return resolved.error;
      const product = resolved.product;
      if (product && !product.deleted) {
        const rawRestoreQty = order.stockDeductedQty !== undefined
          ? Number(order.stockDeductedQty) : Math.max(1, Math.floor(Number(order.qty) || 1));
        const restoreQty = Number.isFinite(rawRestoreQty) ? Math.max(0, Math.floor(rawRestoreQty)) : NaN;
        const currentStock = Number(product.stock || 0);
        if (!Number.isSafeInteger(restoreQty) || !Number.isSafeInteger(currentStock) || currentStock < 0 || restoreQty < 0) {
          return "تعذر إرجاع المخزون بسبب وجود كمية غير صالحة في سجل الطلب أو المنتج.";
        }
        if (currentStock + restoreQty > 10000000) return "تعذر إرجاع المخزون: ستتجاوز الكمية الحد الأقصى المسموح.";
        product.stock = currentStock + restoreQty;
        product.updatedAt = Date.now();
      }
      order.stockDeducted = false;
      delete order.stockDeductedQty;
      delete order.stockDeductedProductId;
      delete order.stockDeductedForQty;
    }
    return "";
  }

  if (order.stockDeducted || !order.productId) return "";
  const resolved = resolveOwnedProduct(order.productId);
  if (resolved.error) return resolved.error;
  const product = resolved.product;
  if (!product || product.deleted) {
    const wasDeleted = !!product && !!product.deleted;
    return wasDeleted ? "" : "المنتج المرتبط بالطلب غير موجود.";
  }
  const rawQty = Number(order.qty || 1);
  const qty = Number.isFinite(rawQty) ? Math.max(1, Math.floor(rawQty)) : NaN;
  if (!Number.isSafeInteger(qty) || qty > 10000000) return "كمية الطلب المرتبطة بالمخزون غير صالحة.";
  const rawStock = Number(product.stock || 0);
  const stock = Number.isFinite(rawStock) ? Math.max(0, Math.floor(rawStock)) : NaN;
  if (!Number.isSafeInteger(stock)) return "كمية المخزون الحالية غير صالحة.";
  if (stock < qty) return "المخزون غير كافٍ. المتاح " + stock + " والمطلوب " + qty + ".";
  product.stock = stock - qty;
  product.updatedAt = Date.now();
  order.stockDeducted = true;
  order.stockDeductedQty = qty;
  order.stockDeductedProductId = product.id;
  order.stockDeductedForQty = qty;
  return "";
}

function handleStorePortalLogin_(body, ss) {
  const username = String(body.username || "").trim();
  const usernameKey = username.toLowerCase();
  const password = String(body.password || "");
  if (username.length > 32 || password.length > 128 || !username || !password) {
    return jsonOut({ ok: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة." });
  }

  const cache = CacheService.getScriptCache();
  const limiterKey = "STORE_PORTAL_LOGIN_" + portalTokenDigest_(usernameKey).slice(0, 48);
  let limiter = {};
  try { limiter = JSON.parse(cache.get(limiterKey) || "{}"); } catch (ignore) {}
  if (Number(limiter.count || 0) >= STORE_PORTAL_MAX_LOGIN_ATTEMPTS) {
    return jsonOut({ ok: false, error: "محاولات الدخول كثيرة. حاول مجدداً بعد 15 دقيقة." });
  }

  const accounts = ensureStoreAccountsSheet_(ss);
  const lastRow = accounts.getLastRow();
  const rows = lastRow > 1 ? accounts.getRange(2, 1, lastRow - 1, STORE_ACCOUNT_HEADERS.length).getValues() : [];
  const row = rows.find(r => String(r[3] || "").toLowerCase() === usernameKey) || null;

  let unknownLimiter = {};
  if (!row) {
    try { unknownLimiter = JSON.parse(cache.get(STORE_PORTAL_UNKNOWN_LOGIN_CACHE_KEY) || "{}"); } catch (ignore) {}
    if (Number(unknownLimiter.count || 0) >= STORE_PORTAL_UNKNOWN_LOGIN_MAX_ATTEMPTS) {
      return jsonOut({ ok: false, error: "تعذر إكمال تسجيل الدخول حالياً. تحقق من بيانات الحساب وحاول لاحقاً." });
    }
  }

  // Preserve compatibility with both historic formats. Rows without a version
  // were written by the v2 server, so interpret them as the 10k legacy format.
  const storedVersion = row ? String(row[6] || STORE_ACCOUNT_LEGACY_HASH_VERSION) : "";
  const rounds = row ? storeAccountHashRounds_(storedVersion) : STORE_ACCOUNT_HASH_ROUNDS;
  const salt = row ? String(row[4] || "") : "portal-invalid-user-salt";
  const expectedHash = row ? String(row[5] || "") : "invalid-user-hash";
  let actualHash = "";
  try { actualHash = hashStorePasswordWithRounds_(password, salt, rounds || STORE_ACCOUNT_HASH_ROUNDS); } catch (ignore) {}
  const passwordMatches = portalTimingSafeEqual_(actualHash, expectedHash);
  const active = !!row && (row[7] === true || String(row[7]).toLowerCase() === "true");
  // Legacy 10k rows get a current-cost dummy derivation on failed/inactive
  // attempts to reduce timing differences without doubling successful upgrades.
  if (row && rounds > 0 && rounds < STORE_ACCOUNT_HASH_ROUNDS && (!passwordMatches || !active)) {
    try { hashStorePasswordWithRounds_(password, salt + "|timing", STORE_ACCOUNT_HASH_ROUNDS); } catch (ignore) {}
  }
  const supportedHashVersion = !!row && rounds > 0;
  if (!row || !active || !supportedHashVersion || !passwordMatches || !password) {
    limiter.count = Number(limiter.count || 0) + 1;
    cache.put(limiterKey, JSON.stringify(limiter), STORE_PORTAL_LOGIN_WINDOW_SECONDS);
    if (!row) {
      unknownLimiter.count = Number(unknownLimiter.count || 0) + 1;
      cache.put(STORE_PORTAL_UNKNOWN_LOGIN_CACHE_KEY, JSON.stringify(unknownLimiter), STORE_PORTAL_LOGIN_WINDOW_SECONDS);
    }
    return jsonOut({ ok: false, error: "اسم المستخدم أو كلمة المرور غير صحيحة." });
  }

  const snapshot = readCentralStoreState_(ss);
  const store = (snapshot.state?.stores || []).find(s => String(s.id) === String(row[1]) && !s.deleted);
  if (!store) return jsonOut({ ok: false, error: "المتجر المرتبط بالحساب غير نشط." });

  // Upgrade 10k legacy hashes only after a successful password check. The v1
  // 120k format has identical derivation parameters, so only its label changes.
  const rowIndex = rows.indexOf(row) + 2;
  let accountUpdatedAt = Number(row[9] || 0);
  if (storedVersion !== STORE_ACCOUNT_HASH_VERSION) {
    if (rounds !== STORE_ACCOUNT_HASH_ROUNDS) {
      const upgradedSalt = Utilities.getUuid() + Utilities.getUuid();
      const upgradedHash = hashStorePassword_(password, upgradedSalt);
      accounts.getRange(rowIndex, 5, 1, 3).setValues([[upgradedSalt, upgradedHash, STORE_ACCOUNT_HASH_VERSION]]);
    } else {
      accounts.getRange(rowIndex, 7).setValue(STORE_ACCOUNT_HASH_VERSION);
    }
    accountUpdatedAt = Math.max(Date.now(), accountUpdatedAt + 1);
    accounts.getRange(rowIndex, 10).setValue(accountUpdatedAt);
  }

  const token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  const session = {
    accountId: String(row[0]), storeId: String(row[1]), username: String(row[2]),
    accountUpdatedAt: accountUpdatedAt, issuedAt: Date.now()
  };
  cache.put(STORE_PORTAL_SESSION_PREFIX + portalTokenDigest_(token), JSON.stringify(session), STORE_PORTAL_SESSION_TTL_SECONDS);
  accounts.getRange(rowIndex, 11).setValue(Date.now());
  cache.remove(limiterKey);
  const account = { accountId: String(row[0]), storeId: String(row[1]), username: String(row[2]) };
  logStorePortalAction_(ss, account, "login", "", "نجاح تسجيل الدخول");
  return jsonOut({ ok: true, sessionToken: token, expiresIn: STORE_PORTAL_SESSION_TTL_SECONDS, dashboard: storePortalSnapshot_(snapshot.state, store, snapshot.revision) });
}

function handleStorePortalAction_(body, ss) {
  const action = String(body.action || "");
  if (action === "storePortal.login") return handleStorePortalLogin_(body, ss);
  if (action === "storePortal.logout") {
    const token = String(body.sessionToken || "");
    if (token) CacheService.getScriptCache().remove(STORE_PORTAL_SESSION_PREFIX + portalTokenDigest_(token));
    return jsonOut({ ok: true });
  }

  const context = storePortalSessionContext_(ss, body.sessionToken);
  if (context.error) return jsonOut({ ok: false, error: context.error, auth: false });
  const state = context.state, account = context.account, store = context.store, storeId = account.storeId;
  const now = Date.now();
  let actionName = "", recordId = "", details = "";

  if (action === "storePortal.dashboard") {
    return jsonOut(storePortalSnapshot_(state, store, context.revision));
  }

  if (action === "storePortal.updateOrderStatus") {
    const order = portalFindRecord_(state.orders, body.orderId, storeId);
    const nextStatus = String(body.status || "");
    if (!order) return jsonOut({ ok: false, error: "الطلب غير موجود ضمن متجرك." });
    if (STORE_PORTAL_ORDER_STATUSES.indexOf(nextStatus) < 0) return jsonOut({ ok: false, error: "حالة الطلب غير مسموح بها." });
    const previousStatus = String(order.status || "بانتظار التأكيد");
    if (nextStatus === previousStatus) return jsonOut(storePortalSnapshot_(state, store, context.revision));
    const stockError = portalApplyOrderStockTransition_(state, order, nextStatus);
    if (stockError) return jsonOut({ ok: false, error: stockError });
    order.status = nextStatus;
    order.updatedAt = now;
    actionName = "update-order-status"; recordId = order.id; details = previousStatus + " -> " + nextStatus;
  } else if (action === "storePortal.updateInquiryStatus") {
    const inquiry = portalFindRecord_(state.followUps, body.inquiryId, storeId);
    const nextStatus = String(body.status || "");
    if (!inquiry) return jsonOut({ ok: false, error: "الاستفسار غير موجود ضمن متجرك." });
    if (STORE_PORTAL_INQUIRY_STATUSES.indexOf(nextStatus) < 0) return jsonOut({ ok: false, error: "حالة المتابعة غير مسموح بها." });
    const previousStatus = String(inquiry.portalStatus || "جديد");
    inquiry.portalStatus = nextStatus;
    inquiry.updatedAt = now;
    actionName = "update-inquiry-status"; recordId = inquiry.id; details = previousStatus + " -> " + nextStatus;
  } else if (action === "storePortal.updateStock") {
    const product = portalFindRecord_(state.products, body.productId, storeId);
    const stock = Number(body.stock);
    if (!product) return jsonOut({ ok: false, error: "المنتج غير موجود ضمن مخزون متجرك." });
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000000) return jsonOut({ ok: false, error: "أدخل كمية صحيحة بين 0 و10,000,000." });
    const previousStock = Math.max(0, Number(product.stock) || 0);
    product.stock = stock;
    product.updatedAt = now;
    actionName = "update-stock"; recordId = product.id; details = previousStock + " -> " + stock;
  } else {
    return jsonOut({ ok: false, error: "عملية بوابة المتجر غير معروفة." });
  }

  const saved = saveCentralStoreState_(ss, state);
  logStorePortalAction_(ss, account, actionName, recordId, details);
  // Reports are refreshed by the scheduled worker, outside the save lock.
  const dashboard = storePortalSnapshot_(state, store, saved.revision);
  dashboard.warning = "";
  dashboard.reportsPending = true;
  return jsonOut(dashboard);
}


/* =========================================================
   PER-STORE REPORT FILES — Phase 1
   The main spreadsheet remains the source of truth. Each active store
   receives a private, read-only reporting spreadsheet refreshed by the
   existing reports queue after a successful central save.
   ========================================================= */
const STORE_FILES_REGISTRY_SHEET = "_StoreFiles";
const STORE_REPORT_SHEET_NAMES = {
  summary: "ملخص المتجر",
  orders: "الطلبات",
  inquiries: "الاستفسارات",
  inventory: "المخزون"
};

function ensureStoreFilesRegistry_(centralSpreadsheet) {
  let sh = centralSpreadsheet.getSheetByName(STORE_FILES_REGISTRY_SHEET);
  if (!sh) {
    sh = centralSpreadsheet.insertSheet(STORE_FILES_REGISTRY_SHEET);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, 9).setValues([[
      "Store ID", "اسم المتجر", "Spreadsheet ID", "رابط الملف",
      "تاريخ الإنشاء", "آخر تحديث", "الحالة", "آخر خطأ", "آخر نسخة مركزية"
    ]]);
    sh.getRange(1, 1, 1, 9)
      .setBackground("#0f172a").setFontColor("#ffffff")
      .setFontWeight("bold").setHorizontalAlignment("center");
    sh.setFrozenRows(1);
    try { sh.hideSheet(); } catch (ignore) {}
  }
  if (sh.getLastColumn() < 9) {
    sh.getRange(1, 9).setValue("آخر نسخة مركزية")
      .setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold");
  }
  return sh;
}

function readStoreFilesRegistry_(registrySheet) {
  const result = {};
  const lastRow = registrySheet.getLastRow();
  if (lastRow < 2) return result;
  const rows = registrySheet.getRange(2, 1, lastRow - 1, 9).getValues();
  rows.forEach((r, index) => {
    const storeId = String(r[0] || "").trim();
    if (!storeId) return;
    result[storeId] = {
      row: index + 2,
      storeId,
      storeName: String(r[1] || ""),
      spreadsheetId: String(r[2] || ""),
      spreadsheetUrl: String(r[3] || ""),
      createdAt: r[4] || "",
      updatedAt: r[5] || "",
      status: String(r[6] || ""),
      lastError: String(r[7] || ""),
      lastSyncedRevision: String(r[8] || "")
    };
  });
  return result;
}

function saveStoreFilesRegistryRecord_(registrySheet, record) {
  const values = [[
    String(record.storeId || ""),
    sanitizeFormulaCell(String(record.storeName || "")),
    String(record.spreadsheetId || ""),
    String(record.spreadsheetUrl || ""),
    record.createdAt || new Date(),
    record.updatedAt || new Date(),
    String(record.status || ""),
    sanitizeFormulaCell(String(record.lastError || "")),
    String(record.lastSyncedRevision || "")
  ]];
  if (record.row) {
    registrySheet.getRange(record.row, 1, 1, 9).setValues(values);
    return record.row;
  }
  const row = Math.max(2, registrySheet.getLastRow() + 1);
  registrySheet.getRange(row, 1, 1, 9).setValues(values);
  return row;
}

function safeStoreReportTitle_(name) {
  const clean = String(name || "متجر").replace(/[\\/:?*\[\]]/g, " ").replace(/\s+/g, " ").trim();
  return ("تقارير متجر - " + (clean || "متجر")).slice(0, 95);
}

function createStoreReportSpreadsheet_(store) {
  const ss = SpreadsheetApp.create(safeStoreReportTitle_(store.name));
  const firstSheet = ss.getSheets()[0];
  if (firstSheet) firstSheet.setName(STORE_REPORT_SHEET_NAMES.summary);
  try { ss.setSpreadsheetTimeZone("Asia/Baghdad"); } catch (ignore) {}
  return ss;
}

function syncStoreReportFiles_(centralSpreadsheet, state, centralRevision) {
  const registrySheet = ensureStoreFilesRegistry_(centralSpreadsheet);
  const registry = readStoreFilesRegistry_(registrySheet);
  const result = { created: 0, updated: 0, failed: 0, skipped: 0, errors: [] };
  const stores = Array.isArray(state.stores) ? state.stores : [];

  stores.forEach(store => {
    if (!store || !store.id) { result.skipped++; return; }
    const storeId = String(store.id);
    const existing = registry[storeId] || null;

    if (!store.deleted && existing && existing.spreadsheetId &&
        existing.status === "متزامن" && centralRevision &&
        existing.lastSyncedRevision === centralRevision) {
      result.skipped++;
      return;
    }

    if (store.deleted) {
      if (existing) {
        existing.storeName = store.name || existing.storeName;
        existing.updatedAt = new Date();
        existing.status = "المتجر مؤرشف";
        existing.lastError = "";
        saveStoreFilesRegistryRecord_(registrySheet, existing);
      }
      result.skipped++;
      return;
    }

    let record = existing ? Object.assign({}, existing) : {
      storeId,
      storeName: store.name || "متجر",
      spreadsheetId: "",
      spreadsheetUrl: "",
      createdAt: new Date(),
      row: 0
    };

    try {
      let storeSpreadsheet;
      if (!record.spreadsheetId) {
        storeSpreadsheet = createStoreReportSpreadsheet_(store);
        record.spreadsheetId = storeSpreadsheet.getId();
        record.spreadsheetUrl = storeSpreadsheet.getUrl();
        record.createdAt = record.createdAt || new Date();
        record.row = saveStoreFilesRegistryRecord_(registrySheet, Object.assign({}, record, {
          storeName: store.name || "متجر",
          updatedAt: new Date(),
          status: "تم إنشاء الملف",
          lastError: ""
        }));
        result.created++;
      } else {
        // Never silently create a replacement if an existing file cannot be opened.
        storeSpreadsheet = SpreadsheetApp.openById(record.spreadsheetId);
      }

      syncOneStoreReportFile_(storeSpreadsheet, state, store);
      record.storeName = store.name || "متجر";
      record.spreadsheetUrl = storeSpreadsheet.getUrl();
      record.updatedAt = new Date();
      record.status = "متزامن";
      record.lastError = "";
      record.lastSyncedRevision = String(centralRevision || "");
      record.row = saveStoreFilesRegistryRecord_(registrySheet, record);
      if (existing) result.updated++;
    } catch (err) {
      record.storeName = store.name || record.storeName || "متجر";
      record.updatedAt = new Date();
      record.status = "فشل التحديث";
      record.lastError = String(err).slice(0, 450);
      record.row = saveStoreFilesRegistryRecord_(registrySheet, record);
      result.failed++;
      result.errors.push({ storeId, storeName: record.storeName, error: String(err) });
    }
  });

  try { if (!registrySheet.isSheetHidden()) registrySheet.hideSheet(); } catch (ignore) {}
  return result;
}

function syncOneStoreReportFile_(storeSpreadsheet, state, store) {
  const storeId = String(store.id);
  const orders = (state.orders || []).filter(o => !o.deleted && String(o.storeId || "") === storeId);
  const inquiries = (state.followUps || []).filter(i => !i.deleted && String(i.storeId || "") === storeId);
  const products = (state.products || []).filter(p => !p.deleted && String(p.storeId || "") === storeId);
  const now = Date.now();

  writeStyledSheet(storeSpreadsheet, STORE_REPORT_SHEET_NAMES.orders,
    ["معرّف الطلب", "التاريخ", "رقم الوصل", "اسم الزبون", "الهاتف الأساسي", "الرقم البديل", "المحافظة", "العنوان التفصيلي", "المنتج / الصنف", "سعر القطعة", "الكمية", "الخصم", "كلفة التوصيل", "الإجمالي", "الحالة", "ملاحظات"],
    orders.map(o => [
      o.id || "", o.date || "", o.trackingNo || "", o.customer || "", o.phone || "", o.altPhone || "",
      o.gov || "", o.area || "", o.item || "", Number(o.price || 0), Number(o.qty || 1),
      Number(o.discount || 0), Number(o.delivery || 0), Number(o.total || 0), o.status || "", o.notes || ""
    ]),
    { textCols: [1, 3, 5, 6], numberCols: [10, 11, 12, 13, 14], statusCol: 15, statusType: "orders" }
  );

  writeStyledSheet(storeSpreadsheet, STORE_REPORT_SHEET_NAMES.inquiries,
    ["معرّف الاستفسار", "اسم الزبون", "رقم الهاتف", "المنتج / الخدمة", "تاريخ الاستفسار", "ساعات الانتظار", "حالة المتابعة", "ملاحظات"],
    inquiries.map(i => {
      const created = Number(i.createdAt || now);
      const hours = Math.max(0, Math.floor((now - created) / 3600000));
      const status = i.portalStatus || i.status || (hours >= 24 ? "مستحق المتابعة الآن" : "بانتظار إكمال 24س");
      return [i.id || "", i.name || "", i.phone || "", i.product || "", created ? new Date(created) : "", hours, status, i.notes || ""];
    }),
    { textCols: [1, 3], numberCols: [6], statusCol: 7, statusType: "leads" }
  );

  writeStyledSheet(storeSpreadsheet, STORE_REPORT_SHEET_NAMES.inventory,
    ["معرّف المنتج", "اسم المنتج", "سعر البيع", "التكلفة (الجملة)", "المخزون الحالي", "حد التنبيه", "حالة المخزون", "الألوان / القياسات"],
    products.map(p => {
      const stock = Number(p.stock || 0);
      const minStock = Number(p.minStock ?? 3);
      const status = stock <= 0 ? "نفذ المخزون" : (stock <= minStock ? "منخفض" : "متوفر");
      return [p.id || "", p.name || "", Number(p.price || 0), Number(p.cost || 0), stock, minStock, status, p.variants || ""];
    }),
    { textCols: [1], numberCols: [3, 4, 5, 6], statusCol: 7, statusType: "stock" }
  );

  buildStoreReportSummary_(storeSpreadsheet, store, orders.length, inquiries.length, products.length, now);
}

function buildStoreReportSummary_(storeSpreadsheet, store, orderCount, inquiryCount, productCount, now) {
  let sh = storeSpreadsheet.getSheetByName(STORE_REPORT_SHEET_NAMES.summary);
  if (!sh) sh = storeSpreadsheet.insertSheet(STORE_REPORT_SHEET_NAMES.summary, 0);
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.setRightToLeft(true);
  sh.getRange("A1:E1").merge().setValue("ملخص أداء المتجر — " + String(store.name || "متجر"))
    .setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold")
    .setFontSize(14).setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1, 38);
  sh.getRange("A3:B3").merge().setValue("مؤشرات الطلبات")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold");
  sh.getRange("A4:B8").setValues([
    ["إجمالي الطلبات", "=COUNTA('الطلبات'!A2:A)"],
    ["بانتظار التأكيد", "=COUNTIF('الطلبات'!O2:O,\"بانتظار التأكيد\")"],
    ["تم التوصيل", "=COUNTIF('الطلبات'!O2:O,\"تم التوصيل\")"],
    ["الطلبات الراجعة", "=COUNTIF('الطلبات'!O2:O,\"راجع\")"],
    ["إجمالي قيمة الطلبات", "=SUM('الطلبات'!N2:N)"]
  ]);
  sh.getRange("D3:E3").merge().setValue("مؤشرات الاستفسارات والمخزون")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold");
  sh.getRange("D4:E8").setValues([
    ["إجمالي الاستفسارات", "=COUNTA('الاستفسارات'!A2:A)"],
    ["استفسارات مستحقة المتابعة", "=COUNTIF('الاستفسارات'!G2:G,\"مستحق المتابعة الآن\")"],
    ["عدد المنتجات", "=COUNTA('المخزون'!A2:A)"],
    ["منتجات منخفضة / نافذة", "=COUNTIF('المخزون'!G2:G,\"منخفض\")+COUNTIF('المخزون'!G2:G,\"نفذ المخزون\")"],
    ["آخر تحديث", new Date(now)]
  ]);
  sh.getRange("A4:A8").setBackground("#f1f5f9").setFontWeight("bold");
  sh.getRange("D4:D8").setBackground("#f1f5f9").setFontWeight("bold");
  sh.getRange("B4:B7").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("B8").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("E4:E7").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("E8").setNumberFormat("yyyy-mm-dd hh:mm").setHorizontalAlignment("center");
  sh.getRange("A4:B8").setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("D4:E8").setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("A10:E10").merge().setValue("هذا الملف نسخة تقارير متزامنة من لوحة الإدارة. التعديلات المعتمدة تتم من خلال لوحة التحكم.")
    .setFontColor("#64748b").setFontSize(9).setWrap(true);
  sh.setRowHeight(10, 34);
  [1, 2, 3, 4, 5].forEach(c => {
    sh.autoResizeColumn(c);
    sh.setColumnWidth(c, Math.max(sh.getColumnWidth(c) + 24, 135));
  });
  sh.setFrozenRows(1);
}

function writeStyledSheet(ss, name, headers, rows, opts) {
  opts = opts || {};
  let sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.setRightToLeft(true);

  const all = [headers].concat(rows.map(r => r.map(sanitizeFormulaCell)));
  const numRows = all.length;
  const numCols = headers.length;
  if (sh.getMaxRows() < numRows) sh.insertRowsAfter(sh.getMaxRows(), numRows - sh.getMaxRows());
  const fullRange = sh.getRange(1, 1, numRows, numCols);
  if (numRows > 1 && opts.textCols) {
    opts.textCols.forEach(c => {
      sh.getRange(2, c, numRows - 1, 1).setNumberFormat("@");
    });
  }
  fullRange.setValues(all);
  fullRange.setVerticalAlignment("middle").setFontFamily("Cairo, Arial, sans-serif").setFontSize(10);

  const headerRange = sh.getRange(1, 1, 1, numCols);
  headerRange.setFontWeight("bold").setBackground("#0f172a").setFontColor("#f0f9ff").setHorizontalAlignment("center");
  sh.setRowHeight(1, 32);
  sh.setFrozenRows(1);

  if (numRows > 1) {
    sh.getRange(2, 1, numRows - 1, numCols)
      .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

    (opts.numberCols || []).forEach(c => {
      sh.getRange(2, c, numRows - 1, 1).setNumberFormat("#,##0");
    });
    (opts.usdCols || []).forEach(c => {
      sh.getRange(2, c, numRows - 1, 1).setNumberFormat("$#,##0.00");
    });

    if (opts.statusCol) {
      const stRange = sh.getRange(2, opts.statusCol, Math.max(numRows - 1, 200), 1);
      stRange.setHorizontalAlignment("center").setFontWeight("bold");
      const rules = [];
      const addRule = (text, bg, fg) => {
        rules.push(
          SpreadsheetApp.newConditionalFormatRule()
            .whenTextEqualTo(text)
            .setBackground(bg)
            .setFontColor(fg)
            .setRanges([stRange])
            .build()
        );
      };
      if (opts.statusType === "orders") {
        addRule("تم التوصيل", "#dcfce7", "#166534");
        addRule("راجع", "#ffe4e6", "#9f1239");
        addRule("تم التثبيت", "#e0f2fe", "#075985");
        addRule("قيد التوصيل", "#ede9fe", "#5b21b6");
        addRule("بانتظار التأكيد", "#fef3c7", "#92400e");
      } else if (opts.statusType === "stock") {
        addRule("متوفر", "#dcfce7", "#166534");
        addRule("منخفض", "#fef3c7", "#92400e");
        addRule("نفذ المخزون", "#ffe4e6", "#9f1239");
      } else if (opts.statusType === "prospects") {
        addRule("عميل فعلي", "#dcfce7", "#166534");
        addRule("فترة تجربة", "#ffedd5", "#9a3412");
        addRule("متابعة 48 ساعة", "#fef3c7", "#92400e");
        addRule("تم الإرسال", "#e0f2fe", "#075985");
      } else if (opts.statusType === "leads") {
        addRule("مستحق المتابعة الآن", "#ffedd5", "#9a3412");
        addRule("بانتظار إكمال 24س", "#f1f5f9", "#475569");
      }
      sh.setConditionalFormatRules(rules);
    }
  }

  for (let c = 1; c <= numCols; c++) {
    sh.autoResizeColumn(c);
    sh.setColumnWidth(c, Math.max(sh.getColumnWidth(c) + 22, 110));
  }
  return sh;
}

function buildExecutiveDashboard(ss, state) {
  const name = "الملخص_التنفيذي";
  let sh = ss.getSheetByName(name) || ss.insertSheet(name, 0);
  sh.clear();
  sh.clearConditionalFormatRules();
  sh.setRightToLeft(true);
  try { ss.setActiveSheet(sh); ss.moveActiveSheet(1); } catch (ignore) { }

  sh.getRange("A1:F1").merge()
    .setValue("💎 الملخص التنفيذي للعمليات والمبيعات والمصروفات — تحديث تلقائي")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold").setFontSize(13)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1, 38);

  sh.getRange("A3:B3").merge().setValue("📦 مؤشرات أداء الطلبات (معادلات حية)")
    .setBackground("#0f172a").setFontColor("#38bdf8").setFontWeight("bold");
  const orderKpis = [
    ["إجمالي الطلبات المسجلة", "=COUNTA('الطلبات'!D2:D)"],
    ["بانتظار التأكيد", "=COUNTIF('الطلبات'!O2:O,\"بانتظار التأكيد\")"],
    ["تم التثبيت + قيد التوصيل", "=COUNTIF('الطلبات'!O2:O,\"تم التثبيت\")+COUNTIF('الطلبات'!O2:O,\"قيد التوصيل\")"],
    ["الطلبات الواصلة (تم التوصيل)", "=COUNTIF('الطلبات'!O2:O,\"تم التوصيل\")"],
    ["الطلبات الراجعة", "=COUNTIF('الطلبات'!O2:O,\"راجع\")"],
    ["نسبة الراجع %", "=IFERROR(B8/B4,0)"],
    ["إجمالي قيمة المبيعات (د.ع)", "=SUM('الطلبات'!N2:N)"],
    ["صافي المبيعات الواصلة (د.ع)", "=SUMIF('الطلبات'!O2:O,\"تم التوصيل\",'الطلبات'!N2:N)"],
    ["إجمالي المصروفات والإعلانات (د.ع)", "=SUM('المصروفات_والإعلانات'!F2:F)"]
  ];
  sh.getRange(4, 1, orderKpis.length, 2).setValues(orderKpis)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("A4:A12").setBackground("#f8fafc").setFontWeight("bold");
  sh.getRange("B4:B8").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("B9").setNumberFormat("0.0%").setHorizontalAlignment("center").setFontColor("#e11d48").setFontWeight("bold");
  sh.getRange("B10:B12").setNumberFormat("#,##0").setHorizontalAlignment("center").setFontWeight("bold");
  sh.getRange("B11").setBackground("#dcfce7").setFontColor("#166534");
  sh.getRange("B12").setBackground("#ffe4e6").setFontColor("#9f1239");

  const goalUsd = Number(state.laptopGoalUsd) || 400;
  sh.getRange("D3:E3").merge().setValue("💻 المحفظة المالية والمخزون")
    .setBackground("#0f172a").setFontColor("#34d399").setFontWeight("bold");
  const finKpis = [
    ["إجمالي الدخل الموحد ($)", "=SUM('المالية'!F2:F)"],
    ["ادخار اللابتوب (60%)", "=E4*0.6"],
    ["مصاريف شخصية (30%)", "=E4*0.3"],
    ["صندوق الطوارئ (10%)", "=E4*0.1"],
    ["هدف اللابتوب المستهدف ($)", goalUsd],
    ["نسبة إنجاز اللابتوب %", "=IFERROR(E5/E8,0)"],
    ["المتبقي للوصول للهدف ($)", "=MAX(0,E8-E5)"],
    ["مترددون بانتظار المتابعة (24س)", "=COUNTIF('المترددين_24س'!F2:F,\"مستحق المتابعة الآن\")"],
    ["منتجات منخفضة/نافذة المخزون", "=COUNTIF('المنتجات_والمخزون'!H2:H,\"منخفض\")+COUNTIF('المنتجات_والمخزون'!H2:H,\"نفذ المخزون\")"]
  ];
  sh.getRange(4, 4, finKpis.length, 2).setValues(finKpis)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("D4:D12").setBackground("#f8fafc").setFontWeight("bold");
  sh.getRange("E4:E8").setNumberFormat("$#,##0.00").setHorizontalAlignment("center");
  sh.getRange("E9").setNumberFormat("0.0%").setHorizontalAlignment("center").setBackground("#dcfce7").setFontColor("#166534").setFontWeight("bold");
  sh.getRange("E10").setNumberFormat("$#,##0.00").setHorizontalAlignment("center");
  sh.getRange("E11:E12").setNumberFormat("#,##0").setHorizontalAlignment("center").setFontColor("#ea580c").setFontWeight("bold");

  sh.getRange("A14:F14").merge().setValue("🗺️ تحليل الطلبات والراجع حسب المحافظة (18 محافظة)")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold");
  const govHeaders = [["المحافظة", "عدد الطلبات", "تم التوصيل", "الراجع", "نسبة الراجع %", "إجمالي المبيعات"]];
  sh.getRange("A15:F15").setValues(govHeaders).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center");

  const govRows = IRAQ_GOV_LIST.map((gov, idx) => {
    const r = 16 + idx;
    return [
      gov,
      `=COUNTIF('الطلبات'!G2:G,A${r})`,
      `=COUNTIFS('الطلبات'!G2:G,A${r},'الطلبات'!O2:O,"تم التوصيل")`,
      `=COUNTIFS('الطلبات'!G2:G,A${r},'الطلبات'!O2:O,"راجع")`,
      `=IFERROR(D${r}/B${r},0)`,
      `=SUMIF('الطلبات'!G2:G,A${r},'الطلبات'!N2:N)`
    ];
  });
  sh.getRange(16, 1, govRows.length, 6).setValues(govRows)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("A16:A33").setFontWeight("bold").setBackground("#f8fafc");
  sh.getRange("B16:D33").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("E16:E33").setNumberFormat("0.0%").setHorizontalAlignment("center");
  sh.getRange("F16:F33").setNumberFormat("#,##0").setHorizontalAlignment("center");

  [1, 2, 3, 4, 5, 6].forEach(c => {
    sh.autoResizeColumn(c);
    sh.setColumnWidth(c, Math.max(sh.getColumnWidth(c) + 25, 135));
  });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Content revision for optimistic concurrency. All writers must use this deployment.
function revisionOf(raw) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw || "", Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

function ssForReports() { return SpreadsheetApp.getActiveSpreadsheet(); }

// Report generation uses an immutable snapshot. A newer revision is picked up on the next run.
function buildReportsFromSnapshot_(raw, body) {
      const ss = ssForReports(), state = JSON.parse(raw), rate = Number(state.exchangeRate) || 1500;
      // Create/update a private reporting spreadsheet for each active store.
      // This is best-effort: a report-file failure must not invalidate the central save.
      let storeFilesResult = { created: 0, updated: 0, failed: 0, errors: [] };
      try {
        storeFilesResult = syncStoreReportFiles_(ss, state, body.revision);
      } catch (storeFilesError) {
        storeFilesResult = { created: 0, updated: 0, failed: 1, errors: [String(storeFilesError)] };
      }
    try {
      const storeMap = {};
      (state.stores || []).forEach(s => { storeMap[s.id] = s.name; });

      // 2. بناء وتنسيق أوراق البيانات
      writeStyledSheet(ss, "الطلبات",
        ["التاريخ", "رقم الوصل", "المتجر", "اسم الزبون", "الهاتف الأساسي", "الرقم البديل", "المحافظة", "العنوان التفصيلي", "المنتج / الصنف", "سعر القطعة", "الكمية", "الخصم", "كلفة التوصيل", "الإجمالي", "الحالة", "ملاحظات"],
        (state.orders || []).filter(o => !o.deleted).map(o => [
          o.date, o.trackingNo || "", storeMap[o.storeId] || "", o.customer, o.phone, o.altPhone || "",
          o.gov, o.area, o.item, Number(o.price || 0), Number(o.qty || 1), Number(o.discount || 0),
          Number(o.delivery || 0), Number(o.total || 0), o.status, o.notes || ""
        ]),
        { textCols: [1, 2, 5, 6], numberCols: [10, 11, 12, 13, 14], statusCol: 15, statusType: "orders" }
      );

      writeStyledSheet(ss, "المنتجات_والمخزون",
        ["المتجر", "اسم المنتج", "سعر البيع", "التكلفة (الجملة)", "الربح للقطعة", "المخزون الحالي", "حد التنبيه", "حالة المخزون", "الألوان / القياسات"],
        (state.products || []).filter(p => !p.deleted).map(p => {
          const st = Number(p.stock || 0);
          const min = Number(p.minStock ?? 3);
          const stockStatus = st <= 0 ? "نفذ المخزون" : (st <= min ? "منخفض" : "متوفر");
          return [
            storeMap[p.storeId] || "", p.name, Number(p.price || 0), Number(p.cost || 0),
            Number(p.price || 0) - Number(p.cost || 0), st, min, stockStatus, p.variants || ""
          ];
        }),
        { numberCols: [3, 4, 5, 6, 7], statusCol: 8, statusType: "stock" }
      );

      writeStyledSheet(ss, "المصروفات_والإعلانات",
        ["التاريخ", "المتجر", "التصنيف", "المبلغ الأصلي", "العملة", "المعادل بالدينار (د.ع)", "المعادل بالدولار ($)", "ملاحظة"],
        (state.expenses || []).filter(ex => !ex.deleted).map(ex => {
          const amt = Number(ex.amount || 0);
          const iqd = ex.currency === "USD" ? Math.round(amt * rate) : amt;
          const usd = ex.currency === "IQD" ? +(amt / rate).toFixed(2) : amt;
          return [ex.date, storeMap[ex.storeId] || "عام", ex.category || "", amt, ex.currency || "IQD", iqd, usd, ex.note || ""];
        }),
        { textCols: [1], numberCols: [4, 6], usdCols: [7] }
      );

      writeStyledSheet(ss, "العملاء_والصفحات",
        ["اسم الصفحة / المتجر", "المنصة", "رقم الواتساب", "المرحلة الحالية", "المشكلة المرصودة", "شروط الاتفاق / الملاحظات"],
        (state.prospects || []).filter(p => !p.deleted).map(p => [
          p.name, p.platform || "فيسبوك", p.phone, p.status, p.issue, p.notes || ""
        ]),
        { textCols: [3], statusCol: 4, statusType: "prospects" }
      );

      const now = Date.now();
      writeStyledSheet(ss, "المترددين_24س",
        ["اسم الزبون", "رقم الهاتف", "المنتج / الخدمة", "المتجر", "ساعات الانتظار", "حالة المتابعة"],
        (state.followUps || []).filter(l => !l.deleted).map(l => {
          const hrs = Math.max(0, Math.floor((now - (l.createdAt || now)) / 3600000));
          return [l.name, l.phone || "", l.product, storeMap[l.storeId] || "", hrs, hrs >= 24 ? "مستحق المتابعة الآن" : "بانتظار إكمال 24س"];
        }),
        { textCols: [2], statusCol: 6, statusType: "leads" }
      );

      writeStyledSheet(ss, "المالية",
        ["التاريخ", "المصدر / المتجر", "التصنيف", "المبلغ الأصلي", "العملة", "المعادل بالدولار ($)", "ملاحظة"],
        (state.finances || []).filter(i => !i.deleted).map(i => {
          const usd = i.currency === "IQD" ? +(Number(i.amount) / rate).toFixed(2) : Number(i.amount);
          return [i.date, i.source, i.category || "", Number(i.amount || 0), i.currency || "USD", usd, i.note || ""];
        }),
        { textCols: [1], numberCols: [4], usdCols: [6] }
      );

      // 3. بناء ورقة الملخص التنفيذي بالمعادلات الحية في المقدمة
      buildExecutiveDashboard(ss, state);

    } catch (reportError) {
      const storeWarning = storeFilesResult.failed
        ? "؛ تعذر تحديث " + storeFilesResult.failed + " من ملفات المتاجر" : "";
      return jsonOut({ ok: true, revision: revisionOf(raw), warning: "تم حفظ البيانات لكن تعذر تحديث بعض أوراق التقارير: " + String(reportError) + storeWarning, storeFiles: storeFilesResult });
    }
      const storeFilesWarning = storeFilesResult.failed
        ? "تعذر تحديث " + storeFilesResult.failed + " من ملفات المتاجر؛ ستتم المحاولة في المزامنة التالية."
        : "";
      return jsonOut({ ok: true, revision: revisionOf(raw), syncedAt: Date.now(), storeFiles: storeFilesResult, warning: storeFilesWarning });

}

function readBusinessSnapshot_() {
  const sh = ssForReports().getSheetByName(STORE_SHEET);
  return sh && sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0] || "").join("") : "";
}
function acquireReportLease_() {
  // Called only while the script lock is held.
  const props = PropertiesService.getScriptProperties(), now = Date.now();
  const current = JSON.parse(props.getProperty("REPORT_LEASE") || "null");
  if (current && current.until > now) return null;
  const lease = { id: Utilities.getUuid(), until: now + 360000 };
  props.setProperty("REPORT_LEASE", JSON.stringify(lease));
  return lease.id;
}
function releaseReportLease_(id) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return; // Lease expires automatically.
  try {
    const props = PropertiesService.getScriptProperties();
    const current = JSON.parse(props.getProperty("REPORT_LEASE") || "null");
    if (current && current.id === id) props.deleteProperty("REPORT_LEASE");
  } finally { lock.releaseLock(); }
}

// Install once from the editor. The bound spreadsheet is the source of truth.
function installMaintenanceTrigger() {
  const name = "runDashboardMaintenance";
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === name).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(name).timeBased().everyMinutes(15).create();
}
function runDashboardMaintenance() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let raw;
  try { raw = readBusinessSnapshot_(); } finally { lock.releaseLock(); }
  if (!raw) return;
  // Independent failures: a backup failure must not prevent report refresh.
  try { backupBusinessSnapshot_(raw); } catch (err) { console.error("Backup failed: " + String(err)); }
  const response = doPost({ postData: { contents: JSON.stringify({ token: SECRET_KEY, action: "reports", revision: revisionOf(raw) }) } });
  const result = JSON.parse(response.getContent());
  if (!result.ok || result.warning) console.warn("Report refresh: " + (result.error || result.warning || "failed"));
}
// Set BACKUP_FOLDER_ID in Script Properties to a private Drive folder before installing the trigger.
// One successful snapshot per Baghdad calendar day; retain the latest seven daily files.
function backupBusinessSnapshot_(raw) {
  const props = PropertiesService.getScriptProperties();
  const folderId = props.getProperty("BACKUP_FOLDER_ID");
  if (!folderId) throw new Error("Set BACKUP_FOLDER_ID before enabling backups");
  const day = Utilities.formatDate(new Date(), "Asia/Baghdad", "yyyy-MM-dd");
  const folder = DriveApp.getFolderById(folderId);
  const name = "dashboard-" + day + ".json";
  const existing = folder.getFilesByName(name);
  if (!existing.hasNext()) {
    const payload = JSON.stringify({ format: 1, createdAt: new Date().toISOString(), revision: revisionOf(raw), state: JSON.parse(raw) });
    folder.createFile(name, payload, MimeType.PLAIN_TEXT);
  }
  const files = [], it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^dashboard-\d{4}-\d{2}-\d{2}\.json$/.test(f.getName())) files.push(f); }
  files.sort((a,b) => b.getName().localeCompare(a.getName()));
  files.slice(7).forEach(f => f.setTrashed(true));
}
// Non-destructive restore drill: set RESTORE_BACKUP_FILE_ID in Script Properties.
// Creates a separate spreadsheet; never overwrites the live data.
function restoreBackupToTestSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("RESTORE_BACKUP_FILE_ID");
  if (!id) throw new Error("Set RESTORE_BACKUP_FILE_ID");
  const data = JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString());
  if (data.format !== 1 || !data.state || revisionOf(JSON.stringify(data.state)) !== data.revision) throw new Error("Invalid backup or revision mismatch");
  const ss = SpreadsheetApp.create("Dashboard restore test " + new Date().toISOString());
  saveCentralStoreState_(ss, data.state);
  const sh = ss.getSheetByName(STORE_SHEET);
  const raw = sh.getRange(1,1,sh.getLastRow(),1).getValues().map(r => r[0] || "").join("");
  if (revisionOf(raw) !== data.revision) throw new Error("Restore verification failed");
  console.log("Restore test verified: " + ss.getUrl());
  return ss.getUrl();
}
