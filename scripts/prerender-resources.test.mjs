import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { cleanPrerenderResources, injectLcpImagePreload } from './prerender-resources.mjs';

const appCSS = '<link rel="stylesheet" crossorigin href="/assets/index.css">';
const mapCSS = '<link rel="stylesheet" crossorigin="" href="/assets/leaflet.css">';
const analytics = '<script async="" src="https://www.googletagmanager.com/gtag/js?id=G-SHBK1B237B"></script>';
const appModule = '<link rel="modulepreload" crossorigin href="/assets/react.js">';
const lazyModules = '<link rel="modulepreload" as="script" crossorigin="" href="/assets/Index.js">'
  + '<link rel="modulepreload" as="script" crossorigin="" href="/assets/map-vendor.js">';
const shell = appModule + appCSS + '<script type="module" src="/assets/index.js"></script>'
  + '<script>window.addEventListener("load", loadAnalytics)</script>'
  + '<link rel="preload" href="/fonts/georgian.woff2" as="font">'
  + '<script type="application/ld+json">{"@type":"CollectionPage"}</script>';

test('snapshots exclude analytics and lazy route downloads while keeping the app and SEO', () => {
  const clean = cleanPrerenderResources(shell + analytics + mapCSS + lazyModules + analytics, shell);
  assert.equal(clean, shell);
  assert.equal(cleanPrerenderResources(clean, shell), shell);
});

test('runtime toast CSS is omitted while app and critical styles stay available', () => {
  const source = '<style>body{margin:0}</style><style type="text/css">[data-sonner-toaster]{position:fixed}</style>';
  assert.equal(cleanPrerenderResources(source, shell), '<style>body{margin:0}</style>');
});

test('the LCP preload appears before CSS and is escaped and replaced on recapture', () => {
  const source = '<head><meta name="viewport" content="width=device-width"><style>body{margin:0}</style></head>';
  const first = injectLcpImagePreload(source, '/image.webp?width=400&quality=70');
  assert.ok(first.indexOf('data-category-lcp') < first.indexOf('<style>'));
  assert.ok(first.includes('width=400&amp;quality=70'));
  const refreshed = injectLcpImagePreload(first, '/new.webp');
  assert.equal((refreshed.match(/data-category-lcp/g) || []).length, 1);
  assert.ok(!refreshed.includes('/image.webp'));
});

test('analytics loader schedules one script even when replayed by a snapshot', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const loader = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(([, code]) => code).find(code => code.includes('window.dataLayer'));
  assert.ok(loader);
  for (const existing of [false, true]) {
    const scheduled = [];
    const appended = [];
    const context = vm.createContext({
      window: { addEventListener: (_event, cb) => cb() },
      dataLayer: [],
      // The loader only runs for non-automated browsers on Georgian time.
      navigator: {},
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'Asia/Tbilisi' }) }) },
      document: {
        querySelector: () => existing || appended.length > 0,
        createElement: () => ({}),
        head: { appendChild: script => appended.push(script) },
      },
      setTimeout: cb => scheduled.push(cb),
    });
    vm.runInContext(loader, context);
    vm.runInContext(loader, context);
    scheduled.forEach(cb => cb());
    assert.equal(appended.length, existing ? 0 : 1);
  }
});

test('homepage module hints run only at the root, including with SPA fallback hosting', () => {
  const hint = '<link rel="modulepreload" as="script" href="/assets/Index-f00.js">';
  const page = '<head>' + shell + hint + hint + '<link rel="modulepreload" href="https://thirdparty.example/test.js"></head>';
  const generated = cleanPrerenderResources(page, shell, '/');
  const script = generated.match(/<script id="home-modules">([\s\S]*?)<\/script>/)[1];
  for (const pathname of ['/', '/services', '/chat', '/en', '/category/demo']) {
    const hints = [];
    vm.runInNewContext(script, {location:{pathname},document:{createElement:()=>({}),head:{appendChild:el=>hints.push(el.href)}}});
    assert.deepEqual(hints,pathname === '/' ? ['/assets/Index-f00.js'] : []);
  }
  assert.equal(cleanPrerenderResources(page,shell,'/services').includes('home-modules'),false);
});

test('catalogue hints stay local to the captured language and exclude deferred translations', () => {
  const module = '<link rel="modulepreload" href="/assets/ServicesDetail-new.js">';
  const translations = '<link rel="modulepreload" href="/assets/service-translations-abc.js">';
  for (const route of ['/services','/en/services','/ru/services']) {
    const html = cleanPrerenderResources('<head>'+shell+module+module+translations+'</head>',shell,route);
    const script = html.match(/<script id="catalogue-modules">([\s\S]*?)<\/script>/)[1];
    for (const pathname of [route,'/','/chat','/services']) {
      const hints = [];
      vm.runInNewContext(script,{location:{pathname},document:{createElement:()=>({}),head:{appendChild:el=>hints.push(el.href)}}});
      assert.deepEqual(hints,pathname === route ? ['/assets/ServicesDetail-new.js'] : []);
    }
  }
});

test('listing hints stay on the matching path and exclude optional widgets', () => {
  const links = ['ServiceDetail', 'map-vendor', 'ServiceReviews', 'service-translations', 'LocalizedServiceGuides']
    .map(name => `<link rel="modulepreload" href="/assets/${name}-abc.js">`).join('');
  const route = '/service/100-example';
  const page = '<head>' + shell + links + '</head>';
  const html = cleanPrerenderResources(page, shell, route);
  const code = html.match(/<script id="listing-modules">([\s\S]*?)<\/script>/)[1];
  for (const pathname of [route, '/', '/service/200-example', '/en/service/100-example']) {
    const hints = [];
    vm.runInNewContext(code, {
      location: {pathname},
      document: {createElement: () => ({}), head: {appendChild: link => hints.push(link.href)}},
    });
    assert.deepEqual(hints, pathname === route ? ['/assets/ServiceDetail-abc.js'] : []);
  }
  assert.ok(!cleanPrerenderResources(page, shell, '/service/1-bad<>').includes('listing-modules'));
});
