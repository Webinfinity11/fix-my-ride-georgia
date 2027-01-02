// The host answers every unknown URL with the prerendered homepage (HTTP 200).
// This checks the guard in index.html: on another path the homepage's own head
// tags must be gone before the app's module script runs, and on "/" nothing changes.
// Run: node scripts/fallback-guard-browser-check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const guard = source.match(/<script>(?:(?!<\/script>)[\s\S])*__ssg_guard__[\s\S]*?<\/script>/)?.[0];
assert.ok(guard, 'guard script found in index.html');

const page = (stamp) => `<!doctype html><html lang="ka" data-ssg="${stamp}"><head><meta charset="utf-8">${guard}
<title>HOME TITLE</title>
<meta name="description" content="home" data-rh="true"><meta name="robots" content="index, follow" data-rh="true">
<link rel="canonical" href="https://fixup.ge" data-rh="true"><link rel="alternate" hreflang="en" href="https://fixup.ge/en" data-rh="true">
<meta property="og:url" content="https://fixup.ge" data-rh="true"><meta property="og:title" content="home" data-rh="true">
<script type="application/ld+json" data-rh="true">{"@type":"WebSite"}</script>
<script type="application/ld+json">{"@type":"Organization"}</script>
</head><body><div id="root"><main><h1>home</h1></main></div>
<script type="application/json" id="service-initial-data">{}</script>
<script type="module">
  window.__seen = {
    title: document.title,
    managed: document.head.querySelectorAll('[data-rh]').length,
    organization: document.head.querySelectorAll('script[type="application/ld+json"]').length,
    data: Boolean(document.getElementById('service-initial-data')),
    hidden: getComputedStyle(document.querySelector('#root > *')).display === 'none',
  };
  // What Helmet does on its first commit must survive: the guard may not run again.
  const robots = document.createElement('meta');
  robots.name = 'robots'; robots.content = 'noindex, nofollow'; robots.setAttribute('data-rh', 'true');
  document.head.appendChild(robots);
</script></body></html>`;

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  const open = async (path, stamp) => {
    const tab = await browser.newPage();
    await tab.setRequestInterception(true);
    tab.on('request', (request) => request.url() === `https://fixup.test${path}`
      ? request.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: page(stamp) })
      : request.abort());
    await tab.goto(`https://fixup.test${path}`, { waitUntil: 'load' });
    const seen = await tab.evaluate(() => window.__seen);
    const after = await tab.evaluate(() => [...document.head.querySelectorAll('meta[name=robots]')].map((node) => node.content));
    await tab.close();
    return { seen, after };
  };

  const unknown = await open('/no-such-page', '/');
  assert.deepEqual(unknown.seen, { title: 'FixUp.ge', managed: 0, organization: 1, data: true, hidden: true });
  assert.deepEqual(unknown.after, ['noindex, nofollow']);

  const nested = await open('/service/999999-gone', '/');
  assert.equal(nested.seen.managed, 0);

  const home = await open('/', '/');
  assert.deepEqual(home.seen, { title: 'HOME TITLE', managed: 7, organization: 2, data: true, hidden: false });
  assert.deepEqual(home.after, ['index, follow', 'noindex, nofollow']);

  const trailing = await open('/about/', '/about');
  assert.equal(trailing.seen.managed, 7);
  console.log('fallback guard: ok');
} finally {
  await browser.close();
}
