// Run after the production build. Isolated Chrome profile, local assets and
// simulated API responses only. No login, analytics or production writes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const dist = resolve(process.argv[2] || 'dist');
const preview = createPreviewServer(dist);
const browser = await puppeteer.launch({ headless: true });
async function start(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return 'http://127.0.0.1:' + server.address().port;
}

async function checkWorker() {
  // Local previews normally unregister the SW. Exercise its real generated
  // routing on a separate origin so this check is independent of registerSW.js.
  const hits = {};
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    response.setHeader('Cache-Control', 'no-store');
    if (path.startsWith('/assets/check-')) {
      hits[path] = (hits[path] || 0) + 1;
      response.setHeader('Content-Type', 'application/javascript');
      if (path.endsWith('missing.js')) return response.writeHead(404).end();
      if (path.endsWith('busy.js')) return response.writeHead(503, {'Retry-After':'60'}).end();
      if (hits[path] === 1) return response.writeHead(502).end();
      return response.end('export default "ready"');
    }
    if (['/sw.js', '/sw-cleanup.js'].includes(path) || /^\/workbox-[\w-]+\.js$/.test(path)) {
      response.setHeader('Content-Type', 'text/javascript');
      return response.end(readFileSync(join(dist, path)));
    }
    response.setHeader('Content-Type', 'text/html');
    response.end(path === '/' ? 'fresh home' : 'offline shell');
  });
  const page = await browser.newPage();
  try {
    const base = await start(server);
    await page.goto(base + '/setup');
    await page.evaluate(async () => {
      await caches.open('supabase-api');
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    });
    await page.goto(base + '/');
    assert.equal(await page.evaluate(() => !!navigator.serviceWorker.controller), true);
    assert.equal(await page.evaluate(() => document.body.innerText), 'fresh home');
    assert.equal(await page.evaluate(() => caches.has('supabase-api')), false);
    assert.equal(await page.evaluate(async () => (await import('/assets/check-entry.js')).default), 'ready');
    assert.equal(await page.evaluate(async () => (await fetch('/assets/check-missing.js')).status), 404);
    assert.equal(await page.evaluate(async () => (await fetch('/assets/check-busy.js')).status), 503);
    assert.deepEqual(hits, {'/assets/check-entry.js':2,'/assets/check-missing.js':1,'/assets/check-busy.js':1});
    await page.setOfflineMode(true);
    await page.goto(base + '/uncached-route');
    assert.equal(await page.evaluate(() => document.body.innerText), 'offline shell');
  } finally {
    await page.close();
    server.close();
  }
}

try {
  await checkWorker();
  const base = await start(preview);
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setCacheEnabled(false);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message.slice(0, 180)));
  let blocked = '';
  let transient;
  const attempts = [];
  const diagnostics = () => page.evaluate(() => window.dataLayer
    .filter(event => String(event[1]).startsWith('fixup_load_')).map(event => event[2]));
  let failListings = true;
  await page.setViewport({ width: 375, height: 812 });
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === base) {
      if (transient?.test(url.pathname)) {
        attempts.push(url.pathname + url.search);
        if (!url.search) return request.abort();
      }
      if (blocked && url.pathname.startsWith(blocked)) return request.abort();
      return request.continue();
    }
    if (url.pathname.startsWith('/rest/v1/')) {
      if (failListings && url.pathname.endsWith('/mechanic_services')) return request.abort();
      return request.respond({
        status: 200, contentType: 'application/json', body: '[]',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'authorization, apikey, x-client-info, accept-profile, prefer, content-type, range', 'access-control-allow-methods': 'GET, HEAD, POST, OPTIONS' },
      });
    }
    return request.abort();
  });

  // Chrome caches failed import URLs. Simulate one lost request per file,
  // without permitting an automatic page reload to hide the failure.
  for (const pattern of [/^\/assets\/index-.*\.css$/, /^\/assets\/About-.*\.js$/]) {
    transient = pattern;
    attempts.length = 0;
    const target = base + '/about';
    const retry = page.waitForResponse(response => response.url().endsWith('?fixup-retry=1') && response.ok());
    await Promise.all([page.goto(target), retry]);
    await page.waitForFunction(() => document.querySelector('h1') && document.querySelector('#root').dataset.renderOrigin === 'client'
      && document.querySelector('head link[rel=canonical][data-rh]') && !document.querySelector('#fixup-update-notice'));
    await page.waitForNetworkIdle({ idleTime: 500 });
    assert.equal(attempts.length, 2, JSON.stringify(attempts));
    assert.equal(attempts[1], attempts[0] + '?fixup-retry=1');
    const reports = await diagnostics();
    assert.equal(reports.length, 1);
    assert.equal(reports[0].load_result, 'recovered');
    assert.equal(reports[0].load_asset, attempts[0].split('/').pop());
    assert.notEqual(reports[0].load_build, 'unknown');
    assert.equal(await page.$$eval('#fixup-update-notice', list => list.length), 0);
    assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0].type), 'navigate');
  }
  transient = null;
  blocked = '/assets/About-';
  await page.goto(base + '/about');
  await page.waitForSelector('#root #fixup-update-notice button');
  assert.deepEqual((await diagnostics()).map(event => event.load_result), ['retry_failed']);
  assert.equal(await page.$$eval('[role=alert]', list => list.length), 1);
  blocked = '';
  await Promise.all([page.waitForNavigation(), page.click('#fixup-update-notice button')]);
  await page.waitForFunction(() => document.querySelector('h1') && !document.querySelector('#fixup-update-notice'));

  await page.setViewport({ width: 1440, height: 900 });
  for (blocked of ['/assets/MiniServiceMap-', '/assets/leaflet-']) {
    await page.goto(base + '/');
    await page.waitForFunction(() => document.body.innerText.includes('რუკა ვერ ჩაიტვირთა'));
    assert.equal(await page.$$eval('#fixup-update-notice', list => list.length), 0);
    assert.equal(await page.$$eval('h1', list => list.length), 1);
  }
  await page.setViewport({ width: 375, height: 812 });
  blocked = '';
  await page.goto(base + '/services');
  await page.waitForSelector('[data-catalogue-error] button');
  assert.equal(await page.evaluate(() => document.body.innerText.includes('სერვისები ვერ მოიძებნა')), false);
  failListings = false;
  await page.evaluate(() => document.fonts.ready);
  await page.waitForNetworkIdle({ idleTime: 300 });
  await page.$eval('[data-catalogue-error] button', button => button.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => {
    const button = document.querySelector('[data-catalogue-error] button');
    const { x, y, width, height } = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
  await page.locator('[data-catalogue-error] button').click();
  await page.waitForFunction(() => document.body.innerText.includes('სერვისები ვერ მოიძებნა'));
  assert.deepEqual((await diagnostics()).map(event => [event.load_kind,event.load_result]), [
    ['catalogue', 'failed'], ['catalogue', 'recovered'],
  ]);

  await page.goto(base + '/en/services');
  await page.waitForFunction(() => document.querySelector('head meta[name=robots][data-rh]')?.content.includes('max-image-preview'));
  for (const selector of ['link[rel=canonical]', 'meta[name=description]', 'meta[name=robots]', 'h1']) {
    assert.equal(await page.$$eval(selector, tags => tags.length), 1, selector);
  }

  const service = readdirSync(join(dist, 'service')).find(path =>
    readFileSync(join(dist, 'service', path, 'index.html'), 'utf8').includes('id="service-initial-data"'));
  assert.ok(service, 'Include at least one service detail page in PRERENDER_ROUTES');
  // Drop the background service refresh. The HTML must remain visible, with
  // a retry action instead of a permanent 404 or a hydration error.
  failListings = true;
  for (const warm of [false, true]) {
    await page.evaluate(warm => {
      const key = 'fuel-importers-cache-v2:en';
      if (warm) localStorage.setItem(key, JSON.stringify({
        ts: Date.now(), data: [{ name: 'Demo', fuelPrices: [{ fuelType: 'Premium', price: 2.99 }] }],
      }));
      else localStorage.removeItem(key);
    }, warm);
    await page.goto(base + '/service/' + service);
    await page.waitForNetworkIdle({ idleTime: 500 });
    await page.waitForSelector('[data-service-page-id] [data-catalogue-error]');
  }
  assert.deepEqual(errors, []);
  console.log('Passed worker, chunk recovery, catalogue retry, metadata and cold/warm service hydration checks.');
} finally {
  await browser.close();
  preview.close();
}
