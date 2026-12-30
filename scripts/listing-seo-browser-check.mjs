// Compare the unexecuted HTML with React after public reads. Block analytics,
// mutations and other outside requests. Run against a finished local build.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const server = createPreviewServer(resolve(process.argv[2] || 'dist'));
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = 'http://127.0.0.1:' + server.address().port;
const routes = process.argv.slice(3);
if (!routes.length) {
  for (const path of ['/service/110-tsivad-gastsoreba', '/service/546-tsivad-gastsoreba', '/category/diagnostika']) {
    for (const prefix of ['', '/en', '/ru']) routes.push(prefix + path);
  }
  routes.push('/mechanic/194-razvalis-gastsoreba', '/category/diagnostika/gldani', '/vacancy/27');
}
const browser = await puppeteer.launch({ headless: true });
const errors = [];
const snapshot = page => page.evaluate(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const crumbs = all('script[type="application/ld+json"]').flatMap(el => JSON.parse(el.textContent))
    .filter(item => item['@type'] === 'BreadcrumbList').map(item => item.itemListElement);
  return {
    title: document.title, language: document.documentElement.lang,
    descriptions: all('meta[name="description"]').map(el => el.content),
    canonical: all('link[rel="canonical"]').map(el => el.href),
    alternates: all('link[hreflang]').map(el => [el.hreflang, el.href]).sort(),
    noindex: all('meta[name="robots"]').some(el => /noindex/i.test(el.content)),
    crumbs: crumbs.map(list => list.map(({ name, item }) => [name.trim(), item])),
  };
});
try {
  const raw = await browser.newPage();
  const app = await browser.newPage();
  await raw.setJavaScriptEnabled(false);
  for (const page of [raw, app]) {
    page.on('pageerror', error => errors.push(error.message.slice(0, 150)));
    await page.setRequestInterception(true);
    page.on('request', request => {
      const url = new URL(request.url());
      const publicRead = url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/rest/v1/')
        && !url.pathname.includes('/rpc/') && ['OPTIONS', 'GET', 'HEAD'].includes(request.method());
      if (url.origin === base || publicRead) return request.continue();
      return request.abort();
    });
  }
  for (const path of routes) {
    await raw.goto(base + path, { waitUntil: 'domcontentloaded' });
    const expected = await snapshot(raw);
    assert.equal(expected.crumbs.length, 1, path);
    assert.deepEqual(expected.canonical, ['https://fixup.ge' + path]);
    await app.goto(base + path, { waitUntil: 'domcontentloaded' });
    await app.waitForSelector('main h1');
    await app.waitForNetworkIdle({ idleTime: 550, timeout: 20000 });
    const actual = await snapshot(app);
    assert.deepEqual(actual, expected, path);
    console.log('Matched', path);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
