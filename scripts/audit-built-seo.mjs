// Read-only coverage check. Missing documents can be intentional SPA fallbacks
// when the prerender budget expires. They are not HTTP 404s. Use --strict
// for a full-coverage build that must also have unique titles and descriptions.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { load } from 'cheerio';
import { assertLeafSitemapIndex } from './sync-sitemap-index.mjs';

const dist = resolve(process.argv[2] || 'dist');
const read = file => readFileSync(file, 'utf8');
const sitemaps = assertLeafSitemapIndex(read(join(dist, 'sitemap_index.xml')));
const routes = new Set();
const issues = [];
const site = 'https://fixup.ge';
const clusters = new Set();
const declarations = [];
const normalize = value => value?.replace(/\/$/, '');
const baseOf = path => path.replace(/^\/(en|ru)(?=\/|$)/, '') || '/';
function links($, elements) {
  return elements.toArray().map(el => [$(el).attr('hreflang')?.toLowerCase(), normalize($(el).attr('href'))]);
}
function expectedLinks(base) {
  const suffix = base === '/' ? '' : base;
  return [['ka-ge', site + suffix], ['en', site + '/en' + suffix], ['ru', site + '/ru' + suffix], ['x-default', site + suffix]];
}
function validLinks(actual, base) {
  return actual.length === 4 && expectedLinks(base).every(([lang, url]) =>
    actual.some(([key, href]) => key === lang && href === url));
}
for (const sitemap of sitemaps) {
  const $ = load(read(join(dist, new URL(sitemap).pathname)), { xml: true });
  $('url > loc').each((_, el) => {
    const route = new URL($(el).text()).pathname;
    routes.add(route);
    if (baseOf(route) !== route) clusters.add(baseOf(route));
    declarations.push({ route, sitemap, alternates: links($, $(el).siblings('[hreflang]')) });
  });
}
for (const { route, sitemap, alternates } of declarations) {
  const base = baseOf(route);
  if (clusters.has(base) && !validLinks(alternates, base)) issues.push({ route, sitemap, problems: ['sitemap hreflang'] });
}
const incompleteClusters = [];
for (const base of clusters) {
  const paths = expectedLinks(base).slice(0, 3).map(([, url]) => new URL(url).pathname);
  if (paths.some(path => !routes.has(path))) issues.push({ route: base, problems: ['missing language in sitemap'] });
  if (paths.some(path => !existsSync(join(dist, decodeURIComponent(path), 'index.html')))) incompleteClusters.push(base);
}
let breadcrumbsChecked = 0;
const tidy = text => (text ?? '').replace(/\s+/g, ' ').trim();
function checkBreadcrumbs($, route, schemas, problems) {
  const nav = $('nav[aria-label="breadcrumb" i]').first();
  const required = /^\/(?:service|category|vacancy)(?:\/|$)|^\/mechanic\//.test(baseOf(route));
  if (!required && !nav.length) return;
  if (!nav.length || schemas.length !== 1) {
    problems.push('breadcrumb missing or repeated');
    return;
  }
  const items = schemas[0].itemListElement;
  const anchors = nav.find('a[href]').toArray();
  const end = nav.find('[aria-current="page"]').first();
  const last = end.length ? end : nav.find('span').last();
  const visible = anchors.map(el => [tidy($(el).text()), new URL($(el).attr('href'), site).href]);
  visible.push([tidy(last.text()), site + route]);
  breadcrumbsChecked++;
  if (items?.length !== visible.length || visible.some(([name, url], i) =>
    items[i].position !== i + 1 || tidy(items[i].name) !== name || normalize(items[i].item) !== normalize(url))) {
    problems.push('visible breadcrumb differs from schema');
  }
}
const fallbacks = [];
const titles = new Map();
const descriptions = new Map();
function group(map, text, route) {
  if (!map.has(text)) map.set(text, []);
  map.get(text).push(route);
}
for (const route of routes) {
  const file = join(dist, decodeURIComponent(route), 'index.html');
  if (!existsSync(file)) {
    fallbacks.push(route);
    continue;
  }
  const $ = load(read(file), { xml: { xmlMode: false } });
  $('noscript').remove();
  const problems = [];
  const title = $('head title').text().trim();
  const description = $('head meta[name=description]').attr('content')?.trim();
  if ($('head title').length !== 1 || !title) problems.push('title');
  if ($('head meta[name=description]').length !== 1 || !description) problems.push('description');
  if ($('h1').length !== 1 || !$('h1').text().trim()) problems.push('h1');
  const canonical = $('head link[rel=canonical]');
  if (canonical.length !== 1 || canonical.attr('href')?.replace(/\/$/, '') !== ('https://fixup.ge' + route).replace(/\/$/, '')) problems.push('canonical');
  const robots = $('head meta[name=robots]');
  if (robots.length > 1 || /noindex/i.test(robots.attr('content') || '')) problems.push('robots');
  const base = baseOf(route);
  const alternates = links($, $('head link[rel=alternate][hreflang]'));
  if (clusters.has(base) && !validLinks(alternates, base)) problems.push('hreflang');
  if (!clusters.has(base) && alternates.some(([lang]) => lang === 'ru' || lang === 'en')) problems.push('unscheduled alternate');
  const breadcrumbs = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const schema = JSON.parse($(el).html());
      for (const node of [schema].flat()) if (node?.['@type'] === 'BreadcrumbList') breadcrumbs.push(node);
    } catch { problems.push('invalid JSON-LD'); }
  });
  checkBreadcrumbs($, route, breadcrumbs, problems);
  if (problems.length) issues.push({ route, problems });
  if (title) group(titles, title, route);
  if (description) group(descriptions, description, route);
}
const duplicates = map => [...map.values()].filter(paths => paths.length > 1);
const duplicateTitles = duplicates(titles);
const duplicateDescriptions = duplicates(descriptions);
const summary = {
  sitemaps: sitemaps.length, routes: routes.size, documents: routes.size - fallbacks.length,
  languageGroups: clusters.size, incompleteLanguageGroups: incompleteClusters.length, breadcrumbsChecked,
  fallbacks: fallbacks.length, issues: issues.length,
  duplicateTitleGroups: duplicateTitles.length, pagesWithDuplicateTitles: duplicateTitles.flat().length,
  duplicateDescriptionGroups: duplicateDescriptions.length, pagesWithDuplicateDescriptions: duplicateDescriptions.flat().length,
};
console.log(JSON.stringify({ summary, issues, duplicateTitles, duplicateDescriptions, incompleteClusters, fallbacks }, null, 2));
if (issues.length || (process.argv.includes('--strict') &&
  (fallbacks.length || duplicateTitles.length || duplicateDescriptions.length))) process.exitCode = 1;
