/* =========================================================
   لوحة تحكم إدارة الصفحات والمبيعات — الإصدار v3.0 (app.js)
   1. CONSTANTS & 18 IRAQI GOVERNORATES + 60+ CITIES MAP
   ========================================================= */
const STORAGE_KEY = 'sales_dashboard_v3_0';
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
   2. HARDENED GOOGLE APPS SCRIPT v3.0 (EXECUTIVE SUMMARY + COLORS)
   ========================================================= */
const GAS_CODE_SCRIPT = `// ============================================================
// Google Apps Script v3.0 — لوحة تحكم إدارة الصفحات والمبيعات
// الميزات: ورقة الملخص التنفيذي بالمعادلات الحية + تلوين الحالات تلقائياً
// الأمان: LockService + حماية حقن المعادلات + تقسيم الخلايا + إخفاء _SyncStore
// ============================================================
const SECRET_KEY = ""; // ضع مفتاحاً سرياً قوياً هنا يطابق المفتاح في إعدادات اللوحة
const STORE_SHEET = "_SyncStore";
const CHUNK_SIZE = 45000;

const IRAQ_GOV_LIST = [
  "البصرة","بغداد","ذي قار","ميسان","بابل","نينوى",
  "واسط","المثنى","ديالى","الأنبار","صلاح الدين","القادسية",
  "كربلاء","النجف","كركوك","أربيل","السليمانية","دهوك"
];

function sanitizeFormulaCell(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return val;
  const s = String(val);
  if (/^[=+\\-@\\t\\r]/.test(s)) return "'" + s;
  return s;
}

function doGet(e) {
  try {
    const token = (e && e.parameter && e.parameter.token) || "";
    if (SECRET_KEY && token !== SECRET_KEY) return jsonOut({ ok: false, error: "Unauthorized" });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(STORE_SHEET);
    if (!sh || sh.getLastRow() < 1) return jsonOut({ ok: true, state: null });
    const vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
    const raw = vals.map(r => r[0] || "").join("");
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

    // 1. حفظ الحالة المدمجة في ورقة مخفية _SyncStore
    let storeSh = ss.getSheetByName(STORE_SHEET) || ss.insertSheet(STORE_SHEET);
    storeSh.clearContents();
    const raw = JSON.stringify(state);
    const chunks = [];
    for (let i = 0; i < raw.length; i += CHUNK_SIZE) {
      chunks.push([raw.substring(i, i + CHUNK_SIZE)]);
    }
    if (chunks.length) storeSh.getRange(1, 1, chunks.length, 1).setValues(chunks);
    try { if (!storeSh.isSheetHidden()) storeSh.hideSheet(); } catch (ignore) {}

    const storeMap = {};
    (state.stores || []).forEach(s => { storeMap[s.id] = s.name; });

    // 2. بناء وتنسيق أوراق البيانات الأربع
    const ordersSheet = writeStyledSheet(ss, "الطلبات",
      ["التاريخ","المتجر","اسم الزبون","الهاتف الأساسي","الرقم البديل","المحافظة","العنوان التفصيلي","المنتج / الصنف","سعر المنتج","كلفة التوصيل","الإجمالي","الحالة","ملاحظات"],
      (state.orders || []).filter(o => !o.deleted).map(o => [
        o.date, storeMap[o.storeId] || "", o.customer, o.phone, o.altPhone || "",
        o.gov, o.area, o.item, Number(o.price || 0), Number(o.delivery || 0),
        Number(o.total || 0), o.status, o.notes || ""
      ]),
      { numberCols: [9, 10, 11], statusCol: 12, statusType: "orders" }
    );

    writeStyledSheet(ss, "العملاء_والصفحات",
      ["اسم الصفحة / المتجر","المنصة","رقم الواتساب","المرحلة الحالية","المشكلة المرصودة","شروط الاتفاق / الملاحظات"],
      (state.prospects || []).filter(p => !p.deleted).map(p => [
        p.name, p.platform || "فيسبوك", p.phone, p.status, p.issue, p.notes || ""
      ]),
      { statusCol: 4, statusType: "prospects" }
    );

    const now = Date.now();
    writeStyledSheet(ss, "المترددين_24س",
      ["اسم الزبون","رقم الهاتف","المنتج / الخدمة","المتجر","ساعات الانتظار","حالة المتابعة"],
      (state.followUps || []).filter(l => !l.deleted).map(l => {
        const hrs = Math.max(0, Math.floor((now - (l.createdAt || now)) / 3600000));
        return [l.name, l.phone || "", l.product, storeMap[l.storeId] || "", hrs, hrs >= 24 ? "مستحق المتابعة الآن" : "بانتظار إكمال 24س"];
      }),
      { statusCol: 6, statusType: "leads" }
    );

    writeStyledSheet(ss, "المالية",
      ["التاريخ","المصدر / المتجر","التصنيف","المبلغ الأصلي","العملة","المعادل بالدولار ($)","ملاحظة"],
      (state.finances || []).filter(i => !i.deleted).map(i => {
        const rate = Number(state.exchangeRate) || 1500;
        const usd = i.currency === "IQD" ? +(Number(i.amount) / rate).toFixed(2) : Number(i.amount);
        return [i.date, i.source, i.category || "", Number(i.amount || 0), i.currency || "USD", usd, i.note || ""];
      }),
      { numberCols: [4], usdCols: [6] }
    );

    // 3. بناء ورقة الملخص التنفيذي بالمعادلات الحية في المقدمة
    buildExecutiveDashboard(ss, state);

    // حذف الورقة الافتراضية الفارغة Sheet1 / الورقة1 إن وُجدت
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
  fullRange.setValues(all);
  fullRange.setVerticalAlignment("middle").setFontFamily("Cairo, Arial, sans-serif").setFontSize(10);

  // تنسيق صف العناوين
  const headerRange = sh.getRange(1, 1, 1, numCols);
  headerRange.setFontWeight("bold").setBackground("#0f172a").setFontColor("#f0f9ff").setHorizontalAlignment("center");
  sh.setRowHeight(1, 32);
  sh.setFrozenRows(1);

  if (numRows > 1) {
    // تلوين متناوب للصفوف وحدود ناعمة
    sh.getRange(2, 1, numRows - 1, numCols)
      .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

    (opts.numberCols || []).forEach(c => {
      sh.getRange(2, c, numRows - 1, 1).setNumberFormat("#,##0");
    });
    (opts.usdCols || []).forEach(c => {
      sh.getRange(2, c, numRows - 1, 1).setNumberFormat("$#,##0.00");
    });

    // قواعد التلوين الشرطي للحالات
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

  // العنوان الرئيسي
  sh.getRange("A1:F1").merge()
    .setValue("💎 الملخص التنفيذي للعمليات والمبيعات — تحديث تلقائي v3.0")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold").setFontSize(13)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1, 38);

  // القسم الأيمن: مؤشرات الطلبات (A3:B11)
  sh.getRange("A3:B3").merge().setValue("📦 مؤشرات أداء الطلبات (معادلات حية)")
    .setBackground("#0f172a").setFontColor("#38bdf8").setFontWeight("bold");
  const orderKpis = [
    ["إجمالي الطلبات المسجلة", "=COUNTA('الطلبات'!C2:C2000)"],
    ["بانتظار التأكيد", "=COUNTIF('الطلبات'!L2:L2000,"بانتظار التأكيد")"],
    ["تم التثبيت + قيد التوصيل", "=COUNTIF('الطلبات'!L2:L2000,"تم التثبيت")+COUNTIF('الطلبات'!L2:L2000,"قيد التوصيل")"],
    ["الطلبات الواصلة (تم التوصيل)", "=COUNTIF('الطلبات'!L2:L2000,"تم التوصيل")"],
    ["الطلبات الراجعة", "=COUNTIF('الطلبات'!L2:L2000,"راجع")"],
    ["نسبة الراجع %", "=IFERROR(B8/B4,0)"],
    ["إجمالي قيمة المبيعات", "=SUM('الطلبات'!K2:K2000)"],
    ["صافي المبيعات الواصلة", "=SUMIF('الطلبات'!L2:L2000,"تم التوصيل",'الطلبات'!K2:K2000)"]
  ];
  sh.getRange(4, 1, orderKpis.length, 2).setValues(orderKpis)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("A4:A11").setBackground("#f8fafc").setFontWeight("bold");
  sh.getRange("B4:B8").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("B9").setNumberFormat("0.0%").setHorizontalAlignment("center").setFontColor("#e11d48").setFontWeight("bold");
  sh.getRange("B10:B11").setNumberFormat("#,##0").setHorizontalAlignment("center").setFontWeight("bold");
  sh.getRange("B11").setBackground("#dcfce7").setFontColor("#166534");

  // القسم الأيسر: المحفظة المالية وهدف اللابتوب (D3:E11)
  const goalUsd = Number(state.laptopGoalUsd) || 400;
  sh.getRange("D3:E3").merge().setValue("💻 المحفظة المالية وهدف اللابتوب ($)")
    .setBackground("#0f172a").setFontColor("#34d399").setFontWeight("bold");
  const finKpis = [
    ["إجمالي الدخل الموحد ($)", "=SUM('المالية'!F2:F2000)"],
    ["ادخار اللابتوب (60%)", "=E4*0.6"],
    ["مصاريف شخصية (30%)", "=E4*0.3"],
    ["صندوق الطوارئ (10%)", "=E4*0.1"],
    ["هدف اللابتوب المستهدف ($)", goalUsd],
    ["نسبة إنجاز اللابتوب %", "=IFERROR(E5/E8,0)"],
    ["المتبقي للوصول للهدف ($)", "=MAX(0,E8-E5)"],
    ["مترددون بانتظار المتابعة (24س)", "=COUNTIF('المترددين_24س'!F2:F2000,"مستحق المتابعة الآن")"]
  ];
  sh.getRange(4, 4, finKpis.length, 2).setValues(finKpis)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("D4:D11").setBackground("#f8fafc").setFontWeight("bold");
  sh.getRange("E4:E8").setNumberFormat("$#,##0.00").setHorizontalAlignment("center");
  sh.getRange("E9").setNumberFormat("0.0%").setHorizontalAlignment("center").setBackground("#dcfce7").setFontColor("#166534").setFontWeight("bold");
  sh.getRange("E10").setNumberFormat("$#,##0.00").setHorizontalAlignment("center");
  sh.getRange("E11").setNumberFormat("#,##0").setHorizontalAlignment("center").setFontColor("#ea580c").setFontWeight("bold");

  // القسم السفلي: تحليل الأداء حسب المحافظات الـ 18 (A13:F32)
  sh.getRange("A13:F13").merge().setValue("🗺️ تحليل الطلبات والراجع حسب المحافظة (18 محافظة)")
    .setBackground("#1e3a8a").setFontColor("#ffffff").setFontWeight("bold");
  const govHeaders = [["المحافظة", "عدد الطلبات", "تم التوصيل", "الراجع", "نسبة الراجع %", "إجمالي المبيعات"]];
  sh.getRange("A14:F14").setValues(govHeaders).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center");

  const govRows = IRAQ_GOV_LIST.map((gov, idx) => {
    const r = 15 + idx;
    return [
      gov,
      \`=COUNTIF('الطلبات'!F2:F2000,A\${r})\`,
      \`=COUNTIFS('الطلبات'!F2:F2000,A\${r},'الطلبات'!L2:L2000,"تم التوصيل")\`,
      \`=COUNTIFS('الطلبات'!F2:F2000,A\${r},'الطلبات'!L2:L2000,"راجع")\`,
      \`=IFERROR(D\${r}/B\${r},0)\`,
      \`=SUMIF('الطلبات'!F2:F2000,A\${r},'الطلبات'!K2:K2000)\`
    ];
  });
  sh.getRange(15, 1, govRows.length, 6).setValues(govRows)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange("A15:A32").setFontWeight("bold").setBackground("#f8fafc");
  sh.getRange("B15:D32").setNumberFormat("#,##0").setHorizontalAlignment("center");
  sh.getRange("E15:E32").setNumberFormat("0.0%").setHorizontalAlignment("center");
  sh.getRange("F15:F32").setNumberFormat("#,##0").setHorizontalAlignment("center");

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

function copyText(text, successMsg = 'تم النسخ بنجاح!') {
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    playSound('click'); triggerHaptic(12);
    showToast(successMsg);
  } catch { showToast('تعذر النسخ التلقائي'); }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

let undoRestoreFn = null, undoTimer = null;
function softDeleteRecord(collectionKey, id, label, afterRenderFn) {
  const item = (state[collectionKey] || []).find(x => x.id === id);
  if (!item) return;
  item.deleted = true; item.updatedAt = Date.now();
  triggerHaptic([20, 30, 20]);
  saveState(); if (afterRenderFn) afterRenderFn();

  clearTimeout(undoTimer);
  undoRestoreFn = () => {
    item.deleted = false; item.updatedAt = Date.now();
    saveState(); if (afterRenderFn) afterRenderFn(); renderNav();
  };
  document.getElementById('undoToastMsg').textContent = label;
  const box = document.getElementById('undoToast'), bar = document.getElementById('undoBar');
  box.classList.remove('hidden');
  bar.style.animation = 'none'; void bar.offsetWidth;
  bar.style.animation = 'undoShrink 5s linear forwards';
  undoTimer = setTimeout(() => { box.classList.add('hidden'); undoRestoreFn = null; }, 5000);
}

function performUndo() {
  if (typeof undoRestoreFn === 'function') {
    clearTimeout(undoTimer);
    const fn = undoRestoreFn; undoRestoreFn = null;
    document.getElementById('undoToast').classList.add('hidden');
    fn(); playSound('chime'); showToast('↩ تم التراجع واستعادة السجل!');
  }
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
          title: 'ربط لوحة التحكم بـ Google Sheets v3.0 وتفعيل ورقة الملخص التنفيذي',
          guide: {
            deliverable: 'ملف Google Sheets حي يضم 5 أوراق عمل منسقة بالألوان والمعادلات التلقائية.',
            device: 'التابلت (Chrome بوضع سطح المكتب)',
            steps: [
              'انتقل في لوحتك إلى تبويب "المحفظة والتحليلات والمزامنة" ← اضغط زر "📜 كود Google Apps Script v3.0" وانسخ الكود.',
              'افتح Google Sheets في المتصفح (بوضع سطح المكتب) وأنشئ جدولاً جديداً باسم "نظام إدارة المبيعات".',
              'من الشريط العلوي اختر Extensions ← Apps Script ← امسح الكود القديم والصق الكود الجديد ← اكتب مفتاحاً سرياً قوياً في SECRET_KEY ثم احفظ (Ctrl+S).',
              'اضغط Deploy ← New deployment ← اختر Web app ← اجعل Execute as: Me و Who has access: Anyone ← اضغط Deploy وامنح الصلاحيات.',
              'انسخ رابط Web App والصقه مع المفتاح السري في لوحتك واضغط "🔄 مزامنة ذكية ثنائية".'
            ],
            templates: [
              { label: 'معادلات جوجل شيت المدمجة تلقائياً', content: 'إجمالي الطلبات: =COUNTA(\'الطلبات\'!C2:C2000)\nصافي المبيعات الواصلة: =SUMIF(\'الطلبات\'!L2:L2000,"تم التوصيل",\'الطلبات\'!K2:K2000)\nنسبة الراجع: =IFERROR(COUNTIF(\'الطلبات\'!L2:L2000,"راجع")/COUNTA(\'الطلبات\'!C2:C2000),0)' }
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
    version: '3.0',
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
      { id: 'st_demo', name: 'متجر التجربة الرئيسي', localGov: 'البصرة', localFee: 5000, outsideFee: 8000, updatedAt: now, deleted: false }
    ],
    days: getDefaultDays(),
    prospects: [],
    followUps: [],
    replies: getDefaultObjections(),
    orders: [],
    finances: []
  };
}

/* =========================================================
   8. AUTOMATIC SCHEMA MIGRATION (v2.0..v2.5.1 -> v3.0)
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
      ? parsed.stores.map(s => ({ id: s.id || 'st_' + Math.random().toString(36).slice(2, 7), name: s.name || 'متجر', localGov: s.localGov || 'البصرة', localFee: Number(s.localFee || 0), outsideFee: Number(s.outsideFee || 0), updatedAt: s.updatedAt || now, deleted: !!s.deleted }))
      : defaults.stores;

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
      ? parsed.orders.map(o => ({ ...o, altPhone: o.altPhone || '', notes: o.notes || '', status: mapLegacyOrderStatus(o.status), createdAt: o.createdAt || (o.date ? new Date(o.date).getTime() : now), updatedAt: o.updatedAt || now, deleted: !!o.deleted }))
      : [];

    const rawFin = Array.isArray(parsed.finances) ? parsed.finances : (Array.isArray(parsed.incomes) ? parsed.incomes : []);
    const finances = rawFin.map(i => ({ id: i.id || 'inc_' + Math.random().toString(36).slice(2, 7), amount: Number(i.amount ?? i.amountUsd ?? 0), currency: i.currency || 'USD', category: i.category || 'راتب ثابت', source: i.source || 'عام', date: i.date || new Date().toISOString().split('T')[0], note: i.note || '', updatedAt: i.updatedAt || now, deleted: !!i.deleted }));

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

    const merged = {
      ...defaults, ...parsed, version: '3.0', theme,
      soundEnabled: parsed.soundEnabled !== false,
      hapticsEnabled: parsed.hapticsEnabled !== false,
      exchangeRate: Number(parsed.exchangeRate) || 1500,
      laptopGoalUsd: Number(parsed.laptopGoalUsd) || 400,
      sheetConfig: { ...defaults.sheetConfig, ...(parsed.sheetConfig || {}) },
      compass: { work: Number(parsed.compass?.work || 0), tech: Number(parsed.compass?.tech || 0) },
      stores, days, orders, finances, prospects, followUps, replies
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
  const remote = migrateState(remoteRaw);
  let added = 0, updated = 0;
  ['stores', 'orders', 'prospects', 'followUps', 'replies', 'finances'].forEach(key => {
    const res = mergeById(state[key], remote[key]);
    state[key] = res.list; added += res.added; updated += res.updated;
  });
  const remoteDone = new Set();
  (remote.days || []).forEach(d => (d.tasks || []).forEach(t => { if (t.done) remoteDone.add(t.id); }));
  state.days.forEach(d => d.tasks.forEach(t => { if (remoteDone.has(t.id)) t.done = true; }));

  // Sync scalar settings if remote is non-default or present
  if (remote.exchangeRate && remote.exchangeRate !== 1500) state.exchangeRate = remote.exchangeRate;
  if (remote.laptopGoalUsd && remote.laptopGoalUsd !== 400) state.laptopGoalUsd = remote.laptopGoalUsd;
  if (remote.compass && (remote.compass.work > 0 || remote.compass.tech > 0)) state.compass = remote.compass;

  state.orders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  state.finances.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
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
   10. CLOUD SYNC (Google Sheets Web App v3.0)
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
      o.status = (o.status === 'بانتظار التأكيد') ? 'تم التثبيت' : 'تم التوصيل';
      o.updatedAt = Date.now();
      playSound('chime'); triggerHaptic(25); launchConfetti();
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
}

function applyAutoDeliveryFee() {
  const st = getStoreById(document.getElementById('ordStore').value);
  const gov = document.getElementById('ordGov').value;
  if (st) document.getElementById('ordDelivery').value = (gov === st.localGov) ? Number(st.localFee || 0) : Number(st.outsideFee || 0);
  calcOrderTotal();
}

function calcOrderTotal() {
  document.getElementById('ordTotal').value = (parseFloat(document.getElementById('ordPrice').value) || 0) + (parseFloat(document.getElementById('ordDelivery').value) || 0);
}

function checkFraudAndDuplicate() {
  const wrap = document.getElementById('fraudAlertsWrap');
  const p1 = sanitizePhone(document.getElementById('ordPhone').value);
  const p2 = sanitizePhone(document.getElementById('ordAltPhone').value);
  const editId = document.getElementById('editOrdId').value;
  const phones = [p1, p2].filter(Boolean);
  if (!phones.length) { wrap.classList.add('hidden'); return; }

  const now = Date.now();
  let dupCount = 0, retCount = 0;
  activeItems(state.orders).forEach(o => {
    if (editId && o.id === editId) return;
    const op1 = sanitizePhone(o.phone), op2 = sanitizePhone(o.altPhone);
    if (!phones.some(ph => ph && (ph === op1 || ph === op2))) return;
    if (o.status === 'راجع') retCount++;
    const ordTime = o.createdAt || (o.date ? new Date(o.date).getTime() : 0);
    if ((now - ordTime) <= 48 * 3600000) dupCount++;
  });

  const alerts = [];
  if (retCount > 0) alerts.push(`<div class="alert-box alert-danger"><span>🚨</span><span>تحذير راجع سابق: هذا الرقم لديه <strong>${retCount}</strong> طلب بحالة "راجع" سابقاً! اطلب تأكيداً إضافياً.</span></div>`);
  if (dupCount > 0) alerts.push(`<div class="alert-box alert-warning"><span>⚠️</span><span>تنبيه طلب مكرر: يوجد <strong>${dupCount}</strong> طلب مسجل لنفس الرقم خلال آخر 48 ساعة.</span></div>`);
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
        const idx = rest.indexOf(matchedAlias);
        const before = rest.slice(0, idx).trim();
        const fromGov = rest.slice(idx).trim();
        if (before && !customer) customer = before;
        address = fromGov;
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

  applyAutoDeliveryFee(); checkFraudAndDuplicate();
  playSound('chime'); triggerHaptic(18);
  document.getElementById('parserFeedback').textContent = [
    customer ? 'الاسم ✓' : '',
    uniquePhones[0] ? 'الأساسي ✓' : '',
    uniquePhones[1] ? 'البديل ✓' : '',
    detectedGov ? `المحافظة (${detectedGov}) ✓` : ''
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
    (!q || o.customer.toLowerCase().includes(q) || (o.phone || '').includes(q) || (o.altPhone || '').includes(q) || o.item.toLowerCase().includes(q) || o.gov.includes(q))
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
          <div><strong style="font-size:13.5px">${escapeHTML(o.customer)}</strong><span style="font-size:11.5px; color:var(--text-3)"> • ${escapeHTML(o.phone)}${o.altPhone ? ' / ' + escapeHTML(o.altPhone) : ''} • ${escapeHTML(o.date)}</span></div>
          <div class="flex-row">
            <span class="pill ${vis.pill}">${escapeHTML(o.status)}</span>
            <strong style="color:var(--cyan); font-size:14.5px">${Number(o.total).toLocaleString()}</strong>
          </div>
        </div>
        <div style="font-size:12px; color:var(--text-2)"><strong>${escapeHTML(o.item)}</strong> | ${escapeHTML(getStoreName(o.storeId))} | ${escapeHTML(o.gov)} - ${escapeHTML(o.area)} ${o.notes ? '• ' + escapeHTML(o.notes) : ''}</div>
        <div class="flex-between">
          <select data-action="change-ord-status" data-id="${escapeHTML(o.id)}" style="width:auto; padding:5px 10px; font-size:12px; font-weight:700">
            ${ORDER_STATUSES.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <div class="flex-row">
            ${wa ? `<a href="${escapeHTML(wa)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-success">واتساب 📲</a>` : ''}
            <button type="button" class="btn btn-sm btn-soft" data-action="edit-ord" data-id="${escapeHTML(o.id)}">تعديل</button>
            <button type="button" class="btn btn-sm btn-danger-soft" data-action="del-ord" data-id="${escapeHTML(o.id)}">حذف</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="card-soft" style="text-align:center;color:var(--text-3)">لا توجد طلبات مطابقة.</div>`;
}

function exportOrdersCSV() {
  const list = getScopedOrders();
  if (!list.length) { showToast('لا توجد طلبات لتصديرها'); return; }
  const headers = ['التاريخ','المتجر','الزبون','الهاتف الأساسي','الرقم البديل','المحافظة','العنوان','المنتج','السعر','التوصيل','الإجمالي','الحالة','ملاحظات'];
  const safeCell = v => `"${sanitizeFormulaValue(v).replace(/\r?\n/g, ' ').replace(/"/g, '""')}"`;
  const rows = [headers.map(safeCell).join(','), ...list.map(o => [o.date, getStoreName(o.storeId), o.customer, o.phone, o.altPhone||'', o.gov, o.area, o.item, o.price, o.delivery, o.total, o.status, o.notes||''].map(safeCell).join(','))];
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `orders_v3_0_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  showToast('تم تصدير ملف CSV الآمن!');
}

/* =========================================================
   15. RENDER FUNCTIONS: HESITANT QUEUE, OBJECTIONS & B2B CRM
   ========================================================= */
function convertLeadToOrder(id) {
  const l = activeItems(state.followUps).find(x => x.id === id);
  if (!l) return;
  l.deleted = true; l.updatedAt = Date.now();
  document.getElementById('ordCustomer').value = l.name;
  document.getElementById('ordPhone').value = l.phone || '';
  document.getElementById('ordItem').value = l.product;
  if (getStoreById(l.storeId)) document.getElementById('ordStore').value = l.storeId;
  applyAutoDeliveryFee(); checkFraudAndDuplicate();
  playSound('chime'); triggerHaptic(25); launchConfetti();
  saveState(); renderFollowupQueue(); switchTab('orders');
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
}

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
  if (cfg.sheetLink) { openBtn.href = cfg.sheetLink; openBtn.classList.remove('hidden'); }
  else openBtn.classList.add('hidden');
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
      <div><strong style="font-size:13.5px">${escapeHTML(s.name)}</strong><div style="font-size:11.5px; color:var(--text-3)">داخل ${escapeHTML(s.localGov)}: ${Number(s.localFee).toLocaleString()} • باقي المحافظات: ${Number(s.outsideFee).toLocaleString()}</div></div>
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
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `sales_dashboard_v3_0_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  playSound('click'); showToast('تم تصدير النسخة الاحتياطية JSON الآمنة!');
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
    case 'copy-gas-code': copyText(GAS_CODE_SCRIPT, 'تم نسخ كود Google Apps Script v3.0!'); break;

    case 'toggle-pwd': {
      const inp = document.getElementById(btn.dataset.target);
      if (inp) { inp.type = inp.type === 'password' ? 'text' : 'password'; btn.textContent = inp.type === 'password' ? '👁️' : '🙈'; }
      break;
    }
    case 'toggle-fab': document.getElementById('fabMenu').classList.toggle('hidden'); playSound('click'); break;
    case 'fab-quick-order': switchTab('orders'); document.getElementById('parserInput').focus(); break;
    case 'fab-quick-lead': switchTab('leads'); document.getElementById('leadName').focus(); break;

    // Roadmap & Compass
    case 'adj-hours': state.compass[btn.dataset.type] = Math.max(0, Number((state.compass[btn.dataset.type] + parseFloat(btn.dataset.delta)).toFixed(1))); playSound('click'); triggerHaptic(10); saveState(); renderCompass(); break;
    case 'reset-compass': state.compass = { work: 0, tech: 0 }; saveState(); renderCompass(); showToast('تم تصفير الأسبوع'); break;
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

    // Orders
    case 'try-parser-example': document.getElementById('parserInput').value = 'حسين كريم ٠٧٧١٢٣٤٥٦٧٨ / 07809998877 الناصرية الشطرة قرب السوق ساعة ذكية Ultra 2'; parseSmartOrder(); break;
    case 'parse-order': parseSmartOrder(); break;
    case 'filter-ord': activeOrdFilter = btn.dataset.status; ordersPageLimit = 30; renderOrders(); break;
    case 'load-more-orders': ordersPageLimit += 30; renderOrders(); break;
    case 'edit-ord': {
      const o = activeItems(state.orders).find(x => x.id === id);
      if (o) {
        document.getElementById('editOrdId').value = o.id; document.getElementById('orderFormTitle').textContent = '✏️ تعديل الطلب';
        document.getElementById('ordDate').value = o.date; document.getElementById('ordStore').value = o.storeId;
        document.getElementById('ordCustomer').value = o.customer; document.getElementById('ordPhone').value = o.phone;
        document.getElementById('ordAltPhone').value = o.altPhone || ''; document.getElementById('ordGov').value = o.gov;
        document.getElementById('ordArea').value = o.area; document.getElementById('ordItem').value = o.item;
        document.getElementById('ordPrice').value = o.price; document.getElementById('ordDelivery').value = o.delivery;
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
    case 'cancel-inc-edit': document.getElementById('incomeForm').reset(); document.getElementById('editIncId').value = ''; document.getElementById('incDate').value = new Date().toISOString().split('T')[0]; document.getElementById('saveIncBtn').textContent = '+ تسجيل دخل'; document.getElementById('cancelIncBtn').classList.add('hidden'); break;
    case 'del-income': softDeleteRecord('finances', id, 'تم حذف قيد الدخل', renderWallet); break;
    case 'open-stores-manager': renderStoresModalList(); openModal('storesModal'); break;
    case 'edit-store': {
      const s = getStoreById(id);
      if (s) {
        document.getElementById('editStoreId').value = s.id; document.getElementById('stName').value = s.name;
        document.getElementById('stLocalGov').value = s.localGov; document.getElementById('stLocalFee').value = s.localFee;
        document.getElementById('stOutsideFee').value = s.outsideFee; document.getElementById('saveStoreBtn').textContent = 'تحديث المتجر';
        document.getElementById('cancelStoreEditBtn').classList.remove('hidden');
      }
      break;
    }
    case 'cancel-store-edit': document.getElementById('storeForm').reset(); document.getElementById('editStoreId').value = ''; document.getElementById('saveStoreBtn').textContent = '+ حفظ المتجر'; document.getElementById('cancelStoreEditBtn').classList.add('hidden'); break;
    case 'del-store': {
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
  document.getElementById('orderFormTitle').textContent = '📦 تسجيل طلب جديد';
  document.getElementById('saveOrdBtn').textContent = '+ حفظ الطلب';
  document.getElementById('cancelOrdEditBtn').classList.add('hidden');
  document.getElementById('ordDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('fraudAlertsWrap').classList.add('hidden');
  renderStoreSelects(); applyAutoDeliveryFee();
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
      if (o.status === 'تم التوصيل') { playSound('chime'); launchConfetti(); }
      saveState(); renderOrders(); renderWallet();
    }
  }
});

document.getElementById('globalStoreSelect').addEventListener('change', e => { state.activeStoreId = e.target.value; saveState(false); renderAll(); });
document.getElementById('planSearch').addEventListener('input', renderRoadmap);
document.getElementById('ordSearch').addEventListener('input', () => { ordersPageLimit = 30; renderOrders(); });
document.getElementById('ordMonthFilter').addEventListener('change', e => { activeOrdMonth = e.target.value; ordersPageLimit = 30; renderOrders(); });
document.getElementById('profileNameInput').addEventListener('input', e => { state.userName = e.target.value.trim() || 'أحمد'; saveState(false); });
document.getElementById('ordStore').addEventListener('change', applyAutoDeliveryFee);
document.getElementById('ordGov').addEventListener('change', applyAutoDeliveryFee);
document.getElementById('ordPrice').addEventListener('input', calcOrderTotal);
document.getElementById('ordDelivery').addEventListener('input', calcOrderTotal);
document.getElementById('ordPhone').addEventListener('input', checkFraudAndDuplicate);
document.getElementById('ordAltPhone').addEventListener('input', checkFraudAndDuplicate);
document.getElementById('exchangeRateInput').addEventListener('change', e => { state.exchangeRate = parseInt(e.target.value, 10) || 1500; saveState(); renderWallet(); });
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

document.getElementById('confirmOkBtn').addEventListener('click', () => { closeModal('confirmModal'); if (confirmCallback) confirmCallback(); confirmCallback = null; });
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
  const price = parseFloat(document.getElementById('ordPrice').value) || 0;
  const delivery = parseFloat(document.getElementById('ordDelivery').value) || 0;
  const existing = editId ? state.orders.find(x => x.id === editId) : null;
  const status = document.getElementById('ordStatus').value;
  const obj = {
    id: editId || 'o_' + Date.now(), date: document.getElementById('ordDate').value,
    storeId: document.getElementById('ordStore').value, customer: document.getElementById('ordCustomer').value.trim(),
    phone: document.getElementById('ordPhone').value.trim(), altPhone: document.getElementById('ordAltPhone').value.trim(),
    gov: document.getElementById('ordGov').value, area: document.getElementById('ordArea').value.trim(),
    item: document.getElementById('ordItem').value.trim(), price, delivery, total: price + delivery,
    status, notes: document.getElementById('ordNotes').value.trim(),
    createdAt: existing ? existing.createdAt : Date.now(), updatedAt: Date.now(), deleted: false
  };
  if (editId) { const idx = state.orders.findIndex(x => x.id === editId); if (idx !== -1) state.orders[idx] = obj; }
  else state.orders.unshift(obj);

  document.getElementById('parserInput').value = ''; document.getElementById('parserFeedback').textContent = '';
  resetOrderForm(); saveState(); renderOrders(); renderWallet(); renderBackupBanner();
  playSound('chime'); triggerHaptic(22);
  if (!editId || status === 'تم التثبيت' || status === 'تم التوصيل') launchConfetti();
  showToast(editId ? 'تم تحديث الطلب بنجاح!' : '🎉 تم تسجيل الطلب بنجاح!');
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
  const obj = { id: editId || 'inc_' + Date.now(), amount: parseFloat(document.getElementById('incAmount').value) || 0, currency: document.getElementById('incCurrency').value, category: document.getElementById('incCategory').value, source: document.getElementById('incSource').value.trim(), date: document.getElementById('incDate').value, note: document.getElementById('incNote').value.trim(), updatedAt: Date.now(), deleted: false };
  if (editId) { const idx = state.finances.findIndex(x => x.id === editId); if (idx !== -1) state.finances[idx] = obj; }
  else state.finances.unshift(obj);
  e.target.reset(); document.getElementById('editIncId').value = ''; document.getElementById('incDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('saveIncBtn').textContent = '+ تسجيل دخل'; document.getElementById('cancelIncBtn').classList.add('hidden');
  saveState(); renderWallet(); playSound('coin'); triggerHaptic(25); launchConfetti();
  showToast('💰 تم تسجيل الدخل وتحديث هدف اللابتوب!');
});

document.getElementById('storeForm').addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editStoreId').value;
  const obj = { id: editId || 'st_' + Date.now(), name: document.getElementById('stName').value.trim(), localGov: document.getElementById('stLocalGov').value, localFee: parseFloat(document.getElementById('stLocalFee').value) || 0, outsideFee: parseFloat(document.getElementById('stOutsideFee').value) || 0, updatedAt: Date.now(), deleted: false };
  if (editId) { const idx = state.stores.findIndex(x => x.id === editId); if (idx !== -1) state.stores[idx] = obj; }
  else state.stores.push(obj);
  e.target.reset(); document.getElementById('editStoreId').value = ''; document.getElementById('saveStoreBtn').textContent = '+ حفظ المتجر'; document.getElementById('cancelStoreEditBtn').classList.add('hidden');
  saveState(); renderAll(); renderStoresModalList(); showToast('تم حفظ المتجر');
});

document.getElementById('goalForm').addEventListener('submit', e => { e.preventDefault(); state.laptopGoalUsd = parseFloat(document.getElementById('goalInput').value) || 400; saveState(); closeModal('goalModal'); renderWallet(); showToast('تم تحديث هدف اللابتوب'); });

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
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('ordDate').value = today;
  document.getElementById('incDate').value = today;
  renderAll();
  switchTab(activeTab);
};
