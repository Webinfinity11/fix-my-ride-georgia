import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildPage, createContext, loadCopyModules, readPageHead, renderPage } from './write-ka-seo-shells.mjs';
import { assertPageDocument, assertRouteDocument } from './prerender-resources.mjs';

const cities = JSON.parse(await readFile(new URL('../src/data/cities.json', import.meta.url), 'utf8'));
const shell = (await readFile(new URL('../index.html', import.meta.url), 'utf8'));
const copy = await loadCopyModules();
const service = (id, extra = {}) => ({
  id, name: `Toyota Prius ${id}`, description: 'ჰიბრიდული ბატარეის დიაგნოსტიკა და შეკეთება', price_from: 50, price_to: 90,
  city: 'თბილისი', district: 'გლდანი', car_brands: ['Toyota'], vehicle_models: [{ brand: 'Toyota', model: 'Prius' }],
  on_site_service: false, rating: null, photos: [], category_id: 17, mechanic_id: 'm1', is_active: true,
  mechanic_profiles: { display_id: 5, profiles: { first_name: 'გიორგი', last_name: 'გიორგაძე' } }, ...extra,
});
const context = (services = [service(1), service(2)]) => createContext(copy, {
  services, seo: [],
  categories: [{ id: 17, name: 'დიაგნოსტიკა', description: null }],
  mechanics: [{ id: 'm1', first_name: 'გიორგი', last_name: 'გიორგაძე', city: 'თბილისი', district: 'გლდანი', mechanic_profiles: { display_id: 5, description: 'აღწერა', rating: null, review_count: 0, specialization: null, experience_years: 3 } }],
}, { cities });

const ROUTES = [
  '/city/tbilisi', '/category/diagnostika/city/tbilisi', '/brand/toyota', '/brand/toyota/gldani',
  '/brand/toyota/model/prius', '/brand/toyota/model/prius/service/diagnostika',
  '/brand/toyota/model/prius/service/diagnostika/district/gldani',
  '/service/1-toyota-prius-1', '/mechanic/5-giorgi-giorgadze', `/servisi/${copy.SEO_SOLUTIONS[0].slug}`, '/evakuatori/tbilisi',
];

test('every Georgian template gets its own indexable document', () => {
  const ctx = context();
  const titles = new Set();
  for (const route of ROUTES) {
    const page = buildPage(route, ctx);
    assert.ok(page, route);
    const html = renderPage(shell, route, page, { alternates: { en: `https://fixup.ge/en${route}` } });
    assertPageDocument(html);
    assertRouteDocument(html, route);
    assert.ok(html.includes(`<html lang="ka" data-ssg="${route}">`), route);
    assert.equal(html.match(/<title>/g).length, 1, route);
    assert.equal(html.match(/name="description"/g).length, 1, route);
    assert.equal(html.match(/<meta property="og:url"/g).length, 1, route);
    assert.equal(html.match(/hreflang="/g).length, 3, route);
    assert.ok(html.includes('G-SHBK1B237B'), `${route} keeps analytics`);
    assert.equal(readPageHead(html).noindex, false, route);
    assert.doesNotMatch(html.slice(html.indexOf('id="root"')).replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' '), /undefined|null|NaN/, route);
    titles.add(readPageHead(html).title);
  }
  assert.equal(titles.size, ROUTES.length);
});

test('unknown entities never receive a page', () => {
  const ctx = context();
  for (const route of ['/city/atlantis', '/category/none/city/tbilisi', '/brand/none', '/brand/toyota/none', '/brand/toyota/model/prius/service/none',
    '/service/99-gone', '/service/1-old-name', '/mechanic/99-gone', '/servisi/none', '/evakuatori/none']) {
    assert.equal(buildPage(route, ctx), null, route);
  }
});

test('thin pages carry the same noindex rule as the app', () => {
  const ctx = context([service(3, { name: 'ზეთი', description: '', photos: [] })]);
  assert.equal(buildPage('/service/3-zeti', ctx).index, false);
  assert.equal(buildPage('/city/batumi', ctx).index, false);
  assert.equal(buildPage('/brand/bmw/gldani', ctx).index, false);
});

test('listing text cannot inject markup, scripts or replacement patterns', () => {
  const ctx = context([service(4, { name: "</script><img src=x> $& $'", description: '<b onclick="x">$1</b>' })]);
  const { path } = ctx.services[0];
  const html = renderPage(shell, path, buildPage(path, ctx));
  assert.ok(!html.includes('<img src=x>') && !html.includes('<b onclick'));
  assert.ok(html.includes('&lt;/script&gt;&lt;img src=x&gt; $&amp;'));
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(json));
});
