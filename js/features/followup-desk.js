/* Personal follow-up and decision log. Separate cloud file, never business exports. */
(() => {
    'use strict';
    const KEY = 'sales_dashboard_followup_desk_v1', FORMAT = 'personal-followup-desk-v1';
    const $ = id => document.getElementById(id);
    const kinds = { follow: 'متابعة', decision: 'قرار' }, statuses = { open: 'مفتوحة', waiting: 'بانتظار القرار', done: 'مغلقة' };
    const uid = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
    const today = () => getLocalDateStr();
    const stamp = () => new Date().toISOString();
    const dateOK = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s + 'T12:00:00')) && getLocalDateStr(new Date(s + 'T12:00:00')) === s;
    const timeOK = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
    const str = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';
    const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    const clean = r => ({ id: str(r.id, 150) || uid(), store: str(r.store, 150) || 'all', kind: own(kinds, r.kind) ? r.kind : 'follow', status: own(statuses, r.status) ? r.status : 'open', refType: ['order', 'lead'].includes(r.refType) ? r.refType : '', refId: str(r.refId, 150), refLabel: str(r.refLabel, 300), subject: str(r.subject, 160), note: str(r.note, 3000), share: str(r.share, 2000), due: dateOK(r.due) ? r.due : '', time: timeOK(r.time) ? r.time : '', created: str(r.created, 40), updated: str(r.updated, 40), history: Array.isArray(r.history) ? r.history.filter(h => h && typeof h === 'object').slice(-500).map(h => ({ at: str(h.at, 40), action: str(h.action, 160), note: str(h.note, 3000) })) : [] });
    let records = [], editing = null, storeAtOpen = 'all', refs = [], healthy = true, previous = null, saveBusy = false;
    const scope = () => state.activeStoreId || 'all';
    const visible = () => records.filter(r => scope() === 'all' || r.store === scope());
    const storeName = id => id === 'all' ? 'عام' : (activeItems(state.stores).find(s => String(s.id) === id)?.name || 'متجر غير متاح');
    const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined)
        n.textContent = txt; if (cls)
        n.className = cls; return n; };
    const btn = (txt, fn, cls = 'btn btn-soft') => { const b = el('button', txt, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };
    const msg = s => { $('fdMessage').textContent = s; };
    try {
        const raw = localStorage.getItem(KEY);
        previous = raw;
        if (raw) {
            const a = JSON.parse(raw);
            if (!Array.isArray(a) || a.some(r => !r || typeof r !== 'object' || typeof r.subject !== 'string' || !r.subject.trim()))
                throw Error();
            records = a.map(clean);
        }
    }
    catch (e) {
        healthy = false;
        msg('تعذر قراءة السجل المحلي. لم يتم استبداله؛ احتفظ ببيانات المتصفح قبل المتابعة.');
    }
    window.followupCloud = { refresh: render, snapshot: () => records, load: data => { records = Array.isArray(data) ? data.filter(r => r && typeof r.subject === 'string' && r.subject.trim()).map(clean) : []; healthy = true; render(); } };
    async function save(next) {
        if (!healthy) {
            msg('تعذر قراءة النسخة القديمة.');
            return false;
        }
        if (saveBusy) {
            msg('هناك عملية حفظ للمتابعات جارية؛ انتظر اكتمالها.');
            return false;
        }
        saveBusy = true;
        msg('جارٍ حفظ سجل المتابعات…');
        try {
            await savePersonalPart('records', next);
            records = next;
            msg('تم الحفظ في الملف الشخصي.');
            return true;
        }
        catch (e) {
            msg('لم يتم الحفظ: ' + e.message);
            return false;
        }
        finally {
            saveBusy = false;
        }
    }
    const isDue = r => r.status !== 'done' && r.due && r.due <= today();
    const late = r => r.status !== 'done' && r.due && r.due < today();
    const norm = s => normalizeSearchText(s || '');
    function event(r, action, note = '') { return { ...r, updated: stamp(), history: [...r.history, { at: stamp(), action, note }].slice(-500) }; }
    async function change(r, patch, action, note = '') { const next = event({ ...r, ...patch }, action, note); if (await save(records.map(x => x.id === r.id ? next : x)))
        render(); }
    function formatStamp(s) { const d = new Date(s); return Number.isNaN(d.getTime()) ? 'تاريخ غير متاح' : d.toLocaleString('ar-IQ'); }
    function history(r) { $('fdHistoryTitle').textContent = 'سجل الإجراءات: ' + r.subject; const host = $('fdHistoryList'); host.replaceChildren(); for (const h of [...r.history].reverse()) {
        const c = el('div', undefined, 'work-task');
        c.append(el('strong', h.action), el('span', formatStamp(h.at), 'work-meta'));
        if (h.note)
            c.append(el('p', h.note, 'work-note'));
        host.append(c);
    } if (!r.history.length)
        host.append(el('p', 'لا توجد إجراءات مسجلة.')); $('fdHistoryDialog').showModal(); }
    function buildRefs(store, existing) {
        refs = [];
        const select = $('fdRef');
        select.replaceChildren(new Option('مرجع عام', ''));
        for (const [type, arr] of [['order', state.orders], ['lead', state.followUps]])
            for (const x of activeItems(arr)) {
                if (store !== 'all' && String(x.storeId) !== store)
                    continue;
                const id = String(x.id ?? '');
                if (!id)
                    continue;
                const label = (type === 'order' ? 'طلب' : 'متردد') + ' · ' + (type === 'order' ? (x.customer || 'بدون اسم') : (x.name || 'بدون اسم')) + ' · ' + (type === 'order' ? (x.item || '') : (x.product || '')) + ' · ' + storeName(String(x.storeId || 'all'));
                const value = JSON.stringify([type, id]);
                refs.push({ type, id, label, value });
                select.add(new Option(label, value));
            }
        if (existing?.refType && existing.refId) {
            const v = JSON.stringify([existing.refType, existing.refId]);
            if (!refs.some(x => x.value === v)) {
                const ref = { type: existing.refType, id: existing.refId, label: existing.refLabel + ' (مرجع غير متاح)', value: v };
                refs.push(ref);
                select.add(new Option(ref.label, v));
            }
            select.value = v;
        }
    }
    function open(r) { editing = r?.id || null; storeAtOpen = r?.store || scope(); $('fdTitle').textContent = r ? 'تعديل المتابعة أو القرار' : 'تسجيل متابعة أو قرار'; $('fdKind').value = r?.kind || 'follow'; $('fdStatus').value = r?.status || 'open'; buildRefs(storeAtOpen, r); $('fdSubject').value = r?.subject || ''; $('fdNote').value = r?.note || ''; $('fdDue').value = r?.due || ''; $('fdTime').value = r?.time || ''; $('fdShare').value = r?.share || ''; $('fdDialog').showModal(); $('fdSubject').focus(); }
    function defer(r) { const d = new Date(); d.setDate(d.getDate() + 1); change(r, { due: getLocalDateStr(d), time: '' }, 'تأجيل إلى الغد'); }
    async function copy(r) { if (!r.share.trim()) {
        msg('لا توجد نتيجة محددة للمشاركة.');
        return;
    } try {
        if (!navigator.clipboard)
            throw Error();
        await navigator.clipboard.writeText(r.share);
        msg('تم نسخ النتيجة المحددة للمشاركة.');
    }
    catch (e) {
        $('fdCopyText').value = r.share;
        $('fdCopyDialog').showModal();
        $('fdCopyText').select();
    } }
    function render() {
        const all = visible(), type = $('fdTypeFilter').value, status = $('fdStatusFilter').value, q = norm($('fdSearch').value.trim());
        const metrics = [['متابعات نشطة', all.filter(r => r.kind === 'follow' && r.status !== 'done').length], ['مستحقة اليوم أو قبل', all.filter(isDue).length], ['متأخرة', all.filter(late).length], ['بانتظار القرار', all.filter(r => r.status === 'waiting').length]];
        $('fdMetrics').replaceChildren(...metrics.map(([label, n]) => { const c = el('div', undefined, 'card work-metric'); c.append(el('span', label), el('strong', String(n))); return c; }));
        const list = all.filter(r => (type === 'all' || r.kind === type) && (status === 'all' || (status === 'active' ? r.status !== 'done' : status === 'due' ? isDue(r) : r.status === status)) && (!q || norm([r.subject, r.refLabel, r.note, r.share, storeName(r.store)].join(' ')).includes(q)));
        list.sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '99').localeCompare(b.time || '99') || b.updated.localeCompare(a.updated));
        const host = $('fdList');
        host.replaceChildren();
        if (!list.length) {
            host.append(el('p', 'لا توجد سجلات مطابقة. أضف متابعة أو غيّر الفلاتر.', 'work-meta'));
            return;
        }
        for (const r of list) {
            const c = el('article', undefined, 'work-task' + (late(r) ? ' fd-late' : isDue(r) ? ' fd-due' : ''));
            const head = el('div', undefined, 'work-toolbar');
            head.append(el('strong', r.subject), el('span', kinds[r.kind] + ' · ' + statuses[r.status], 'work-tag'));
            c.append(head);
            c.append(el('p', [storeName(r.store), r.refLabel || 'مرجع عام', r.due ? ('الموعد: ' + r.due + (r.time ? ' ' + r.time : '')) : 'دون موعد', late(r) ? 'متأخرة' : isDue(r) ? 'مستحقة اليوم' : ''].filter(Boolean).join(' · '), 'work-meta'));
            if (r.note)
                c.append(el('p', r.note, 'work-note'));
            if (r.share)
                c.append(el('p', 'للمشاركة: ' + r.share, 'work-note'));
            const actions = el('div', undefined, 'work-actions');
            actions.append(btn('تعديل / تسجيل نتيجة', () => open(r)), btn('سجل الإجراءات', () => history(r)));
            actions.append(btn(r.status === 'done' ? 'إعادة فتح' : 'إغلاق', () => change(r, { status: r.status === 'done' ? 'open' : 'done' }, r.status === 'done' ? 'إعادة فتح' : 'إغلاق')));
            if (r.status !== 'done') {
                actions.append(btn('بانتظار القرار', () => change(r, { status: 'waiting' }, 'بانتظار القرار')), btn('تأجيل للغد', () => defer(r)));
            }
            if (r.share.trim())
                actions.append(btn('نسخ نتيجة المشاركة', () => copy(r)));
            actions.append(btn('حذف', async () => { if (confirm('حذف هذا السجل وسجل إجراءاته نهائياً؟')) {
                if (await save(records.filter(x => x.id !== r.id)))
                    render();
            } }));
            c.append(actions);
            host.append(c);
        }
    }
    $('fdAdd').addEventListener('click', () => open(null));
    $('fdCancel').addEventListener('click', () => $('fdDialog').close());
    $('fdForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const subject = $('fdSubject').value.trim();
        if (!subject) {
            $('fdSubject').focus();
            return;
        }
        const old = records.find(r => r.id === editing);
        const ref = refs.find(x => x.value === $('fdRef').value);
        const patch = { kind: $('fdKind').value, status: $('fdStatus').value, subject, note: $('fdNote').value.trim(), share: $('fdShare').value.trim(), due: $('fdDue').value, time: $('fdTime').value, refType: ref?.type || '', refId: ref?.id || '', refLabel: ref?.label || '' };
        const r = clean({ ...old, ...patch, id: editing || uid(), store: storeAtOpen, created: old?.created || stamp() });
        const next = event(r, old ? 'تحديث السجل' : 'إنشاء السجل', [r.note, 'الحالة: ' + statuses[r.status], r.due ? 'الموعد: ' + r.due + (r.time ? ' ' + r.time : '') : 'دون موعد'].filter(Boolean).join('\n'));
        if (await save(old ? records.map(x => x.id === editing ? next : x) : [...records, next])) {
            $('fdDialog').close();
            render();
        }
    });
    $('fdHistoryClose').addEventListener('click', () => $('fdHistoryDialog').close());
    $('fdCopyClose').addEventListener('click', () => $('fdCopyDialog').close());
    for (const id of ['fdTypeFilter', 'fdStatusFilter', 'fdSearch'])
        $(id).addEventListener(id === 'fdSearch' ? 'input' : 'change', render);
    $('globalStoreSelect').addEventListener('change', () => setTimeout(render, 0));
    $('fdBackup').addEventListener('click', () => { if (!healthy) {
        msg('تعذر تصدير سجل غير مقروء.');
        return;
    } const blob = new Blob([JSON.stringify({ format: FORMAT, records }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = el('a'); a.href = url; a.download = 'personal-followups-' + today() + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); msg('تم طلب تنزيل نسخة سجل المتابعات.'); });
    $('fdRestore').addEventListener('click', () => $('fdFile').click());
    $('fdFile').addEventListener('change', async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file)
        return; try {
        if (file.size > 5 * 1024 * 1024)
            throw Error();
        const data = JSON.parse(await file.text());
        if (data.format !== FORMAT || !Array.isArray(data.records) || data.records.length > 10000 || data.records.some(r => !r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || typeof r.subject !== 'string' || !r.subject.trim()))
            throw Error();
        const incoming = data.records.map(clean);
        if (!confirm('استعادة ' + incoming.length + ' سجل؟ ستضاف السجلات غير الموجودة فقط.'))
            return;
        const ids = new Set(records.map(r => r.id));
        const added = incoming.filter(r => { if (ids.has(r.id))
            return false; ids.add(r.id); return true; });
        if (await save([...records, ...added])) {
            render();
            msg('تمت إضافة ' + added.length + ' سجل.');
        }
    }
    catch (err) {
        msg('ملف النسخة غير صالح أو تعذر قراءته.');
    } });
    window.addEventListener('storage', e => { if (e.key === KEY || e.key === null)
        msg('تغير السجل في تبويب آخر. أعد تحميل الصفحة قبل التعديل لتجنب تعارض الحفظ.'); });
    render();
})();
