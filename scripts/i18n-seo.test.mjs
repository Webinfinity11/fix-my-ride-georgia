import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import { computeI18nSitemapEntries, computeMultilingualBasePaths } from './update-i18n-sitemap.mjs';
import { buildLocalizedRouteMeta, extractDistAssets, renderStaticI18nHtml } from './write-i18n-seo-shells.mjs';
import { assertPageDocument, assertRouteDocument } from './prerender-resources.mjs';

async function loadTranslations() {
  const code = await readFile(new URL('../src/i18n/translations.ts', import.meta.url), 'utf8');
  const mod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } })
      .outputText,
    { exports: mod.exports, module: mod, URL, require: () => ({}) },
  );
  return mod.exports;
}

async function loadSolutionsAndTranslations(transExports) {
  const solCode = await readFile(new URL('../src/data/seo-solutions.ts', import.meta.url), 'utf8');
  const solMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(solCode, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } })
      .outputText,
    { exports: solMod.exports, module: solMod, require: () => ({}) },
  );

  const stCode = await readFile(new URL('../src/i18n/solutionTranslations.ts', import.meta.url), 'utf8');
  const stMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(stCode, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } })
      .outputText,
    {
      exports: stMod.exports,
      module: stMod,
      require: (id) => {
        if (id.includes('translations')) return transExports;
        if (id.includes('seo-solutions')) return solMod.exports;
        return {};
      },
    },
  );
  return { solutions: solMod.exports.SEO_SOLUTIONS, solutionTranslations: stMod.exports };
}

test('language detection, path localization, and 4-way hreflang keep Georgian default URLs untouched', async () => {
  const tr = await loadTranslations();

  assert.equal(tr.detectLangFromPathname('/'), 'ka');
  assert.equal(tr.detectLangFromPathname('/evakuatori/tbilisi'), 'ka');
  assert.equal(tr.detectLangFromPathname('/en'), 'en');
  assert.equal(tr.detectLangFromPathname('/en/category/vulkanizatsia'), 'en');
  assert.equal(tr.detectLangFromPathname('/ru'), 'ru');
  assert.equal(tr.detectLangFromPathname('/ru/fuel-prices/company/socar'), 'ru');

  // Georgian URLs never gain /ka prefix
  assert.equal(tr.localizePath('/', 'ka'), '/');
  assert.equal(tr.localizePath('/en/evakuatori/batumi', 'ka'), '/evakuatori/batumi');
  assert.equal(tr.localizePath('/evakuatori/batumi', 'en'), '/en/evakuatori/batumi');
  assert.equal(tr.localizePath('/evakuatori/batumi', 'ru'), '/ru/evakuatori/batumi');

  // Individual service & car model×service pages localize to /en/... and /ru/...
  assert.equal(tr.localizePath('/service/123-dzravis-sheketeba', 'en'), '/en/service/123-dzravis-sheketeba');
  assert.equal(tr.localizePath('/service/123-dzravis-sheketeba', 'ru'), '/ru/service/123-dzravis-sheketeba');
  assert.equal(tr.localizePath('/brand/volkswagen/model/id4/service/dashlilebi', 'en'), '/en/brand/volkswagen/model/id4/service/dashlilebi');
  assert.equal(tr.localizePath('/brand/toyota/model/priusv', 'ru'), '/ru/brand/toyota/model/priusv');
  assert.equal(tr.localizePath('/blog/some-article', 'ru'), '/blog/some-article');
  assert.equal(tr.localizePath('/category/vulkanizatsia/gldani', 'en'), '/category/vulkanizatsia/gldani');

  assert.deepEqual({ ...tr.getHreflangAlternates('https://fixup.ge/ru/category/vulkanizatsia') }, {
    ka: 'https://fixup.ge/category/vulkanizatsia',
    en: 'https://fixup.ge/en/category/vulkanizatsia',
    ru: 'https://fixup.ge/ru/category/vulkanizatsia',
  });
  assert.deepEqual({ ...tr.getHreflangAlternates('https://fixup.ge/service/55-test') }, {
    ka: 'https://fixup.ge/service/55-test',
    en: 'https://fixup.ge/en/service/55-test',
    ru: 'https://fixup.ge/ru/service/55-test',
  });
  assert.deepEqual({ ...tr.getHreflangAlternates('https://fixup.ge/blog/some-article') }, {
    ka: 'https://fixup.ge/blog/some-article',
  });
});

test('every single one of the 56 /servisi/:slug topics produces distinct native EN and RU SEO metadata', async () => {
  const tr = await loadTranslations();
  const { solutions, solutionTranslations } = await loadSolutionsAndTranslations(tr);

  assert.ok(solutions.length >= 53);
  const enTitles = new Set();
  const ruTitles = new Set();

  for (const topic of solutions) {
    const enView = solutionTranslations.getLocalizedSolution(topic, 'en');
    const ruView = solutionTranslations.getLocalizedSolution(topic, 'ru');

    assert.ok(enView.title.length > 15, `EN title missing for ${topic.slug}`);
    assert.ok(ruView.title.length > 15, `RU title missing for ${topic.slug}`);
    assert.equal(/[ა-ჰ]/.test(enView.title), false, `EN title leaked Georgian chars for ${topic.slug}: ${enView.title}`);
    assert.equal(/[ა-ჰ]/.test(ruView.title), false, `RU title leaked Georgian chars for ${topic.slug}: ${ruView.title}`);
    assert.equal(enView.faqs.length, 3);
    assert.equal(ruView.faqs.length, 3);

    enTitles.add(enView.metaTitle);
    ruTitles.add(ruView.metaTitle);
  }

  assert.equal(enTitles.size, solutions.length, 'Every EN solution page must have a unique metaTitle');
  assert.equal(ruTitles.size, solutions.length, 'Every RU solution page must have a unique metaTitle');
});

test('i18n sitemap generates 500+ unique EN & RU URLs with zero cross-sitemap duplicates and valid static SEO HTML shells', async () => {
  const tr = await loadTranslations();
  const { solutions, solutionTranslations } = await loadSolutionsAndTranslations(tr);
  const brands = JSON.parse(await readFile(new URL('../src/data/brand-pages.json', import.meta.url), 'utf8'));
  const cities = JSON.parse(await readFile(new URL('../src/data/cities.json', import.meta.url), 'utf8'));
  const fuelCompanies = JSON.parse(await readFile(new URL('../src/data/fuel-companies.json', import.meta.url), 'utf8'));
  const popCode = await readFile(new URL('../src/data/popular-models-seo.ts', import.meta.url), 'utf8');
  const popMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(popCode, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText,
    { exports: popMod.exports, module: popMod, require: () => ({}) },
  );
  const serviceTranslations = JSON.parse(
    await readFile(new URL('../src/data/service-translations.json', import.meta.url), 'utf8'),
  );

  const translatedIds = Object.keys(serviceTranslations);
  assert.ok(translatedIds.length >= 550, `Expected >=550 translated services, got ${translatedIds.length}`);
  for (const id of translatedIds) {
    assert.ok(serviceTranslations[id].name_en?.length >= 2, `Missing name_en for service ${id}`);
    assert.ok(serviceTranslations[id].name_ru?.length >= 2, `Missing name_ru for service ${id}`);
  }

  const basePaths = await computeMultilingualBasePaths();
  const entries = await computeI18nSitemapEntries();

  assert.ok(entries.length >= 2800, `Expected >=2800 i18n URLs including services & models, got ${entries.length}`);
  assert.equal(entries.length, basePaths.length * 2);

  const locs = entries.map((e) => e.loc);
  assert.equal(new Set(locs).size, locs.length, 'No duplicate URLs in i18n-sitemap.xml');
  assert.ok(locs.includes('https://fixup.ge/en'));
  assert.ok(locs.includes('https://fixup.ge/ru'));
  assert.ok(locs.includes('https://fixup.ge/en/evakuatori/tbilisi'));
  assert.ok(locs.includes('https://fixup.ge/ru/evakuatori/batumi'));
  assert.ok(locs.includes('https://fixup.ge/en/category/vulkanizatsia'));
  assert.ok(locs.includes('https://fixup.ge/ru/fuel-prices/company/socar'));
  assert.ok(locs.includes('https://fixup.ge/en/brand/volkswagen/model/id4/service/dashlilebi'));
  assert.ok(locs.includes('https://fixup.ge/ru/brand/toyota/model/priusv'));
  assert.ok(locs.some((l) => l.startsWith('https://fixup.ge/en/service/')));
  assert.ok(locs.some((l) => l.startsWith('https://fixup.ge/ru/service/')));

  // Verify static SEO shell passes prerender assertions (canonical, H1, >=5000 bytes, hreflang)
  const ctx = {
    translations: tr,
    solutions,
    solutionTranslations,
    popularModelsSeo: popMod.exports,
    cities,
    brandsBySlug: new Map(brands.map((b) => [b.slug, b])),
    fuelCompaniesBySlug: new Map(fuelCompanies.map((c) => [c.slug, c])),
    serviceTranslations,
    allServicePaths: ['/service/538-dazianebuli-salonis-sruli-aghdgena-chokhataurshi', '/service/500-radiatoris-sheketeba'],
  };
  const sampleAssets = {
    headAssets: '<link rel="stylesheet" crossorigin href="/assets/index-test.css">\n    <script type="module" crossorigin src="/assets/index-test.js"></script>',
    recoveryScript: '',
  };

  for (const [basePath, lang] of [
    ['/', 'en'],
    ['/', 'ru'],
    ['/service/538-dazianebuli-salonis-sruli-aghdgena-chokhataurshi', 'en'],
    ['/service/538-dazianebuli-salonis-sruli-aghdgena-chokhataurshi', 'ru'],
    ['/category/vulkanizatsia', 'en'],
    ['/category/dzravis-sheketeba/city/batumi', 'ru'],
    ['/evakuatori/tbilisi', 'ru'],
    ['/servisi/modzravi-vulkanizacia', 'en'],
    ['/brand/tesla', 'ru'],
    ['/brand/volkswagen/model/id4/service/dashlilebi', 'en'],
    ['/brand/toyota/model/priusv', 'ru'],
    ['/fuel-prices/company/socar', 'en'],
    ['/map/chargers', 'ru'],
  ]) {
    const meta = buildLocalizedRouteMeta(basePath, lang, ctx);
    const html = renderStaticI18nHtml(meta, basePath, lang, sampleAssets);
    assertPageDocument(html);
    assertRouteDocument(html, meta.route);
    assert.equal((html.match(/<link\b[^>]*\brel="canonical"/gi) || []).length, 1, 'Exactly 1 canonical tag in static shell');
    assert.equal((html.match(/<link\b[^>]*\bhreflang="/gi) || []).length, 4, 'Exactly 4 hreflang tags in static shell');
    assert.ok(html.includes(`hreflang="ka-ge"`));
    assert.ok(html.includes(`hreflang="en"`));
    assert.ok(html.includes(`hreflang="ru"`));
    assert.ok(html.includes(`hreflang="x-default"`));
  }

  // Live QA dictionary regressions: DB typo category, Tbilisi sub-districts, and fuel grades
  assert.equal(tr.translateCategoryName('კონდინციონერი (ფრეონი)', 'en'), 'Car A/C Recharge (Freon) & Repair');
  assert.equal(tr.translateCategoryName('კონდინციონერი (ფრეონი)', 'ru'), 'Заправка и ремонт автокондиционеров');
  assert.equal(tr.translateDistrictName('ვაზისუბანი', 'en'), 'Vazisubani');
  assert.equal(tr.translateDistrictName('ვაზისუბანი', 'ru'), 'Вазисубани');
  assert.equal(tr.translateDistrictName('ავლაბარი', 'en'), 'Avlabari');
  assert.equal(solutionTranslations.formatFuelProductLabel('ეფექტ სუპერი', undefined, 'en'), 'Efix Super');
  assert.equal(solutionTranslations.formatFuelProductLabel('ეფექტ სუპერი', undefined, 'ru'), 'Efix Супер');
  assert.equal(solutionTranslations.formatFuelProductLabel('ევრო დიზელი', undefined, 'en'), 'Euro Diesel');
});

test('localized pages keep the analytics block from index.html', async () => {
  const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const { headAssets } = extractDistAssets(indexHtml);
  assert.equal(headAssets.split("gtag('config', 'G-SHBK1B237B')").length, 2);
  assert.ok(headAssets.includes("zone !== 'Asia/Tbilisi'"), 'keeps the bot filter');
  assert.throws(() => extractDistAssets('<html></html>'), /Analytics/);
});
