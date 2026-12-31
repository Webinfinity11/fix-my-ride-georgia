// This also runs when the entry bundle itself is missing.
(function () {
  if (window.__fixupRecovery) return;
  var lang = (window.location.pathname || '').split('/')[1];
  var copy = lang === 'en'
    ? ['Part of the page could not load', 'Check your connection, save any unfinished work and reload the page.', 'Reload page', 'Later', 'Reloading…', 'Home']
    : lang === 'ru'
    ? ['Часть страницы не загрузилась', 'Проверьте подключение, сохраните введённые данные и обновите страницу.', 'Обновить страницу', 'Позже', 'Загрузка…', 'На главную']
    : ['გვერდის ნაწილი ვერ ჩაიტვირთა', 'შეამოწმეთ ინტერნეტი, შეინახეთ შეყვანილი ინფორმაცია და განაახლეთ გვერდი.', 'გვერდის განახლება', 'მოგვიანებით', 'იტვირთება…', 'მთავარ გვერდზე'];

  var messages = { title: copy[0], message: copy[1], action: copy[2], home: copy[5] };

  function isLoadFailure(error) {
    return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading (?:CSS )?chunk|Unable to preload CSS/i.test(String(error && (error.message || error)));
  }

  async function reload(button) {
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = copy[4];
    try {
      if ('serviceWorker' in navigator) {
        await Promise.race([
          navigator.serviceWorker.getRegistration().then(async function (registration) {
            if (!registration) return;
            await registration.update();
            if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            if (registration.installing || registration.waiting) {
              await new Promise(function (resolve) {
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
                setTimeout(resolve, 2500);
              });
            }
          }),
          new Promise(function (resolve) { setTimeout(resolve, 5000); }),
        ]);
      }
    } catch (_) { /* A reload can still recover a transient network failure. */ }
    window.location.reload();
  }

  // Browsers remember a rejected module URL for the lifetime of this document.
  // One stable retry URL lets concurrent callers share the same import. Never
  // reload the page automatically or retry application/validation errors.
  async function retryChunk(error, url) {
    if (!isLoadFailure(error) || navigator.onLine === false ||
        url.origin !== window.location.origin || !/^\/assets\/[\w.-]+\.js$/.test(url.pathname) ||
        url.search || url.hash) throw error;
    url.search = '?fixup-retry=1';
    await new Promise(function (resolve) { setTimeout(resolve, 300); });
    return import(url.href);
  }

  window.__fixupRecovery = { isLoadFailure: isLoadFailure, reload: reload, messages: messages, retryChunk: retryChunk };
  function showRecovery() {
    function mount() {
      if (document.getElementById('fixup-update-notice')) return;
      var notice = document.createElement('div');
      notice.id = 'fixup-update-notice';
      notice.setAttribute('role', 'alert');
      notice.style.cssText = 'position:fixed;bottom:85px;left:16px;right:16px;max-width:420px;margin:auto;padding:16px;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 12px 40px #0f172a30;z-index:12000;font:14px system-ui';
      notice.innerHTML = '<strong>' + copy[0] + '</strong><p style="margin:8px 0 12px">' + copy[1] + '</p><button type="button" style="padding:12px 14px;background:#154b7b;color:white;border:0;border-radius:9px;cursor:pointer">' + copy[2] + '</button> <button type="button" style="padding:12px;background:transparent;border:0;cursor:pointer">' + copy[3] + '</button>';
      document.body.appendChild(notice);
      var buttons = notice.querySelectorAll('button');
      buttons[1].addEventListener('click', function () { notice.remove(); });
      buttons[0].addEventListener('click', function () { return reload(buttons[0]); });
    }
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  }
  // Do not prevent vite:preloadError. Vite would resolve import() with
  // undefined, breaking React.lazy and skipping the caller's catch handler.
  // React handles route errors. Only surface uncaught imports and entry failures here.
  window.addEventListener('unhandledrejection', function (event) {
    if (!isLoadFailure(event.reason)) return;
    event.preventDefault();
    showRecovery();
  });
  window.addEventListener('error', function (event) {
    var target = event.target;
    if (!target || (target.tagName !== 'SCRIPT' && !(target.tagName === 'LINK' && target.rel === 'stylesheet'))) return;
    var url = new URL(target.src || target.href, window.location.href);
    if (url.origin !== window.location.origin || !/^\/assets\/[\w.-]+\.(js|css)$/.test(url.pathname)) return;
    // Vite rejects a lazy stylesheet through its owning import. Let the local
    // boundary handle it (e.g. Leaflet on an otherwise working homepage).
    if (target.tagName === 'LINK' && !/^\/assets\/index[-.]/.test(url.pathname)) return;
    // The JS entry is also imported by other chunks. Its identity must stay
    // stable, so only the worker can retry it before the module loader fails.
    if (target.tagName === 'LINK' && !url.search && navigator.onLine !== false) {
      url.search = '?fixup-retry=1';
      target.href = url.href;
      return;
    }
    showRecovery();
  }, true);
}());
