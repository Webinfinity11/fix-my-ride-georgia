import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

function workboxOptions() {
  const exports = {};
  let options;
  const source = ts.transpileModule(readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  vm.runInNewContext(source, { exports, URL, __dirname: fileURLToPath(new URL('..', import.meta.url)), require(name) {
    if (name === 'vite') return { defineConfig: config => config };
    if (name === 'node:fs') return { readFileSync };
    if (name === 'path') return path;
    if (name === '@vitejs/plugin-react-swc') return () => ({});
    if (name === 'lovable-tagger') return {};
    if (name === './scripts/map-layer-counts.mjs') return { mapLayerCountsPlugin: () => ({}) };
    if (name === "./scripts/route-loading.mjs") return { routeLoadingPlugin: () => ({}) };
    if (name === './scripts/category-boot-shell.mjs') return {};
    if (name === './scripts/service-image-preload.mjs') return {};
    if (name === 'vite-plugin-pwa') return { VitePWA: value => { options = value.workbox; return {}; } };
    throw new Error(name);
  } });
  exports.default({ mode: 'production' });
  return options;
}

test('public navigations revalidate their own HTML while private and API paths bypass the document cache', () => {
  const config = workboxOptions();
  const rule = config.runtimeCaching.find(item => item.options?.cacheName === 'public-documents-v2');
  for (const pathname of ['/', '/category/lights', '/category/lights/', '/service/538-example', '/service/538-example/', '/fuel-importers', '/fuel-prices/self-service/premium', '/about', '/category/lights/gldani']) {
    assert.equal(config.navigateFallbackDenylist.some(regex => regex.test(pathname)), true);
    assert.equal(rule.urlPattern({ url: { pathname }, request: { mode: 'navigate' }, sameOrigin: true }), true);
  }
  for (const pathname of ['/dashboard/admin', '/login', '/rest/v1/profiles', '/api/private']) {
    assert.equal(config.navigateFallbackDenylist.some(regex => regex.test(pathname)), true);
    assert.equal(rule.urlPattern({ url: { pathname }, request: { mode: 'navigate' }, sameOrigin: true }), false);
  }
  assert.equal(rule.urlPattern({ url: { pathname: '/category/lights' }, request: { mode: 'cors' }, sameOrigin: true }), false);
  assert.equal(rule.handler, 'NetworkFirst');
  assert.equal(rule.options.precacheFallback.fallbackURL, '/index.html');
  assert.equal(rule.options.fetchOptions.cache, 'no-cache');
  assert.equal(rule.options.networkTimeoutSeconds, undefined);
});

test('precache cannot intercept / and cache-first never persists an HTML fallback as code', async () => {
  const config = workboxOptions();
  assert.equal(config.directoryIndex, null);
  const assets = config.runtimeCaching.find(item => item.options?.cacheName === 'app-assets');
  const [plugin] = assets.options.plugins;
  const cachedResponse = new Response('fallback', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  assert.equal(await plugin.cachedResponseWillBeUsed({ cachedResponse }), null);
  for (const [path, mime, valid] of [
    ['a.js', 'text/html', false], ['a.js', 'application/javascript; charset=UTF-8', true],
    ['a.js', 'text/javascript', true], ['a.css', 'text/css', true], ['a.css', 'text/html', false],
  ]) {
    const request = new Request('https://fixup.ge/assets/' + path);
    const response = new Response('', { headers: { 'Content-Type': mime } });
    assert.equal(await plugin.cacheWillUpdate({ request, response }), valid ? response : null);
  }
});

test('Supabase runtime cache only matches public storage', () => {
  const rules = workboxOptions().runtimeCaching.filter(item => String(item.urlPattern).includes('supabase'));
  const matches = path => rules.some(rule => rule.urlPattern.test('https://kwozniwtygkdoagjegom.supabase.co' + path));
  assert.equal(matches('/storage/v1/object/public/service-photos/a.jpg'), true);
  assert.equal(matches('/storage/v1/object/sign/private/a.jpg'), false);
  assert.equal(matches('/rest/v1/profiles'), false);
});
