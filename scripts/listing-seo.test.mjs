import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from 'cheerio';
import { buildPage, createContext, loadCopyModules } from './write-ka-seo-shells.mjs';
import { buildLocalizedRouteMeta, renderStaticI18nHtml } from './write-i18n-seo-shells.mjs';
import { variantIds } from './service-variants.mjs';
import { addAlternates } from './sitemap-alternates.mjs';
import { serviceIndexable } from './catalogue-routes.mjs';

const copy = await loadCopyModules();
const category = { id: 17, name: 'დიაგნოსტიკა' };
const service = {
  id: 9001, name: 'დიაგნოსტიკა', city: 'თბილისი', district: 'გლდანი', category_id: 17,
  mechanic_id: 'public', mechanic_profiles: { profiles: { first_name: 'გიორგი', last_name: 'აბაშიძე' } },
  description: 'კომპიუტერული დიაგნოსტიკა', photos: [], car_brands: [],
};
const make = (extra = {}) => createContext(copy, {
  services: [service], categories: [category], mechanics: [], seo: [], ...extra,
}, { cities: [] });

test('listing metadata uses translated location and provider, retaining Georgian editorial overrides', () => {
  const ctx = make({ seo: [{ page_id: '9001', meta_title: 'ავტორის სათაური', meta_description: 'ავტორის აღწერა' }] });
  const row = ctx.services[0];
  const page = buildPage(row.path, ctx);
  assert.equal(page.title, 'ავტორის სათაური');
  assert.equal(page.description, 'ავტორის აღწერა');
  const en = copy.listingSeo(row, 'en', { name_en: 'Diagnostics' });
  assert.match(en.title, /Diagnostics.*Tbilisi.*Gldani.*Giorgi/);
  assert.doesNotMatch(en.description, /verified|book|undefined|null/i);
  const other = copy.listingSeo({ ...row, district: 'საბურთალო' }, 'en', { name_en: 'Diagnostics' });
  assert.notEqual(en.title, other.title);
  assert.notEqual(en.description, other.description);
  assert.match(copy.listingSeo(row, 'ru').title, /Тбилиси/);
});

test('public labels avoid repeated surnames and the displayed translation keeps paragraph breaks', () => {
  const row = { ...service, mechanic: { first_name: '2M Color', last_name: 'color' } };
  const meta = copy.listingSeo(row, 'en', { name_en: 'Car paint', description_en: 'First.\n\nSecond.' });
  assert.match(meta.title, /2M Color \| FixUp$/);
  assert.match(meta.description, /First\. Second\.$/);
  assert.equal(meta.body, 'First.\n\nSecond.');
});

test('only providers with indistinguishable listings get a reference number', () => {
  const rows = [service, { ...service, id: 9002, name: 'სხვა' }, { ...service, id: 9003, mechanic_id: 'other' }];
  assert.deepEqual(variantIds(rows, {}), []);
  assert.deepEqual(variantIds(rows, { 9001: { name_en: 'Same' }, 9002: { name_en: ' Same  ' } }), [9001, 9002]);
});

test('localized service shell and React use the same fields and matching category breadcrumb', () => {
  const catalogue = make();
  const row = catalogue.services[0];
  const tr = { name_en: 'Diagnostics </script><strong>test</strong>', description_en: 'Diagnostics and inspection' };
  const ctx = { catalogue, translations: copy, serviceTranslations: { 9001: tr }, servicePaths: new Set([row.path]) };
  const meta = buildLocalizedRouteMeta(row.path, 'en', ctx);
  const expected = copy.listingSeo(row, 'en', tr);
  assert.equal(meta.title, expected.title);
  assert.equal(meta.description, expected.description);
  const $ = load(renderStaticI18nHtml(meta, row.path, 'en', { headAssets: '', recoveryScript: '' }));
  assert.equal($('h1').text(), tr.name_en);
  assert.equal($('nav[aria-label=Breadcrumb] a').last().attr('href'), '/en/category/diagnostika');
  const schema = JSON.parse($('script[type="application/ld+json"][data-rh]').html());
  assert.deepEqual(schema.itemListElement.map(item => item.name), meta.crumbs.map(crumb => crumb.name));
  assert.equal(schema.itemListElement.at(-1).item, meta.canonical);
});

test('district shells honor city boundaries and the catalogue exposes distinct category links', () => {
  const ctx = make();
  assert.ok(buildPage('/category', ctx).sections.join('').includes('/category/diagnostika'));
  const edited = make({ categories: [{ ...category, seo_meta_title: 'ახალი სათაური' }] });
  assert.equal(buildPage('/category/diagnostika', edited).title, 'ახალი სათაური');
  const district = buildPage('/category/diagnostika/gldani', ctx);
  assert.ok(district.index);
  assert.match(district.h1, /გლდანში/);
  assert.ok(district.sections.join('').includes(ctx.services[0].path));
  assert.equal(buildPage('/category/diagnostika/unknown', ctx), null);
  assert.equal(buildPage('/category/diagnostika/gldani', make({ services: [{ ...service, city: 'ბათუმი' }] })).index, false);
});

test('active listings and thin listings agree across sitemap and page', () => {
  for (const patch of [{}, { name: '' }, { is_active: false }, { description: '' }, { category_id: null },
    { description: '', photos: ['photo'] }, { description: '', name: 'ა'.repeat(28) }]) {
    const row = { ...service, ...patch };
    assert.equal(serviceIndexable(row), copy.isServiceIndexable(row));
  }
});

test('alternate synchronization is idempotent and preserves image and video data', () => {
  const xml = '<urlset xmlns="test"><url><loc>https://fixup.ge/</loc><xhtml:link rel="alternate"/><video:video>test</video:video></url></urlset>';
  const entries = new Map([['https://fixup.ge/', '<xhtml:link hreflang="en" href="https://fixup.ge/en"/>']]);
  const synced = addAlternates(xml, entries);
  assert.equal(addAlternates(synced, entries), synced);
  assert.match(synced, /xmlns:xhtml=/);
  assert.match(synced, /hreflang="en"/);
  assert.match(synced, /<video:video>test/);
});
