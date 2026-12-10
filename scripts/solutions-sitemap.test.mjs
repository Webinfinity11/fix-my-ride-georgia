import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { computeSolutionUrls } from './update-solutions-sitemap.mjs';
import { buildBlogSitemapEntries } from './update-blog-sitemap.mjs';

test('blog sitemap merges 5 editorial pillar posts without duplicating DB slugs', async () => {
  const entries = await buildBlogSitemapEntries([
    { slug: 'existing-db-post', updated_at: '2026-06-12T12:00:00Z', featured_image: null },
  ]);
  assert.equal(entries.length, 6);
  assert.ok(entries.some((e) => e.loc === 'https://fixup.ge/blog/minebis-damuqeba-kanoni-protsentebi-da-jarima-saqartveloshi'));
  assert.ok(entries.some((e) => e.loc === 'https://fixup.ge/blog/teqinspeqtireba-co-norma-parebis-gastsoreba-da-momzadeba'));
  assert.ok(entries.some((e) => e.loc === 'https://fixup.ge/blog/elektromobilis-datenvis-pasi-da-ufaso-damtenebi-tbilisshi'));
  assert.ok(entries.some((e) => e.loc === 'https://fixup.ge/blog/karobkashi-zetis-shetsvla-avtomatika-variatori-dsg-gzamkvlevi'));
  assert.ok(entries.some((e) => e.loc === 'https://fixup.ge/blog/hibriduli-avtomobilis-movla-prius-fusion-volt-elementebi-da-egr'));
  for (const e of entries) {
    if (e.image) assert.ok(e.image.startsWith('https://fixup.ge/') || e.image.startsWith('http'));
  }
});

test('solutions sitemap includes evacuator, 24/7 hubs, and popular model pages with zero cross-sitemap duplicates', async () => {
  const urls = await computeSolutionUrls();
  assert.ok(urls.includes('https://fixup.ge/evakuatori'));
  assert.ok(urls.includes('https://fixup.ge/evakuatori/tbilisi'));
  assert.ok(urls.includes('https://fixup.ge/evakuatori/batumi'));
  assert.ok(urls.includes('https://fixup.ge/servisi'));
  assert.ok(urls.includes('https://fixup.ge/servisi/modzravi-vulkanizacia'));
  assert.ok(urls.includes('https://fixup.ge/servisi/khelosani-gamodzakhebit'));
  assert.ok(urls.includes('https://fixup.ge/brand/tesla/model/model3'));
  assert.ok(urls.includes('https://fixup.ge/brand/tesla/model/model3/service/dashlilebi'));
  assert.ok(urls.includes('https://fixup.ge/brand/toyota/model/prius/service/hibriduli-sistema'));
  assert.equal(new Set(urls).size, urls.length, 'must not contain internal duplicates');

  for (const other of ['public/static-sitemap.xml', 'public/brand-sitemap.xml', 'public/city-sitemap.xml']) {
    const xml = await readFile(new URL(`../${other}`, import.meta.url), 'utf8');
    const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    for (const u of urls) {
      assert.equal(locs.has(u), false, `${u} must not duplicate ${other}`);
    }
  }
});
