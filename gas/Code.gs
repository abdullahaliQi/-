/**
 * Google Apps Script v5.0 — Executive Dashboard + Products + Expenses + Conditional Formatting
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
    if (!SECRET_KEY || SECRET_KEY === "CHANGE_ME_TO_YOUR_SECRET" || body.token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    if (body.action === "reports") {
      const sh = ssForReports().getSheetByName(STORE_SHEET);
      const raw = sh && sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0] || "").join("") : "";
      if (!raw || body.revision !== revisionOf(raw)) return jsonOut({ ok: false, conflict: true, error: "تغيرت البيانات" });
      const ss = ssForReports(), state = JSON.parse(raw), rate = Number(state.exchangeRate) || 1500;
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
      return jsonOut({ ok: true, revision: revisionOf(raw), warning: "تم حفظ البيانات لكن تعذر تحديث بعض أوراق التقارير: " + String(reportError) });
    }
      return jsonOut({ ok: true, revision: revisionOf(raw) });
    }
    const state = body.state;
    if (!state) return jsonOut({ ok: false, error: "Missing state" });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const existing = ss.getSheetByName(STORE_SHEET);
    const previous = existing && existing.getLastRow() ? existing.getRange(1, 1, existing.getLastRow(), 1).getValues().map(r => r[0] || "").join("") : "";
    if (typeof body.revision !== "string" || body.revision !== revisionOf(previous)) return jsonOut({ ok: false, conflict: true, error: "تعارض: تغيرت البيانات السحابية" });
    const rate = Number(state.exchangeRate) || 1500;

    // A failed backup must not block saving.
    try { dailyBackup(ss, previous); } catch (backupError) { console.error(backupError); }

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
    .setValue("💎 الملخص التنفيذي للعمليات والمبيعات والمصروفات — تحديث تلقائي v5.0")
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

const BACKUP_PREFIX = '_Backup_';

// ---- Daily backup: the data as it was before the first save of each day (last 7 days). ----
function dailyBackup(ss, previous) {
  if (!previous) return;
  const name = BACKUP_PREFIX + Utilities.formatDate(new Date(), 'Asia/Baghdad', 'yyyy-MM-dd');
  if (ss.getSheetByName(name)) return;
  const rows = [];
  for (let i = 0; i < previous.length;) {
    let end = Math.min(i + 40000, previous.length);
    if (end < previous.length && /[\uD800-\uDBFF]/.test(previous.charAt(end - 1))) end--;
    rows.push([previous.substring(i, end)]);
    i = end;
  }
  const sh = ss.insertSheet(name);
  sh.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
  sh.hideSheet();
  ss.getSheets()
    .filter(s => s.getName().indexOf(BACKUP_PREFIX) === 0)
    .sort((a, b) => b.getName().localeCompare(a.getName()))
    .slice(7)
    .forEach(s => ss.deleteSheet(s));
}

// Run manually from the Apps Script editor: set RESTORE_DATE, then run restoreBackup.
const RESTORE_DATE = 'YYYY-MM-DD';
function restoreBackup() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const source = ss.getSheetByName(BACKUP_PREFIX + RESTORE_DATE);
    if (!source) throw new Error('لا توجد نسخة بهذا التاريخ: ' + RESTORE_DATE);
    const target = ss.getSheetByName(STORE_SHEET) || ss.insertSheet(STORE_SHEET);
    // Keep what is being replaced, so a wrong restore can be undone.
    target.copyTo(ss).setName('_BeforeRestore_' + Date.now()).hideSheet();
    const rows = source.getRange(1, 1, source.getLastRow(), 1).getValues();
    target.clearContents();
    target.getRange(1, 1, rows.length, 1).setNumberFormat('@').setValues(rows);
  } finally { lock.releaseLock(); }
}
