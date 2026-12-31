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
  vm.runInNewContext(source, { URL, window, document, navigator: { serviceWorker: { getRegistration: async () => ({ update: async () => { updates++; } }) } }, setTimeout: () => 0 });
  return {window,listeners,mounted,buttons,get reloads(){return reloads;},get updates(){return updates;}};
}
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
  const style = {tagName:'LINK',rel:'stylesheet',href:'/assets/index-abc.css'};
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
