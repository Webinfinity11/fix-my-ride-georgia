// Generate public/solutions-sitemap.xml for 24/7 emergency hubs, evacuator pages,
// concierge-backed brand/category hubs, and popular Georgian car model × service pages,
// strictly deduplicated against all other leaf sitemaps.
import { readFile, writeFile } from 'node:fs/promises';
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

async function readLocs(relXmlPath) {
  const url = new URL(relXmlPath, root);
  if (!existsSync(url)) return new Set();
  const xml = await readFile(url, 'utf8');
  return new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()));
}

export async function computeSolutionUrls() {
  const [citiesRaw, brandsRaw, solutionsMod, popularModelsMod] = await Promise.all([
    readFile(new URL('src/data/cities.json', root), 'utf8'),
    readFile(new URL('src/data/brand-pages.json', root), 'utf8'),
    loadTsModule('src/data/seo-solutions.ts'),
    loadTsModule('src/data/popular-models-seo.ts'),
  ]);

  const cities = JSON.parse(citiesRaw);
  const brands = JSON.parse(brandsRaw);
  const seoSolutions = solutionsMod.SEO_SOLUTIONS || [];
  const modelPaths = popularModelsMod.getAllPopularModelPaths ? popularModelsMod.getAllPopularModelPaths() : [];

  // Collect URLs already listed in other leaf sitemaps to avoid cross-sitemap duplicates
  const existing = new Set();
  for (const leaf of [
    'public/static-sitemap.xml',
    'public/category-sitemap.xml',
    'public/brand-sitemap.xml',
    'public/model-sitemap.xml',
    'public/city-sitemap.xml',
  ]) {
    for (const loc of await readLocs(leaf)) existing.add(loc);
  }

  const candidatePaths = [
    '/en',
    '/evakuatori',
    ...cities.map((c) => `/evakuatori/${c.slug}`),
    '/servisi',
    ...seoSolutions.map((s) => `/servisi/${s.slug}`),
    ...brands.map((b) => `/brand/${b.slug}`),
    ...modelPaths,
  ];

  const uniqueUrls = [];
  const seen = new Set();
  for (const p of candidatePaths) {
    const loc = `https://fixup.ge${p}`;
    if (seen.has(loc) || existing.has(loc)) continue;
    seen.add(loc);
    uniqueUrls.push(loc);
  }
  return uniqueUrls;
}

async function main() {
  const urls = await computeSolutionUrls();
  const file = new URL('public/solutions-sitemap.xml', root);
  const previous = existsSync(file) ? await readFile(file, 'utf8') : '';
  const previousUrls = [...previous.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const now = new Date().toISOString();
  const changed = JSON.stringify(previousUrls) !== JSON.stringify(urls);

  if (changed) {
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<?xml-stylesheet type="text/xsl" href="//fixup.ge/main-sitemap.xsl"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls.map((loc) => `  <url><loc>${loc}</loc><lastmod>${now}</lastmod></url>`).join('\n') +
      `\n</urlset>\n`;
    await writeFile(file, xml);
  }

  const indexFile = new URL('public/sitemap_index.xml', root);
  let indexXml = await readFile(indexFile, 'utf8');
  if (!indexXml.includes('https://fixup.ge/solutions-sitemap.xml')) {
    indexXml = indexXml.replace(
      '</sitemapindex>',
      `  <sitemap><loc>https://fixup.ge/solutions-sitemap.xml</loc><lastmod>${now}</lastmod></sitemap>\n</sitemapindex>`,
    );
    await writeFile(indexFile, indexXml);
  } else if (changed) {
    indexXml = indexXml.replace(
      /(<loc>https:\/\/fixup\.ge\/solutions-sitemap\.xml<\/loc>\s*<lastmod>)[^<]+/,
      `$1${now}`,
    );
    await writeFile(indexFile, indexXml);
  }

  console.log(`[solutions sitemap] ${urls.length} unique programmatic SEO URLs ready`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
