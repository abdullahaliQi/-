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
