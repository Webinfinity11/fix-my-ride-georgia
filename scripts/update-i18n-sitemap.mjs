// Generate public/i18n-sitemap.xml for all English (/en/*) and Russian (/ru/*)
// public hubs and catalogues with 4-way bidirectional xhtml:link hreflang tags,
// and register https://fixup.ge/i18n-sitemap.xml in public/sitemap_index.xml.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const root = new URL('../', import.meta.url);

function loadTsModule(relPath) {
  return readFile(new URL(relPath, root), 'utf8').then((code) => {
    const transpiled = ts.transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const exports = {};
    const module = { exports };
    vm.runInNewContext(transpiled, { exports, module, require: () => ({}) });
    return module.exports;
  });
}

async function readPathnamesFromSitemap(relXmlPath) {
  const url = new URL(relXmlPath, root);
  if (!existsSync(url)) return [];
  const xml = await readFile(url, 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => {
      try {
        return new URL(m[1].trim()).pathname.replace(/\/+$/, '') || '/';
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function cataloguePaths(kind) {
  const leaves = await readdir(new URL('public/', root));
  const files = leaves.filter(name => new RegExp(`^${kind}-sitemap\\d*\\.xml$`).test(name)).sort();
  return (await Promise.all(files.map(name => readPathnamesFromSitemap('public/' + name)))).flat();
}

export async function computeMultilingualBasePaths() {
  const [
    citiesRaw,
    brandsRaw,
    fuelLandingsRaw,
    fuelCompaniesRaw,
    solutionsMod,
    popularModelsMod,
    categoryPaths,
    cityPaths,
    modelPathsFromSitemap,
    servicePaths,
  ] = await Promise.all([
    readFile(new URL('src/data/cities.json', root), 'utf8'),
    readFile(new URL('src/data/brand-pages.json', root), 'utf8'),
    readFile(new URL('src/data/fuel-landings.json', root), 'utf8'),
    readFile(new URL('src/data/fuel-companies.json', root), 'utf8'),
    loadTsModule('src/data/seo-solutions.ts'),
    loadTsModule('src/data/popular-models-seo.ts'),
    cataloguePaths('category'),
    readPathnamesFromSitemap('public/city-sitemap.xml'),
    readPathnamesFromSitemap('public/model-sitemap.xml'),
    cataloguePaths('service'),
  ]);

  const cities = JSON.parse(citiesRaw);
  const brands = JSON.parse(brandsRaw);
  const fuelLandings = JSON.parse(fuelLandingsRaw);
  const fuelCompanies = JSON.parse(fuelCompaniesRaw);
  const seoSolutions = solutionsMod.SEO_SOLUTIONS || [];
  const popularModelPaths = popularModelsMod.getAllPopularModelPaths ? popularModelsMod.getAllPopularModelPaths() : [];
  const dbModelPaths = modelPathsFromSitemap.filter((p) =>
    /^\/brand\/[a-z0-9-]+\/model\/[a-z0-9]+(?:\/service\/[a-z0-9-]+)?$/.test(p),
  );

  // Only parent /category/:slug pages (exclude 2-segment Tbilisi district subpages)
  const parentCategories = categoryPaths.filter((p) => /^\/category\/[a-z0-9-]+$/.test(p));
  // Active /city/:slug and /category/:cat/city/:city from city-sitemap.xml
  const activeLocations = cityPaths.filter(
    (p) => /^\/city\/[a-z0-9-]+$/.test(p) || /^\/category\/[a-z0-9-]+\/city\/[a-z0-9-]+$/.test(p),
  );
  // All indexable individual service detail pages from service-sitemap.xml
  const activeServices = servicePaths.filter((p) => /^\/service\/[a-z0-9-]+$/.test(p));

  const candidates = [
    '/',
    '/services',
    '/category',
    ...parentCategories,
    ...activeLocations,
    '/brand',
    ...brands.map((b) => `/brand/${b.slug}`),
    ...popularModelPaths,
    ...dbModelPaths,
    '/evakuatori',
    ...cities.map((c) => `/evakuatori/${c.slug}`),
    '/servisi',
    ...seoSolutions.map((s) => `/servisi/${s.slug}`),
    '/fuel-importers',
    ...fuelLandings.map((f) => `/fuel-prices/${f.slug}`),
    ...fuelCompanies.map((c) => `/fuel-prices/company/${c.slug}`),
    '/map',
    '/map/chargers',
    '/map/stations',
    '/request',
    '/about',
    '/contact',
    ...activeServices,
  ];

  const seen = new Set();
  const uniqueBasePaths = [];
  for (const p of candidates) {
    if (seen.has(p)) continue;
    seen.add(p);
    uniqueBasePaths.push(p);
  }
  return uniqueBasePaths;
}

export async function computeI18nSitemapEntries() {
  const basePaths = await computeMultilingualBasePaths();
  const entries = [];
  for (const base of basePaths) {
    const kaHref = `https://fixup.ge${base === '/' ? '/' : base}`;
    const enHref = `https://fixup.ge/en${base === '/' ? '' : base}`;
    const ruHref = `https://fixup.ge/ru${base === '/' ? '' : base}`;
    for (const loc of [enHref, ruHref]) {
      entries.push({ loc, kaHref, enHref, ruHref });
    }
  }
  return entries;
}

async function main() {
  const entries = await computeI18nSitemapEntries();
  const file = new URL('public/i18n-sitemap.xml', root);
  const previous = existsSync(file) ? await readFile(file, 'utf8') : '';
  const previousLocs = [...previous.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const currentLocs = entries.map((e) => e.loc);
  const now = new Date().toISOString();
  const changed = JSON.stringify(previousLocs) !== JSON.stringify(currentLocs);

  if (changed || !existsSync(file)) {
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<?xml-stylesheet type="text/xsl" href="//fixup.ge/main-sitemap.xsl"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
      entries
        .map(
          (e) =>
            `  <url>` +
            `<loc>${e.loc}</loc>` +
            `<lastmod>${now}</lastmod>` +
            `<xhtml:link rel="alternate" hreflang="ka-ge" href="${e.kaHref}"/>` +
            `<xhtml:link rel="alternate" hreflang="en" href="${e.enHref}"/>` +
            `<xhtml:link rel="alternate" hreflang="ru" href="${e.ruHref}"/>` +
            `<xhtml:link rel="alternate" hreflang="x-default" href="${e.kaHref}"/>` +
            `</url>`,
        )
        .join('\n') +
      `\n</urlset>\n`;
    await writeFile(file, xml);
  }

  const indexFile = new URL('public/sitemap_index.xml', root);
  let indexXml = await readFile(indexFile, 'utf8');
  if (!indexXml.includes('https://fixup.ge/i18n-sitemap.xml')) {
    indexXml = indexXml.replace(
      '</sitemapindex>',
      `  <sitemap><loc>https://fixup.ge/i18n-sitemap.xml</loc><lastmod>${now}</lastmod></sitemap>\n</sitemapindex>`,
    );
    await writeFile(indexFile, indexXml);
  } else if (changed) {
    indexXml = indexXml.replace(
      /(<loc>https:\/\/fixup\.ge\/i18n-sitemap\.xml<\/loc>\s*<lastmod>)[^<]+/,
      `$1${now}`,
    );
    await writeFile(indexFile, indexXml);
  }

  console.log(`[i18n sitemap] ${entries.length} EN & RU multilingual URLs ready`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
