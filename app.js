/* =========================================================
   لوحة تحكم إدارة الصفحات والمبيعات — الإصدار v4.2 (app.js)
   1. CONSTANTS & 18 IRAQI GOVERNORATES + 60+ CITIES MAP
   ========================================================= */
const STORAGE_KEY = 'sales_dashboard_v3_0';

function getLocalDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getLocalMonthStr(d = new Date()) {
  return getLocalDateStr(d).slice(0, 7);
}

function parseLocalDateMs(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return 0;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())
    ? `${dateStr.trim()}T00:00:00`
    : dateStr.trim();
  const ms = new Date(normalized).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function safeRevokeObjectUrl(url) {
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 1000);
}
const LEGACY_KEYS = [
  'sales_dashboard_v2_5_1', 'sales_dashboard_v2_5', 'sales_dashboard_v2_4',
  'sales_dashboard_v2_3', 'sales_dashboard_v2_2', 'sales_dashboard_v2_1_data',
  'sales_dashboard_v2_1', 'sales_dashboard_v2_data', 'sales_dashboard_v2', 'salesDashboardState'
];

const IRAQ_GOVS = [
  { name: 'البصرة', aliases: ['البصرة','البصره','بصرة','بصره','الزبير','الفاو','أبو الخصيب','ابو الخصيب','شط العرب','القرنة','القرنه','العشار','التنومة','التنومه','الهوير','سفوان','أم قصر','ام قصر','الهارثة'] },
  { name: 'بغداد', aliases: ['بغداد','الكرخ','الرصافة','الرصافه','المنصور','الكرادة','الكراده','الدورة','الدوره','زيونة','زيونه','الكاظمية','الكاظميه','الأعظمية','الاعظمية','مدينة الصدر','الغزالية','العامرية','الشعب','المحمودية','أبو غريب','التاجي'] },
  { name: 'ذي قار', aliases: ['ذي قار','الناصرية','الناصريه','ناصرية','ناصريه','الشطرة','الشطره','الرفاعي','سوق الشيوخ','الجبايش','النصر','الغراف','قلعة سكر'] },
  { name: 'ميسان', aliases: ['ميسان','العمارة','العماره','عمارة','عماره','المجر','المجر الكبير','قلعة صالح','علي الغربي','الميمونة','كميت'] },
  { name: 'بابل', aliases: ['بابل','الحلة','الحله','حلة','حله','المسيب','الإسكندرية','الاسكندرية','المحاويل','الهاشمية','القاسم','الحمزة الغربي','سدة الهندية'] },
  { name: 'نينوى', aliases: ['نينوى','الموصل','موصل','تلعفر','سنجار','الحمدانية','تلكيف','القيارة','مخمور','بعشيقة'] },
  { name: 'واسط', aliases: ['واسط','الكوت','كوت','الصويرة','الصويره','الحي','النعمانية','العزيزية','بدرة','بدره'] },
  { name: 'المثنى', aliases: ['المثنى','المثني','السماوة','السماوه','سماوة','سماوه','الرميثة','الرميثه','الخضر','السلمان','الوركاء'] },
  { name: 'ديالى', aliases: ['ديالى','ديالي','بعقوبة','بعقوبه','خانقين','المقدادية','الخالص','بلدروز','كفري','جلولاء'] },
  { name: 'الأنبار', aliases: ['الأنبار','الانبار','أنبار','انبار','الرمادي','رمادي','الفلوجة','فلوجة','هيت','حديثة','عانة','القائم','الرطبة','الكرمة'] },
  { name: 'صلاح الدين', aliases: ['صلاح الدين','تكريت','سامراء','بيجي','بلد','الدجيل','طوزخورماتو','الشرقاط','الدور'] },
  { name: 'القادسية', aliases: ['القادسية','القادسيه','الديوانية','الديوانيه','ديوانية','ديوانيه','عفك','الشامية','الحمزة','غماس'] },
  { name: 'كربلاء', aliases: ['كربلاء','كربلا','الهندية','طويريج','عين التمر','الحر'] },
  { name: 'النجف', aliases: ['النجف','نجف','الكوفة','الكوفه','المشخاب','المناذرة','العباسية'] },
  { name: 'كركوك', aliases: ['كركوك','الحويجة','الحويجه','داقوق','دبس'] },
  { name: 'أربيل', aliases: ['أربيل','اربيل','هولير','سوران','شقلاوة','شقلاوه','كويسنجق','خبات'] },
  { name: 'السليمانية', aliases: ['السليمانية','السليمانيه','سليمانية','سليمانيه','حلبجة','حلبجه','رانية','كلار','جمجمال','دوكان'] },
  { name: 'دهوك', aliases: ['دهوك','زاخو','عقرة','عقره','العمادية','سميل','بردرش'] }
];

const ORDER_STATUSES = ['بانتظار التأكيد', 'تم التثبيت', 'قيد التوصيل', 'تم التوصيل', 'راجع'];
const PROSPECT_STAGES = ['لم يُراسل', 'تم الإرسال', 'متابعة 48 ساعة', 'فترة تجربة', 'عميل فعلي'];
const THEMES = [
  { id: 'luxury', label: '🌌 فخم' },
  { id: 'daylight', label: '☀️ نهاري' },
  { id: 'lite', label: '⚡ خفيف' }
];

/* =========================================================
   2. HARDENED GOOGLE APPS SCRIPT v4.2 (EXECUTIVE SUMMARY + COLORS)
   ========================================================= */
const GAS_CODE_SCRIPT = `/**
 * Google Apps Script v4.2 — Executive Dashboard + Products + Expenses + Conditional Formatting
 * 1. ضع المفتاح السري المطابق للوحة التحكم في SECRET_KEY
 * 2. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone)
 */
const SECRET_KEY = "CHANGE_ME_TO_YOUR_SECRET";
const STORE_SHEET = "_SyncStore";
const CHUNK_SIZE = 45000;
const IRAQ_GOV_LIST = ["بغداد","البصرة","نينوى","أربيل","النجف","كربلاء","بابل","الأنبار","ديالى","ذي قار","واسط","ميسان","المثنى","القادسية","كركوك","صلاح الدين","السليمانية","دهوك"];

function sanitizeFormulaCell(val) {
  if (typeof val !== "string") return val;
  if (/^[=+\\-@\\t\\r]/.test(val.trim())) return "'" + val;
  return val;
}

function doGet(e) {
  try {
    const token = (e && e.parameter && e.parameter.token) || "";
    if (SECRET_KEY && token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(STORE_SHEET);
    if (!sh) return jsonOut({ ok: true, state: null });
    const lastRow = sh.getLastRow();
    if (lastRow < 1) return jsonOut({ ok: true, state: null });
    const raw = sh.getRange(1, 1, lastRow, 1).getValues().map(r => r[0] || "").join("");
    return jsonOut({ ok: true, state: raw ? JSON.parse(raw) : null });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (SECRET_KEY && body.token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    const state = body.state;
    if (!state) return jsonOut({ ok: false, error: "Missing state" });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const rate = Number(state.exchangeRate) || 1500;

    // 1. حفظ الحالة المدمجة في ورقة مخفية _SyncStore
    let storeSh = ss.getSheetByName(STORE_SHEET) || ss.insertSheet(STORE_SHEET);
    storeSh.clearContents();
    const raw = JSON.stringify(state);
    const chunks = [];
    for (let i = 0; i < raw.length; i += CHUNK_SIZE) {
      chunks.push([raw.substring(i, i + CHUNK_SIZE)]);
    }
    if (chunks.length) storeSh.getRange(1, 1, chunks.length, 1).setNumberFormat("@").setValues(chunks);
    try { if (!storeSh.isSheetHidden()) storeSh.hideSheet(); } catch (ignore) {}

    const storeMap = {};
    (state.stores || []).forEach(s => { storeMap[s.id] = s.name; });

    // 2. بناء وتنسيق أوراق البيانات
    writeStyledSheet(ss, "الطلبات",
      ["التاريخ","رقم الوصل","المتجر","اسم الزبون","الهاتف الأساسي","الرقم البديل","المحافظة","العنوان التفصيلي","المنتج / الصنف","سعر القطعة","الكمية","الخصم","كلفة التوصيل","الإجمالي","الحالة","ملاحظات"],
      (state.orders || []).filter(o => !o.deleted).map(o => [
        o.date, o.trackingNo || "", storeMap[o.storeId] || "", o.customer, o.phone, o.altPhone || "",
        o.gov, o.area, o.item, Number(o.price || 0), Number(o.qty || 1), Number(o.discount || 0),
        Number(o.delivery || 0), Number(o.total || 0), o.status, o.notes || ""
      ]),
      { textCols: [1, 2, 5, 6], numberCols: [10, 11, 12, 13, 14], statusCol: 15, statusType: "orders" }
    );

    writeStyledSheet(ss, "المنتجات_والمخزون",
      ["المتجر","اسم المنتج","سعر البيع","التكلفة (الجملة)","الربح للقطعة","المخزون الحالي","حد التنبيه","حالة المخزون","الألوان / القياسات"],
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
      ["التاريخ","المتجر","التصنيف","المبلغ الأصلي","العملة","المعادل بالدينار (د.ع)","المعادل بالدولار ($)","ملاحظة"],
      (state.expenses || []).filter(ex => !ex.deleted).map(ex => {
        const amt = Number(ex.amount || 0);
        const iqd = ex.currency === "USD" ? Math.round(amt * rate) : amt;
        const usd = ex.currency === "IQD" ? +(amt / rate).toFixed(2) : amt;
        return [ex.date, storeMap[ex.storeId] || "عام", ex.category || "", amt, ex.currency || "IQD", iqd, usd, ex.note || ""];
      }),
      { textCols: [1], numberCols: [4, 6], usdCols: [7] }
    );

    writeStyledSheet(ss, "العملاء_والصفحات",
      ["اسم الصفحة / المتجر","المنصة","رقم الواتساب","المرحلة الحالية","المشكلة المرصودة","شروط الاتفاق / الملاحظات"],
      (state.prospects || []).filter(p => !p.deleted).map(p => [
        p.name, p.platform || "فيسبوك", p.phone, p.status, p.issue, p.notes || ""
      ]),
      { textCols: [3], statusCol: 4, statusType: "prospects" }
    );

    const now = Date.now();
    writeStyledSheet(ss, "المترددين_24س",
      ["اسم الزبون","رقم الهاتف","المنتج / الخدمة","المتجر","ساعات الانتظار","حالة المتابعة"],
      (state.followUps || []).filter(l => !l.deleted).map(l => {
        const hrs = Math.max(0, Math.floor((now - (l.createdAt || now)) / 3600000));
        return [l.name, l.phone || "", l.product, storeMap[l.storeId] || "", hrs, hrs >= 24 ? "مستحق المتابعة الآن" : "بانتظار إكمال 24س"];
      }),
      { textCols: [2], statusCol: 6, statusType: "leads" }
    );

    writeStyledSheet(ss, "المالية",
      ["التاريخ","المصدر / المتجر","التصنيف","المبلغ الأصلي","العملة","المعادل بالدولار ($)","ملاحظة"],
      (state.finances || []).filter(i => !i.deleted).map(i => {
        const usd = i.currency === "IQD" ? +(Number(i.amount) / rate).toFixed(2) : Number(i.amount);
        return [i.date, i.source, i.category || "", Number(i.amount || 0), i.currency || "USD", usd, i.note || ""];
      }),
      { textCols: [1], numberCols: [4], usdCols: [6] }
    );

    // 3. بناء ورقة الملخص التنفيذي بالمعادلات الحية في المقدمة
    buildExecutiveDashboard(ss, state);

    ["Sheet1", "الورقة1"].forEach(defName => {
      const defSh = ss.getSheetByName(defName);
      if (defSh && ss.getSheets().length > 1) {
        try { ss.deleteSheet(defSh); } catch (ignore) {}
      }
    });

    return jsonOut({ ok: true, syncedAt: Date.now() });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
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
  try { ss.setActiveSheet(sh); ss.moveActiveSheet(1); } catch (ignore) {}

  sh.getRange("A1:F1").merge()
    .setValue("💎 الملخص التنفيذي للعمليات والمبيعات والمصروفات — تحديث تلقائي v4.2")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold").setFontSize(13)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1, 38);

  sh.getRange("A3:B3").merge().setValue("📦 مؤشرات أداء الطلبات (معادلات حية)")
    .setBackground("#0f172a").setFontColor("#38bdf8").setFontWeight("bold");
  const orderKpis = [
    ["إجمالي الطلبات المسجلة", "=COUNTA('الطلبات'!D2:D2000)"],
    ["بانتظار التأكيد", "=COUNTIF('الطلبات'!O2:O2000,\"بانتظار التأكيد\")"],
    ["تم التثبيت + قيد التوصيل", "=COUNTIF('الطلبات'!O2:O2000,\"تم التثبيت\")+COUNTIF('الطلبات'!O2:O2000,\"قيد التوصيل\")"],
    ["الطلبات الواصلة (تم التوصيل)", "=COUNTIF('الطلبات'!O2:O2000,\"تم التوصيل\")"],
    ["الطلبات الراجعة", "=COUNTIF('الطلبات'!O2:O2000,\"راجع\")"],
    ["نسبة الراجع %", "=IFERROR(B8/B4,0)"],
    ["إجمالي قيمة المبيعات (د.ع)", "=SUM('الطلبات'!N2:N2000)"],
    ["صافي المبيعات الواصلة (د.ع)", "=SUMIF('الطلبات'!O2:O2000,\"تم التوصيل\",'الطلبات'!N2:N2000)"],
    ["إجمالي المصروفات والإعلانات (د.ع)", "=SUM('المصروفات_والإعلانات'!F2:F2000)"]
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
    ["إجمالي الدخل الموحد ($)", "=SUM('المالية'!F2:F2000)"],
    ["ادخار اللابتوب (60%)", "=E4*0.6"],
    ["مصاريف شخصية (30%)", "=E4*0.3"],
    ["صندوق الطوارئ (10%)", "=E4*0.1"],
    ["هدف اللابتوب المستهدف ($)", goalUsd],
    ["نسبة إنجاز اللابتوب %", "=IFERROR(E5/E8,0)"],
    ["المتبقي للوصول للهدف ($)", "=MAX(0,E8-E5)"],
    ["مترددون بانتظار المتابعة (24س)", "=COUNTIF('المترددين_24س'!F2:F2000,\"مستحق المتابعة الآن\")"],
    ["منتجات منخفضة/نافذة المخزون", "=COUNTIF('المنتجات_والمخزون'!H2:H2000,\"منخفض\")+COUNTIF('المنتجات_والمخزون'!H2:H2000,\"نفذ المخزون\")"]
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
      \`=COUNTIF('الطلبات'!G2:G2000,A\${r})\`,
      \`=COUNTIFS('الطلبات'!G2:G2000,A\${r},'الطلبات'!O2:O2000,"تم التوصيل")\`,
      \`=COUNTIFS('الطلبات'!G2:G2000,A\${r},'الطلبات'!O2:O2000,"راجع")\`,
      \`=IFERROR(D\${r}/B\${r},0)\`,
      \`=SUMIF('الطلبات'!G2:G2000,A\${r},'الطلبات'!N2:N2000)\`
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
`;

/* =========================================================
   3. PROCEDURAL WEB AUDIO API SOUND ENGINE & HAPTICS
   ========================================================= */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playSound(type) {
  if (!state || !state.soundEnabled || state.theme === 'lite') return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'chime') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now); osc.stop(now + 0.43);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now); osc.stop(now + 0.4);
    } else if (type === 'alarm') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.25);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now); osc.stop(now + 0.66);
    }
  } catch {}
}

function triggerHaptic(pattern = 15) {
  if (!state || !state.hapticsEnabled || state.theme === 'lite') return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
}

/* =========================================================
   4. LIGHTWEIGHT <CANVAS> CONFETTI CELEBRATION ENGINE
   ========================================================= */
let confettiParticles = [];
let confettiRunning = false;

function launchConfetti() {
  if (state.theme === 'lite' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#38bdf8', '#3b82f6', '#10b981', '#f59e0b', '#e0f2fe'];
  for (let i = 0; i < 65; i++) {
    confettiParticles.push({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.45,
      vx: (Math.random() - 0.5) * 11,
      vy: -4 - Math.random() * 9,
      size: 5 + Math.random() * 5,
      color: colors[i % colors.length],
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      life: 85 + Math.random() * 30
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    requestAnimationFrame(function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vRot;
        p.life--;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      confettiParticles = confettiParticles.filter(p => p.life > 0 && p.y < canvas.height + 20);
      if (confettiParticles.length > 0) requestAnimationFrame(step);
      else { confettiRunning = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
    });
  }
}

/* =========================================================
   5. ANIMATED ODOMETERS (requestAnimationFrame Roll-Up)
   ========================================================= */
const odometerCache = {};
function animateOdometer(elId, targetVal, formatter) {
  const el = document.getElementById(elId);
  if (!el) return;
  const startVal = odometerCache[elId] ?? 0;
  odometerCache[elId] = targetVal;
  if (state.theme === 'lite' || startVal === targetVal) {
    el.textContent = formatter(targetVal);
    return;
  }
  const duration = 520;
  const startTime = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (targetVal - startVal) * eased;
    el.textContent = formatter(current);
    if (t < 1) requestAnimationFrame(frame);
    else el.textContent = formatter(targetVal);
  }
  requestAnimationFrame(frame);
}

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

/* =========================================================
   7. COMPREHENSIVE 10-DAY ROADMAP & SELF-CONTAINED GUIDES
   ========================================================= */
function getDefaultDays() {
  return [
    {
      id: 1, title: 'اليوم 1: التأسيس وبناء بيئة التدريب', subtitle: 'التطبيقات الأساسية، الصفحة التجريبية، وتقسيم الشاشة',
      tasks: [
        {
          id: 'd1_1', type: 'core', min: 30, done: false,
          title: 'تنصيب وضبط Meta Business Suite و Google Sheets و WhatsApp Business',
          guide: {
            deliverable: 'مجلد عمل منظم على الهاتف والتابلت مع إشعارات فورية وملف تعريفي احترافي.',
            device: 'الهاتف + التابلت',
            steps: [
              'حمّل وثبّت تطبيقات: Meta Business Suite، Google Sheets، و WhatsApp Business على كلا الجهازين.',
              'ادخل إلى إعدادات الهاتف ← التطبيقات ← Meta Business Suite ← الإشعارات، وفعّل (السماح بالإشعارات + الصوت + الظهور على شاشة القفل) حتى لا يفوتك أي زبون.',
              'افتح WhatsApp Business ← الإعدادات ← أدوات الأعمال ← الملف التجاري، واكتب النبذة التعريفية أدناه مع اختيار الفئة "خدمات تجارية / تسويق".',
              'اجمع التطبيقات الثلاثة مع رابط لوحة التحكم في مجلد واحد على الشاشة الرئيسية باسم "مكتب المبيعات".'
            ],
            templates: [
              { label: 'نبذة واتساب أعمال الاحترافية', content: 'متخصص في إدارة مبيعات الصفحات وتنظيم الطلبات (Meta Business Suite & Google Sheets) — سرعة استجابة عالية ومتابعة دقيقة لرفع المبيعات وتقليل الراجع.' }
            ],
            dialogues: [],
            mistakes: [
              'إبقاء وضع توفير البطارية مفعّلاً على Meta Business Suite، مما يؤخر وصول إشعارات الرسائل 15 دقيقة.',
              'استخدام واتساب الشخصي لمراسلة أصحاب المتاجر بصورة غير رسمية.'
            ],
            verify: 'أرسل رسالة لنفسك وتأكد من سماع رنة الإشعار وظهوره فوراً على الشاشة.',
            tip: 'الهاتف مخصص للرد السريع والتنبيهات الفورية أثناء التنقل، والتابلت لتفريغ الطلبات وتقسيم الشاشة.'
          }
        },
        {
          id: 'd1_2', type: 'core', min: 60, done: false,
          title: 'إنشاء صفحة فيسبوك تجريبية واختبار تقسيم الشاشة (Split Screen)',
          guide: {
            deliverable: 'صفحة تدريب حية مرتبطة بـ Meta Business Suite مع إتقان تقسيم الشاشة على التابلت.',
            device: 'التابلت + الهاتف',
            steps: [
              'من حسابك في فيسبوك، اضغط القائمة ← الصفحات ← إنشاء (Create)، وسمّها "متجر تجريبي للإلكترونيات" واختر الفئة "متجر إلكتروني".',
              'تخطَّ خطوة دعوة الأصدقاء بالكامل (هذه صفحة تدريب خاصة بك فقط).',
              'انشر منشوراً تجريبياً لصورة ساعة ذكية أو سماعة واكتب: "ساعة ذكية Ultra 2 بضمان حقيقي وتوصيل لكافة المحافظات — اطلبها الآن!".',
              'افتح تطبيق Meta Business Suite على التابلت، ثم اسحب من أسفل الشاشة أو اضغط زر التطبيقات المفتوحة واختر "تقسيم الشاشة" لفتح لوحة التحكم بجانبه.',
              'من حساب ثانٍ على هاتفك، أرسل تعليقاً ورسالة إلى الصفحة وتدرّب على الرد وتفريغ الطلب في اللوحة دون إغلاق أي تطبيق.'
            ],
            templates: [
              { label: 'نص منشور التدريب', content: '🔥 وصلت حديثاً! ساعة ذكية Ultra 2 بشاشة AMOLED وبطارية تدوم 5 أيام مع ضمان استبدال فوري.\n🚚 توصيل سريع لبغداد وكافة المحافظات والدفع عند الاستلام.\n📩 راسلنا الآن أو اكتب (تم) في التعليقات لمعرفة السعر!' }
            ],
            dialogues: [
              {
                title: 'تدريب نقل الزبون من التعليقات إلى الخاص',
                client: 'الزبون (في التعليقات): بشكد سعرها؟',
                you: 'أنت (رد على التعليق): تدلل أستاذنا الغالي! تم إرسال السعر والتفاصيل الكاملة برسالة على الخاص، نوّرتنا 🌷\n(ثم تضغط زر "إرسال رسالة" مباشرة من تحت تعليقه)'
              }
            ],
            mistakes: [
              'كتابة السعر مباشرة في التعليقات وترك الزبون دون مراسلته على الخاص (مما يقلل نسبة التحويل للنصف).',
              'دعوة الأصدقاء للصفحة التجريبية وإرباكهم بمنشورات التدريب.'
            ],
            verify: 'نجاحك في استقبال رسالة على التابلت ونسخها لمستخرج الطلبات في اللوحة خلال أقل من 30 ثانية.',
            tip: 'تقسيم الشاشة على التابلت يضاعف سرعتك في تفريغ الطلبات ويمنع أخطاء النسخ واللصق.'
          }
        },
        {
          id: 'd1_s1', type: 'side', min: 20, done: false,
          title: '(جانبية) حفظ 12 مصطلحاً تجارياً أساسياً (COD, Lead, Conversion, AOV...)',
          guide: {
            deliverable: 'إتقان لغة الأرقام والتجارة الإلكترونية للتفاوض بثقة مع أصحاب المتاجر.',
            device: 'الهاتف أو التابلت',
            steps: [
              'اقرأ القائمة بالأسفل بتركيز وافهم معنى كل مصطلح في الواقع العملي.',
              'اختبر نفسك بإخفاء الشرح ومحاولة تعريف كل مصطلح بجملة واحدة.'
            ],
            templates: [
              { label: 'قاموس مدير المبيعات (12 مصطلحاً)', content: '1. Lead (عميل محتمل): أي شخص يراسل الصفحة أو يعلق مستفسراً.\n2. Conversion Rate (نسبة التحويل): نسبة الزبائن الذين اشتروا فعلاً من إجمالي المراسلين.\n3. COD (الدفع عند الاستلام): نظام البيع السائد في العراق.\n4. Return Rate (نسبة الراجع): نسبة الطلبات التي رفضها الزبون عند التوصيل.\n5. Follow-up (المتابعة): مراسلة المترددين بعد 24 ساعة لإغلاق البيعة.\n6. Saved Replies (الردود المحفوظة): قوالب جاهزة بضغطة زر.\n7. Labels (التصنيفات): علامات ملونة لفرز المحادثات.\n8. AOV (متوسط قيمة الطلب): معدل سعر الفاتورة الواحدة.\n9. Upsell (البيع الإضافي): إقناع الزبون بأخذ قطعتين بدل واحدة.\n10. Pitch (عرض الخدمة): رسالتك أو مكالمتك لإقناع صاحب المتجر.\n11. Trial (فترة التجربة): 48 ساعة مجانية لإثبات كفاءتك.\n12. KPI (مؤشر الأداء): الأرقام التي تقيس نجاحك أسبوعياً.' }
            ],
            dialogues: [],
            mistakes: ['استخدام مصطلحات معقدة أمام صاحب متجر بسيط دون شرحها بأرقام واضحة (مثل عدد الطلبات ونسبة الراجع).'],
            verify: 'قدرتك على شرح الفرق بين Lead و Conversion ونسبة الراجع بثقة.',
            tip: 'صاحب المتجر يحترم الشخص الذي يتحدث بلغة الأرباح وتقليل الخسائر.'
          }
        }
      ]
    },
    {
      id: 2, title: 'اليوم 2: هندسة الردود والأتمتة', subtitle: 'Instant Reply، Away Message، FAQs، 5 Labels، و12 Saved Replies',
      tasks: [
        {
          id: 'd2_1', type: 'core', min: 60, done: false,
          title: 'ضبط Instant Reply و Away Message والأسئلة الشائعة (FAQs) في Meta Business Suite',
          guide: {
            deliverable: 'نظام استقبال آلي يرحب بالزبون خلال ثانية واحدة ويجيب عن 4 أسئلة متكررة تلقائياً.',
            device: 'التابلت (أوضح في القوائم)',
            steps: [
              'افتح تطبيق Meta Business Suite ← اضغط على أيقونة صندوق الوارد (Inbox) في الأسفل أو الجانب.',
              'اضغط على أيقونة الثلاث نقاط (⋯) في أعلى اليمين واختر "الرسائل التلقائية (Automations)".',
              'ادخل إلى "الرد الفوري (Instant Reply)" ← فعّل الزر ← اختر Messenger و Instagram ← الصق نص الرد الفوري أدناه ثم اضغط حفظ (Save).',
              'ادخل إلى "رسالة عدم التواجد (Away Message)" ← حدد أوقات نومك أو محاضراتك الجامعية ← الصق نص عدم التواجد.',
              'ادخل إلى "الأسئلة المتكررة (Frequently Asked Questions)" ← أضف 4 أسئلة جاهزة يضغط عليها الزبون بنقرة واحدة (التوصيل، الضمان، طرق الدفع، العنوان).'
            ],
            templates: [
              { label: '1. نص الرد الفوري (Instant Reply)', content: 'أهلاً بك في متجرنا! 🌷 شكراً لتواصلك معنا، سيقوم فريق المبيعات بالرد عليك خلال دقائق. أخبرنا بالمنتج الذي تبحث عنه أو اختر من الأسئلة الجاهزة بالأسفل 👇' },
              { label: '2. نص رسالة عدم التواجد (Away Message)', content: 'أهلاً بك! نشكر تواصلك معنا. رسالتك وصلت وسيتم الرد عليك فور بدء الدوام صباحاً. إذا كنت ترغب بتثبيت طلب، اترك (الاسم + الرقم + المحافظة والعنوان) وسنؤكده لك أولاً بأول ✅' },
              { label: '3. الأسئلة الشائعة الـ 4 (FAQs)', content: 'س1: كم كلفة ومدة التوصيل؟\nج1: التوصيل لبغداد والبصرة 5,000 دينار وباقي المحافظات 8,000 دينار، ويصل خلال 24 إلى 48 ساعة لباب البيت.\n\nس2: هل يوجد ضمان واستبدال؟\nج2: نعم، نوفر لك فحص المنتج قبل الدفع واستبدالاً مجانياً خلال 3 أيام لأي خلل مصنعي.\n\nس3: كيف يتم الدفع؟\nج3: الدفع نقداً عند الاستلام بعد استلامك للطلب وفحصه.' }
            ],
            dialogues: [],
            mistakes: [
              'تفعيل ميزة Meta Business Agent (الذكاء الاصطناعي التجريبي من فيسبوك) لأنها تعطل الرد الفوري المخصص وترد بإجابات غير دقيقة.',
              'كتابة رد فوري طويل جداً يملّ الزبون من قراءته على شاشة الهاتف.'
            ],
            verify: 'أرسل رسالة للصفحة من حساب آخر وتأكد من وصول الترحيب وظهور أزرار الأسئلة الشائعة فوراً.',
            tip: 'الرد الفوري يمنع الزبون من الخروج ومراسلة صفحة منافسة أثناء انتظاره لك.'
          }
        },
        {
          id: 'd2_2', type: 'core', min: 90, done: false,
          title: 'إنشاء 5 تصنيفات (Labels) وحفظ 12 رداً جاهزاً (Saved Replies)',
          guide: {
            deliverable: 'نظام فرز بصري بـ 5 ألوان + 12 قالباً احترافياً تختصر وقت الكتابة بنسبة 80%.',
            device: 'التابلت',
            steps: [
              'افتح أي محادثة داخل Inbox في Meta Business Suite ← اضغط على اسم الزبون في الأعلى أو أيقونة التصنيفات (Labels).',
              'أنشئ التصنيفات الخمسة بالضبط: (1. مهتم، 2. متابعة بعد 24 ساعة، 3. بانتظار التأكيد، 4. تم التثبيت، 5. راجع).',
              'من داخل مربع كتابة الرسالة، اضغط على أيقونة (+) ثم اختر "الردود المحفوظة (Saved Replies)" ← "إنشاء رد جديد".',
              'انسخ القوالب الـ 12 بالأسفل واحفظ كلاً منها بعنوان قصير واضح (مثل: الترحيب، طلب العنوان، تأكيد الطلب، المتابعة).'
            ],
            templates: [
              { label: 'التصنيفات الخمسة (Labels)', content: 'مهتم\nمتابعة بعد 24 ساعة\nبانتظار التأكيد\nتم التثبيت\nراجع' },
              { label: 'حزمة الردود المحفوظة الـ 12', content: '1. [الترحيب والسعر]: أهلاً بك أستاذنا! هذا المنتج الأصلي متوفر حالياً بسعر [السعر] فقط مع ضمان الاستبدال، والتوصيل لباب البيت. تحب نثبتلك قطعة قبل نفاد الكمية؟\n2. [طلب العنوان]: تدلل! لتثبيت طلبك فوراً يرجى إرسال:\n- الاسم الكامل:\n- رقم هاتف شغال (+ رقم بديل):\n- المحافظة والمنطقة وأقرب نقطة دالة:\n3. [تأكيد الطلب]: تم تثبيت طلبك بنجاح! ✅ المنتج: [المنتج] | الإجمالي مع التوصيل: [الإجمالي] | العنوان: [العنوان]. يرجى الرد بكلمة (تم) للتأكيد النهائي للشحن.\n4. [تفاصيل التوصيل]: التوصيل سريع ومؤمّن لجميع محافظات العراق خلال 24-48 ساعة مع إمكانية الفحص قبل الدفع.\n5. [متابعة 24 ساعة]: السلام عليكم أستاذنا، حبيت أذكرك بخصوص المنتج اللي سألت عنه، بعده متوفر حالياً إذا تحب نحجزلك قطعة قبل انتهاء العرض!\n6. [الكمية محدودة]: حالياً متبقية آخر 3 قطع فقط من هذا اللون، إذا تحب أثبتلك وحدة باسمك الآن قبل لا تخلص؟\n7. [عرض القطعتين]: إذا أخذت قطعتين يكون التوصيل مجاني بالكامل وتستفاد من العرض! تحب نضيفلك قطعة ثانية؟\n8. [الضمان والفحص]: حقك محفوظ 100%، تكدر تفحص الطلب بنفسك قبل ما تسلم المبلغ للمندوب.\n9. [اعتذار التأخير]: حقك علينا أستاذنا، نعتذر جداً على التأخير. راح أتابع شحنتك بنفسي الآن مع شركة التوصيل وأبلغك خلال دقائق.\n10. [نقص المعلومات]: عاشت إيدك، فقط بقت المحافظة وأقرب نقطة دالة حتى نكمل تثبيت الطلب للشحن.\n11. [بعد التسليم]: نتمنى يكون المنتج نال إعجابك! رأيك يهمنا ويسعدنا تقييمك للصفحة ⭐⭐⭐⭐⭐\n12. [تحديث المخزون]: أهلاً بك! المنتج اللي طلبته سابقاً توفر من جديد بكمية محدودة، تحب نحجزلك قطعة؟' }
            ],
            dialogues: [
              {
                title: 'كيف تستخدم التصنيفات والردود في 10 ثوانٍ',
                client: 'الزبون: السلام عليكم، شكد سعر الساعة ووين مكانكم؟',
                you: 'أنت: (تضغط رد محفوظ #1 وتعدل السعر) + (تضع تصنيف "مهتم") ← وإذا لم يرد خلال ساعتين تغيّر التصنيف إلى "متابعة بعد 24 ساعة" وتضيفه لطابور المترددين في اللوحة.'
              }
            ],
            mistakes: [
              'ترك المحادثات بدون تصنيف، مما يجعلك تنسى من اشترى ومن ينتظر التأكيد عند وصول 50 رسالة.',
              'نسيان تعديل كلمة [السعر] أو [المنتج] داخل القالب قبل الإرسال.'
            ],
            verify: 'وجود 5 تصنيفات ملونة و12 رداً محفوظاً داخل صندوق الوارد.',
            tip: 'كل زبون تضع له تصنيف "متابعة بعد 24 ساعة" سجّله فوراً في تبويب (المترددون) داخل لوحتك.'
          }
        },
        {
          id: 'd2_s1', type: 'side', min: 20, done: false,
          title: '(جانبية) إعداد اختصارات لوحة المفاتيح (Text Shortcuts) على الهاتف والتابلت',
          guide: {
            deliverable: 'كتابة نموذج العنوان أو رسالة التأكيد بكتابة 3 حروف فقط في أي تطبيق.',
            device: 'الهاتف + التابلت',
            steps: [
              'في لوحة مفاتيح Gboard (أندرويد): افتح الإعدادات ← القاموس ← القاموس الشخصي ← العربية ← اضغط (+).',
              'في آيفون/آيباد: الإعدادات ← عام ← لوحة المفاتيح ← استبدال النص (Text Replacement).',
              'أضف الاختصار "عنن" ليُستبدل تلقائياً بنموذج أخذ العنوان الكامل، والاختصار "تمم" ليُستبدل برسالة تأكيد الطلب.'
            ],
            templates: [
              { label: 'اختصار: عنن', content: 'تدلل! لتثبيت طلبك يرجى إرسال:\n- الاسم الكامل:\n- رقم الهاتف (+ رقم بديل):\n- المحافظة والمنطقة وأقرب نقطة دالة:' },
              { label: 'اختصار: تمم', content: 'تم تثبيت طلبك بنجاح! يرجى الرد بكلمة (تم) لتأكيد الشحن والمبلغ الإجمالي.' }
            ],
            dialogues: [],
            mistakes: ['اختيار اختصار عبارة عن كلمة عادية تستخدمها في حديثك اليومي مثل "نعم" أو "هلا".'],
            verify: 'كتابة "عنن" في أي محادثة وظهور نموذج العنوان الكامل فوراً.',
            tip: 'هذه الحركة البسيطة توفر عليك مئات النقرات يومياً وتجعل ردك أسرع من البرق.'
          }
        }
      ]
    },
    {
      id: 3, title: 'اليوم 3: دراسة السوق والمتسوق الخفي', subtitle: 'اختبار 12 صفحة محلية وتوثيق الاعتراضات',
      tasks: [
        {
          id: 'd3_1', type: 'core', min: 90, done: false,
          title: 'تنفيذ تمرين «المتسوق الخفي» على 12 صفحة محلية نشطة',
          guide: {
            deliverable: 'قائمة من 12 متجراً حقيقياً موثقة في رادار العملاء مع نقاط ضعفها الفعلية.',
            device: 'الهاتف',
            steps: [
              'افتح فيسبوك أو إنستغرام وتصفح الإعلانات الممولة (Sponsored) لمتاجر الإلكترونيات، العطور، الملابس، أو العيادات.',
              'ادخل إلى 12 صفحة وأرسل لها رسالة موحدة تسأل عن السعر والتوصيل، وراقب الساعة.',
              'سجّل في تبويب "المترددون والصفحات ← رادار الصفحات" كل صفحة تتأخر في الرد أكثر من ساعة، أو ترد ببرود ("الخاص"، "تم")، أو تترك تعليقات بدون رد.',
              'احتفظ بلقطة شاشة (Screenshot) لتعليقاتهم المتأخرة لأنك ستستخدمها كدليل قاطع في اليوم 8.'
            ],
            templates: [
              { label: 'رسالة المتسوق الخفي', content: 'السلام عليكم، بكم سعر هذا المنتج وهل يوجد توصيل للمحافظات؟' }
            ],
            dialogues: [],
            mistakes: [
              'مراسلة صفحات ميتة لا تنشر ولا تطلق إعلانات ممولة (لن تملك ميزانية لدفع راتبك).',
              'نسيان أخذ لقطة شاشة للتعليقات المتأخرة قبل أن يردوا عليها.'
            ],
            verify: 'وجود 12 صفحة حقيقية مسجلة في رادار العملاء داخل لوحتك.',
            tip: 'كل صفحة ترد عليك بعد 4 ساعات بكلمة جافة هي عميل محتمل جاهز ينتظرك!'
          }
        },
        {
          id: 'd3_2', type: 'core', min: 60, done: false,
          title: 'إتقان سيكولوجية الرد على الاعتراضات الـ 6 باللهجة العراقية المهنية',
          guide: {
            deliverable: 'القدرة على تحويل اعتراض الزبون (غالي، أفكر، خايف) إلى طلب مؤكد.',
            device: 'التابلت',
            steps: [
              'انتقل إلى تبويب "المترددون والصفحات" واقرأ قوالب الاعتراضات الستة المحفوظة في اللوحة.',
              'طبّق قاعدة (الامتصاص + القيمة + سؤال الإغلاق): وافق مشاعر الزبون أولاً، ثم اشرح سبب السعر أو الضمان، ثم اسأله سؤالاً يدفعه للشراء.',
              'تدرّب مع صديق أو أخ على تمثيل دور زبون صعب المراس وأغلق البيعة خلال 3 رسائل.'
            ],
            templates: [],
            dialogues: [
              {
                title: 'سيناريو 1: اعتراض السعر (غالي بغير صفحة أرخص)',
                client: 'الزبون: والله غالية، لكيتها بغير بيج أرخص بـ 10 آلاف!',
                you: 'أنت: حقك تدور الأنسب أستاذنا! بس الفرق أن قطعتنا النسخة الأصلية بضمان استبدال حقيقي وفحص قبل الدفع، مو التقليد اللي يعطل بعد أسبوع. تحب أثبتلك قطعة وتفحصها بنفسك قبل ما تدفع؟'
              },
              {
                title: 'سيناريو 2: اعتراض التردد (أفكر وأرجعلكم)',
                client: 'الزبون: خوش، خلي أفكر وأرجعلكم.',
                you: 'أنت: خذ راحتك بالكامل! فقط حبيت أنبهك أن الكمية المتبقية من هذا العرض محدودة جداً. تحب أحجزلك قطعة مبدئياً لمدة 24 ساعة حتى ما تخلص؟'
              }
            ],
            mistakes: [
              'الجدال مع الزبون أو الدفاع الهجومي عن السعر.',
              'إنهاء المحادثة بـ "على راحتك" دون ترك باب للمتابعة أو سؤال إغلاق.'
            ],
            verify: 'حفظ منطق الردود الستة والقدرة على استدعائها فوراً.',
            tip: 'الزبون الذي يعترض على السعر هو زبون مهتم بالشراء فعلاً لكنه يحتاج مبرراً منطقياً ليطمئن.'
          }
        }
      ]
    },
    {
      id: 4, title: 'اليوم 4: حقيبة العرض وربط Google Sheets', subtitle: 'تفعيل السحابة التنفيذية + 15 طلباً تجريبياً + التقرير الأسبوعي',
      tasks: [
        {
          id: 'd4_1', type: 'core', min: 90, done: false,
          title: 'ربط لوحة التحكم بـ Google Sheets v4.2 وتفعيل ورقة الملخص التنفيذي',
          guide: {
            deliverable: 'ملف Google Sheets حي يضم 5 أوراق عمل منسقة بالألوان والمعادلات التلقائية.',
            device: 'التابلت (Chrome بوضع سطح المكتب)',
            steps: [
              'انتقل في لوحتك إلى تبويب "المحفظة والتحليلات والمزامنة" ← اضغط زر "📜 كود Google Apps Script v4.2" وانسخ الكود.',
              'افتح Google Sheets في المتصفح (بوضع سطح المكتب) وأنشئ جدولاً جديداً باسم "نظام إدارة المبيعات".',
              'من الشريط العلوي اختر Extensions ← Apps Script ← امسح الكود القديم والصق الكود الجديد ← اكتب مفتاحاً سرياً قوياً في SECRET_KEY ثم احفظ (Ctrl+S).',
              'اضغط Deploy ← New deployment ← اختر Web app ← اجعل Execute as: Me و Who has access: Anyone ← اضغط Deploy وامنح الصلاحيات.',
              'انسخ رابط Web App والصقه مع المفتاح السري في لوحتك واضغط "🔄 مزامنة ذكية ثنائية".'
            ],
            templates: [
              { label: 'معادلات جوجل شيت المدمجة تلقائياً', content: 'إجمالي الطلبات: =COUNTA(\'الطلبات\'!D2:D2000)\nصافي المبيعات الواصلة: =SUMIF(\'الطلبات\'!O2:O2000,"تم التوصيل",\'الطلبات\'!N2:N2000)\nنسبة الراجع: =IFERROR(COUNTIF(\'الطلبات\'!O2:O2000,"راجع")/COUNTA(\'الطلبات\'!D2:D2000),0)' }
            ],
            dialogues: [],
            mistakes: [
              'نسيان وضع نفس المفتاح السري (SECRET_KEY) في كل من كود Apps Script وإعدادات لوحة التحكم.',
              'عدم اختيار "Anyone" في خانة Who has access، مما يمنع اللوحة من الاتصال بالجدول.'
            ],
            verify: 'فتح Google Sheets ورؤية ورقة "الملخص_التنفيذي" في المقدمة وأوراق الطلبات والمالية ملونة ومنظمة.',
            tip: 'عندما تري صاحب المتجر جدول Google Sheets وهو يتحدث تلقائياً بالألوان والمعادلات، سيقتنع فوراً أنك محترف.'
          }
        },
        {
          id: 'd4_2', type: 'core', min: 60, done: false,
          title: 'إدخال 15 طلباً تجريبياً متنوعاً واختبار كاشف الراجع والتقرير الأسبوعي',
          guide: {
            deliverable: '15 طلباً تجريبياً (واصل، راجع، قيد التوصيل) لاختبار الرسوم البيانية والتقارير.',
            device: 'التابلت',
            steps: [
              'انتقل إلى تبويب "الطلبات والمستخرج الذكي" وأدخل 15 طلباً لمحافظات مختلفة (البصرة، بغداد، ذي قار، أربيل...).',
              'اجعل 10 منها بحالة "تم التوصيل"، و3 بحالة "قيد التوصيل"، و2 بحالة "راجع".',
              'جرّب إدخال نفس رقم هاتف الطلب "الراجع" في طلب جديد ولاحظ ظهور التحذير الأحمر الفوري!',
              'اضغط "مزامنة" ثم افتح تبويب المحفظة وانسخ التقرير الأسبوعي لتشاهده جاهزاً للإرسال لصاحب المتجر.'
            ],
            templates: [],
            dialogues: [],
            mistakes: ['ترك البيانات التجريبية مختلطة مع بيانات أول عميل حقيقي (احذفها أو صفّرها عند بدء العمل الفعلي).'],
            verify: 'ظهور منحنى المبيعات وأعلى محافظة مبيعاً وأعلى محافظة راجعاً في تبويب المحفظة.',
            tip: 'خذ لقطة شاشة واضحة للرسوم البيانية والتقرير الأسبوعي لتكون ضمن ملف أعمالك (Portfolio).'
          }
        }
      ]
    },
    {
      id: 5, title: 'اليوم 5: تدريبات سرعة الرد وضغط الرسائل', subtitle: 'محاكاة 15 محادثة سريعة واستخدام مستخرج الطلبات الذكي',
      tasks: [
        {
          id: 'd5_1', type: 'core', min: 60, done: false,
          title: 'تحدي الـ 20 دقيقة: تفريغ 15 رسالة عشوائية عبر مستخرج الطلبات الذكي',
          guide: {
            deliverable: 'القدرة على تفريغ أي طلب خلال 25 ثانية بدقة 100% في الأرقام والمحافظات.',
            device: 'التابلت',
            steps: [
              'اضغط على زر "مؤقت" بجانب هذه المهمة لضبط 20 دقيقة.',
              'تدرب على لصق رسائل زبائن غير مرتبة (مثلاً: سطر واحد، أرقام هندية ٠٧٧، أسماء أقضية مثل الشطرة أو الفلوجة أو الزبير) في مستخرج الطلبات الذكي.',
              'تأكد أن المستخرج يلتقط الرقم الأساسي والبديل ويحدد المحافظة وكلفة التوصيل تلقائياً.'
            ],
            templates: [
              { label: 'رسالة تدريب 1 (سطر واحد)', content: 'مصطفى جبار 07711223344 / 07809988776 الفلوجة حي الضباط سماعة ايربودز برو' },
              { label: 'رسالة تدريب 2 (أرقام عربية)', content: 'زهراء علي\n٠٧٧٢٢٣٣٤٤٥٥\nالكوت حي الجهاد قرب المستشفى\nحقيبة نسائية جلد' }
            ],
            dialogues: [],
            mistakes: ['عدم مراجعة رقم الهاتف المكون من 11 رقماً قبل الحفظ (نقص رقم واحد يعني ضياع الطلب عند المندوب).'],
            verify: 'إنهاء الـ 15 طلباً قبل انتهاء مؤقت الـ 20 دقيقة بدون أي خطأ في الأرقام.',
            tip: 'الدقة في العنوان ورقم الهاتف البديل ترفع نسبة تسليم الطلبات بنسبة 20%.'
          }
        },
        {
          id: 'd5_2', type: 'core', min: 45, done: false,
          title: 'تطبيق قاعدة الفرز الثلاثي عند تراكم الرسائل (Triage Rule)',
          guide: {
            deliverable: 'منهجية واضحة للتعامل مع 30+ رسالة في وقت واحد دون ارتباك.',
            device: 'الهاتف + التابلت',
            steps: [
              'عند فتح صندوق الوارد ووجود رسائل كثيرة، ابدأ دائماً بالأولوية الأولى: الزبائن الذين أرسلوا عناوينهم وأرقامهم (ثبّت طلباتهم فوراً).',
              'الأولوية الثانية: الزبائن الذين يسألون عن السعر والتفاصيل (أجبهم بالردود المحفوظة + سؤال الإغلاق).',
              'الأولوية الثالثة: التعليقات الجديدة على المنشورات (رد عام لطيف + تحويل للخاص).'
            ],
            templates: [],
            dialogues: [],
            mistakes: ['الانشغال بالرد على التعليقات العامة بينما هناك زبون أرسل عنوانه في الخاص ينتظر التثبيت!'],
            verify: 'إتقان ترتيب الأولويات الثلاث أثناء المحاكاة.',
            tip: 'الزبون الجاهز للشراء هو مال نقدي ينتظر الاستلام؛ اخدمه أولاً دائماً.'
          }
        }
      ]
    },
    {
      id: 6, title: 'اليوم 6: سيكولوجية البيع وتقليل الراجع', subtitle: 'معادلة الإغلاق الثلاثية وبروتوكول تأكيد العنوان',
      tasks: [
        {
          id: 'd6_1', type: 'core', min: 60, done: false,
          title: 'تطبيق معادلة الإغلاق الثلاثية (الميزة + السعر + سؤال التثبيت)',
          guide: {
            deliverable: 'رفع نسبة تحويل المحادثات إلى طلبات مؤكدة من 15% إلى أكثر من 35%.',
            device: 'التابلت',
            steps: [
              'امنع نفسك نهائياً من كتابة السعر كرقم مجرد (مثل: "25 ألف").',
              'اجعل كل إجابة عن السعر تتكون من 3 أجزاء: (1) أهم ميزة تحل مشكلة الزبون، (2) السعر مع التوصيل والضمان، (3) سؤال إغلاق يخيّره بين خيارين أو يطلب عنوانه.'
            ],
            templates: [
              { label: 'قالب المعادلة الثلاثية', content: 'هذا الموديل يتميز بـ [الميزة الأساسية] ويجي بضمان استبدال حقيقي مع فحص قبل الدفع.\nسعره [السعر] فقط والتوصيل سريع لباب البيت.\nتحب نثبتلك اللون الأسود لو الفضي؟' }
            ],
            dialogues: [
              {
                title: 'الفرق بين الرد التقليدي والرد الإغلاقي',
                client: 'الزبون: بكم هذا الخلاط؟',
                you: 'أنت: هذا الخلاط بقوة 1000 واط يجرش الثلج بسهولة ومعاه ضمان سنة كاملة، سعره 45 ألف فقط والتوصيل لباب البيت. لأي محافظة تحب نرسله إلك؟'
              }
            ],
            mistakes: ['إنهاء الرد بالسعر فقط وترك الكرة في ملعب الزبون فيغلق المحادثة ويذهب.'],
            verify: 'احتواء كل ردودك التدريبية على سؤال إغلاق واضح في نهايتها.',
            tip: 'السؤال الاختياري (أسود لو فضي؟ / بغداد لو محافظات؟) يجعل عقل الزبون يختار الشراء تلقائياً.'
          }
        },
        {
          id: 'd6_2', type: 'core', min: 60, done: false,
          title: 'اعتماد بروتوكول تأكيد الطلب قبل الشحن لتقليل الراجع',
          guide: {
            deliverable: 'رسالة تأكيد إلزامية تمنع شحن الطلبات الوهمية أو غير المؤكدة.',
            device: 'الهاتف + التابلت',
            steps: [
              'لا تحوّل أي طلب إلى حالة "تم التثبيت" للشحن إلا بعد أن يرد الزبون بـ "تم" على رسالة الملخص النهائي.',
              'تأكد من وضوح المبلغ الإجمالي شاملاً كلفة التوصيل حتى لا يتفاجأ الزبون عند الباب ويرفض الاستلام.',
              'اطلب رقماً بديلاً دائماً للطلبات التي تزيد قيمتها عن 40,000 دينار.'
            ],
            templates: [
              { label: 'رسالة البروتوكول الإلزامي', content: 'أستاذ [الاسم]، تم تجهيز طلبك:\n• المنتج: [المنتج]\n• الإجمالي النهائي مع التوصيل: [الإجمالي] دينار\n• العنوان: [المحافظة - المنطقة]\nيرجى الرد بكلمة (تم) لتأكيد استلام الطلب من المندوب غداً ✅' }
            ],
            dialogues: [],
            mistakes: ['شحن طلب لزبون لم يرد على رسالة التأكيد النهائية (أكثر من 60% من الراجع سببه عدم التأكيد المسبق).'],
            verify: 'اعتماد رسالة البروتوكول في كل طلب تسجله في اللوحة.',
            tip: 'تقليل الراجع هو الورقة الرابحة التي تجعل أصحاب المتاجر يتمسكون بك ويزيدون عمولتك.'
          }
        }
      ]
    },
    {
      id: 7, title: 'اليوم 7: التجهيز النهائي لعرض الخدمة', subtitle: 'إتقان مكالمة الـ 60 ثانية وتجهيز حقيبة العرض',
      tasks: [
        {
          id: 'd7_1', type: 'core', min: 75, done: false,
          title: 'تدريب وتسجيل مكالمة الـ 60 ثانية والتعامل مع أسئلة أصحاب المتاجر',
          guide: {
            deliverable: 'إلقاء صوتي واثق ومقنع لعرضك مع إجابات جاهزة لأسئلة صاحب المتجر.',
            device: 'الهاتف',
            steps: [
              'افتح تبويب "المترددون والصفحات" واضغط زر "🎙️ نص مكالمة الـ 60 ثانية".',
              'سجّل صوتك بهاتفك 3 مرات واستمع لنفسك: ركّز على الهدوء، الوضوح، وعدم التسرع.',
              'تدرّب على الإجابة عن أكثر 3 أسئلة يطرحها أصحاب الصفحات (كم تأخذ؟ كيف أضمن الأمان؟ متى تبدأ؟).'
            ],
            templates: [],
            dialogues: [
              {
                title: 'سؤال صاحب المتجر: كم راتبك أو عمولتك؟',
                client: 'صاحب المتجر: خوش فكرة، شكد تاخذ بالشهر؟',
                you: 'أنت: أستاذنا الغالي، بالبداية ما أريد منك ولا دينار! نشتغل 48 ساعة تجربة مجانية تشوف بيها سرعتي بالرد وتنظيم الجدول. بعدها إذا عجبك الشغل نتفق على راتب رمزي (مثلاً 100$ أو 150$) + عمولة بسيطة على كل طلب واصل حتى يكون ربحي مرتبط بزيادة مبيعاتك.'
              },
              {
                title: 'سؤال صاحب المتجر: أخاف أعطيك صلاحية الصفحة!',
                client: 'صاحب المتجر: شلون أضيفك بالصفحة بأمان؟',
                you: 'أنت: حقك تماماً! ما أحتاج كلمة سر حسابك أبداً؛ تضيفني من Meta Business Suite بصلاحية "رسائل وتعليقات فقط" (Messages & Comments)، يعني ما أكدر أغيّر اسم الصفحة أو أتحكم بالإعلانات أو الحذف نهائياً.'
              }
            ],
            mistakes: [
              'طلب كلمة مرور فيسبوك الخاصة بصاحب المتجر (هذا يثير الشك فوراً؛ اطلب الإضافة كـ Admin/Moderator للرسائل فقط).',
              'التحدث بصيغة المتوسل بدل صيغة الشريك التقني الذي يحل مشكلة حقيقية.'
            ],
            verify: 'قدرتك على إلقاء العرض خلال 60 ثانية دون قراءة حرفية متعثرة.',
            tip: 'عرض الـ 48 ساعة المجانية يزيل 100% من مخاطرة صاحب المتجر ويجعله يوافق بسهولة.'
          }
        },
        {
          id: 'd7_2', type: 'core', min: 45, done: false,
          title: 'تجهيز ألبوم لقطات الشاشة (Portfolio Screenshots) للإرسال',
          guide: {
            deliverable: '3 لقطات شاشة احترافية جاهزة في معرض صور هاتفك لإرسالها عند الطلب.',
            device: 'التابلت + الهاتف',
            steps: [
              'التقط صورة 1: لشاشة لوحة التحكم مع مستخرج الطلبات الذكي والرسوم البيانية.',
              'التقط صورة 2: لورقة "الملخص_التنفيذي" والألوان في Google Sheets.',
              'التقط صورة 3: للردود السريعة والتصنيفات المنظمة داخل Meta Business Suite.',
              'احفظ الصور الثلاث في ألبوم مخصص باسم "عرض العمل" لترسلها في 3 ثوانٍ لأي صاحب متجر يسأل عن طريقة عملك.'
            ],
            templates: [],
            dialogues: [],
            mistakes: ['إرسال لقطات شاشة مشوشة أو تظهر فيها بطارية الهاتف منخفضة وإشعارات عشوائية.'],
            verify: 'وجود 3 صور واضحة ومقصوصة باحترافية في ألبوم هاتفك.',
            tip: 'الصورة الواحدة تغني عن 20 سطراً من الشرح النظري.'
          }
        }
      ]
    },
    {
      id: 8, title: 'اليوم 8: حملة اصطياد أول 10 صفحات', subtitle: 'مكتبة إعلانات ميتا وإرسال أول 10 عروض مخصصة',
      tasks: [
        {
          id: 'd8_1', type: 'core', min: 120, done: false,
          title: 'استخراج 10 صفحات نشطة من مكتبة إعلانات ميتا ومراسلتها عبر الرادار',
          guide: {
            deliverable: '10 صفحات حقيقية في مرحلة "تم الإرسال" داخل رادار العملاء.',
            device: 'التابلت + الهاتف',
            steps: [
              'افتح المتصفح واذهب إلى مكتبة إعلانات ميتا: facebook.com/ads/library',
              'اختر البلد (العراق) ← فئة الإعلان (كل الإعلانات) ← ابحث بكلمات مثل: (توصيل، ساعة، عطور، عيادة، أثاث، ملابس).',
              'افتح الصفحات التي لديها إعلانات نشطة، وافحص منشوراتها: إذا وجدت تعليقات كثيرة بدون رد، انسخ اسم الصفحة ورقم الواتساب من نبذة الصفحة.',
              'أضف الصفحة في تبويب "المترددون والصفحات ← رادار الصفحات" واكتب المشكلة المرصودة بدقة (مثلاً: 22 تعليقاً بدون رد منذ أمس).',
              'اضغط "📲 مولّد الرسائل وواتساب" وأرسل العرض المخصص بين الساعة 10 صباحاً و1 ظهراً أو 7–9 مساءً.'
            ],
            templates: [
              { label: 'رابط مكتبة إعلانات ميتا', content: 'https://www.facebook.com/ads/library' }
            ],
            dialogues: [],
            mistakes: [
              'إرسال نفس الرسالة المنسوخة دون ذكر اسم الصفحة والمشكلة الحقيقية التي رصدتها في إعلانهم.',
              'إرسال 10 رسائل واتساب في دقيقة واحدة (اترك دقيقتين بين كل رسالة وأخرى لحماية رقمك من الحظر).'
            ],
            verify: 'وصول عداد "تم الإرسال" في رادار العملاء إلى 10 صفحات.',
            tip: 'تخصيص السطر الأول باسم الصفحة والمشكلة التي لاحظتها يرفع نسبة الرد 4 أضعاف.'
          }
        }
      ]
    },
    {
      id: 9, title: 'اليوم 9: توسيع الحملة إلى 20 صفحة', subtitle: '10 صفحات جديدة + مكالمات الاتفاق',
      tasks: [
        {
          id: 'd9_1', type: 'core', min: 120, done: false,
          title: 'إضافة ومراسلة 10 صفحات جديدة والرد الفوري على المهتمين',
          guide: {
            deliverable: '20 صفحة في الرادار + بدء أولى فترات التجربة (48 ساعة).',
            device: 'الهاتف + التابلت',
            steps: [
              'كرر خطوات مكتبة إعلانات ميتا لاستخراج 10 صفحات جديدة في مجالات مختلفة.',
              'أي صاحب صفحة يرد عليك بـ "نعم تفضل" أو "شلون الترتيب؟"، رد عليه خلال أقل من 3 دقائق وأرسل له صور العرض أو اطلب مكالمة 60 ثانية.',
              'انقل كل صفحة توافق على التجربة إلى مرحلة "فترة تجربة" في الرادار.'
            ],
            templates: [],
            dialogues: [],
            mistakes: ['التأخر في الرد على صاحب متجر تفاعل مع رسالتك (سرعتك معه هي أول اختبار عملي لك).'],
            verify: 'وصول إجمالي الصفحات المراسلة إلى 20 صفحة.',
            tip: 'تذكّر: من بين كل 20 صفحة، يكفي أن يوافق 2 أو 3 لتصل إلى هدفك الشهري!'
          }
        }
      ]
    },
    {
      id: 10, title: 'اليوم 10: الوصول لـ 30 صفحة وأول عميلين', subtitle: 'إكمال القائمة + متابعة 48 ساعة + بدء العمل الفعلي',
      tasks: [
        {
          id: 'd10_1', type: 'core', min: 120, done: false,
          title: 'إكمال 30 صفحة + إرسال متابعة 48 ساعة + توقيع أول عميلين',
          guide: {
            deliverable: '30 صفحة مستهدفة + أول عميل فعلي مضاف في مدير المتاجر.',
            device: 'الهاتف + التابلت',
            steps: [
              'أضف آخر 10 صفحات لإكمال هدف الـ 30 صفحة.',
              'افتح رادار العملاء واضغط على الصفحات التي مرّ عليها 48 ساعة دون رد، وأرسل لها "رسالة المتابعة بعد 48 ساعة" من مولّد الرسائل.',
              'عند الاتفاق مع عميلك الأول، أرسل له رسالة توثيق الاتفاق أدناه، ثم أضف متجره في زر "المتاجر" بأعلى اللوحة وابدأ تسجيل طلباته وأرباحك!'
            ],
            templates: [
              { label: 'رسالة توثيق الاتفاق النهائي', content: 'على بركة الله أستاذ [الاسم]! سعدت جداً بالتعاون معكم.\nملخص اتفاقنا:\n1. إدارة الردود والتعليقات ومتابعة المترددين يومياً.\n2. تنظيم جميع الطلبات في جدول Google Sheets مشترك وتقرير أسبوعي.\n3. نبدأ بتجربة 48 ساعة مجاناً، وبعدها يتم اعتماد الاتفاق الشهري.\nبانتظار إضافتي في Meta Business Suite لنبدأ العمل فوراً!' }
            ],
            dialogues: [],
            mistakes: ['نسيان الاتفاق على آلية استلام مستحقاتك (زين كاش / ماستر كارد الرافدين / كي كارد) وتاريخ الدفع الشهري.'],
            verify: 'تسجيل أول متجر حقيقي في اللوحة وتحويل حالته إلى "عميل فعلي".',
            tip: 'مبارك انطلاقتك! حافظ على بوصلة الـ 40 ساعة حتى لا يطغى العمل على دراستك في Java و SQL.'
          }
        }
      ]
    }
  ];
}

function getDefaultObjections() {
  const now = Date.now();
  return [
    { id: 'obj1', title: '1. اعتراض: السعر غالي', text: 'نحترم رأيك تماماً أستاذنا! السعر يعكس الجودة الأصلية والضمان الحقيقي حتى ما تضطر تشتري مرتين، ومع ذلك نوفر لك الفحص قبل الدفع. تحب نحجزلك قطعة قبل انتهاء العرض؟', updatedAt: now, deleted: false },
    { id: 'obj2', title: '2. اعتراض: سأفكر وأرجعلكم', text: 'خذ راحتك بالكامل! فقط حبيت أنبهك أن الكمية المتبقية محدودة جداً. إذا عندك أي استفسار بخصوص المواصفات أو التوصيل أنا حاضر أساعدك الآن.', updatedAt: now, deleted: false },
    { id: 'obj3', title: '3. اعتراض: أريد خصم / توصيل مجاني', text: 'أسعارنا مخفضة أصلاً مقارنة بالجودة، لكن تدلل إذا أخذت قطعتين يكون التوصيل مجاني بالكامل! تحب نضيفلك قطعة ثانية؟', updatedAt: now, deleted: false },
    { id: 'obj4', title: '4. اعتراض: متخوف من الشراء أونلاين', text: 'حقك محفوظ 100%! الدفع عند الاستلام بعد ما تفحص الطلب بنفسك، ونوفر استبدالاً مجانياً خلال 3 أيام في حال وجود أي خلل.', updatedAt: now, deleted: false },
    { id: 'obj5', title: '5. اعتراض: تأخر التوصيل', text: 'حقك علينا تماماً، نعتذر جداً عن هذا التأخير غير المقصود. سأتابع شحنتك بنفسي الآن مع شركة التوصيل وأرجعلك بخبر أكيد خلال دقائق.', updatedAt: now, deleted: false },
    { id: 'obj6', title: '6. نموذج أخذ العنوان السريع', text: 'تدلل! لتثبيت طلبك يرجى إرسال:\n- الاسم الكامل:\n- رقم هاتف شغال (+ رقم بديل):\n- المحافظة والمنطقة مع أقرب نقطة دالة:\n- الصنف واللون/القياس:', updatedAt: now, deleted: false }
  ];
}

function getDefaultState() {
  const now = Date.now();
  return {
    version: '4.2',
    theme: 'luxury',
    soundEnabled: true,
    hapticsEnabled: true,
    userName: 'أحمد',
    countryCode: '964',
    activeStoreId: 'all',
    lastBackupAt: null,
    backupSnoozeUntil: 0,
    exchangeRate: 1500,
    laptopGoalUsd: 400,
    sheetConfig: { url: '', secret: '', sheetLink: '', autoSync: false, lastSyncAt: null },
    compass: { work: 0, tech: 0 },
    stores: [
      { id: 'st_demo', name: 'متجر التجربة الرئيسي', localGov: 'البصرة', localFee: 5000, outsideFee: 8000, monthlySalary: 0, salaryCurrency: 'USD', commPerOrder: 0, commPct: 0, updatedAt: now, deleted: false }
    ],
    products: [],
    days: getDefaultDays(),
    prospects: [],
    followUps: [],
    replies: getDefaultObjections(),
    orders: [],
    finances: [],
    expenses: [],
    customerMeta: {},
    dailyOrderGoal: 10,
    settingsUpdatedAt: 0
  };
}

/* =========================================================
   8. AUTOMATIC SCHEMA MIGRATION (v2.0..v4.1 -> v4.2)
   ========================================================= */
function mapLegacyOrderStatus(st) {
  if (st === 'واصل') return 'تم التوصيل';
  if (st === 'جديد' || st === 'قيد التجهيز') return 'بانتظار التأكيد';
  if (st === 'تم التأكيد') return 'تم التثبيت';
  if (ORDER_STATUSES.includes(st)) return st;
  return 'بانتظار التأكيد';
}

function migrateState(rawObj = null) {
  const defaults = getDefaultState();
  const now = Date.now();
  try {
    let parsed = rawObj, fromLegacy = false;
    if (!parsed) {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const key of LEGACY_KEYS) {
          const cand = localStorage.getItem(key);
          if (cand) { raw = cand; fromLegacy = true; break; }
        }
      }
      if (!raw) return defaults;
      parsed = JSON.parse(raw);
    }
    if (!parsed || typeof parsed !== 'object') return defaults;

    const stores = Array.isArray(parsed.stores) && parsed.stores.length
      ? parsed.stores.map(s => ({
          id: s.id || 'st_' + Math.random().toString(36).slice(2, 7),
          name: s.name || 'متجر', localGov: s.localGov || 'البصرة',
          localFee: Number(s.localFee || 0), outsideFee: Number(s.outsideFee || 0),
          monthlySalary: Number(s.monthlySalary || 0),
          salaryCurrency: s.salaryCurrency || 'USD',
          commPerOrder: Number(s.commPerOrder || 0),
          commPct: Number(s.commPct || 0),
          updatedAt: s.updatedAt || now, deleted: !!s.deleted
        }))
      : defaults.stores;

    const products = Array.isArray(parsed.products)
      ? parsed.products.map(p => ({
          id: p.id || 'pr_' + Math.random().toString(36).slice(2, 7),
          storeId: p.storeId || stores[0].id,
          name: p.name || 'منتج',
          price: Number(p.price || 0),
          cost: Number(p.cost || 0),
          stock: Number(p.stock ?? 0),
          minStock: Number(p.minStock ?? 3),
          variants: p.variants || '',
          updatedAt: p.updatedAt || now, deleted: !!p.deleted
        }))
      : [];

    const doneMap = {}, customByDay = {};
    if (Array.isArray(parsed.days)) {
      parsed.days.forEach(d => (d.tasks || []).forEach(t => {
        if (t.done) doneMap[t.id] = true;
        if (t.custom) { if (!customByDay[d.id]) customByDay[d.id] = []; customByDay[d.id].push(t); }
      }));
    }
    const days = getDefaultDays().map(d => {
      d.tasks.forEach(t => { if (doneMap[t.id]) t.done = true; });
      if (customByDay[d.id]) d.tasks.push(...customByDay[d.id]);
      return d;
    });

    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.map(o => ({
          ...o,
          altPhone: o.altPhone || '', notes: o.notes || '',
          productId: o.productId || '',
          qty: Math.max(1, Number(o.qty || 1)),
          discount: Number(o.discount || 0),
          trackingNo: o.trackingNo || '',
          stockDeducted: !!o.stockDeducted,
          status: mapLegacyOrderStatus(o.status),
          createdAt: o.createdAt || (o.date ? (parseLocalDateMs(o.date) || now) : now),
          updatedAt: o.updatedAt || now, deleted: !!o.deleted
        }))
      : [];

    const rawFin = Array.isArray(parsed.finances) ? parsed.finances : (Array.isArray(parsed.incomes) ? parsed.incomes : []);
    const finances = rawFin.map(i => ({ id: i.id || 'inc_' + Math.random().toString(36).slice(2, 7), amount: Number(i.amount ?? i.amountUsd ?? 0), currency: i.currency || 'USD', category: i.category || 'راتب ثابت', source: i.source || 'عام', date: i.date || getLocalDateStr(), note: i.note || '', updatedAt: i.updatedAt || now, deleted: !!i.deleted }));

    const prospects = Array.isArray(parsed.prospects)
      ? parsed.prospects.map(p => ({ ...p, platform: p.platform || 'فيسبوك', notes: p.notes || p.niche || '', updatedAt: p.updatedAt || now, deleted: !!p.deleted }))
      : [];

    const rawFollow = Array.isArray(parsed.followUps) ? parsed.followUps : (Array.isArray(parsed.followupQueue) ? parsed.followupQueue : []);
    const followUps = rawFollow.map(l => ({ ...l, createdAt: l.createdAt || (l.dueAt ? l.dueAt - 24 * 3600000 : now), updatedAt: l.updatedAt || now, deleted: !!l.deleted }));

    const replies = Array.isArray(parsed.replies) && parsed.replies.length
      ? parsed.replies.map(r => ({ ...r, updatedAt: r.updatedAt || now, deleted: !!r.deleted }))
      : defaults.replies;

    let theme = parsed.theme || (parsed.darkMode === false ? 'daylight' : 'luxury');
    if (!['luxury', 'daylight', 'lite'].includes(theme)) theme = 'luxury';

    const expenses = Array.isArray(parsed.expenses)
      ? parsed.expenses.map(ex => ({
          id: ex.id || 'exp_' + Math.random().toString(36).slice(2, 7),
          amount: Math.max(0, Number(ex.amount || 0)),
          currency: ex.currency || 'IQD',
          category: ex.category || 'تمويل إعلانات',
          storeId: ex.storeId || 'all',
          date: ex.date || getLocalDateStr(),
          note: ex.note || '',
          updatedAt: ex.updatedAt || now,
          deleted: !!ex.deleted
        }))
      : [];
    const customerMeta = (parsed.customerMeta && typeof parsed.customerMeta === 'object' && !Array.isArray(parsed.customerMeta))
      ? parsed.customerMeta
      : {};
    const dailyOrderGoal = Math.max(1, parseInt(parsed.dailyOrderGoal, 10) || 10);
    const settingsUpdatedAt = Number(parsed.settingsUpdatedAt || 0);

    const merged = {
      ...defaults, ...parsed, version: '4.2', theme,
      soundEnabled: parsed.soundEnabled !== false,
      hapticsEnabled: parsed.hapticsEnabled !== false,
      exchangeRate: Math.max(1, Number(parsed.exchangeRate) || 1500),
      laptopGoalUsd: Math.max(1, Number(parsed.laptopGoalUsd) || 400),
      sheetConfig: { ...defaults.sheetConfig, ...(parsed.sheetConfig || {}) },
      compass: { work: Math.max(0, Number(parsed.compass?.work || 0)), tech: Math.max(0, Number(parsed.compass?.tech || 0)) },
      stores, products, days, orders, finances, expenses, customerMeta, dailyOrderGoal, settingsUpdatedAt, prospects, followUps, replies
    };

    if (fromLegacy && !rawObj) localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch { return defaults; }
}

/* =========================================================
   9. SMART MERGE ENGINE & SANITIZED CLOUD PAYLOAD
   ========================================================= */
function mergeById(localArr = [], remoteArr = []) {
  const map = new Map();
  let added = 0, updated = 0;
  localArr.forEach(item => { if (item && item.id) map.set(item.id, item); });
  remoteArr.forEach(rItem => {
    if (!rItem || !rItem.id) return;
    const lItem = map.get(rItem.id);
    if (!lItem) { map.set(rItem.id, rItem); if (!rItem.deleted) added++; }
    else if ((rItem.updatedAt || 0) > (lItem.updatedAt || 0)) { map.set(rItem.id, rItem); updated++; }
  });
  return { list: Array.from(map.values()), added, updated };
}

function smartMergeState(remoteRaw) {
  if (!remoteRaw || typeof remoteRaw !== 'object') return { added: 0, updated: 0 };
  const remote = migrateState(remoteRaw);
  let added = 0, updated = 0;
  ['stores', 'products', 'orders', 'prospects', 'followUps', 'replies', 'finances', 'expenses'].forEach(key => {
    const rawHasArray = Array.isArray(remoteRaw[key]) && remoteRaw[key].length > 0;
    const legacyFin = key === 'finances' && Array.isArray(remoteRaw.incomes) && remoteRaw.incomes.length > 0;
    const legacyFol = key === 'followUps' && Array.isArray(remoteRaw.followupQueue) && remoteRaw.followupQueue.length > 0;
    if ((key === 'stores' || key === 'replies') && !rawHasArray) return;
    if (!rawHasArray && !legacyFin && !legacyFol) return;
    const res = mergeById(state[key], remote[key]);
    state[key] = res.list; added += res.added; updated += res.updated;
  });
  const remoteDone = new Set();
  (remote.days || []).forEach(d => (d.tasks || []).forEach(t => { if (t.done) remoteDone.add(t.id); }));
  state.days.forEach(d => d.tasks.forEach(t => { if (remoteDone.has(t.id)) t.done = true; }));

  // Sync scalar settings using settingsUpdatedAt timestamp (with safe legacy fallback)
  const localTs = Number(state.settingsUpdatedAt || 0);
  const remoteTs = Number(remote.settingsUpdatedAt || 0);
  if (remoteTs > localTs) {
    if (remote.exchangeRate) state.exchangeRate = Math.max(1, Number(remote.exchangeRate));
    if (remote.laptopGoalUsd) state.laptopGoalUsd = Math.max(1, Number(remote.laptopGoalUsd));
    if (remote.compass) state.compass = { work: Math.max(0, Number(remote.compass.work || 0)), tech: Math.max(0, Number(remote.compass.tech || 0)) };
    if (remote.dailyOrderGoal) state.dailyOrderGoal = Math.max(1, Number(remote.dailyOrderGoal));
    state.settingsUpdatedAt = remoteTs;
  } else if (remoteTs === 0 && localTs === 0) {
    if (remote.exchangeRate && remote.exchangeRate !== 1500) state.exchangeRate = Math.max(1, Number(remote.exchangeRate));
    if (remote.laptopGoalUsd && remote.laptopGoalUsd !== 400) state.laptopGoalUsd = Math.max(1, Number(remote.laptopGoalUsd));
    if (remote.compass && (remote.compass.work > 0 || remote.compass.tech > 0)) state.compass = remote.compass;
    if (remote.dailyOrderGoal && remote.dailyOrderGoal !== 10) state.dailyOrderGoal = Math.max(1, Number(remote.dailyOrderGoal));
  }

  if (remote.customerMeta && typeof remote.customerMeta === 'object') {
    if (!state.customerMeta) state.customerMeta = {};
    Object.keys(remote.customerMeta).forEach(ph => {
      const rm = remote.customerMeta[ph];
      const lm = state.customerMeta[ph];
      if (!lm || (rm && (rm.updatedAt || 0) > (lm.updatedAt || 0))) {
        state.customerMeta[ph] = rm;
        updated++;
      }
    });
  }

  state.orders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  state.finances.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (Array.isArray(state.expenses)) state.expenses.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return { added, updated };
}

function buildSanitizedSyncPayload() {
  const copy = JSON.parse(JSON.stringify(state));
  delete copy.sheetConfig; // Isolate secrets from cloud sheet
  return copy;
}

let state = migrateState();
let activeTab = 'roadmap';
let activeDayFilter = 1;
let activeOrdFilter = 'الكل';
let activeOrdMonth = 'all';
let ordersPageLimit = 30;
let activeProsFilter = 'الكل';
let showDueOnly = false;
let currentGuideTemplates = [];
let currentGuideDialogues = [];
let confirmCallback = null;
let autoSyncTimer = null;

function activeItems(arr) { return (arr || []).filter(x => !x.deleted); }

function saveState(triggerCloud = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderQuotaMonitor();
    if (triggerCloud && state.sheetConfig?.autoSync && state.sheetConfig?.url) {
      clearTimeout(autoSyncTimer);
      autoSyncTimer = setTimeout(() => cloudPush(true), 2500);
    }
  } catch { showToast('⚠️ ذاكرة المتصفح ممتلئة! صدّر نسخة JSON.'); }
}

/* =========================================================
   10. CLOUD SYNC (Google Sheets Web App v4.2)
   ========================================================= */
function setCloudUiStatus(status, text) {
  document.getElementById('cloudDot').className = 'cloud-dot ' + (status || '');
  if (text) document.getElementById('cloudSyncStatusText').textContent = text;
}

async function cloudPull(silent = false) {
  const cfg = state.sheetConfig;
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري السحب والدمج من Google Sheets...');
  try {
    const sep = cfg.url.includes('?') ? '&' : '?';
    const url = cfg.secret ? `${cfg.url}${sep}token=${encodeURIComponent(cfg.secret)}` : cfg.url;
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'فشل السحب');
    if (data.state) {
      const stats = smartMergeState(data.state);
      state.sheetConfig.lastSyncAt = Date.now();
      saveState(false); renderAll();
      setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
      if (!silent) { playSound('chime'); showToast(`⬇️ تم السحب والدمج: +${stats.added} جديد، ${stats.updated} محدث`); }
    } else {
      setCloudUiStatus('connected', 'الجدول فارغ حالياً — جاهز للرفع');
      if (!silent) showToast('الجدول فارغ حالياً، يمكنك الرفع الآن');
    }
    return true;
  } catch (err) {
    setCloudUiStatus('error', 'خطأ في المزامنة: ' + err.message);
    if (!silent) showToast('❌ فشل السحب: ' + err.message);
    return false;
  }
}

async function cloudPush(silent = false) {
  const cfg = state.sheetConfig;
  if (!cfg.url) { if (!silent) showToast('أدخل رابط Web App أولاً في تبويب المحفظة'); return false; }
  setCloudUiStatus('syncing', 'جاري تحديث الملخص التنفيذي والأوراق في Google Sheets...');
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: cfg.secret || '', state: buildSanitizedSyncPayload() })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'فشل الرفع');
    state.sheetConfig.lastSyncAt = Date.now();
    state.backupSnoozeUntil = 0;
    saveState(false); renderBackupBanner();
    setCloudUiStatus('connected', `آخر مزامنة: ${new Date().toLocaleTimeString('ar-IQ')}`);
    if (!silent) { playSound('chime'); showToast('⬆️ تم تحديث Google Sheets والملخص التنفيذي بنجاح!'); }
    return true;
  } catch (err) {
    setCloudUiStatus('error', 'خطأ في الرفع: ' + err.message);
    if (!silent) showToast('❌ فشل الرفع: ' + err.message);
    return false;
  }
}

async function cloudTwoWaySync() {
  if (!state.sheetConfig.url) { switchTab('wallet'); showToast('أدخل رابط Google Apps Script في تبويب المحفظة أولاً'); return; }
  const pulled = await cloudPull(true);
  if (pulled) await cloudPush(false);
}

/* =========================================================
   11. ACCURATE FOCUS TIMERS (Date.now() + visibilitychange)
   ========================================================= */
const timers = {};
function formatMs(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function syncAllTimers() {
  const now = Date.now();
  let doneAny = false;
  Object.keys(timers).forEach(id => {
    const tm = timers[id];
    if (!tm.running) return;
    const rem = tm.endTime - now;
    const el = document.getElementById('timer-' + id);
    if (rem <= 0) { tm.remainingMs = 0; tm.running = false; tm.endTime = null; if (el) el.textContent = '00:00'; doneAny = true; }
    else if (el) el.textContent = formatMs(rem);
  });
  if (doneAny) { playSound('alarm'); triggerHaptic([40, 60, 40]); showToast('⏰ انتهى وقت التركيز!'); renderRoadmap(); }
}
setInterval(syncAllTimers, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAllTimers(); });

/* =========================================================
   12. NAVIGATION, THEME SWITCHER & SWIPE GESTURES
   ========================================================= */
const TABS = [
  { id: 'roadmap', label: 'خارطة الـ 10 أيام والأدلة', short: 'الخارطة', icon: '📅' },
  { id: 'orders', label: 'الطلبات والمستخرج الذكي', short: 'الطلبات', icon: '📦' },
  { id: 'leads', label: 'المترددون والصفحات', short: 'المترددون', icon: '⏳' },
  { id: 'wallet', label: 'المحفظة والتحليلات والمزامنة', short: 'المحفظة', icon: '💎' }
];

function getDueLeadsCount() {
  const now = Date.now();
  return activeItems(state.followUps).filter(l => (state.activeStoreId === 'all' || l.storeId === state.activeStoreId) && (now - l.createdAt) >= 24 * 3600000).length;
}

function renderNav() {
  const due = getDueLeadsCount();
  document.getElementById('desktopNav').innerHTML = TABS.map(t => `
    <button type="button" class="nav-pill ${activeTab === t.id ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}">
      <span>${t.icon}</span><span>${t.label}</span>
      ${t.id === 'leads' && due > 0 ? `<span class="badge-count">${due}</span>` : ''}
    </button>
  `).join('');
  document.getElementById('mobileNav').innerHTML = TABS.map(t => `
    <button type="button" class="mobile-nav-btn ${activeTab === t.id ? 'active' : ''}" data-action="switch-tab" data-tab="${t.id}">
      <span class="m-ico">${t.icon}</span><span>${t.short}</span>
      ${t.id === 'leads' && due > 0 ? `<span class="badge-count">${due}</span>` : ''}
    </button>
  `).join('');
}

function switchTab(id) {
  activeTab = id;
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById('tab-' + id)?.classList.remove('hidden');
  document.getElementById('fabMenu').classList.add('hidden');
  playSound('click');
  renderNav();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyThemeAndAudio() {
  document.documentElement.setAttribute('data-theme', state.theme || 'luxury');
  const cur = THEMES.find(t => t.id === state.theme) || THEMES[0];
  document.getElementById('themeCycleBtn').textContent = cur.label;
  document.getElementById('soundToggleBtn').textContent = state.soundEnabled ? '🔊' : '🔇';
  document.getElementById('hapticsCheck').checked = !!state.hapticsEnabled;
}

// Touch Swipe Gestures for Order & Hesitant Cards
let swipeState = null;
document.addEventListener('touchstart', e => {
  if (state.theme === 'lite') return;
  const card = e.target.closest('.swipe-inner');
  if (!card || e.target.closest('button, a, select, input')) return;
  const t = e.touches[0];
  swipeState = { card, startX: t.clientX, startY: t.clientY, dx: 0, locked: false };
  card.style.transition = 'none';
}, { passive: true });

document.addEventListener('touchmove', e => {
  if (!swipeState) return;
  const t = e.touches[0];
  const dx = t.clientX - swipeState.startX;
  const dy = t.clientY - swipeState.startY;
  if (!swipeState.locked) {
    if (Math.abs(dy) > Math.abs(dx)) { swipeState = null; return; }
    swipeState.locked = true;
  }
  swipeState.dx = Math.max(-130, Math.min(130, dx));
  swipeState.card.style.transform = `translate3d(${swipeState.dx}px, 0, 0)`;
}, { passive: true });

document.addEventListener('touchend', () => {
  if (!swipeState) return;
  const { card, dx } = swipeState;
  swipeState = null;
  card.style.transition = 'transform 0.25s var(--spring)';
  card.style.transform = 'translate3d(0, 0, 0)';

  if (Math.abs(dx) < 75) return;
  const kind = card.dataset.swipeKind;
  const id = card.dataset.id;

  if (kind === 'order') {
    const o = activeItems(state.orders).find(x => x.id === id);
    if (!o) return;
    if (dx > 75) {
      const nextStatusMap = {
        'بانتظار التأكيد': 'تم التثبيت',
        'تم التثبيت': 'قيد التوصيل',
        'قيد التوصيل': 'تم التوصيل'
      };
      const nextStatus = nextStatusMap[o.status];
      if (!nextStatus) {
        showToast(`ℹ️ الطلب بحالة «${o.status}» لا يُرقّى بالسحب`);
        return;
      }
      o.status = nextStatus;
      o.updatedAt = Date.now();
      syncOrderStockState(o, true);
      if (nextStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
      else playSound('click');
      triggerHaptic(25);
      saveState(); renderOrders(); renderWallet();
      showToast(`✅ تم تحديث حالة الطلب إلى: ${o.status}`);
    } else if (dx < -75) {
      state.followUps.unshift({ id: 'fq_' + Date.now(), name: o.customer, phone: o.phone, product: o.item, storeId: o.storeId, createdAt: Date.now(), updatedAt: Date.now(), deleted: false });
      playSound('click'); triggerHaptic(18);
      saveState(); renderFollowupQueue();
      showToast('⏳ تم نسخ الزبون لطابور المتابعة');
    }
  } else if (kind === 'lead' && dx > 75) {
    convertLeadToOrder(id);
  }
});

/* =========================================================
   13. RENDER FUNCTIONS: ROADMAP, COMPASS & EXPANDED GUIDES
   ========================================================= */
function renderCompass() {
  const w = Number(state.compass.work || 0), t = Number(state.compass.tech || 0);
  const total = w + t;
  const pct = Math.min(100, Math.round((total / 40) * 100));
  document.getElementById('compassTotalPill').textContent = `${total} / 40 ساعة`;
  document.getElementById('compassRingPct').textContent = pct + '%';
  const circ = 289.03;
  document.getElementById('compassRingProg').style.strokeDashoffset = circ - (pct / 100) * circ;

  document.getElementById('workHoursLabel').textContent = `${w} / 25 ساعة`;
  document.getElementById('techHoursLabel').textContent = `${t} / 15 ساعة`;
  const wBar = document.getElementById('workHoursBar');
  wBar.style.width = Math.min(100, Math.round((w / 25) * 100)) + '%';
  wBar.className = 'progress-fill' + (w > 25 ? ' danger' : '');
  const tBar = document.getElementById('techHoursBar');
  tBar.style.width = Math.min(100, Math.round((t / 15) * 100)) + '%';
  tBar.className = 'progress-fill ' + (t < 15 ? 'warning' : 'success');

  const alertEl = document.getElementById('goldenTrapAlert');
  if (w > 25 || t < 15) {
    const r = [];
    if (w > 25) r.push('تجاوزت 25 ساعة عمل');
    if (t < 15) r.push('الدراسة التقنية أقل من 15 ساعة');
    document.getElementById('goldenTrapText').textContent = `تحذير الفخ الذهبي: ${r.join(' و')}!`;
    alertEl.classList.remove('hidden');
  } else alertEl.classList.add('hidden');
}

function renderRoadmap() {
  let total = 0, done = 0;
  state.days.forEach(d => { total += d.tasks.length; done += d.tasks.filter(t => t.done).length; });
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('headerPlanPct').textContent = pct + '%';
  document.getElementById('planPctBig').textContent = pct + '%';
  document.getElementById('planCountSub').textContent = `${done} من ${total} مهمة`;
  document.getElementById('planProgressBar').style.width = pct + '%';

  document.getElementById('dayFilterStrip').innerHTML =
    `<button type="button" class="chip ${activeDayFilter === 'all' ? 'active' : ''}" data-action="filter-day" data-day="all">الكل</button>` +
    state.days.map(d => {
      const dp = d.tasks.length ? Math.round((d.tasks.filter(t => t.done).length / d.tasks.length) * 100) : 0;
      return `<button type="button" class="chip ${activeDayFilter === d.id ? 'active' : ''}" data-action="filter-day" data-day="${d.id}">يوم ${d.id} (${dp}%)</button>`;
    }).join('');

  const q = (document.getElementById('planSearch').value || '').trim().toLowerCase();
  const daysToShow = q ? state.days : (activeDayFilter === 'all' ? state.days : state.days.filter(d => d.id === activeDayFilter));

  let html = '';
  daysToShow.forEach(day => {
    const matched = day.tasks.filter(t => {
      if (!q) return true;
      const g = t.guide || {};
      const diagText = (g.dialogues || []).map(x => `${x.title} ${x.client} ${x.you}`).join(' ');
      const tplText = (g.templates || []).map(x => `${x.label} ${x.content}`).join(' ');
      return [t.title, g.deliverable, g.verify, g.tip, ...(g.steps || []), ...(g.mistakes || []), diagText, tplText].join(' ').toLowerCase().includes(q);
    });
    if (!matched.length) return;
    const dDone = day.tasks.filter(t => t.done).length;
    const dPct = day.tasks.length ? Math.round((dDone / day.tasks.length) * 100) : 0;

    html += `<div class="stack-sm">
      <div class="day-header-box stack-sm">
        <div class="flex-between">
          <div><strong style="font-size:14.5px; color:var(--cyan)">${escapeHTML(day.title)}</strong><div style="font-size:12px; color:var(--text-3)">${escapeHTML(day.subtitle)}</div></div>
          <span class="pill ${dPct === 100 ? 'pill-success' : 'pill-primary'}">${dDone} / ${day.tasks.length} (${dPct}%)</span>
        </div>
        <div class="progress-track" style="height:6px"><div class="progress-fill ${dPct === 100 ? 'success' : ''}" style="width:${dPct}%"></div></div>
      </div>
      ${matched.map(t => {
        const tm = timers[t.id] || { remainingMs: t.min * 60000, running: false, endTime: null };
        const remMs = tm.running ? Math.max(0, tm.endTime - Date.now()) : tm.remainingMs;
        const g = t.guide || {};
        const hasExtras = ((g.templates || []).length + (g.dialogues || []).length);
        return `<div id="task-card-${escapeHTML(t.id)}" class="task-card ${t.done ? 'done' : ''}">
          <div class="task-row">
            <input type="checkbox" class="task-check" ${t.done ? 'checked' : ''} data-action="toggle-task" data-day="${day.id}" data-id="${escapeHTML(t.id)}" />
            <div style="flex:1; min-width:0" class="stack-sm">
              <div class="flex-between"><p class="task-title">${escapeHTML(t.title)}</p><span class="pill ${t.type === 'side' ? 'pill-warning' : 'pill-primary'}">${t.type === 'side' ? 'جانبية' : 'أساسية'} • ${t.min} د</span></div>
              ${g.deliverable ? `<p class="task-preview-line">🎯 ${escapeHTML(g.deliverable)}</p>` : ''}
              <div class="flex-between">
                <div class="flex-row">
                  <button type="button" class="btn btn-sm btn-primary" data-action="open-guide" data-day="${day.id}" data-id="${escapeHTML(t.id)}">📖 الدليل الشامل${hasExtras ? ` (${hasExtras} قوالب)` : ''}</button>
                  <div class="timer-box">
                    <span id="timer-${escapeHTML(t.id)}" class="timer-digits">${formatMs(remMs)}</span>
                    <button type="button" class="btn btn-sm ${tm.running ? 'btn-orange' : 'btn-soft'}" data-action="toggle-timer" data-id="${escapeHTML(t.id)}" data-min="${t.min}">${tm.running ? 'إيقاف' : 'مؤقت'}</button>
                    <button type="button" class="btn btn-sm btn-soft" data-action="reset-timer" data-id="${escapeHTML(t.id)}" data-min="${t.min}">↺</button>
                  </div>
                </div>
                ${t.custom ? `<button type="button" class="btn btn-sm btn-danger-soft" data-action="del-custom-task" data-day="${day.id}" data-id="${escapeHTML(t.id)}">حذف</button>` : ''}
              </div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  });
  document.getElementById('planTasksContainer').innerHTML = html || `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد مهام مطابقة.</div>`;
}

function openGuideModal(dayId, taskId) {
  const day = state.days.find(d => d.id === Number(dayId));
  const task = day?.tasks.find(t => t.id === taskId);
  if (!task) return;
  const g = task.guide || { deliverable: 'إنجاز المهمة.', device: 'الهاتف/التابلت', steps: [task.note || 'نفّذ المهمة.'], templates: [], dialogues: [], mistakes: [], verify: 'التحقق من الإنجاز.', tip: 'الاستمرارية سر النجاح.' };
  currentGuideTemplates = g.templates || [];
  currentGuideDialogues = g.dialogues || [];

  document.getElementById('guideMeta').textContent = `اليوم ${day.id} • ${task.min} دقيقة • الدليل التنفيذي الشامل`;
  document.getElementById('guideTitle').textContent = task.title;

  let html = `
    <div class="grid-2">
      <div class="card-soft"><div class="kpi-label" style="color:var(--cyan)">🎯 المخرج العملي النهائي</div><div style="font-size:13px;font-weight:700;margin-top:4px">${escapeHTML(g.deliverable)}</div></div>
      <div class="card-soft"><div class="kpi-label">📱 الجهاز وطريقة العمل الأنسب</div><div style="font-size:13px;font-weight:700;margin-top:4px">${escapeHTML(g.device)}</div></div>
    </div>
    <div class="stack-sm">
      <strong style="font-size:13.5px; color:var(--cyan)">🪜 الخطوات التطبيقية التفصيلية:</strong>
      ${(g.steps || []).map((s, i) => `<div class="step-item"><span class="step-num">${i + 1}</span><span>${escapeHTML(s)}</span></div>`).join('')}
    </div>`;

  if (currentGuideDialogues.length) {
    html += `<div class="stack-sm"><strong style="font-size:13.5px; color:var(--cyan)">💬 محاكاة حوار عملي (كيف تتصرف في الواقع):</strong>` + currentGuideDialogues.map((dg, i) => `
      <div class="dialogue-card">
        <div class="dialogue-head">
          <span>${escapeHTML(dg.title)}</span>
          <button type="button" class="btn btn-sm btn-primary-soft" data-action="copy-guide-diag" data-idx="${i}">نسخ ردك 📋</button>
        </div>
        <div class="dialogue-body">
          <div class="chat-bubble-client">${escapeHTML(dg.client)}</div>
          <div class="chat-bubble-you" style="white-space:pre-line">${escapeHTML(dg.you)}</div>
        </div>
      </div>
    `).join('') + `</div>`;
  }

  if (currentGuideTemplates.length) {
    html += `<div class="stack-sm"><strong style="font-size:13.5px; color:var(--cyan)">📋 نصوص ومعادلات جاهزة للنسخ المباشر:</strong>` + currentGuideTemplates.map((tpl, i) => `
      <div class="template-block"><div class="template-head"><span>${escapeHTML(tpl.label)}</span><button type="button" class="btn btn-sm btn-primary" data-action="copy-guide-tpl" data-idx="${i}">نسخ 📋</button></div><pre class="template-pre" dir="auto">${escapeHTML(tpl.content)}</pre></div>
    `).join('') + `</div>`;
  }

  if (g.mistakes && g.mistakes.length) {
    html += `<div class="card-soft stack-sm" style="background:var(--danger-soft); border-color:rgba(244,63,94,0.35)">
      <div class="kpi-label" style="color:var(--danger)">🚫 أخطاء شائعة تجنبها في هذه المهمة:</div>
      ${g.mistakes.map(m => `<div style="font-size:12.5px">• ${escapeHTML(m)}</div>`).join('')}
    </div>`;
  }

  html += `<div class="grid-2">
    <div class="card-soft" style="background:var(--success-soft)"><div class="kpi-label" style="color:var(--success)">✅ معيار التحقق من الإنجاز</div><div style="font-size:12.5px;margin-top:4px">${escapeHTML(g.verify)}</div></div>
    <div class="card-soft" style="background:var(--warning-soft)"><div class="kpi-label" style="color:var(--warning)">💡 خلاصة الخبرة العملية</div><div style="font-size:12.5px;margin-top:4px">${escapeHTML(g.tip)}</div></div>
  </div>`;

  document.getElementById('guideBody').innerHTML = html;
  const doneBtn = document.getElementById('guideDoneBtn');
  doneBtn.textContent = task.done ? '✓ مكتملة (إلغاء الإكمال)' : '✓ إتمام المهمة الآن';
  doneBtn.className = task.done ? 'btn btn-soft' : 'btn btn-success';
  doneBtn.dataset.action = 'toggle-task-modal'; doneBtn.dataset.day = day.id; doneBtn.dataset.id = task.id;
  openModal('guideModal');
}

function jumpToNextUnfinishedTask() {
  for (const d of state.days) {
    const nextTask = d.tasks.find(t => !t.done);
    if (nextTask) {
      activeDayFilter = d.id;
      document.getElementById('planSearch').value = '';
      renderRoadmap();
      const el = document.getElementById('task-card-' + nextTask.id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      openGuideModal(d.id, nextTask.id);
      return;
    }
  }
  launchConfetti();
  showToast('🎉 مبروك! أكملت جميع مهام خارطة الـ 10 أيام!');
}

/* =========================================================
   14. RENDER FUNCTIONS: ORDERS, SMART PARSER & FRAUD DETECTOR
   ========================================================= */
function getActiveStores() { return activeItems(state.stores); }
function getStoreById(id) { return getActiveStores().find(s => s.id === id) || null; }
function getStoreName(id) { return id === 'all' ? 'عام' : (getStoreById(id)?.name || 'متجر'); }

function renderStoreSelects() {
  const stores = getActiveStores();
  const globalSel = document.getElementById('globalStoreSelect');
  globalSel.innerHTML = `<option value="all">🌐 كل المتاجر (${stores.length})</option>` +
    stores.map(s => `<option value="${escapeHTML(s.id)}">🏪 ${escapeHTML(s.name)}</option>`).join('');
  if (state.activeStoreId !== 'all' && !getStoreById(state.activeStoreId)) state.activeStoreId = 'all';
  globalSel.value = state.activeStoreId;

  const opts = stores.map(s => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)}</option>`).join('');
  ['leadStore', 'ordStore'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.innerHTML = opts; if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) el.value = state.activeStoreId; }
  });
  const expSt = document.getElementById('expStore');
  if (expSt) {
    expSt.innerHTML = `<option value="all">🌐 عام / كل المتاجر</option>` + opts;
    if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) expSt.value = state.activeStoreId;
  }
}

function applyAutoDeliveryFee() {
  const st = getStoreById(document.getElementById('ordStore').value);
  const gov = document.getElementById('ordGov').value;
  if (st) document.getElementById('ordDelivery').value = (gov === st.localGov) ? Number(st.localFee || 0) : Number(st.outsideFee || 0);
  calcOrderTotal();
}

function calcOrderTotal() {
  const price = Math.max(0, parseFloat(document.getElementById('ordPrice').value) || 0);
  const qty = Math.max(1, parseInt(document.getElementById('ordQty')?.value, 10) || 1);
  const discount = Math.max(0, parseFloat(document.getElementById('ordDiscount')?.value) || 0);
  const delivery = Math.max(0, parseFloat(document.getElementById('ordDelivery').value) || 0);
  document.getElementById('ordTotal').value = Math.max(0, (price * qty) - discount) + delivery;
}

function checkFraudAndDuplicate() {
  const wrap = document.getElementById('fraudAlertsWrap');
  const p1 = sanitizePhone(document.getElementById('ordPhone').value);
  const p2 = sanitizePhone(document.getElementById('ordAltPhone').value);
  const editId = document.getElementById('editOrdId').value;
  const phones = [p1, p2].filter(Boolean);
  if (!phones.length) { wrap.classList.add('hidden'); return; }

  const now = Date.now();
  let dupCount = 0, retCount = 0, delivCount = 0, delivSpent = 0;
  activeItems(state.orders).forEach(o => {
    if (editId && o.id === editId) return;
    const op1 = sanitizePhone(o.phone), op2 = sanitizePhone(o.altPhone);
    if (!phones.some(ph => ph && (ph === op1 || ph === op2))) return;
    if (o.status === 'راجع') retCount++;
    else if (o.status === 'تم التوصيل') { delivCount++; delivSpent += Number(o.total || 0); }
    const ordTime = o.createdAt || parseLocalDateMs(o.date);
    if (ordTime > 0 && (now - ordTime) <= 48 * 3600000) dupCount++;
  });

  const alerts = [];
  const metas = phones.map(ph => ({ ph, meta: getCustomerMeta(ph) })).filter(x => x.meta);
  const blacklisted = metas.find(x => x.meta.blacklisted);
  const manualVip = metas.find(x => x.meta.vip);
  if (blacklisted) {
    const rsn = blacklisted.meta.reason ? ` — السبب: <strong>${escapeHTML(blacklisted.meta.reason)}</strong>` : '';
    alerts.push(`<div class="alert-box alert-danger"><span>🚫</span><span><strong>زبون في القائمة السوداء!</strong> هذا الرقم محظور في دليل الزبائن${rsn}.</span></div>`);
  }
  if (retCount > 0) alerts.push(`<div class="alert-box alert-danger"><span>🚨</span><span>تحذير راجع سابق: هذا الرقم لديه <strong>${retCount}</strong> طلب بحالة "راجع" سابقاً! اطلب تأكيداً إضافياً.</span></div>`);
  if (dupCount > 0) alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>تنبيه طلب مكرر: يوجد <strong>${dupCount}</strong> طلب مسجل لنفس الرقم خلال آخر 48 ساعة.</span></div>`);
  if (!blacklisted && (manualVip || (delivCount >= 2 && retCount === 0))) {
    const extra = manualVip?.meta?.note ? ` (${escapeHTML(manualVip.meta.note)})` : '';
    alerts.push(`<div class="alert-box alert-success"><span>🌟</span><span><strong>زبون VIP مميز!</strong> لديه <strong>${delivCount}</strong> طلبات واصلة بقيمة ${delivSpent.toLocaleString()} د.ع${extra}.</span></div>`);
  }
  if (alerts.length) { wrap.innerHTML = alerts.join(''); wrap.classList.remove('hidden'); }
  else wrap.classList.add('hidden');
}

function parseSmartOrder() {
  const raw = document.getElementById('parserInput').value.trim();
  if (!raw) { showToast('ألصق رسالة الزبون أولاً'); return; }

  const normalized = toWesternDigits(raw);
  const phoneRegex = /(?:\+?964|00964|0)?\s*7\d[\s\-]?\d{3}[\s\-]?\d{4,5}|\b\d{10,12}\b/g;
  const rawMatches = normalized.match(phoneRegex) || [];
  const uniquePhones = [];
  rawMatches.forEach(m => { const c = m.replace(/[\s\-]/g, ''); if (!uniquePhones.includes(c)) uniquePhones.push(c); });

  let detectedGov = '', matchedAlias = '';
  for (const g of IRAQ_GOVS) {
    for (const alias of g.aliases) {
      if (normalized.includes(alias)) { detectedGov = g.name; matchedAlias = alias; break; }
    }
    if (detectedGov) break;
  }

  const lines = normalized.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let customer = '', address = '', product = '';

  if (lines.length === 1) {
    // Single-line message smart extraction
    let single = lines[0];
    rawMatches.forEach(m => { single = single.replace(m, ' | '); });
    const parts = single.split(/\s*[\|،,]+\s*/).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      customer = parts[0];
      const rest = parts.slice(1).join(' ');
      if (matchedAlias && rest.includes(matchedAlias)) {
        address = rest;
      } else {
        address = rest;
      }
    } else if (matchedAlias) {
      const idx = single.indexOf(matchedAlias);
      customer = single.slice(0, idx).replace(/[\/\-]+/g, ' ').trim();
      address = single.slice(idx).trim();
    } else {
      customer = single.replace(/[\/\-]+/g, ' ').trim();
    }
  } else {
    const cleanedLines = lines.map(line => {
      let s = line;
      rawMatches.forEach(m => { s = s.replace(m, ''); });
      return s.replace(/[\/\|،,]+/g, ' ').replace(/^(الاسم|الزبون|الهاتف|الرقم|العنوان|المحافظة|المنتج|الصنف)\s*[:：\-]?\s*/i, '').trim();
    }).filter(Boolean);

    customer = cleanedLines[0] || '';
    if (cleanedLines.length >= 2) {
      const addrIdx = cleanedLines.findIndex((l, i) => i > 0 && matchedAlias && l.includes(matchedAlias));
      if (addrIdx !== -1) {
        address = cleanedLines[addrIdx];
        product = cleanedLines.filter((_, i) => i !== 0 && i !== addrIdx).join(' - ');
      } else {
        address = cleanedLines[1];
        product = cleanedLines.slice(2).join(' - ');
      }
    }
  }

  if (customer) document.getElementById('ordCustomer').value = customer;
  if (uniquePhones[0]) document.getElementById('ordPhone').value = uniquePhones[0];
  document.getElementById('ordAltPhone').value = uniquePhones[1] || '';
  if (detectedGov) document.getElementById('ordGov').value = detectedGov;
  if (address) document.getElementById('ordArea').value = address;
  if (product) document.getElementById('ordItem').value = product;

  document.getElementById('ordProductId').value = '';
  const prodSelEl = document.getElementById('ordProductSelect');
  if (prodSelEl) prodSelEl.value = '';
  const catRes = detectCatalogAndNumbersFromText(normalized);
  applyAutoDeliveryFee(); checkFraudAndDuplicate();
  playSound('chime'); triggerHaptic(18);
  document.getElementById('parserFeedback').textContent = [
    customer ? 'الاسم ✓' : '',
    uniquePhones[0] ? 'الأساسي ✓' : '',
    uniquePhones[1] ? 'البديل ✓' : '',
    detectedGov ? `المحافظة (${detectedGov}) ✓` : '',
    catRes.matchedProd ? `المنتج (${catRes.matchedProd.name}) ✓` : '',
    catRes.detectedQty > 1 ? `الكمية (${catRes.detectedQty}) ✓` : '',
    catRes.detectedPrice && !catRes.matchedProd ? `السعر (${catRes.detectedPrice.toLocaleString()}) ✓` : ''
  ].filter(Boolean).join(' • ');
  showToast('⚡ تم الاستخراج الذكي وتحديد التوصيل!');
}

function getScopedOrders() {
  return activeItems(state.orders).filter(o =>
    (state.activeStoreId === 'all' || o.storeId === state.activeStoreId) &&
    (activeOrdMonth === 'all' || (o.date || '').startsWith(activeOrdMonth))
  );
}

function getStatusVisuals(status) {
  if (status === 'تم التوصيل') return { border: 'status-border-delivered', pill: 'pill-success' };
  if (status === 'راجع') return { border: 'status-border-returned', pill: 'pill-danger' };
  if (status === 'تم التثبيت') return { border: 'status-border-confirmed', pill: 'pill-primary' };
  if (status === 'قيد التوصيل') return { border: 'status-border-shipping', pill: 'pill-indigo' };
  return { border: 'status-border-pending', pill: 'pill-warning' };
}

function renderOrders() {
  const allActive = activeItems(state.orders);
  const months = Array.from(new Set(allActive.map(o => (o.date || '').slice(0, 7)).filter(Boolean))).sort().reverse();
  const mSel = document.getElementById('ordMonthFilter');
  mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${m}">${m}</option>`).join('');
  if (activeOrdMonth !== 'all' && !months.includes(activeOrdMonth)) activeOrdMonth = 'all';
  mSel.value = activeOrdMonth;

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = scoped.reduce((s, o) => s + Number(o.total || 0), 0);
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = delivered.reduce((s, o) => s + Number(o.total || 0), 0);
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  animateOdometer('kpiOrdTotal', total, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdSales', totalSales, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdDelivered', deliveredRev, v => Math.round(v).toLocaleString());
  animateOdometer('kpiOrdReturn', retPct, v => Math.round(v) + '%');
  document.getElementById('kpiOrdReturn').style.color = retPct >= 20 ? 'var(--danger)' : 'var(--text)';

  document.getElementById('ordFilterStrip').innerHTML = ['الكل', ...ORDER_STATUSES].map(st =>
    `<button type="button" class="chip ${activeOrdFilter === st ? 'active' : ''}" data-action="filter-ord" data-status="${st}">${st}</button>`
  ).join('');

  const q = (document.getElementById('ordSearch').value || '').trim().toLowerCase();
  const filtered = scoped.filter(o =>
    (activeOrdFilter === 'الكل' || o.status === activeOrdFilter) &&
    (!q || (o.customer || '').toLowerCase().includes(q) || (o.phone || '').includes(q) || (o.altPhone || '').includes(q) || (o.item || '').toLowerCase().includes(q) || (o.gov || '').includes(q) || (o.trackingNo || '').toLowerCase().includes(q))
  );

  document.getElementById('ordFilteredCount').textContent = filtered.length;
  const visible = filtered.slice(0, ordersPageLimit);
  const remaining = filtered.length - visible.length;
  const lmWrap = document.getElementById('loadMoreWrap');
  if (remaining > 0) { lmWrap.classList.remove('hidden'); document.getElementById('loadMoreBtn').textContent = `عرض المزيد (${remaining} متبقي)`; }
  else lmWrap.classList.add('hidden');

  document.getElementById('ordersList').innerHTML = visible.length ? visible.map(o => {
    const vis = getStatusVisuals(o.status);
    const wa = buildWhatsAppUrl(o.phone, `مرحباً أستاذ ${o.customer}، تم تثبيت طلبك (${o.item}) بإجمالي ${Number(o.total).toLocaleString()} مع التوصيل إلى ${o.gov} - ${o.area}. شكراً لتعاملك معنا!`);
    return `<div class="swipe-outer">
      <div class="swipe-bg"><span class="swipe-bg-right">✅ تثبيت / توصيل</span><span class="swipe-bg-left">⏳ متابعة</span></div>
      <div class="swipe-inner ${vis.border} stack-sm" data-swipe-kind="order" data-id="${escapeHTML(o.id)}">
        <div class="flex-between">
          <div class="flex-row" style="gap:8px">
            <input type="checkbox" class="ord-select-cb" data-action="toggle-ord-select" data-id="${escapeHTML(o.id)}" ${selectedOrderIds.has(o.id) ? 'checked' : ''} aria-label="تحديد الطلب" />
            <div>
              <strong style="font-size:13.5px">${escapeHTML(o.customer)}</strong>
              ${o.trackingNo ? `<span class="pill pill-neutral" style="margin-right:4px">#${escapeHTML(o.trackingNo)}</span>` : ''}
              <span style="font-size:11.5px; color:var(--text-3)"> • ${escapeHTML(o.phone)}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''} • ${escapeHTML(o.date)}</span>
            </div>
          </div>
          <div class="flex-row">
            <span class="pill ${vis.pill}">${escapeHTML(o.status)}</span>
            <strong style="color:var(--cyan); font-size:14.5px">${Number(o.total).toLocaleString()}</strong>
          </div>
        </div>
        <div style="font-size:12px; color:var(--text-2)">
          <strong>${escapeHTML(o.item)}</strong>
          ${Number(o.qty || 1) > 1 ? `<span class="pill pill-primary">×${Number(o.qty)}</span>` : ''}
          ${Number(o.discount || 0) > 0 ? `<span class="pill pill-orange">خصم ${Number(o.discount).toLocaleString()}</span>` : ''}
          | ${escapeHTML(getStoreName(o.storeId))} | ${escapeHTML(o.gov)} - ${escapeHTML(o.area)} ${o.notes ? '• ' + escapeHTML(o.notes) : ''}
        </div>
        <div class="flex-between">
          <select data-action="change-ord-status" data-id="${escapeHTML(o.id)}" style="width:auto; padding:5px 10px; font-size:12px; font-weight:700">
            ${ORDER_STATUSES.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <div class="flex-row">
            <button type="button" class="btn btn-sm btn-primary-soft" data-action="print-single-ord" data-id="${escapeHTML(o.id)}" title="طباعة الفاتورة">🖨️</button>
            ${wa ? `<a href="${escapeHTML(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">واتساب 📲</a>` : ''}
            <button type="button" class="btn btn-sm btn-soft" data-action="edit-ord" data-id="${escapeHTML(o.id)}">تعديل</button>
            <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-ord" data-id="${escapeHTML(o.id)}">حذف</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد طلبات مطابقة.</div>`;

  const sa = document.getElementById('selectAllOrdersCb');
  if (sa) sa.checked = visible.length > 0 && visible.every(o => selectedOrderIds.has(o.id));
  selectedOrderIds.forEach(sid => { if (!activeItems(state.orders).some(o => o.id === sid)) selectedOrderIds.delete(sid); });
  updateBulkOrdersBar();
  renderLowStockAlert();
  renderOrderProductSelect();
  renderTodayCommandBar();
  renderBlacklistBadge();
}

function exportOrdersCSV() {
  const list = getScopedOrders();
  if (!list.length) { showToast('لا توجد طلبات لتصديرها'); return; }
  const headers = ['التاريخ','رقم الوصل','المتجر','الزبون','الهاتف الأساسي','الرقم البديل','المحافظة','العنوان','المنتج','سعر القطعة','الكمية','الخصم','التوصيل','الإجمالي','الحالة','ملاحظات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(o => [o.date, o.trackingNo||'', getStoreName(o.storeId), o.customer, o.phone, o.altPhone||'', o.gov, o.area, o.item, o.price, o.qty||1, o.discount||0, o.delivery, o.total, o.status, o.notes||''].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `orders_v4_2_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('تم تصدير ملف CSV الآمن!');
}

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

/* =========================================================
   16. RENDER FUNCTIONS: WALLET, SVG CHARTS, ANALYTICS & SYNC
   ========================================================= */
function toUsd(entry) {
  const rate = Number(state.exchangeRate) || 1500;
  return entry.currency === 'IQD' ? (Number(entry.amount || 0) / rate) : Number(entry.amount || 0);
}

function computeGovAnalytics(orders) {
  const groups = {};
  orders.forEach(o => {
    const g = o.gov || 'غير محدد';
    if (!groups[g]) groups[g] = { gov: g, count: 0, delivered: 0, returned: 0, sales: 0 };
    groups[g].count++;
    groups[g].sales += Number(o.total || 0);
    if (o.status === 'تم التوصيل') groups[g].delivered++;
    if (o.status === 'راجع') groups[g].returned++;
  });
  const rows = Object.values(groups).map(r => ({ ...r, retPct: r.count ? Math.round((r.returned / r.count) * 100) : 0 }));
  rows.sort((a, b) => b.sales - a.sales);
  const topSelling = rows[0] || null;
  const withReturns = rows.filter(r => r.returned > 0).sort((a, b) => b.retPct - a.retPct || b.returned - a.returned);
  const topReturn = withReturns[0] || null;
  return { rows, topSelling, topReturn };
}

function renderCharts(scopedOrders, govRows) {
  const byDate = {};
  scopedOrders.forEach(o => {
    const d = o.date || 'غير محدد';
    byDate[d] = (byDate[d] || 0) + Number(o.total || 0);
  });
  const dates = Object.keys(byDate).sort().slice(-7);
  const sparkWrap = document.getElementById('salesSparklineWrap');

  if (!dates.length) {
    sparkWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">سجّل طلبات لعرض المنحنى البياني</div>`;
  } else {
    const vals = dates.map(d => byDate[d]);
    const maxV = Math.max(...vals, 1);
    const w = 320, h = 115, pad = 18;
    const pts = vals.map((v, i) => {
      const x = dates.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (dates.length - 1);
      const y = h - pad - ((v / maxV) * (h - pad * 2));
      return { x, y, v, label: dates[i].slice(5) };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - pad} L ${pts[0].x.toFixed(1)} ${h - pad} Z`;

    sparkWrap.innerHTML = `<svg viewBox="0 0 ${w} ${h + 15}" style="width:100%;height:100%;overflow:visible">
      <defs><linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/></linearGradient></defs>
      <path d="${areaPath}" fill="url(#sparkGrad)"/>
      <path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
      ${pts.map(p => `
        <circle cx="${p.x}" cy="${p.y}" r="4" fill="#38bdf8" stroke="#030712" stroke-width="1.5"/>
        <text x="${p.x}" y="${h + 10}" text-anchor="middle" fill="var(--text-3)" font-size="9" font-weight="700">${escapeHTML(p.label)}</text>
      `).join('')}
    </svg>`;
  }

  const barWrap = document.getElementById('govBarChartWrap');
  const top5 = govRows.slice(0, 5);
  if (!top5.length) {
    barWrap.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-3);font-size:12px">لا توجد بيانات محافظات بعد</div>`;
  } else {
    const maxS = Math.max(...top5.map(r => r.sales), 1);
    barWrap.innerHTML = `<div class="stack-sm" style="gap:6px; justify-content:center; height:100%">` + top5.map(r => {
      const pct = Math.max(8, Math.round((r.sales / maxS) * 100));
      return `<div style="font-size:11px">
        <div class="flex-between" style="margin-bottom:2px"><strong>${escapeHTML(r.gov)}</strong><span style="color:var(--cyan);font-weight:700">${r.sales.toLocaleString()} (${r.count})</span></div>
        <div class="progress-track" style="height:7px"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>`;
    }).join('') + `</div>`;
  }
}

function renderWallet() {
  document.getElementById('exchangeRateInput').value = state.exchangeRate;
  const cfg = state.sheetConfig || {};
  document.getElementById('gasUrlInput').value = cfg.url || '';
  document.getElementById('gasSecretInput').value = cfg.secret || '';
  document.getElementById('gasSheetLinkInput').value = cfg.sheetLink || '';
  document.getElementById('gasAutoSyncCheck').checked = !!cfg.autoSync;
  const openBtn = document.getElementById('openSheetDirectBtn');
  const safeSheetUrl = /^https?:\/\//i.test((cfg.sheetLink || '').trim()) ? cfg.sheetLink.trim() : '';
  if (safeSheetUrl) { openBtn.href = safeSheetUrl; openBtn.classList.remove('hidden'); }
  else { openBtn.removeAttribute('href'); openBtn.classList.add('hidden'); }
  if (cfg.url) setCloudUiStatus('connected', cfg.lastSyncAt ? `مرتبط • آخر مزامنة: ${new Date(cfg.lastSyncAt).toLocaleString('ar-IQ')}` : 'مرتبط وجاهز للمزامنة');

  const activeFin = activeItems(state.finances);
  const totalUsd = activeFin.reduce((s, i) => s + toUsd(i), 0);
  const laptopUsd = totalUsd * 0.6;
  const goal = state.laptopGoalUsd || 400;
  const pct = Math.min(100, Math.round((laptopUsd / goal) * 100));

  animateOdometer('laptopSavedText', laptopUsd, v => '$' + v.toFixed(1));
  animateOdometer('bucket60', laptopUsd, v => '$' + v.toFixed(1));
  animateOdometer('bucket30', totalUsd * 0.3, v => '$' + v.toFixed(1));
  animateOdometer('bucket10', totalUsd * 0.1, v => '$' + v.toFixed(1));

  document.getElementById('totalUnifiedText').textContent = `إجمالي الدخل الموحد: $${totalUsd.toFixed(1)}`;
  document.getElementById('laptopGoalBtnText').textContent = '$' + goal;
  document.getElementById('laptopRingPct').textContent = pct + '%';
  const circ = 289.03;
  document.getElementById('laptopRingProg').style.strokeDashoffset = circ - (pct / 100) * circ;
  document.getElementById('laptopRemainingText').textContent = `متبقي للوصول للهدف: $${Math.max(0, goal - laptopUsd).toFixed(1)}`;

  document.getElementById('incomeList').innerHTML = activeFin.length ? activeFin.map(i => {
    const eq = toUsd(i).toFixed(1);
    const orig = i.currency === 'IQD' ? `${Number(i.amount).toLocaleString()} د.ع` : `$${Number(i.amount).toLocaleString()}`;
    return `<div class="card-soft flex-between" style="font-size:12.5px">
      <div>
        <strong style="color:var(--success)">${orig}</strong>
        ${i.currency === 'IQD' ? `<span class="pill pill-primary" style="margin-right:4px">≈ $${eq}</span>` : ''}
        <span> • ${escapeHTML(i.source)} (${escapeHTML(i.category || 'دخل')})</span>
        ${i.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(i.note)}</span>` : ''}
      </div>
      <div class="flex-row">
        <span style="font-size:11px; color:var(--text-3)">${escapeHTML(i.date)}</span>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-income" data-id="${escapeHTML(i.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-income" data-id="${escapeHTML(i.id)}">حذف</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي دخل بعد.</div>`;

  const scoped = getScopedOrders();
  const total = scoped.length;
  const totalSales = scoped.reduce((s, o) => s + Number(o.total || 0), 0);
  const delivered = scoped.filter(o => o.status === 'تم التوصيل');
  const deliveredRev = delivered.reduce((s, o) => s + Number(o.total || 0), 0);
  const returned = scoped.filter(o => o.status === 'راجع');
  const retPct = total ? Math.round((returned.length / total) * 100) : 0;

  const analytics = computeGovAnalytics(scoped);
  document.getElementById('topSellingGovText').textContent = analytics.topSelling
    ? `${analytics.topSelling.gov} (${analytics.topSelling.count} طلب • ${analytics.topSelling.sales.toLocaleString()})`
    : 'لا توجد بيانات';
  document.getElementById('topReturnGovText').textContent = analytics.topReturn
    ? `${analytics.topReturn.gov} (${analytics.topReturn.returned} راجع • ${analytics.topReturn.retPct}%)`
    : 'لا يوجد راجع 🎉';

  renderCharts(scoped, analytics.rows);

  document.getElementById('weeklyReportBox').value =
    `📊 التقرير الأسبوعي (${state.activeStoreId === 'all' ? 'كل المتاجر' : getStoreName(state.activeStoreId)}):\n` +
    `1. إجمالي الطلبات: ${total} طلب (المبيعات: ${totalSales.toLocaleString()}).\n` +
    `2. تم التوصيل: ${delivered.length} طلب (المحصّل: ${deliveredRev.toLocaleString()}).\n` +
    `3. الطلبات الراجعة: ${returned.length} طلب (نسبة الراجع: ${retPct}%).\n` +
    `4. أعلى محافظة مبيعاً: ${analytics.topSelling ? `${analytics.topSelling.gov} (${analytics.topSelling.sales.toLocaleString()})` : 'لا يوجد'}.\n` +
    `5. أعلى محافظة في نسبة الراجع: ${analytics.topReturn ? `${analytics.topReturn.gov} (${analytics.topReturn.retPct}%)` : 'لا يوجد راجع'}.`;
  renderCommissions();
  renderProfitabilityAndExpenses();
}

function renderBackupBanner() {
  const banner = document.getElementById('backupBanner');
  const now = Date.now();
  const lastSafe = Math.max(state.lastBackupAt || 0, state.sheetConfig?.lastSyncAt || 0);
  if (state.backupSnoozeUntil && now < state.backupSnoozeUntil) { banner.classList.add('hidden'); return; }
  const hasData = (activeItems(state.orders).length + activeItems(state.followUps).length + activeItems(state.prospects).length) >= 2;
  const daysSince = lastSafe ? Math.floor((now - lastSafe) / 86400000) : null;
  if ((daysSince !== null && daysSince >= 3) || (daysSince === null && hasData)) {
    document.getElementById('backupBannerMsg').textContent = daysSince === null
      ? 'لديك بيانات مسجلة ولم تحفظ نسخة احتياطية أو تزامنها مع Google Sheets بعد!'
      : `مرّ ${daysSince} أيام منذ آخر نسخة احتياطية أو مزامنة سحابية.`;
    banner.classList.remove('hidden');
  } else banner.classList.add('hidden');
}

function renderQuotaMonitor() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    const kb = +((raw.length * 2) / 1024).toFixed(1);
    const pct = Math.min(100, +((kb / 5120) * 100).toFixed(1));
    document.getElementById('quotaText').textContent = `${kb} KB / 5120 KB (${pct}%)`;
    const bar = document.getElementById('quotaBar');
    bar.style.width = pct + '%';
    bar.className = 'progress-fill ' + (pct > 80 ? 'danger' : pct > 50 ? 'warning' : 'success');
  } catch {}
}

function renderStoresModalList() {
  const stores = getActiveStores();
  document.getElementById('storesModalList').innerHTML = stores.map(s => `
    <div class="card-soft flex-between">
      <div>
        <strong style="font-size:13.5px">${escapeHTML(s.name)}</strong>
        <div style="font-size:11.5px; color:var(--text-3)">داخل ${escapeHTML(s.localGov)}: ${Number(s.localFee).toLocaleString()} • باقي المحافظات: ${Number(s.outsideFee).toLocaleString()}</div>
        <div style="font-size:11px; color:var(--cyan)">الراتب: ${Number(s.monthlySalary||0) ? (s.salaryCurrency === 'USD' ? '$' + s.monthlySalary : Number(s.monthlySalary).toLocaleString() + ' د.ع') : '—'} • عمولة/طلب: ${Number(s.commPerOrder||0).toLocaleString()} د.ع${Number(s.commPct||0) > 0 ? ` • نسبة: ${s.commPct}%` : ''}</div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-store" data-id="${escapeHTML(s.id)}">تعديل</button>
        ${stores.length > 1 ? `<button type="button" class="btn btn-sm btn-danger-soft" data-action="del-store" data-id="${escapeHTML(s.id)}">حذف</button>` : ''}
      </div>
    </div>
  `).join('');
}

function exportBackupJSON() {
  state.lastBackupAt = Date.now(); state.backupSnoozeUntil = 0;
  saveState(false); renderBackupBanner();
  const safeExport = buildSanitizedSyncPayload();
  const blob = new Blob([JSON.stringify(safeExport, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `sales_dashboard_v4_2_${getLocalDateStr()}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  playSound('click'); showToast('تم تصدير النسخة الاحتياطية JSON الآمنة!');
}


/* =========================================================
   16B. v4.2 BATCH 1: CATALOG/STOCK, COMMISSIONS, BULK & INVOICES
   ========================================================= */
let selectedOrderIds = new Set();
let activeCommMonth = getLocalMonthStr();
let currentInvoiceOrderIds = [];
let currentInvoiceMode = 'a4';

function getActiveProducts(storeId = 'all') {
  return activeItems(state.products || []).filter(p => storeId === 'all' || p.storeId === storeId);
}
function getProductById(id) {
  return (state.products || []).find(p => p.id === id && !p.deleted) || null;
}

function syncOrderStockState(order, shouldBeDeducted) {
  if (!order.productId) return;
  const prod = getProductById(order.productId);
  if (!prod) return;
  const qty = Math.max(1, Number(order.qty || 1));
  if (shouldBeDeducted && !order.stockDeducted) {
    prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
    prod.updatedAt = Date.now();
    order.stockDeducted = true;
  } else if (!shouldBeDeducted && order.stockDeducted) {
    prod.stock = Number(prod.stock || 0) + qty;
    prod.updatedAt = Date.now();
    order.stockDeducted = false;
  }
}

function renderLowStockAlert() {
  const prods = getActiveProducts(state.activeStoreId);
  const low = prods.filter(p => Number(p.stock) <= Number(p.minStock ?? 3));
  const badge = document.getElementById('lowStockTopBadge');
  const box = document.getElementById('lowStockAlert');
  if (badge) {
    badge.textContent = low.length;
    badge.classList.toggle('hidden', low.length === 0);
  }
  if (box) {
    if (low.length) {
      document.getElementById('lowStockAlertMsg').textContent =
        `تنبيه مخزون منخفض (${low.length} منتج): ` +
        low.slice(0, 3).map(p => `${p.name} (متبقي ${p.stock})`).join(' • ');
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
    }
  }
}

function renderOrderProductSelect() {
  const storeEl = document.getElementById('ordStore');
  const sel = document.getElementById('ordProductSelect');
  if (!storeEl || !sel) return;
  const storeId = storeEl.value || 'all';
  const prods = getActiveProducts(storeId);
  const current = document.getElementById('ordProductId')?.value || '';
  sel.innerHTML = `<option value="">— إدخال منتج يدوي —</option>` + prods.map(p =>
    `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)} — ${Number(p.price).toLocaleString()} د.ع (المتوفر: ${p.stock})</option>`
  ).join('');
  sel.value = prods.some(p => p.id === current) ? current : '';
}

function renderProductsModalList() {
  const stores = getActiveStores();
  const stOpts = stores.map(s => `<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)}</option>`).join('');
  const prodStore = document.getElementById('prodStore');
  if (prodStore) {
    const prev = prodStore.value;
    prodStore.innerHTML = stOpts;
    if (prev && getStoreById(prev)) prodStore.value = prev;
    else if (state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) prodStore.value = state.activeStoreId;
  }
  const fSel = document.getElementById('prodFilterStore');
  const prevF = fSel?.value || 'all';
  if (fSel) {
    fSel.innerHTML = `<option value="all">كل المتاجر</option>` + stOpts;
    fSel.value = (prevF !== 'all' && !getStoreById(prevF)) ? 'all' : prevF;
  }
  const list = getActiveProducts(fSel ? fSel.value : 'all');
  document.getElementById('productsCountText').textContent = list.length;
  document.getElementById('productsModalList').innerHTML = list.length ? list.map(p => {
    const isLow = Number(p.stock) <= Number(p.minStock ?? 3);
    const margin = Number(p.cost) > 0 ? (Number(p.price) - Number(p.cost)) : null;
    return `<div class="card-soft flex-between">
      <div>
        <div class="flex-row" style="gap:6px">
          <strong style="font-size:13.5px">${escapeHTML(p.name)}</strong>
          <span class="pill ${isLow ? 'pill-danger' : 'pill-success'}">المخزون: ${p.stock}</span>
          <span class="pill pill-neutral">${escapeHTML(getStoreName(p.storeId))}</span>
        </div>
        <div style="font-size:11.5px; color:var(--text-3); margin-top:3px">
          السعر: <strong style="color:var(--cyan)">${Number(p.price).toLocaleString()} د.ع</strong>
          ${margin !== null ? ` • صافي الربح: ${margin.toLocaleString()} د.ع` : ''}
          ${p.variants ? ` • ${escapeHTML(p.variants)}` : ''}
        </div>
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm btn-soft" data-action="adj-prod-stock" data-id="${escapeHTML(p.id)}" data-delta="-1">-1</button>
        <button type="button" class="btn btn-sm btn-primary-soft" data-action="adj-prod-stock" data-id="${escapeHTML(p.id)}" data-delta="1">+1</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-prod" data-id="${escapeHTML(p.id)}">تعديل</button>
        <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-prod" data-id="${escapeHTML(p.id)}">حذف</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد منتجات في الكتالوج بعد. أضف منتجاتك لتعبئة السعر وخصم المخزون تلقائياً.</div>`;
}

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('editProdId').value = '';
  document.getElementById('prodStock').value = 10;
  document.getElementById('prodMinStock').value = 3;
  document.getElementById('saveProdBtn').textContent = '+ إضافة منتج للكتالوج';
  document.getElementById('cancelProdEditBtn').classList.add('hidden');
}

function detectCatalogAndNumbersFromText(normalizedText) {
  let detectedQty = 1, detectedPrice = null, matchedProd = null;

  const arStart = '(?:^|[\\s،,()\\-/])';
  const arEnd = '(?=$|[\\s،,()\\-/])';
  if (/قطعتين|حبتين|عدد\s*2|زوجين|x\s*2/i.test(normalizedText) || new RegExp(`${arStart}2\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i').test(normalizedText)) detectedQty = 2;
  else if (/ثلاث\s*(?:قطع|حبات)|عدد\s*3|x\s*3/i.test(normalizedText) || new RegExp(`${arStart}3\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i').test(normalizedText)) detectedQty = 3;
  else {
    const qm = normalizedText.match(new RegExp(`(?:عدد|كمية|x)\\s*(\\d{1,2})${arEnd}|${arStart}(\\d{1,2})\\s*(?:قطع|قطعة|حبة|حبات|علب|عبوات)${arEnd}`, 'i'));
    if (qm) detectedQty = Math.max(1, parseInt(qm[1] || qm[2], 10) || 1);
  }

  const pmThousand = normalizedText.match(new RegExp(`${arStart}(\\d{1,3}(?:\\.\\d+)?)\\s*(?:ألف|الف|الاف|آلاف)${arEnd}`));
  if (pmThousand) detectedPrice = Math.round(parseFloat(pmThousand[1]) * 1000);

  const storeId = document.getElementById('ordStore').value;
  const storeProds = getActiveProducts(storeId);
  const lower = normalizedText.toLowerCase();
  // Prioritize exact product name match before variants
  matchedProd = storeProds.find(p => {
    const nm = (p.name || '').trim().toLowerCase();
    return nm.length >= 2 && lower.includes(nm);
  }) || storeProds.find(p => {
    const vars = (p.variants || '').split(/[،,|]+/).map(t => t.trim().toLowerCase()).filter(t => t.length >= 3);
    return vars.some(tk => lower.includes(tk));
  }) || null;

  document.getElementById('ordQty').value = detectedQty;
  if (matchedProd) {
    document.getElementById('ordProductId').value = matchedProd.id;
    document.getElementById('ordProductSelect').value = matchedProd.id;
    document.getElementById('ordItem').value = matchedProd.name;
    document.getElementById('ordPrice').value = matchedProd.price;
  } else if (detectedPrice) {
    document.getElementById('ordPrice').value = detectedPrice;
  }
  calcOrderTotal();
  return { matchedProd, detectedQty, detectedPrice };
}

function renderCommissions() {
  const mSel = document.getElementById('commMonthFilter');
  const grid = document.getElementById('commissionsGrid');
  if (!mSel || !grid) return;

  const curMonth = getLocalMonthStr();
  const months = Array.from(new Set([curMonth, ...activeItems(state.orders).map(o => (o.date || '').slice(0, 7)).filter(Boolean)])).sort().reverse();
  mSel.innerHTML = months.map(m => `<option value="${m}">${m}</option>`).join('');
  if (!months.includes(activeCommMonth)) activeCommMonth = curMonth;
  mSel.value = activeCommMonth;

  const rate = state.exchangeRate || 1500;
  const stores = getActiveStores();
  const activeFin = activeItems(state.finances);

  grid.innerHTML = stores.map(s => {
    const delivered = activeItems(state.orders).filter(o =>
      o.storeId === s.id && o.status === 'تم التوصيل' && (o.date || '').startsWith(activeCommMonth)
    );
    const productSalesIqd = delivered.reduce((sum, o) => {
      const sub = Math.max(0, (Number(o.price || 0) * Number(o.qty || 1)) - Number(o.discount || 0));
      return sum + sub;
    }, 0);

    const perOrderIqd = delivered.length * Number(s.commPerOrder || 0);
    const pctIqd = Math.round(productSalesIqd * (Number(s.commPct || 0) / 100));
    const commIqd = perOrderIqd + pctIqd;

    const salaryOrig = Number(s.monthlySalary || 0);
    const salaryIqd = (s.salaryCurrency === 'USD') ? (salaryOrig * rate) : salaryOrig;
    const totalIqd = salaryIqd + commIqd;
    const totalUsd = totalIqd / rate;

    const alreadyTransferred = activeFin.some(f => (f.note || '').includes(`[COMM:${s.id}:${activeCommMonth}]`));

    return `<div class="card-soft stack-sm" style="border-right:4px solid var(--cyan)">
      <div class="flex-between">
        <strong style="font-size:13.5px">🏪 ${escapeHTML(s.name)}</strong>
        <span class="pill pill-success">${delivered.length} طلب واصل</span>
      </div>
      <div style="font-size:12px; color:var(--text-2)" class="stack-sm">
        <div>الراتب الثابت: <strong>${salaryOrig ? (s.salaryCurrency === 'USD' ? '$' + salaryOrig : salaryOrig.toLocaleString() + ' د.ع') : 'غير محدد'}</strong></div>
        <div>عمولة الطلبات (${Number(s.commPerOrder||0).toLocaleString()} × ${delivered.length}): <strong>${perOrderIqd.toLocaleString()} د.ع</strong></div>
        ${Number(s.commPct) > 0 ? `<div>نسبة المبيعات (${s.commPct}% من ${productSalesIqd.toLocaleString()}): <strong>${pctIqd.toLocaleString()} د.ع</strong></div>` : ''}
      </div>
      <div class="flex-between" style="border-top:1px solid var(--border); padding-top:8px">
        <div>
          <div style="font-size:11px; color:var(--text-3)">إجمالي المستحقات (${activeCommMonth})</div>
          <strong style="font-size:15px; color:var(--success)">${Math.round(totalIqd).toLocaleString()} د.ع (≈ $${totalUsd.toFixed(1)})</strong>
        </div>
        <button type="button" class="btn btn-sm ${alreadyTransferred ? 'btn-soft' : 'btn-success'}" data-action="transfer-commission" data-id="${escapeHTML(s.id)}" ${totalIqd <= 0 ? 'disabled' : ''}>
          ${alreadyTransferred ? '✓ تم الترحيل' : 'ترحيل للمحفظة 💸'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function transferCommissionToWallet(storeId) {
  const s = getStoreById(storeId);
  if (!s) return;
  const rate = state.exchangeRate || 1500;
  const delivered = activeItems(state.orders).filter(o =>
    o.storeId === s.id && o.status === 'تم التوصيل' && (o.date || '').startsWith(activeCommMonth)
  );
  const productSalesIqd = delivered.reduce((sum, o) => sum + Math.max(0, (Number(o.price||0) * Number(o.qty||1)) - Number(o.discount||0)), 0);
  const commIqd = (delivered.length * Number(s.commPerOrder || 0)) + Math.round(productSalesIqd * (Number(s.commPct || 0) / 100));
  const salaryOrig = Number(s.monthlySalary || 0);
  const salaryIqd = (s.salaryCurrency === 'USD') ? (salaryOrig * rate) : salaryOrig;
  const totalIqd = Math.round(salaryIqd + commIqd);
  if (totalIqd <= 0) { showToast('لا توجد مستحقات محسوبة للترحيل'); return; }

  const tag = `[COMM:${s.id}:${activeCommMonth}]`;
  const doTransfer = () => {
    const useUsd = (s.salaryCurrency === 'USD' && commIqd === 0);
    state.finances.unshift({
      id: 'inc_' + Date.now(),
      amount: useUsd ? salaryOrig : totalIqd,
      currency: useUsd ? 'USD' : 'IQD',
      category: salaryOrig > 0 && commIqd > 0 ? 'راتب وعمولة' : (commIqd > 0 ? 'عمولة' : 'راتب ثابت'),
      source: s.name,
      date: getLocalDateStr(),
      note: `مستحقات ${activeCommMonth} (${delivered.length} طلب واصل) ${tag}`,
      updatedAt: Date.now(), deleted: false
    });
    saveState(); renderWallet(); playSound('coin'); triggerHaptic(25); launchConfetti();
    showToast(`💰 تم ترحيل مستحقات ${s.name} إلى المحفظة!`);
  };

  if (activeItems(state.finances).some(f => (f.note || '').includes(tag))) {
    openConfirm('ترحيل مكرر', `تم ترحيل مستحقات ${s.name} لشهر ${activeCommMonth} سابقاً. هل تريد ترحيلها مرة أخرى؟`, doTransfer);
  } else doTransfer();
}

function updateBulkOrdersBar() {
  const bar = document.getElementById('bulkOrdersBar');
  const cnt = document.getElementById('bulkSelectedCount');
  if (!bar || !cnt) return;
  cnt.textContent = selectedOrderIds.size;
  bar.classList.toggle('hidden', selectedOrderIds.size === 0);
}

function applyBulkOrderStatus() {
  if (!selectedOrderIds.size) { showToast('حدد طلباً واحداً على الأقل أولاً'); return; }
  const targetStatus = document.getElementById('bulkStatusSelect').value;
  let changed = 0;
  activeItems(state.orders).forEach(o => {
    if (!selectedOrderIds.has(o.id)) return;
    o.status = targetStatus;
    o.updatedAt = Date.now();
    syncOrderStockState(o, targetStatus !== 'راجع');
    changed++;
  });
  selectedOrderIds.clear();
  const sa = document.getElementById('selectAllOrdersCb'); if (sa) sa.checked = false;
  if (!changed) { updateBulkOrdersBar(); showToast('لا توجد طلبات مطابقة للتحديث'); return; }
  saveState(); renderOrders(); renderWallet(); renderLowStockAlert();
  if (targetStatus === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
  showToast(`✅ تم تحديث حالة ${changed} طلب إلى «${targetStatus}»`);
}

function copyBulkDeliveryManifest() {
  const orders = activeItems(state.orders).filter(o => selectedOrderIds.has(o.id));
  if (!orders.length) return;
  const grandTotal = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const lines = [
    `🚚 كشف طلبات التوصيل (${orders.length} طلب) — ${getLocalDateStr()}`,
    `━━━━━━━━━━━━━━━━━━`
  ];
  orders.forEach((o, i) => {
    lines.push(
      `${i + 1}) ${o.customer}${o.trackingNo ? ` [${o.trackingNo}]` : ''}\n` +
      `📞 ${o.phone}${o.altPhone ? ' / ' + o.altPhone : ''}\n` +
      `📍 ${o.gov} - ${o.area}\n` +
      `📦 ${o.item} (الكمية: ${o.qty || 1}) | المطلوب: ${Number(o.total).toLocaleString()} د.ع` +
      (o.notes ? `\n📝 ${o.notes}` : '')
    );
  });
  lines.push(`━━━━━━━━━━━━━━━━━━`, `💰 إجمالي المبالغ المطلوبة: ${grandTotal.toLocaleString()} د.ع`);
  copyText(lines.join('\n\n'), `📋 تم نسخ كشف التوصيل لـ ${orders.length} طلب!`);
}

function buildInvoiceSheetHtml(o, mode) {
  const sub = Number(o.price || 0) * Number(o.qty || 1);
  return `<div class="invoice-sheet ${mode === 'thermal' ? 'thermal' : ''}">
    <div class="invoice-head">
      <div>
        <strong style="font-size:15px">🏪 ${escapeHTML(getStoreName(o.storeId))}</strong>
        <div style="font-size:11px; color:#475569">فاتورة طلب مبيعات</div>
      </div>
      <div style="text-align:left; font-size:11.5px">
        <div><strong>رقم الوصل:</strong> ${escapeHTML(o.trackingNo || o.id.slice(-6).toUpperCase())}</div>
        <div><strong>التاريخ:</strong> ${escapeHTML(o.date)}</div>
      </div>
    </div>
    <div style="font-size:12.5px; line-height:1.7">
      <div><strong>الزبون:</strong> ${escapeHTML(o.customer)}</div>
      <div><strong>الهاتف:</strong> ${escapeHTML(o.phone)}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''}</div>
      <div><strong>العنوان:</strong> ${escapeHTML(o.gov)} — ${escapeHTML(o.area)}</div>
    </div>
    <table class="invoice-table">
      <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>المجموع</th></tr></thead>
      <tbody><tr>
        <td>${escapeHTML(o.item)}</td>
        <td>${Number(o.qty || 1)}</td>
        <td>${Number(o.price || 0).toLocaleString()}</td>
        <td>${sub.toLocaleString()}</td>
      </tr></tbody>
    </table>
    <div class="invoice-totals">
      ${Number(o.discount) > 0 ? `<div class="flex-between"><span>الخصم:</span><strong>-${Number(o.discount).toLocaleString()} د.ع</strong></div>` : ''}
      <div class="flex-between"><span>أجرة التوصيل:</span><strong>${Number(o.delivery || 0).toLocaleString()} د.ع</strong></div>
      <div class="flex-between" style="font-size:14.5px; border-top:1px solid #0f172a; padding-top:5px">
        <strong>المبلغ المطلوب عند الاستلام:</strong><strong>${Number(o.total || 0).toLocaleString()} د.ع</strong>
      </div>
    </div>
    ${o.notes ? `<div style="margin-top:8px; font-size:11.5px; color:#334155"><strong>ملاحظات:</strong> ${escapeHTML(o.notes)}</div>` : ''}
  </div>`;
}

function openInvoiceModal(orderIds) {
  currentInvoiceOrderIds = orderIds.filter(Boolean);
  if (!currentInvoiceOrderIds.length) return;
  renderInvoiceModalBody();
  openModal('invoiceModal');
}

function renderInvoiceModalBody() {
  const orders = activeItems(state.orders).filter(o => currentInvoiceOrderIds.includes(o.id));
  document.getElementById('invoiceCountLabel').textContent = orders.length;
  document.getElementById('invModeA4Btn').classList.toggle('active', currentInvoiceMode === 'a4');
  document.getElementById('invModeThermalBtn').classList.toggle('active', currentInvoiceMode === 'thermal');
  const html = orders.map(o => buildInvoiceSheetHtml(o, currentInvoiceMode)).join('');
  document.getElementById('invoicePreviewBody').innerHTML = html;
  document.getElementById('printInvoiceContainer').innerHTML = html;
}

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


/* =========================================================
   19. BATCH 2 (v4.2): DAILY COMMAND BAR, CUSTOMER CRM,
       EXPENSES, COGS NET PROFIT & KEYBOARD SHORTCUTS
   ========================================================= */
let activeCrmFilter = 'all';
let activeProfitMonth = getLocalMonthStr();

function getCustomerMeta(phone) {
  const ph = sanitizePhone(phone);
  if (!ph || !state.customerMeta) return null;
  return state.customerMeta[ph] || null;
}

function setCustomerMeta(phone, metaObj) {
  const ph = sanitizePhone(phone);
  if (!ph) return;
  if (!state.customerMeta || typeof state.customerMeta !== 'object') state.customerMeta = {};
  state.customerMeta[ph] = {
    blacklisted: !!metaObj.blacklisted,
    vip: !!metaObj.vip,
    reason: (metaObj.reason || '').trim(),
    note: (metaObj.note || '').trim(),
    updatedAt: Date.now()
  };
  saveState();
}

function buildCustomerProfiles() {
  const map = new Map();
  const orders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  orders.forEach(o => {
    const ph = sanitizePhone(o.phone);
    if (!ph) return;
    if (!map.has(ph)) {
      map.set(ph, {
        phone: ph, rawPhone: o.phone || ph, name: o.customer || 'بدون اسم',
        gov: o.gov || '', area: o.area || '',
        totalOrders: 0, deliveredOrders: 0, returnedOrders: 0,
        totalSpent: 0, deliveredSpent: 0, lastDate: o.date || '', lastTs: o.createdAt || 0
      });
    }
    const c = map.get(ph);
    c.totalOrders++;
    c.totalSpent += Number(o.total || 0);
    if (o.status === 'تم التوصيل') { c.deliveredOrders++; c.deliveredSpent += Number(o.total || 0); }
    if (o.status === 'راجع') c.returnedOrders++;
    const ts = o.createdAt || (o.date ? new Date(o.date).getTime() : 0);
    if (ts >= c.lastTs) {
      c.lastTs = ts; c.lastDate = o.date || c.lastDate;
      if (o.customer) c.name = o.customer;
      if (o.gov) c.gov = o.gov;
      if (o.area) c.area = o.area;
    }
  });

  // Include manually black-listed or VIP numbers even if they have 0 orders in active store
  Object.keys(state.customerMeta || {}).forEach(ph => {
    const meta = state.customerMeta[ph];
    if (!meta || (!meta.blacklisted && !meta.vip && !meta.reason && !meta.note)) return;
    if (!map.has(ph)) {
      map.set(ph, {
        phone: ph, rawPhone: ph, name: 'زبون مسجل بالرقم',
        gov: '—', area: '',
        totalOrders: 0, deliveredOrders: 0, returnedOrders: 0,
        totalSpent: 0, deliveredSpent: 0, lastDate: '—', lastTs: meta.updatedAt || 0
      });
    }
  });

  const list = Array.from(map.values()).map(c => {
    const meta = getCustomerMeta(c.phone) || {};
    const autoVip = c.deliveredOrders >= 2 && c.returnedOrders === 0;
    const isBlacklisted = !!meta.blacklisted;
    const isVip = !isBlacklisted && (!!meta.vip || autoVip);
    return { ...c, meta, autoVip, isVip, isBlacklisted };
  });

  list.sort((a, b) => (b.isBlacklisted - a.isBlacklisted) || (b.isVip - a.isVip) || (b.deliveredSpent - a.deliveredSpent) || (b.totalOrders - a.totalOrders));
  return list;
}

function renderBlacklistBadge() {
  const badge = document.getElementById('blacklistTopBadge');
  if (!badge) return;
  const count = Object.values(state.customerMeta || {}).filter(m => m && m.blacklisted).length;
  if (count > 0) { badge.textContent = count; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');
}

function openCrmMetaEditor(phone, name) {
  const form = document.getElementById('crmMetaForm');
  if (!form) return;
  const meta = getCustomerMeta(phone) || {};
  document.getElementById('crmMetaPhone').value = phone;
  document.getElementById('crmMetaTitle').textContent = `${name} (${phone})`;
  document.getElementById('crmMetaVipCheck').checked = !!meta.vip;
  document.getElementById('crmMetaBlackCheck').checked = !!meta.blacklisted;
  document.getElementById('crmMetaReason').value = meta.reason || '';
  document.getElementById('crmMetaNote').value = meta.note || '';
  form.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeCrmMetaEditor() {
  document.getElementById('crmMetaForm')?.classList.add('hidden');
}

function renderCustomersModal() {
  const profiles = buildCustomerProfiles();
  const vipCount = profiles.filter(c => c.isVip).length;
  const blackCount = profiles.filter(c => c.isBlacklisted).length;
  const riskCount = profiles.filter(c => c.returnedOrders > 0).length;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('crmTotalCount', profiles.length);
  setTxt('crmVipCount', vipCount);
  setTxt('crmBlacklistedCount', blackCount);
  setTxt('crmReturnRiskCount', riskCount);

  const filters = [
    { id: 'all', label: `الكل (${profiles.length})` },
    { id: 'vip', label: `🌟 VIP (${vipCount})` },
    { id: 'blacklisted', label: `🚫 القائمة السوداء (${blackCount})` },
    { id: 'risk', label: `⚠️ لديهم راجع (${riskCount})` }
  ];
  const strip = document.getElementById('crmFilterStrip');
  if (strip) {
    strip.innerHTML = filters.map(f =>
      `<button type="button" class="chip ${activeCrmFilter === f.id ? 'active' : ''}" data-action="filter-crm" data-filter="${f.id}">${f.label}</button>`
    ).join('');
  }

  const q = (document.getElementById('crmSearch')?.value || '').trim().toLowerCase();
  const filtered = profiles.filter(c => {
    if (activeCrmFilter === 'vip' && !c.isVip) return false;
    if (activeCrmFilter === 'blacklisted' && !c.isBlacklisted) return false;
    if (activeCrmFilter === 'risk' && c.returnedOrders === 0) return false;
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.gov.toLowerCase().includes(q) || (c.meta.reason || '').toLowerCase().includes(q);
  });

  const listEl = document.getElementById('customersModalList');
  if (!listEl) return;
  listEl.innerHTML = filtered.length ? filtered.map(c => {
    const cls = c.isBlacklisted ? 'is-blacklisted' : (c.isVip ? 'is-vip' : (c.returnedOrders > 0 ? 'is-risk' : ''));
    const waUrl = buildWhatsAppUrl(c.rawPhone, `مرحباً أستاذ ${c.name}، نتواصل معك من المتجر بخصوص طلباتك لدينا 🌹`);
    return `<div class="crm-card ${cls}">
      <div class="flex-between">
        <div>
          <strong style="font-size:13.5px">${escapeHTML(c.name)}</strong>
          <span style="font-size:12px; color:var(--text-3); margin-right:6px" dir="ltr">${escapeHTML(c.rawPhone)}</span>
          ${c.isBlacklisted ? `<span class="pill pill-danger" style="margin-right:4px">🚫 قائمة سوداء</span>` : ''}
          ${c.isVip ? `<span class="pill pill-success" style="margin-right:4px">🌟 VIP${c.autoVip && !c.meta.vip ? ' تلقائي' : ''}</span>` : ''}
          ${c.returnedOrders > 0 ? `<span class="pill pill-warning" style="margin-right:4px">⚠️ ${c.returnedOrders} راجع</span>` : ''}
        </div>
        <span style="font-size:11px; color:var(--text-3)">آخر طلب: ${escapeHTML(c.lastDate || '—')}</span>
      </div>
      <div class="crm-stats-row">
        <span class="crm-stat-chip">📍 ${escapeHTML(c.gov || '—')}${c.area ? ' - ' + escapeHTML(c.area) : ''}</span>
        <span class="crm-stat-chip">📦 ${c.totalOrders} طلب</span>
        <span class="crm-stat-chip" style="color:var(--success)">✅ واصل: ${c.deliveredOrders} (${c.deliveredSpent.toLocaleString()} د.ع)</span>
        <span class="crm-stat-chip">💰 إجمالي: ${c.totalSpent.toLocaleString()} د.ع</span>
      </div>
      ${(c.meta.reason || c.meta.note) ? `<div style="font-size:11.5px; color:var(--text-2)">📝 ${escapeHTML([c.meta.reason, c.meta.note].filter(Boolean).join(' • '))}</div>` : ''}
      <div class="flex-row" style="justify-content:flex-end">
        <button type="button" class="btn btn-sm btn-soft" data-action="crm-view-orders" data-phone="${escapeHTML(c.phone)}">📋 عرض طلباته</button>
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">💬 واتساب</a>
        <button type="button" class="btn btn-sm ${c.isVip ? 'btn-soft' : 'btn-primary-soft'}" data-action="quick-toggle-vip" data-phone="${escapeHTML(c.phone)}">${c.meta.vip ? 'إلغاء VIP' : '🌟 VIP'}</button>
        <button type="button" class="btn btn-sm ${c.isBlacklisted ? 'btn-soft' : 'btn-danger-soft'}" data-action="quick-toggle-blacklist" data-phone="${escapeHTML(c.phone)}">${c.isBlacklisted ? '✅ رفع الحظر' : '🚫 حظر'}</button>
        <button type="button" class="btn btn-sm btn-soft" data-action="edit-crm-meta" data-phone="${escapeHTML(c.phone)}" data-name="${escapeHTML(c.name)}">✏️ تفاصيل</button>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لا يوجد زبائن مطابقون للبحث أو الفلتر الحالي.</div>`;
}

function exportCustomersCSV() {
  const list = buildCustomerProfiles();
  if (!list.length) { showToast('لا يوجد زبائن لتصديرهم'); return; }
  const headers = ['الاسم','رقم الهاتف','المحافظة','العنوان','إجمالي الطلبات','الواصلة','الراجعة','قيمة الواصل (د.ع)','التصنيف','السبب / الملاحظة','آخر طلب'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(c => [
    c.name, c.rawPhone, c.gov, c.area, c.totalOrders, c.deliveredOrders, c.returnedOrders, c.deliveredSpent,
    c.isBlacklisted ? 'قائمة سوداء' : (c.isVip ? 'VIP' : 'عادي'),
    [c.meta.reason, c.meta.note].filter(Boolean).join(' - '), c.lastDate
  ].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `customers_crm_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('📥 تم تصدير دليل الزبائن (CSV)');
}

function exportProductsCSV() {
  const filterVal = document.getElementById('prodFilterStore')?.value || 'all';
  const list = getActiveProducts(filterVal);
  if (!list.length) { showToast('لا توجد منتجات لتصديرها'); return; }
  const headers = ['المتجر','اسم المنتج','سعر البيع','التكلفة (الجملة)','الربح للقطعة','المخزون','حد التنبيه','الألوان / القياسات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(p => [
    getStoreName(p.storeId), p.name, Number(p.price||0), Number(p.cost||0),
    Number(p.price||0) - Number(p.cost||0), Number(p.stock||0), Number(p.minStock??3), p.variants || ''
  ].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `products_catalog_${getLocalDateStr()}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a); safeRevokeObjectUrl(url);
  showToast('📥 تم تصدير كتالوج المنتجات (CSV)');
}

/* ---------- Daily Command Bar ---------- */
function renderTodayCommandBar() {
  const today = getLocalDateStr();
  const dateLbl = document.getElementById('todayDateLabel');
  if (!dateLbl) return;
  dateLbl.textContent = today;

  const storeOrders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  const todayOrders = storeOrders.filter(o => (o.date || '') === today);
  const todaySales = todayOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const pendingCount = storeOrders.filter(o => o.status === 'بانتظار التأكيد').length;

  const now = Date.now();
  const dueLeads = activeItems(state.followUps).filter(l =>
    (state.activeStoreId === 'all' || l.storeId === state.activeStoreId) && (now - (l.createdAt || now)) >= 24 * 3600000
  ).length;

  const goal = Math.max(1, Number(state.dailyOrderGoal) || 10);
  const pct = Math.min(100, Math.round((todayOrders.length / goal) * 100));

  document.getElementById('todayOrdersCount').textContent = todayOrders.length;
  const gInp = document.getElementById('todayGoalInput');
  if (gInp && document.activeElement !== gInp) gInp.value = goal;
  document.getElementById('todayGoalPct').textContent = pct + '%';
  document.getElementById('todayGoalFill').style.width = pct + '%';
  document.getElementById('todaySalesVal').textContent = todaySales.toLocaleString();
  document.getElementById('todayPendingCount').textContent = pendingCount;
  document.getElementById('todayDueLeadsCount').textContent = dueLeads;
}

/* ---------- Expenses & True Net Profit (COGS) ---------- */
function resetExpenseForm() {
  const f = document.getElementById('expenseForm');
  if (!f) return;
  f.reset();
  document.getElementById('editExpId').value = '';
  document.getElementById('expDate').value = getLocalDateStr();
  document.getElementById('saveExpBtn').textContent = '+ تسجيل مصروف';
  document.getElementById('cancelExpEditBtn').classList.add('hidden');
  const expSt = document.getElementById('expStore');
  if (expSt && state.activeStoreId !== 'all' && getStoreById(state.activeStoreId)) expSt.value = state.activeStoreId;
}

function renderProfitabilityAndExpenses() {
  const mSel = document.getElementById('profitMonthFilter');
  if (!mSel) return;

  const curMonth = getLocalMonthStr();
  const activeOrders = activeItems(state.orders).filter(o => state.activeStoreId === 'all' || o.storeId === state.activeStoreId);
  const activeExpenses = activeItems(state.expenses || []).filter(e =>
    state.activeStoreId === 'all' || !e.storeId || e.storeId === 'all' || e.storeId === state.activeStoreId
  );

  const monthSet = new Set([curMonth]);
  activeOrders.forEach(o => { if (o.date) monthSet.add(o.date.slice(0, 7)); });
  activeExpenses.forEach(e => { if (e.date) monthSet.add(e.date.slice(0, 7)); });
  const months = Array.from(monthSet).sort().reverse();
  mSel.innerHTML = `<option value="all">📅 كل الأشهر</option>` + months.map(m => `<option value="${m}">${m}</option>`).join('');
  if (activeProfitMonth !== 'all' && !months.includes(activeProfitMonth)) activeProfitMonth = curMonth;
  mSel.value = activeProfitMonth;

  const matchMonth = d => activeProfitMonth === 'all' || (d || '').startsWith(activeProfitMonth);
  const scopedOrders = activeOrders.filter(o => matchMonth(o.date));
  const scopedExpenses = activeExpenses.filter(e => matchMonth(e.date));
  const rate = Number(state.exchangeRate) || 1500;

  // Build product lookup by id and normalized name
  const allProducts = activeItems(state.products || []);
  const prodById = new Map(allProducts.map(p => [p.id, p]));
  const prodByName = new Map(allProducts.map(p => [(p.name || '').trim().toLowerCase(), p]));

  let deliveredSalesIqd = 0;
  let totalCogsIqd = 0;
  let uncostedItems = 0;
  const prodStats = new Map();

  scopedOrders.forEach(o => {
    const qty = Math.max(1, Number(o.qty || 1));
    const sub = Math.max(0, (Number(o.price || 0) * qty) - Number(o.discount || 0));
    const prod = (o.productId && prodById.get(o.productId)) || prodByName.get((o.item || '').trim().toLowerCase()) || null;
    const key = prod ? prod.id : ('name:' + (o.item || 'غير محدد').trim().toLowerCase());
    if (!prodStats.has(key)) {
      prodStats.set(key, {
        name: prod ? prod.name : (o.item || 'غير محدد'),
        deliveredQty: 0, returnedCount: 0, revenue: 0, cogs: 0, hasCost: !!(prod && Number(prod.cost) > 0)
      });
    }
    const row = prodStats.get(key);
    if (o.status === 'تم التوصيل') {
      deliveredSalesIqd += sub;
      row.deliveredQty += qty;
      row.revenue += sub;
      if (prod && Number(prod.cost) > 0) {
        const cogs = Number(prod.cost) * qty;
        totalCogsIqd += cogs;
        row.cogs += cogs;
        row.hasCost = true;
      } else {
        uncostedItems++;
      }
    } else if (o.status === 'راجع') {
      row.returnedCount++;
    }
  });

  const totalExpensesIqd = scopedExpenses.reduce((s, e) => {
    const amt = Number(e.amount || 0);
    return s + (e.currency === 'USD' ? Math.round(amt * rate) : amt);
  }, 0);

  const netProfitIqd = deliveredSalesIqd - totalCogsIqd - totalExpensesIqd;
  const netProfitUsd = netProfitIqd / rate;
  const marginPct = deliveredSalesIqd > 0 ? Math.round((netProfitIqd / deliveredSalesIqd) * 100) : 0;

  animateOdometer('kpiNetSales', deliveredSalesIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetCogs', totalCogsIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetExpenses', totalExpensesIqd, v => Math.round(v).toLocaleString());
  animateOdometer('kpiNetProfit', netProfitIqd, v => Math.round(v).toLocaleString());
  document.getElementById('kpiNetProfit').style.color = netProfitIqd >= 0 ? 'var(--success)' : 'var(--danger)';
  document.getElementById('kpiNetMargin').textContent = marginPct + '%';
  document.getElementById('kpiNetProfitUsd').textContent = `≈ $${netProfitUsd.toFixed(1)}`;

  const noteEl = document.getElementById('cogsCoverageNote');
  if (noteEl) {
    if (uncostedItems > 0) {
      noteEl.innerHTML = `<span>💡</span><span>يوجد <strong>${uncostedItems}</strong> طلب واصل لم يُضبط له «سعر الجملة / التكلفة» في كتالوج المنتجات. أضف التكلفة داخل «🏷️ المنتجات» لدقة 100%.</span>`;
      noteEl.classList.remove('hidden');
    } else {
      noteEl.classList.add('hidden');
    }
  }

  // Product Profitability Table
  const tbody = document.getElementById('productProfitBody');
  if (tbody) {
    const rows = Array.from(prodStats.values())
      .filter(r => r.deliveredQty > 0 || r.returnedCount > 0)
      .sort((a, b) => (b.revenue - b.cogs) - (a.revenue - a.cogs));
    tbody.innerHTML = rows.length ? rows.map(r => {
      const prof = r.revenue - r.cogs;
      const m = r.revenue > 0 ? Math.round((prof / r.revenue) * 100) : 0;
      return `<tr>
        <td><strong>${escapeHTML(r.name)}</strong>${!r.hasCost ? ' <span style="font-size:10px;color:var(--warning)">(بلا تكلفة)</span>' : ''}</td>
        <td>${r.deliveredQty}</td>
        <td style="color:${r.returnedCount > 0 ? 'var(--danger)' : 'var(--text-3)'}">${r.returnedCount}</td>
        <td>${r.revenue.toLocaleString()}</td>
        <td>${r.cogs.toLocaleString()}</td>
        <td class="${prof >= 0 ? 'profit-pos' : 'profit-neg'}">${prof.toLocaleString()}</td>
        <td class="${prof >= 0 ? 'profit-pos' : 'profit-neg'}">${m}%</td>
      </tr>`;
    }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:14px">لا توجد طلبات واصلة في هذه الفترة لعرض ربحية المنتجات.</td></tr>`;
  }

  // Expenses List
  const badge = document.getElementById('expensesTotalBadge');
  if (badge) badge.textContent = `إجمالي الفترة: ${totalExpensesIqd.toLocaleString()} د.ع (≈ $${(totalExpensesIqd / rate).toFixed(1)})`;

  const listEl = document.getElementById('expensesList');
  if (listEl) {
    listEl.innerHTML = scopedExpenses.length ? scopedExpenses.map(ex => {
      const iqd = ex.currency === 'USD' ? Math.round(Number(ex.amount || 0) * rate) : Number(ex.amount || 0);
      const orig = ex.currency === 'USD' ? `$${Number(ex.amount).toLocaleString()}` : `${Number(ex.amount).toLocaleString()} د.ع`;
      const stName = (!ex.storeId || ex.storeId === 'all') ? 'عام' : getStoreName(ex.storeId);
      return `<div class="card-soft flex-between" style="font-size:12.5px; border-right:3px solid var(--danger)">
        <div>
          <strong style="color:var(--danger)">− ${orig}</strong>
          ${ex.currency === 'USD' ? `<span class="pill pill-danger" style="margin-right:4px">≈ ${iqd.toLocaleString()} د.ع</span>` : ''}
          <span> • <strong>${escapeHTML(ex.category || 'مصروف')}</strong> (${escapeHTML(stName)})</span>
          ${ex.note ? `<span style="color:var(--text-3)"> — ${escapeHTML(ex.note)}</span>` : ''}
        </div>
        <div class="flex-row">
          <span style="font-size:11px; color:var(--text-3)">${escapeHTML(ex.date)}</span>
          <button type="button" class="btn btn-sm btn-soft" data-action="edit-expense" data-id="${escapeHTML(ex.id)}">تعديل</button>
          <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-expense" data-id="${escapeHTML(ex.id)}">حذف</button>
        </div>
      </div>`;
    }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3);font-size:12.5px">لم تسجل أي مصروفات أو إعلانات في هذه الفترة.</div>`;
  }
}

/* ---------- Batch 2 Event Listeners & Keyboard Shortcuts ---------- */
document.getElementById('todayGoalInput')?.addEventListener('change', e => {
  state.dailyOrderGoal = Math.max(1, parseInt(e.target.value, 10) || 10);
  state.settingsUpdatedAt = Date.now();
  saveState(false); renderTodayCommandBar();
  showToast(`🎯 تم تحديث الهدف اليومي إلى ${state.dailyOrderGoal} طلب`);
});

document.getElementById('crmSearch')?.addEventListener('input', renderCustomersModal);
document.getElementById('profitMonthFilter')?.addEventListener('change', e => {
  activeProfitMonth = e.target.value;
  renderProfitabilityAndExpenses();
});

document.getElementById('crmMetaForm')?.addEventListener('submit', e => {
  e.preventDefault();
  const ph = document.getElementById('crmMetaPhone').value;
  if (!ph) return;
  const blacklisted = document.getElementById('crmMetaBlackCheck').checked;
  const vip = blacklisted ? false : document.getElementById('crmMetaVipCheck').checked;
  setCustomerMeta(ph, {
    blacklisted, vip,
    reason: document.getElementById('crmMetaReason').value,
    note: document.getElementById('crmMetaNote').value
  });
  closeCrmMetaEditor();
  renderCustomersModal();
  renderBlacklistBadge();
  checkFraudAndDuplicate();
  playSound('click');
  showToast('💾 تم حفظ حالة الزبون بنجاح');
});

document.getElementById('expenseForm')?.addEventListener('submit', e => {
  e.preventDefault();
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const editId = document.getElementById('editExpId').value;
  const obj = {
    id: editId || 'exp_' + Date.now(),
    amount: Math.max(0, parseFloat(document.getElementById('expAmount').value) || 0),
    currency: document.getElementById('expCurrency').value || 'IQD',
    category: document.getElementById('expCategory').value || 'تمويل إعلانات',
    storeId: document.getElementById('expStore').value || 'all',
    date: document.getElementById('expDate').value,
    note: document.getElementById('expNote').value.trim(),
    updatedAt: Date.now(),
    deleted: false
  };
  if (editId) {
    const idx = state.expenses.findIndex(x => x.id === editId);
    if (idx !== -1) state.expenses[idx] = obj;
  } else {
    state.expenses.unshift(obj);
  }
  resetExpenseForm();
  saveState();
  renderProfitabilityAndExpenses();
  playSound('click');
  showToast(editId ? 'تم تحديث المصروف' : '💸 تم تسجيل المصروف وتحديث صافي الربح');
});

// Keyboard Shortcuts (Alt+1..4, Alt+N, Alt+P, Alt+C, Esc)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(m => m.classList.add('hidden'));
    document.getElementById('fabMenu')?.classList.add('hidden');
    return;
  }
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const key = (e.key || '').toLowerCase();
  if (key === '1') { e.preventDefault(); switchTab('roadmap'); }
  else if (key === '2') { e.preventDefault(); switchTab('orders'); }
  else if (key === '3') { e.preventDefault(); switchTab('leads'); }
  else if (key === '4') { e.preventDefault(); switchTab('wallet'); }
  else if (key === 'n') {
    e.preventDefault();
    switchTab('orders');
    const inp = document.getElementById('parserInput');
    if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  } else if (key === 'p') {
    e.preventDefault();
    resetProductForm(); renderProductsModalList(); openModal('productsModal');
  } else if (key === 'c') {
    e.preventDefault();
    closeCrmMetaEditor(); renderCustomersModal(); openModal('customersModal');
  }
});

/* =========================================================
   18. INITIALIZATION
   ========================================================= */
function renderAll() {
  applyThemeAndAudio();
  renderStoreSelects();
  applyAutoDeliveryFee();
  renderBackupBanner();
  renderQuotaMonitor();
  renderNav();
  renderCompass();
  renderRoadmap();
  renderOrders();
  renderFollowupQueue();
  renderObjections();
  renderProspects();
  renderWallet();
}

window.onload = function () {
  const govOpts = IRAQ_GOVS.map(g => `<option value="${g.name}">${g.name}</option>`).join('');
  document.getElementById('ordGov').innerHTML = govOpts;
  document.getElementById('stLocalGov').innerHTML = govOpts;
  const today = getLocalDateStr();
  document.getElementById('ordDate').value = today;
  document.getElementById('incDate').value = today;
  const expD = document.getElementById('expDate'); if (expD) expD.value = today;
  renderAll();
  switchTab(activeTab);
};
