import { readFile, writeFile } from 'node:fs/promises';
import { assertLeafSitemapIndex } from './sync-sitemap-index.mjs';

// Reuse the locale sitemap's declarations on Georgian entries, including the
// same service URLs in the video sitemap. Do not change upstream lastmod dates.
export function addAlternates(xml, groups) {
  let changed = false;
  const result = xml.replace(/<url>[\s\S]*?<\/url>/g, entry => {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const links = groups.get(loc);
    if (!links) return entry;
    changed = true;
    return entry.replace(/\s*<xhtml:link\b[^>]*\/>/g, '').replace('</loc>', () => '</loc>' + links);
  });
  if (!changed || result.includes('xmlns:xhtml=')) return result;
  return result.replace('<urlset ', '<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml" ');
}

export async function syncAlternates(dist) {
  const index = await readFile(new URL('sitemap_index.xml', dist), 'utf8');
  const translations = await readFile(new URL('i18n-sitemap.xml', dist), 'utf8');
  const groups = new Map();
  for (const [entry] of translations.matchAll(/<url>[\s\S]*?<\/url>/g)) {
    const ka = entry.match(/hreflang="ka-ge" href="([^"]+)"/)?.[1];
    const links = entry.match(/<xhtml:link\b[^>]*\/>/g);
    if (!ka || links?.length !== 4) throw new Error('Incomplete translated sitemap entry');
    groups.set(ka, links.join(''));
  }
  for (const sitemap of assertLeafSitemapIndex(index)) {
    const path = new URL(sitemap).pathname.slice(1);
    if (path === 'i18n-sitemap.xml') continue;
    const file = new URL(path, dist);
    const xml = await readFile(file, 'utf8');
    const updated = addAlternates(xml, groups);
    if (updated !== xml) await writeFile(file, updated);
  }
}
