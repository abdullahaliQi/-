# اختبارات المشروع

تُشغّل الاختبارات باستخدام Node.js من جذر المشروع:

```bash
node scripts/generate-gas-template.js --check
node tests/test_gas_template_parity.js
node tests/test_phase3_baseline.js
node tests/test_phase4_integration.js
node tests/test_personal_cloud_queue.js
node tests/test_state_replies_migration.js
```

لتحديث قالب Apps Script بعد تعديل الخادم المعتمد، شغّل:

```bash
node scripts/generate-gas-template.js
```

مصدر الحقيقة هو `gas/Code.gs`. يقوم المولّد بتضمينه داخل `js/data/gas-template.js` بعد استبدال `SECRET_KEY` بقيمة الإعداد الافتراضية فقط، حتى لا يُنسخ مفتاح النشر إلى كود المتصفح.

تستخدم اختبارات المرحلة الثالثة والرابعة محاكاة لخدمات Google Apps Script وGoogle Sheets؛ وهي لا تستبدل اختبار النشر الفعلي في حساب Google أو قياس أداء تجزئة كلمات المرور على Apps Script.

اختبارات الحزمة B تغطي تسلسل حفظ أقسام البيانات الشخصية، والتحقق من طلب POST ذي الاستجابة المفقودة، وإعادة المحاولة الآمنة، والتعارض بين الأجهزة، وإعادة التحميل الصريح، والحفاظ على `replies: []` عند الترحيل.
