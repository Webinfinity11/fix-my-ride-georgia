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

  // Use only the site's existing deferred analytics loader. This runs before
  // React, including when the entry script itself fails. Never serialize errors,
  // paths, form values, API requests, user IDs or the referrer.
  var reported = new WeakSet();
  var recent = new Map();
  var sent = 0;
  function report(kind, outcome, asset) {
    try {
      if (window.__fixupPrerenderCapture || sent >= 20) return;
      var path = window.location.pathname.replace(/^\/(en|ru)(?=\/|$)/, '') || '/';
      var section = path.split('/')[1];
      var route = path === '/' ? 'home' :
        /^(services|service|category|city|brand|model|map|blog|mechanic|dashboard|chat|saved|login|register|fuel-importers|fuel-prices|about|contact)$/.test(section) ? section : 'other';
      var file = /^\/assets\/[a-zA-Z][\w.-]{0,70}-[\w-]{8}\.(js|css)$/.test(asset) ? asset.slice(8) : 'unknown';
      var key = [route, kind, outcome, file].join(':');
      var now = Date.now();
      if (recent.has(key) && now - recent.get(key) < 5000) return;
      recent.set(key, now);
      sent++;
      var fields = {
        page_location: 'https://fixup.ge/' + (route === 'home' ? '' : route),
        page_referrer: 'https://fixup.ge/', page_title: route,
        load_route: route, load_kind: kind, load_result: outcome, load_asset: file,
        load_layout: window.innerWidth < 768 ? 'mobile' : 'desktop',
        load_online: navigator.onLine === false ? 'offline' : 'online',
        load_worker: navigator.serviceWorker && navigator.serviceWorker.controller ? 'controlled' : 'none'
      };
      function send() {
        try {
          var entry = document.querySelector('script[type=module][src^="/assets/index-"]');
          var match = entry && entry.src.match(/\/assets\/index-([\w-]{8})\.js$/);
          fields.load_build = match ? match[1] : 'unknown';
          if (typeof window.gtag === 'function') window.gtag('event', 'fixup_load_' + outcome, fields);
        } catch (_) { /* Analytics must never block recovery. */ }
      }
      if (navigator.onLine === false) window.addEventListener('online', send, { once: true });
      else if (typeof window.gtag === 'function') send();
      else document.addEventListener('DOMContentLoaded', send, { once: true });
    } catch (_) { /* Fail open even if browser APIs are restricted. */ }
  }
  function caught(error, kind) {
    if (error && typeof error === 'object') {
      if (reported.has(error)) return;
      reported.add(error);
    }
    report(isLoadFailure(error) ? 'module' : kind === 'runtime' ? 'runtime' : 'render', 'failed');
  }
  function catalogue(result) {
    if (result === 'recovered' || result === 'failed' || result === 'retry_failed') report('catalogue', result);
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
    if (!isLoadFailure(error) ||
        url.origin !== window.location.origin || !/^\/assets\/[\w.-]+\.js$/.test(url.pathname) ||
        url.search || url.hash) throw error;
    if (navigator.onLine === false) {
      if (error && typeof error === 'object') reported.add(error);
      report('module', 'failed', url.pathname);
      throw error;
    }
    url.search = '?fixup-retry=1';
    await new Promise(function (resolve) { setTimeout(resolve, 300); });
    try {
      var module = await import(url.href);
      report('module', 'recovered', url.pathname);
      return module;
    } catch (failure) {
      if (failure && typeof failure === 'object') reported.add(failure);
      report('module', 'retry_failed', url.pathname);
      throw failure;
    }
  }

  window.__fixupRecovery = { isLoadFailure: isLoadFailure, reload: reload, messages: messages, retryChunk: retryChunk, caught: caught, catalogue: catalogue };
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
    caught(event.reason);
    event.preventDefault();
    showRecovery();
  });
  window.addEventListener('error', function (event) {
    var target = event.target;
    if (target === window && event.error && event.filename &&
        event.filename.indexOf(window.location.origin + '/assets/') === 0) {
      caught(event.error, 'runtime');
      return;
    }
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
      // Chromium may not dispatch a second load/error pair on a failed link.
      // Preserve the original attributes (including the snapshot media switch).
      var replacement = target.cloneNode(false);
      replacement.addEventListener('load', function () {
        report('style', 'recovered', url.pathname);
      }, { once: true });
      replacement.href = url.href;
      target.replaceWith(replacement);
      return;
    }
    report(target.tagName === 'SCRIPT' ? 'entry' : 'style', url.search === '?fixup-retry=1' ? 'retry_failed' : 'failed', url.pathname);
    showRecovery();
  }, true);
}());
