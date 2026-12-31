/* Personal job pipeline; independent of store/business records. */
(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const stages = { new: 'جديدة', contacted: 'تم التواصل', waiting: 'بانتظار الرد', negotiating: 'تفاوض', offer: 'عرض مستلم', accepted: 'تم الاتفاق', closed: 'مغلقة' };
    const pay = { unknown: 'غير محدد', salary: 'راتب ثابت', commission: 'عمولة', both: 'راتب وعمولة' };
    const uid = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
    const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s + 'T12:00:00')) && getLocalDateStr(new Date(s + 'T12:00:00')) === s;
    const clean = r => ({ id: str(r.id, 150) || uid(), name: str(r.name, 160), platform: str(r.platform, 80), link: str(r.link, 1000), contact: str(r.contact, 300), category: str(r.category, 160), stage: Object.hasOwn(stages, r.stage) ? r.stage : 'new', pay: Object.hasOwn(pay, r.pay) ? r.pay : 'unknown', terms: str(r.terms, 2000), hours: str(r.hours, 300), responsibility: str(r.responsibility, 1500), next: str(r.next, 500), due: validDate(r.due) ? r.due : '', notes: str(r.notes, 3000), updated: str(r.updated, 40), history: Array.isArray(r.history) ? r.history.filter(x => x && typeof x === 'object').slice(-200).map(x => ({ at: str(x.at, 40), action: str(x.action, 500) })) : [] });
    let rows = [], edit = null, busy = false;
    const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined)
        e.textContent = txt; if (cls)
        e.className = cls; return e; };
    const button = (txt, fn) => { const b = el('button', txt, 'btn btn-soft'); b.type = 'button'; b.addEventListener('click', fn); return b; };
    const active = r => !['accepted', 'closed'].includes(r.stage);
    const due = r => active(r) && r.due && r.due <= getLocalDateStr();
    const norm = s => normalizeSearchText(s || '');
    const fields = ['name', 'platform', 'link', 'contact', 'category', 'stage', 'pay', 'terms', 'hours', 'responsibility', 'next', 'due', 'notes'];
    const status = s => { $('jobStatus').textContent = s; };
    // Only web addresses become links; a bare domain gets https.
    function webUrl(value) {
        const text = String(value || '').trim();
        if (!text || /\s/.test(text))
            return '';
        if (/^https?:\/\//i.test(text))
            return text;
        return /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(text) ? 'https://' + text : '';
    }
    function render() {
        const q = norm($('jobSearch').value.trim()), f = $('jobFilter').value;
        $('jobMetrics').replaceChildren(...[['نشطة', rows.filter(active).length], ['بانتظار الرد', rows.filter(r => r.stage === 'waiting').length], ['قيد التفاوض', rows.filter(r => r.stage === 'negotiating').length], ['متابعة مستحقة', rows.filter(due).length]].map(([label, n]) => { const c = el('div', undefined, 'card work-metric'); c.append(el('span', label), el('strong', String(n))); return c; }));
        const list = rows.filter(r => (f === 'all' || (f === 'active' ? active(r) : f === 'due' ? due(r) : r.stage === f)) && (!q || norm([r.name, r.platform, r.category, r.contact, r.notes, r.next].join(' ')).includes(q))).sort((a, b) => Number(active(b)) - Number(active(a)) || (a.due || '9999').localeCompare(b.due || '9999') || b.updated.localeCompare(a.updated));
        const host = $('jobList');
        host.replaceChildren();
        if (!list.length) {
            host.append(el('p', 'لا توجد فرص مطابقة. أضف فرصة جديدة أو غيّر الفلتر.'));
            return;
        }
        for (const r of list) {
            const c = el('article', undefined, 'work-task');
            c.dataset.stage = r.stage;
            const h = el('div', undefined, 'work-toolbar');
            h.append(el('strong', r.name), el('span', stages[r.stage], 'work-tag'));
            c.append(h, el('p', [r.platform, r.category, pay[r.pay], r.due ? 'متابعة: ' + r.due : '', due(r) ? 'مستحقة' : ''].filter(Boolean).join(' · '), 'work-meta'));
            if (r.next)
                c.append(el('p', 'الخطوة التالية: ' + r.next, 'work-note'));
            if (r.terms)
                c.append(el('p', 'العرض: ' + r.terms, 'work-note'));
            if (r.notes)
                c.append(el('p', r.notes, 'work-note'));
            if (r.contact)
                c.append(el('p', 'التواصل: ' + r.contact, 'work-note'));
            const links = el('div', undefined, 'work-actions');
            const addLink = (label, href) => { const x = el('a', label, 'btn btn-soft'); x.href = href; x.target = '_blank'; x.rel = 'noopener noreferrer'; links.append(x); };
            const url = webUrl(r.link), phone = toWesternDigits(r.contact).match(/\+?\d[\d\s-]{8,}\d/)?.[0];
            if (url)
                addLink('فتح الصفحة ↗', url);
            if (phone)
                addLink('واتساب 📲', buildWhatsAppUrl(phone));
            if (links.childElementCount)
                c.append(links);
            const a = el('div', undefined, 'work-actions');
            a.append(button('تعديل / تفاوض', () => open(r)), button('سجل التواصل', () => history(r)));
            if (active(r))
                a.append(button('تسجيل متابعة', () => { open(r); $('jobLog').focus(); }));
            a.append(button('حذف', async () => { if (confirm('حذف هذه الفرصة وسجلها نهائياً؟'))
                await save(rows.filter(x => x.id !== r.id)); }));
            a.lastElementChild.classList.add('hub-delete');
            c.append(a);
            host.append(c);
        }
    }
    async function save(next) { if (busy)
        return false; busy = true; $('jobSave').disabled = true; try {
        await savePersonalPart('jobs', next);
        rows = next;
        render();
        status('تم الحفظ في الملف الشخصي.');
        return true;
    }
    catch (e) {
        status('لم يتم الحفظ: ' + e.message);
        $('jobDialogStatus').textContent = 'لم يتم الحفظ: ' + e.message;
        return false;
    }
    finally {
        busy = false;
        $('jobSave').disabled = false;
    } }
    function open(r) { $('jobContactDetails').open = Boolean(r && (r.category || r.link || r.contact)); $('jobOfferDetails').open = Boolean(r && (r.pay !== 'unknown' || r.terms || r.hours || r.responsibility)); $('jobNotesDetails').open = Boolean(r && r.notes); $('jobDialogStatus').textContent = ''; edit = r?.id || null; $('jobTitle').textContent = r ? 'تعديل الفرصة والتفاوض' : 'فرصة عمل جديدة'; for (const k of fields)
        $('job_' + k).value = r?.[k] || ({ stage: 'new', pay: 'unknown' }[k] || ''); $('jobLog').value = ''; $('jobDialog').showModal(); $('job_name').focus(); }
    function history(r) { $('jobHistoryTitle').textContent = 'سجل التواصل: ' + r.name; const host = $('jobHistoryList'); host.replaceChildren(); for (const x of [...r.history].reverse())
        host.append(el('p', new Date(x.at).toLocaleString('ar-IQ') + ' · ' + x.action, 'work-task')); if (!r.history.length)
        host.append(el('p', 'لا يوجد سجل بعد.')); $('jobHistoryDialog').showModal(); }
    window.jobsCloud = { refresh: render, snapshot: () => rows, load: data => { rows = Array.isArray(data) ? data.filter(r => r && typeof r.name === 'string' && r.name.trim()).map(clean) : []; render(); } };
    $('jobAdd').addEventListener('click', () => open(null));
    $('jobQuick').addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = $('jobQuickName'), name = input.value.trim();
        if (!name || input.readOnly)
            return;
        input.readOnly = true;
        const now = new Date().toISOString();
        const row = clean({ id: uid(), name, updated: now, history: [{ at: now, action: 'إنشاء · ' + stages.new }] });
        if (await save([...rows, row])) {
            input.value = '';
            showToast('تمت إضافة الفرصة');
        }
        input.readOnly = false;
        input.focus();
    });
    $('jobCancel').addEventListener('click', () => $('jobDialog').close());
    $('jobHistoryClose').addEventListener('click', () => $('jobHistoryDialog').close());
    $('jobForm').addEventListener('submit', async (e) => { e.preventDefault(); const data = {}; for (const k of fields)
        data[k] = $('job_' + k).value.trim(); if (!data.name)
        return; const old = rows.find(r => r.id === edit), now = new Date().toISOString(), log = $('jobLog').value.trim(); const r = clean({ ...old, ...data, id: edit || uid(), updated: now, history: [...(old?.history || []), { at: now, action: (old ? 'تحديث' : 'إنشاء') + ' · ' + stages[data.stage] + (log ? ' · ' + log : '') }] }); if (await save(old ? rows.map(x => x.id === edit ? r : x) : [...rows, r]))
        $('jobDialog').close(); });
    $('jobBackup').addEventListener('click', () => { const blob = new Blob([JSON.stringify({ format: 'job-opportunities-v1', jobs: rows }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob), a = el('a'); a.href = url; a.download = 'job-opportunities-' + getLocalDateStr() + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
    $('jobRestore').addEventListener('click', () => $('jobFile').click());
    $('jobFile').addEventListener('change', async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file)
        return; try {
        if (file.size > 5 * 1024 * 1024)
            throw Error();
        const data = JSON.parse(await file.text());
        if (data.format !== 'job-opportunities-v1' || !Array.isArray(data.jobs) || data.jobs.length > 10000 || data.jobs.some(r => !r || typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !r.name.trim()))
            throw Error();
        const ids = new Set(rows.map(r => r.id)), added = [];
        for (const r of data.jobs) {
            if (!ids.has(r.id)) {
                ids.add(r.id);
                added.push(clean(r));
            }
        }
        if (confirm('إضافة ' + added.length + ' فرصة غير موجودة؟'))
            await save([...rows, ...added]);
    }
    catch (err) {
        status('ملف النسخة غير صالح.');
    } });
    $('jobSearch').addEventListener('input', render);
    $('jobFilter').addEventListener('change', render);
    render();
})();
