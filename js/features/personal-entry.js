/* Shared date shortcuts for personal entry dialogs. */
(() => {
    'use strict';
    document.querySelectorAll('.entry-shortcuts[data-date-target]').forEach(group => {
        const input = document.getElementById(group.dataset.dateTarget);
        if (!input) return;
        const buttons = [...group.querySelectorAll('button[data-days]')];
        const valueFor = days => {
            if (days === '') return '';
            const d = new Date();
            d.setDate(d.getDate() + Number(days));
            return getLocalDateStr(d);
        };
        const sync = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(input.value === valueFor(b.dataset.days))));
        buttons.forEach(b => b.addEventListener('click', () => {
            input.value = valueFor(b.dataset.days);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }));
        input.addEventListener('input', sync);
        group.closest('dialog').addEventListener('toggle', sync);
        // Refresh selection on every opening, including values assigned by the editor.
        new MutationObserver(sync).observe(group.closest('dialog'), { attributes: true, attributeFilter: ['open'] });
        sync();
    });
})();

/* Personal entry dialogs: suggestions, safe closing, drafts and visible save state. */
(() => {
    'use strict';
    const forms = [['workDialog', 'workForm', 'workCancel', 'workTitle'], ['fdDialog', 'fdForm', 'fdCancel', 'fdSubject'], ['jobDialog', 'jobForm', 'jobCancel', 'job_name']];
    document.querySelectorAll('.entry-chips[data-fill]').forEach(group => {
        group.addEventListener('click', e => {
            const chip = e.target.closest('button');
            const input = document.getElementById(group.dataset.fill);
            if (!chip || !input) return;
            input.value = chip.textContent;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.focus();
        });
    });

    let saving = false;
    for (const [dialogId, formId, cancelId, titleId] of forms) {
        const dialog = document.getElementById(dialogId), form = document.getElementById(formId);
        const title = document.getElementById(titleId), submit = form.querySelector('[type="submit"]');
        const key = 'entry_draft_' + formId;
        const fields = () => [...form.querySelectorAll('input[id], select[id], textarea[id]')];
        const values = () => JSON.stringify(Object.fromEntries(fields().map(f => [f.id, f.value])));
        let initial = '', isNew = false;

        const error = document.createElement('p');
        error.className = 'entry-error';
        error.setAttribute('role', 'alert');
        if (formId !== 'jobForm') submit.parentElement.before(error);

        const draftBar = document.createElement('div');
        draftBar.className = 'entry-draft';
        draftBar.hidden = true;
        const label = document.createElement('span');
        label.textContent = 'لديك مسودة لم تُحفظ.';
        const make = text => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-soft'; b.textContent = text; return b; };
        const restore = make('استعادتها'), drop = make('تجاهلها');
        draftBar.append(label, restore, drop);
        title.closest('label').before(draftBar);

        // Drafts live only in this tab and survive a reload after a failed save.
        const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
        const writeDraft = () => { try { sessionStorage.setItem(key, values()); } catch { } };
        const clearDraft = () => { try { sessionStorage.removeItem(key); } catch { } };

        new MutationObserver(() => {
            if (!dialog.open) return;
            initial = values();
            isNew = !title.value;
            error.textContent = '';
            draftBar.hidden = !(isNew && readDraft());
        }).observe(dialog, { attributes: true, attributeFilter: ['open'] });

        restore.addEventListener('click', () => {
            const draft = readDraft() || {};
            for (const f of fields()) {
                // Skip choices that no longer exist, such as a removed store or order.
                if (!(f.id in draft) || (f.tagName === 'SELECT' && ![...f.options].some(o => o.value === draft[f.id]))) continue;
                f.value = draft[f.id];
                f.dispatchEvent(new Event('input', { bubbles: true }));
            }
            form.querySelectorAll('details').forEach(d => { if ([...d.querySelectorAll('textarea, input')].some(f => f.value)) d.open = true; });
            draftBar.hidden = true;
        });
        drop.addEventListener('click', () => { clearDraft(); draftBar.hidden = true; });
        const remember = () => { if (isNew && dialog.open && values() !== initial) writeDraft(); };
        form.addEventListener('input', remember);
        form.addEventListener('change', remember);

        const tryClose = () => {
            if (saving) return;
            if (values() !== initial && !confirm('إغلاق دون حفظ ما كتبته؟')) return;
            if (isNew) clearDraft();
            dialog.close();
        };
        dialog.addEventListener('click', e => {
            if (e.target.id !== cancelId) return;
            e.stopPropagation();
            tryClose();
        }, true);
        dialog.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.preventDefault(); tryClose(); }
            else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!saving) form.requestSubmit(); }
        });
        dialog.addEventListener('cancel', e => { e.preventDefault(); tryClose(); });

        document.addEventListener('personal-save', e => {
            if (!dialog.open) return;
            const { busy, error: message } = e.detail;
            const cancel = document.getElementById(cancelId);
            submit.textContent = busy ? 'جارٍ الحفظ…' : 'حفظ';
            submit.disabled = cancel.disabled = busy;
            if (busy) error.textContent = '';
            else if (message) {
                const target = formId === 'jobForm' ? document.getElementById('jobDialogStatus') : error;
                if (target === error) error.textContent = 'لم يتم الحفظ: ' + message + ' — ما كتبته ما زال في النموذج.';
                setTimeout(() => target.scrollIntoView({ block: 'nearest' }));
            } else if (isNew) clearDraft();
        });
    }
    document.addEventListener('personal-save', e => {
        saving = e.detail.busy;
        // Outside a dialog the status line may be off screen, so repeat failures as a toast.
        if (e.detail.error && !document.querySelector('dialog[open]')) showToast('لم يتم الحفظ: ' + e.detail.error);
    });
})();
