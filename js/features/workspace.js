/* Personal workspace: separate cloud file, never part of business sync. */
(() => {
    'use strict';
    const KEY = 'sales_dashboard_personal_workspace_v1';
    const $ = id => document.getElementById(id);
    const labels = { open: 'مفتوحة', waiting: 'بانتظار صاحب المتجر', done: 'مكتملة' };
    const priorities = { high: 'عالية', normal: 'عادية', low: 'منخفضة' };
    const rank = { high: 0, normal: 1, low: 2 };
    const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
    const date = () => getLocalDateStr();
    const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T12:00:00')) && getLocalDateStr(new Date(s + 'T12:00:00')) === s;
    const clean = t => ({ id: String(t.id || uid()).slice(0, 150), store: String(t.store || 'all').slice(0, 150), title: String(t.title || '').slice(0, 160), priority: Object.hasOwn(priorities, t.priority) ? t.priority : 'normal', status: Object.hasOwn(labels, t.status) ? t.status : 'open', due: validDate(t.due) ? t.due : '', time: /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time || '') ? t.time : '', note: String(t.note || '').slice(0, 4000), share: String(t.share || '').slice(0, 2000), created: validDate(t.created) ? t.created : date(), completed: validDate(t.completed) ? t.completed : '', shared: validDate(t.shared) ? t.shared : '' });
    let tasks = [], editId = null, editStore = 'all', storageOK = true, saveBusy = false;
    function status(msg) { $('workStorageStatus').textContent = msg; }
    try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
            const data = JSON.parse(raw);
            if (!Array.isArray(data))
                throw Error('format');
            tasks = data.filter(t => t && typeof t === 'object' && t.title).map(clean);
        }
    }
    catch (e) {
        storageOK = false;
        status('تعذر قراءة البيانات الشخصية. لم تُستبدل البيانات المخزنة؛ صدّرها من أدوات المتصفح قبل المتابعة.');
    }
    // Legacy browser data is read only for an explicit one-time import.
    window.workspaceCloud = { refresh: render, snapshot: () => tasks, load: data => { tasks = Array.isArray(data) ? data.filter(t => t && typeof t.title === 'string' && t.title.trim()).map(clean) : []; storageOK = true; render(); } };
    async function save(next) {
        if (!storageOK) {
            status('تعذر قراءة النسخة القديمة؛ لا يمكن الحفظ.');
            return false;
        }
        if (saveBusy) {
            status('هناك عملية حفظ للمهام جارية؛ انتظر اكتمالها.');
            return false;
        }
        saveBusy = true;
        status('جارٍ حفظ المهام الشخصية…');
        try {
            await savePersonalPart('tasks', next);
            tasks = next;
            status('تم الحفظ في الملف الشخصي.');
            return true;
        }
        catch (e) {
            status('لم يتم الحفظ: ' + e.message);
            return false;
        }
        finally {
            saveBusy = false;
        }
    }
    const scope = () => state.activeStoreId || 'all';
    const visible = () => tasks.filter(t => scope() === 'all' || t.store === scope());
    const due = t => t.status !== 'done' && t.due && t.due <= date();
    const overdue = t => t.status !== 'done' && t.due && t.due < date();
    const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined)
        e.textContent = txt; if (cls)
        e.className = cls; return e; };
    const button = (label, fn, cls = 'btn btn-soft') => { const b = el('button', label, cls); b.type = 'button'; b.addEventListener('click', fn); return b; };
    function render() {
        const all = visible(), filter = $('workFilter').value;
        const metrics = [['مفتوحة', all.filter(t => t.status === 'open').length], ['مستحقة اليوم أو قبل', all.filter(due).length], ['بانتظار صاحب المتجر', all.filter(t => t.status === 'waiting').length], ['مكتملة اليوم', all.filter(t => t.status === 'done' && t.completed === date()).length]];
        $('workMetrics').replaceChildren(...metrics.map(([name, n]) => { const c = el('div', undefined, 'card work-metric'); c.append(el('span', name), el('strong', String(n))); return c; }));
        const query = normalizeSearchText($('workSearch').value.trim());
        const list = all.filter(t => (filter === 'all' || (filter === 'open' ? t.status !== 'done' : filter === 'due' ? due(t) : t.status === filter)) && (!query || normalizeSearchText([t.title, t.note, t.share, priorities[t.priority]].join(' ')).includes(query)));
        list.sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '99').localeCompare(b.time || '99') || rank[a.priority] - rank[b.priority]);
        const host = $('workList');
        host.replaceChildren();
        if (!list.length) {
            host.append(el('p', 'لا توجد مهام في هذا العرض. أضف مهمة جديدة أو غيّر الفلتر.'));
            return;
        }
        for (const t of list) {
            const card = el('article', undefined, 'work-task');
            card.dataset.status = t.status;
            card.dataset.priority = t.priority;
            const head = el('div', undefined, 'work-toolbar');
            head.append(el('strong', t.title), el('span', labels[t.status], 'work-tag'));
            card.append(head);
            const store = activeItems(state.stores).find(s => s.id === t.store);
            const meta = [store?.name || (t.store === 'all' ? 'عام' : 'متجر غير متاح'), 'أولوية ' + priorities[t.priority], t.due ? t.due + (t.time ? ' ' + t.time : '') : 'دون موعد', overdue(t) ? 'متأخرة' : due(t) ? 'مستحقة اليوم' : ''].filter(Boolean).join(' · ');
            card.append(el('p', meta, 'work-meta'));
            if (t.note)
                card.append(el('p', t.note, 'work-note'));
            if (t.share)
                card.append(el('p', 'نتيجة للمشاركة: ' + t.share, 'work-note'));
            const actions = el('div', undefined, 'work-actions');
            actions.append(button('تعديل', () => open(t)));
            actions.append(button(t.status === 'done' ? 'إعادة فتح' : 'إكمال', async () => { const next = tasks.map(x => x.id === t.id ? { ...x, status: x.status === 'done' ? 'open' : 'done', completed: x.status === 'done' ? '' : date() } : x); if (await save(next))
                render(); }));
            actions.append(button('حذف', async () => { if (confirm('حذف هذه المهمة الشخصية نهائياً؟')) {
                if (await save(tasks.filter(x => x.id !== t.id)))
                    render();
            } }));
            actions.lastElementChild.classList.add('hub-delete');
            card.append(actions);
            host.append(card);
        }
    }
    function open(t) {
        editId = t?.id || null;
        editStore = t?.store || scope();
        const storeSelect = $('workStore');
        storeSelect.replaceChildren();
        const addStore = (id, name) => { const o = document.createElement('option'); o.value = id; o.textContent = name; storeSelect.append(o); };
        addStore('all', 'عام — جميع المتاجر');
        for (const store of activeItems(state.stores)) addStore(store.id, store.name);
        if (![...storeSelect.options].some(o => o.value === editStore)) addStore(editStore, 'متجر غير متاح');
        storeSelect.value = editStore;
        $('workNotesDetails').open = Boolean(t && (t.note || t.share));
        $('workDialogTitle').textContent = t ? 'تعديل المهمة' : 'مهمة جديدة';
        $('workTitle').value = t?.title || '';
        $('workPriority').value = t?.priority || 'normal';
        $('workStatus').value = t?.status || 'open';
        $('workDue').value = t ? (t.due || '') : date();
        $('workTime').value = t?.time || '';
        $('workNote').value = t?.note || '';
        $('workShare').value = t?.share || '';
        $('workDialog').showModal();
        $('workTitle').focus();
    }
    $('workAdd').addEventListener('click', () => open(null));
    $('workQuick').addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = $('workQuickTitle'), title = input.value.trim();
        if (!title || input.readOnly)
            return;
        input.readOnly = true;
        const task = clean({ id: uid(), store: scope(), title, due: date(), created: date() });
        if (await save([...tasks, task])) {
            input.value = '';
            render();
            showToast('تمت إضافة المهمة لليوم');
        }
        input.readOnly = false;
        input.focus();
    });
    $('workCancel').addEventListener('click', () => $('workDialog').close());
    $('workForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = $('workTitle').value.trim();
        if (!title) {
            $('workTitle').focus();
            return;
        }
        const old = tasks.find(t => t.id === editId);
        const st = $('workStatus').value;
        const task = clean({ id: editId || uid(), store: $('workStore').value || editStore, title, priority: $('workPriority').value, status: st, due: $('workDue').value, time: $('workTime').value, note: $('workNote').value, share: $('workShare').value, created: old?.created || date(), shared: $('workShare').value.slice(0, 2000) === (old?.share || '') ? old?.shared : date(), completed: st === 'done' ? (old?.completed || date()) : '' });
        if (await save(editId ? tasks.map(t => t.id === editId ? task : t) : [...tasks, task])) {
            $('workDialog').close();
            render();
        }
    });
    $('workFilter').addEventListener('change', render);
    $('workSearch').addEventListener('input', render);
    $('globalStoreSelect').addEventListener('change', () => setTimeout(render, 0));
    function report() {
        const period = $('workPeriod').value;
        const now = new Date();
        const start = new Date(now);
        start.setDate(start.getDate() - 6);
        const from = getLocalDateStr(start), to = date();
        const activity = t => [t.shared, t.completed, t.created].filter(Boolean).sort().pop();
        const selected = visible().filter(t => t.share.trim() && (period === 'all' || (period === 'today' ? activity(t) === to : activity(t) >= from && activity(t) <= to)));
        const name = scope() === 'all' ? 'جميع المتاجر' : activeItems(state.stores).find(s => s.id === scope())?.name || 'المتجر المحدد';
        $('workReportText').value = 'تقرير العمل — ' + name + '\nالفترة: ' + (period === 'today' ? to : period === 'week' ? from + ' إلى ' + to : 'كل الفترات') + '\n\n' + (selected.length ? selected.map((t, i) => (i + 1) + '. ' + t.share.trim()).join('\n') : 'لا توجد نتائج محددة للمشاركة في هذه الفترة.');
        $('workCopyStatus').textContent = '';
    }
    $('workReport').addEventListener('click', () => { report(); $('workReportDialog').showModal(); });
    $('workPeriod').addEventListener('change', report);
    $('workReportClose').addEventListener('click', () => $('workReportDialog').close());
    // Print only the editable sharing report, never private task notes.
    $('workPrint').addEventListener('click', () => {
        const reportEl = $('printWorkReport');
        reportEl.querySelector('.report-body').textContent = $('workReportText').value;
        document.body.setAttribute('data-print-report', 'true');
        const cleanup = () => {
            document.body.removeAttribute('data-print-report');
            reportEl.querySelector('.report-body').textContent = '';
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        try { window.print(); } catch (error) { cleanup(); $('workCopyStatus').textContent = 'تعذرت الطباعة في هذا المتصفح.'; }
    });
    $('workCopy').addEventListener('click', async () => { const text = $('workReportText').value; try {
        if (!navigator.clipboard)
            throw Error();
        await navigator.clipboard.writeText(text);
        $('workCopyStatus').textContent = 'تم النسخ. يمكنك لصق التقرير في التطبيق الذي تختاره.';
    }
    catch (e) {
        $('workReportText').focus();
        $('workReportText').select();
        $('workCopyStatus').textContent = 'تعذر النسخ التلقائي؛ انسخ النص المحدد يدوياً.';
    } });
    $('workBackup').addEventListener('click', () => { if (!storageOK) {
        status('تعذر تصدير البيانات غير المقروءة.');
        return;
    } const blob = new Blob([JSON.stringify({ format: 'personal-workspace-v1', tasks }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = el('a'); a.href = url; a.download = 'personal-workspace-' + date() + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); status('تم طلب تنزيل النسخة الشخصية.'); });
    $('workRestore').addEventListener('click', () => $('workFile').click());
    $('workFile').addEventListener('change', async (e) => { const file = e.target.files[0]; e.target.value = ''; if (!file)
        return; try {
        if (file.size > 5 * 1024 * 1024)
            throw Error();
        const data = JSON.parse(await file.text());
        if (data.format !== 'personal-workspace-v1' || !Array.isArray(data.tasks) || data.tasks.length > 10000 || data.tasks.some(t => !t || typeof t !== 'object' || typeof t.title !== 'string' || !t.title.trim()))
            throw Error();
        const incoming = data.tasks.map(clean);
        if (!confirm('استعادة ' + incoming.length + ' مهمة؟ ستُضاف المهام غير الموجودة فقط، ولن تُستبدل المهام الحالية.'))
            return;
        const ids = new Set(tasks.map(t => t.id));
        const added = incoming.filter(t => { if (ids.has(t.id))
            return false; ids.add(t.id); return true; });
        if (await save([...tasks, ...added])) {
            render();
            status('تمت إضافة ' + added.length + ' مهمة من النسخة.');
        }
    }
    catch (err) {
        status('ملف النسخة غير صالح أو تعذر قراءته.');
    } });
    render();
})();
