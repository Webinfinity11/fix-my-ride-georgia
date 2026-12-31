import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../public/app-recovery.js', import.meta.url), 'utf8');
function harness() {
  const listeners = {}, mounted = [], buttons = [{}, {}];
  let reloads = 0, updates = 0;
  for (const button of buttons) button.addEventListener = (event, fn) => { button[event] = fn; };
  const window = { addEventListener: (event, fn) => { listeners[event] = fn; }, location: { href: 'https://fixup.ge/', origin: 'https://fixup.ge', reload() { reloads++; } } };
  const document = {
    body: { appendChild: node => mounted.push(node) },
    getElementById: id => mounted.find(node => node.id === id),
    createElement: () => ({ style: {}, setAttribute() {}, querySelectorAll: () => buttons, remove() { mounted.splice(0, 1); } }),
  };
  const navigator = { serviceWorker: { getRegistration: async () => ({ update: async () => { updates++; } }) } };
  vm.runInNewContext(source, { URL, window, document, navigator, setTimeout: () => 0 });
  return {window,document,navigator,listeners,mounted,buttons,get reloads(){return reloads;},get updates(){return updates;}};
}

test('diagnostics redact routes, referrers and errors, coalesce repeats and never block recovery', () => {
  const h = harness();
  const events = [];
  h.document.querySelector = () => ({ src: 'https://fixup.ge/assets/index-aD8cme7_.js' });
  h.window.location.pathname = '/en/service/999999999-sensitive';
  h.window.location.href += '?q=secret#token';
  h.window.innerWidth = 375;
  h.window.gtag = (...args) => events.push(args);
  const error = new Error('secret 999999999');
  h.window.__fixupRecovery.caught(error);
  h.window.__fixupRecovery.caught(error);
  h.window.__fixupRecovery.catalogue('secret');
  h.window.__fixupRecovery.catalogue('failed');
  h.window.__fixupRecovery.catalogue('failed');
  h.window.__fixupRecovery.catalogue('recovered');
  assert.equal(events.length,3);
  assert.deepEqual(events[0].slice(0,2), ['event','fixup_load_failed']);
  assert.equal(events[2][1], 'fixup_load_recovered');
  assert.equal(events[0][2].load_build, 'aD8cme7_');
  assert.equal(events[0][2].load_route, 'service');
  assert.equal(events[0][2].load_layout, 'mobile');
  assert.doesNotMatch(JSON.stringify(events), /secret|999999999|sensitive|token/);
  h.window.gtag = () => { throw Error('analytics unavailable'); };
  h.listeners.error({target:{tagName:'SCRIPT',src:'/assets/index-xxx.js'}});
  assert.equal(h.mounted.length,1);
});

test('an entry failure waits for the analytics stub and an offline event waits for connectivity', () => {
  const h = harness();
  const events = [];
  h.window.location.pathname = '/private-value';
  h.document.querySelector = () => null;
  h.document.addEventListener = (type, cb) => { h.listeners[type] = cb; };
  h.listeners.error({target:{tagName:'SCRIPT',src:'/assets/index-abcd1234.js?private-value'}});
  h.window.gtag = (_, name, fields) => events.push(fields);
  h.listeners.DOMContentLoaded();
  assert.equal(events[0].load_route,'other');
  assert.equal(events[0].load_asset,'index-abcd1234.js');
  assert.doesNotMatch(JSON.stringify(events), /private-value/);
  h.navigator.onLine = false;
  h.window.__fixupRecovery.catalogue('failed');
  assert.equal(events.length,1);
  h.navigator.onLine = true;
  h.listeners.online();
  assert.equal(events[1].load_online,'offline');
  h.window.__fixupPrerenderCapture = true;
  h.window.__fixupRecovery.catalogue('recovered');
  assert.equal(events.length,2);
});
test('chunk failure offers one recovery action without auto-reloading or masking unrelated errors', async () => {
  const h = harness();
  h.listeners.unhandledrejection({ reason: new Error('A real application bug'), preventDefault() { throw new Error('Do not swallow logic errors'); } });
  assert.equal(h.mounted.length, 0);
  let prevented = 0;
  assert.equal(h.listeners['vite:preloadError'], undefined, 'Vite must reject failed imports for React.lazy and local catch handlers');
  const event = { reason: new Error('Failed to fetch dynamically imported module: /assets/About-old.js'), preventDefault() { prevented++; } };
  h.listeners.unhandledrejection(event); h.listeners.unhandledrejection(event);
  assert.equal(prevented, 2); assert.equal(h.mounted.length, 1); assert.equal(h.reloads, 0);
  await h.buttons[0].click();
  assert.equal(h.updates, 1); assert.equal(h.reloads, 1);
});
test('missing entry files recover but missing images do not trigger a reload notice', () => {
  const h = harness();
  h.listeners.error({ target: { tagName: 'LINK', rel: 'modulepreload', href: '/assets/optional.js' } });
  h.listeners.error({ target: { tagName: 'SCRIPT', src: 'https://thirdparty.com/assets/library.js' } });
  h.listeners.error({ target: { tagName: 'IMG', src: '/assets/photo-old.js' } });
  assert.equal(h.mounted.length, 0);
  h.listeners.error({ target: { tagName: 'SCRIPT', src: 'https://fixup.ge/assets/index-old.js' } });
  assert.equal(h.mounted.length, 1); assert.equal(h.reloads, 0);
});

test('optional styles fail locally, while the main stylesheet has a bounded retry', () => {
  const h = harness();
  const fail = target => h.listeners.error({target});
  fail({tagName:'LINK',rel:'stylesheet',href:'/assets/leaflet-abc.css'});
  assert.equal(h.mounted.length,0);
  let style = {tagName:'LINK',rel:'stylesheet',href:'/assets/index-abc.css',
    cloneNode() { return {...this, addEventListener() {}}; },
    replaceWith(link) { style = link; }};
  fail(style);
  assert.equal(style.href,'https://fixup.ge/assets/index-abc.css?fixup-retry=1');
  assert.equal(h.mounted.length,0);
  fail(style);
  assert.equal(h.mounted.length,1);
  assert.equal(h.reloads,0);
});

test('retry only accepts local build modules and transport errors', async () => {
  const { retryChunk } = harness().window.__fixupRecovery;
  const failure = new TypeError('Failed to fetch dynamically imported module');
  for (const path of ['https://other.example/assets/a.js','/api/test.js','/assets/name.css','/assets/route.js?fixup-retry=1']) {
    await assert.rejects(retryChunk(failure,new URL(path,'https://fixup.ge')),e=>e===failure);
  }
  const error = new Error('Invalid component');
  await assert.rejects(retryChunk(error,new URL('https://fixup.ge/assets/a.js')),e=>e===error);
});
