// Refresh public/blog-sitemap.xml combining live published Supabase blog_posts
// and static editorial pillar articles from src/data/editorial-blog-posts.ts.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';
import { createClient } from '@supabase/supabase-js';

const root = new URL('../', import.meta.url);
const SITE_URL = 'https://fixup.ge';

const xmlEscape = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function isoLastmod(input) {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().replace('Z', '+00:00');
  return d.toISOString().replace('Z', '+00:00');
}

async function loadEditorialPosts() {
  const code = await readFile(new URL('src/data/editorial-blog-posts.ts', root), 'utf8');
  const transpiled = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  const module = { exports };
  vm.runInNewContext(transpiled, { exports, module, require: () => ({}) });
  return module.exports.EDITORIAL_BLOG_POSTS || [];
}

export async function buildBlogSitemapEntries(dbPosts = []) {
  const editorial = await loadEditorialPosts();
  const bySlug = new Map();

  for (const post of dbPosts) {
    if (!post?.slug) continue;
    bySlug.set(post.slug, post);
  }
  for (const post of editorial) {
    if (!post?.slug || bySlug.has(post.slug)) continue;
    bySlug.set(post.slug, post);
  }

  return [...bySlug.values()]
    .sort((a, b) => new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0))
    .map((p) => {
      const loc = `${SITE_URL}/blog/${p.slug}`;
      const img = p.featured_image
        ? p.featured_image.startsWith('/')
          ? `${SITE_URL}${p.featured_image}`
          : p.featured_image
        : null;
      return {
        loc,
        lastmod: isoLastmod(p.updated_at || p.published_at || p.created_at),
        image: img && img.startsWith('http') ? img : null,
      };
    });
}

async function main() {
  const source = await readFile(new URL('src/integrations/supabase/client.ts', root), 'utf8');
  const url = source.match(/SUPABASE_URL = "([^"]+)"/)?.[1];
  const key = source.match(/SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)?.[1];
  if (!url || !key) throw new Error('Public Supabase client configuration unavailable');

  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: dbPosts, error } = await client
    .from('blog_posts')
    .select('slug, updated_at, published_at, created_at, featured_image')
    .eq('status', 'published')
    .order('published_at', { ascending: false });
  if (error) throw error;

  const entries = await buildBlogSitemapEntries(dbPosts || []);
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<?xml-stylesheet type="text/xsl" href="//fixup.ge/main-sitemap.xsl"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
    `        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n` +
    `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n` +
    `        xmlns:xhtml="http://www.w3.org/1999/xhtml"\n` +
    `        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n` +
    entries
      .map(
        (e) =>
          `  <url>\n` +
          `    <loc>${xmlEscape(e.loc)}</loc>\n` +
          `    <xhtml:link rel="alternate" hreflang="ka-ge" href="${xmlEscape(e.loc)}" />\n` +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(e.loc)}" />\n` +
          `    <lastmod>${e.lastmod}</lastmod>` +
          (e.image
            ? `\n    <image:image>\n      <image:loc>${xmlEscape(e.image)}</image:loc>\n    </image:image>`
            : '') +
          `\n  </url>`,
      )
      .join('\n') +
    `\n</urlset>\n`;

  const file = new URL('public/blog-sitemap.xml', root);
  const previous = existsSync(file) ? await readFile(file, 'utf8') : '';
  if (previous !== xml) {
    await writeFile(file, xml);
    const now = new Date().toISOString();
    const indexFile = new URL('public/sitemap_index.xml', root);
    const indexXml = await readFile(indexFile, 'utf8');
    await writeFile(
      indexFile,
      indexXml.replace(/(<loc>https:\/\/fixup\.ge\/blog-sitemap\.xml<\/loc>\s*<lastmod>)[^<]+/, `$1${now}`),
    );
  }
  console.log(`[blog sitemap] ${entries.length} published blog posts ready`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
