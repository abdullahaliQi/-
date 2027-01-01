/* Installable app: registers the service worker and offers an install button. */
(() => {
  'use strict';
  let prompt = null;
  const button = () => document.getElementById('installApp');
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(error => console.warn('Service worker failed', error));
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
    if (button()) button().hidden = false;
  });
  window.addEventListener('appinstalled', () => { if (button()) button().hidden = true; });
  document.addEventListener('DOMContentLoaded', () => {
    if (ios && !standalone()) button().hidden = false;
    button().addEventListener('click', async () => {
      if (!prompt) {
        showToast('من Safari: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»');
        return;
      }
      prompt.prompt();
      await prompt.userChoice;
      prompt = null;
      button().hidden = true;
    });
  });
})();
