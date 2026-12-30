#!/usr/bin/env node
// Static HTML for every Georgian catalogue page (cities, brands, models,
// services, mechanics, /servisi and /evakuatori).
//
// Puppeteer captures richer snapshots but stops at its time budget, and the
// host answers uncaptured URLs with dist/index.html, i.e. the homepage. This
// step runs BEFORE prerender.mjs, while dist/index.html is still the empty app
// shell, and gives each route its own title, canonical, heading, text and links.
// prerender.mjs then overwrites the routes it manages to capture.
//
// Copy comes from the same modules the React pages use. Strings that live
// inside page components are repeated here: keep them in sync with
// LocationLanding, BrandLanding, ModelLanding, ServiceDetail, MechanicProfile,
// EvacuatorLanding and SeoSolutionLanding.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { locationRoutes } from './location-routes.mjs';
import { prepareServiceSnapshot } from './service-prerender.mjs';
import { assertPageDocument, assertRouteDocument } from './prerender-resources.mjs';
import { getSnapshotCSS } from './snapshot-css.mjs';

const root = new URL('../', import.meta.url);
// Vite's own esbuild, resolved through Vite so no extra dependency is needed.
const { build } = createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild');
const SITE = 'https://fixup.ge';
const PHONE = '+995 574 04 79 94';
const LIST_LIMIT = 24;

const esc = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = data => `<script type="application/ld+json" data-rh="true">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const one = value => (Array.isArray(value) ? value[0] : value);
const readJson = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));

/** Bundle the app's own copy helpers for Node; data clients are never needed. */
export async function loadCopyModules() {
  const src = fileURLToPath(new URL('src/', root));
  const entry = [
    '@/utils/listingSeo', '@/utils/categoryContent', '@/utils/categoryOverrides', '@/utils/seoUtils', '@/utils/slugUtils', '@/utils/seoQuality', '@/utils/categorySubtitles',
    '@/utils/districts', '@/utils/brandContent', '@/utils/carBrands', '@/utils/serviceModels',
    '@/data/popular-models-seo', '@/data/seo-solutions',
  ].map(id => `export * from '${id}';`).join('\n')
    + `\nexport { getLocalizedSolution } from '@/i18n/solutionTranslations';`
    + `\nexport { UI_STRINGS, getHreflangAlternates } from '@/i18n/translations';`;
  const result = await build({
    stdin: { contents: entry, resolveDir: src, loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'silent',
    alias: { '@': src.replace(/\/$/, '') },
    plugins: [{
      name: 'no-data-clients',
      setup(api) {
        api.onResolve({ filter: /^@\/(?:integrations\/supabase\/client|lib\/serviceMetadata)$/ }, ({ path }) => ({ path, namespace: 'stub' }));
        api.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: 'export const supabase = null; export const getPublicServiceCategories = () => { throw new Error("not available at build time"); };',
        }));
      },
    }],
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}

/** Public rows only, read with the same anonymous client as the website. */
export async function fetchPublicData() {
  const source = await readFile(new URL('src/integrations/supabase/client.ts', root), 'utf8');
  const client = createClient(
    source.match(/SUPABASE_URL = "([^"]+)"/)[1],
    source.match(/SUPABASE_PUBLISHABLE_KEY = "([^"]+)"/)[1],
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const readAll = async query => {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await query().range(from, from + 999);
      if (error) throw new Error(error.message);
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  };
  const [services, categories, mechanics, seo, vacancies] = await Promise.all([
    readAll(() => client.from('mechanic_services').select('id,name,description,price_from,price_to,city,district,car_brands,vehicle_models,on_site_service,rating,photos,category_id,mechanic_id,is_active,mechanic_profiles(display_id,profiles(first_name,last_name))').eq('is_active', true).order('id')),
    // Match getPublicServiceCategories even before optional editorial columns exist.
    readAll(() => client.from('service_categories').select('*').order('id')),
    readAll(() => client.from('profiles').select('id,first_name,last_name,city,district,mechanic_profiles!inner(display_id,description,rating,review_count,specialization,experience_years)').eq('role', 'mechanic').order('id')),
    readAll(() => client.from('seo_metadata').select('page_type,page_id,meta_title,meta_description,h1_title,h2_description').eq('page_type', 'service').order('page_id')),
    readAll(() => client.from('mechanic_vacancies').select('id,title,description,profiles!mechanic_vacancies_mechanic_id_fkey(first_name,last_name,city,district)').eq('is_active', true).order('id')),
  ]);
  return { services, categories, mechanics, seo, vacancies };
}

export function createContext(copy, data, { cities, images = {} }) {
  const categoriesById = new Map(data.categories.map(c => [c.id, c]));
  const services = data.services.map(row => {
    const info = one(row.mechanic_profiles);
    const profile = one(info?.profiles);
    return {
      ...row,
      category: categoriesById.get(row.category_id) || null,
      models: copy.normalizeModels(row.vehicle_models),
      mechanic: profile,
      mechanicName: `${profile?.first_name || 'უცნობი'} ${profile?.last_name || 'ხელოსანი'}`,
      mechanicPath: info?.display_id
        ? `/mechanic/${copy.createMechanicSlug(info.display_id, profile?.first_name, profile?.last_name)}` : null,
      path: `/service/${copy.createServiceSlug(row.id, row.name || '')}`,
    };
  });
  return {
    copy, cities, images, services,
    categories: data.categories.map(c => ({ ...c, slug: copy.createCategorySlug(c.name) })),
    vacancies: data.vacancies ?? [],
    servicesById: new Map(services.map(s => [s.id, s])),
    mechanicsByDisplayId: new Map(data.mechanics.map(m => [one(m.mechanic_profiles)?.display_id, m])),
    seoById: new Map(data.seo.map(row => [String(row.page_id), row])),
    indexableLocations: new Set(locationRoutes(data.services, data.categories).indexable),
  };
}

const price = service => {
  const from = service.price_from > 0 ? service.price_from : null;
  const to = service.price_to > 0 ? service.price_to : null;
  if (from && to && from !== to) return `${from}-${to} ₾`;
  return from || to ? `${from || to} ₾` : '';
};
const place = service => [service.city, service.district].filter(Boolean).join(', ');
const providers = services => new Set(services.map(s => s.mechanic_id).filter(Boolean)).size;

// Section builders return ready HTML; every database value goes through esc().
const links = (heading, items) => items.length ? `<section class="space-y-3"><h2 class="text-lg font-bold">${esc(heading)}</h2><div class="flex flex-wrap gap-2">${
  items.map(([href, label]) => `<a class="rounded-lg border px-3 py-1.5 text-sm text-primary" href="${esc(href)}">${esc(label)}</a>`).join('')}</div></section>` : '';
const serviceList = (heading, services) => services.length ? `<section class="space-y-3"><h2 class="text-lg font-bold">${esc(heading)}</h2><ul class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">${
  services.slice(0, LIST_LIMIT).map(s => `<li class="rounded-2xl border bg-card p-4"><a class="font-semibold text-primary" href="${esc(s.path)}">${esc(s.name)}</a><p class="text-sm text-muted-foreground">${
    esc([place(s), price(s)].filter(Boolean).join(' · '))}</p></li>`).join('')}</ul></section>` : '';
const list = (heading, items) => items?.length ? `<section class="rounded-2xl border bg-card p-5 space-y-3"><h2 class="text-lg font-bold">${esc(heading)}</h2><ul class="list-disc pl-5 space-y-1.5 text-sm">${
  items.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>` : '';
const prices = (heading, rows) => rows?.length ? `<section class="rounded-2xl border bg-card p-5 space-y-3"><h2 class="text-lg font-bold">${esc(heading)}</h2><table class="w-full text-sm text-left"><tbody>${
  rows.map(row => `<tr class="border-b"><td class="py-2.5 pr-2">${esc(row.work)}</td><td class="py-2.5 pl-2 text-right font-semibold">${esc(row.price)}</td></tr>`).join('')}</tbody></table></section>` : '';
const questions = (heading, faqs) => faqs?.length ? `<section class="rounded-2xl border bg-card p-5 space-y-4"><h2 class="text-lg font-bold">${esc(heading)}</h2>${
  faqs.map(f => `<div><h3 class="text-sm font-semibold">${esc(f.question ?? f.q)}</h3><p class="text-sm text-muted-foreground">${esc(f.answer ?? f.a)}</p></div>`).join('')}</section>` : '';

function categoryPage(route, ctx) {
  if (route === '/category') return {
    title: 'სერვისის კატეგორიები - FixUp.ge',
    description: 'ყველა ავტოსერვისის კატეგორია ერთ ადგილას. აირჩიეთ სასურველი სერვისი და იპოვეთ საუკეთესო მექანიკოსები.',
    h1: 'რა გჭირდება? — ავტოსერვისის კატეგორიები საქართველოში',
    lead: 'აირჩიეთ სასურველი სერვისი და იპოვეთ ავტოხელოსანი თქვენს უბანში.',
    index: true, crumbs: [[ctx.copy.UI_STRINGS.ka.categories, route]],
    sections: [links('კატეგორიები', ctx.categories.map(c => [`/category/${c.slug}`, c.name]))],
  };
  const match = route.match(/^\/category\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/);
  if (!match) return null;
  const { copy, categories, services } = ctx;
  const category = categories.find(row => row.slug === match[1]);
  const district = copy.getDistrictBySlug(match[2]);
  if (!category || (match[2] && !district)) return null;
  const all = services.filter(item => item.category_id === category.id);
  const matching = district ? all.filter(item => item.city === 'თბილისი' && item.district === district.name) : all;
  const lead = copy.getCategorySubtitle(category, district);
  const override = copy.CATEGORY_OVERRIDES[category.name];
  const path = `/category/${category.slug}`;
  const districts = copy.DISTRICTS.filter(d => d !== district && all.some(item => item.city === 'თბილისი' && item.district === d.name));
  const activeCities = ctx.cities.filter(city => ctx.indexableLocations.has(`${path}/city/${city.slug}`));
  return {
    ...copy.categoryMeta(category.name, matching.length, 'ka', lead, district, {
      seo_meta_title: category.seo_meta_title ?? override?.seo_meta_title,
      seo_meta_description: category.seo_meta_description ?? override?.seo_meta_description,
    }),
    h1: `${category.name} ${district?.nameLocative || 'საქართველოში'}`,
    lead, index: !district || matching.length > 0,
    crumbs: [[copy.UI_STRINGS.ka.categories, '/category'], [category.name, path], ...(district ? [[district.name, route]] : [])],
    sections: [
      serviceList('მომსახურებები', matching),
      links('თბილისის უბნები', districts.map(d => [`${path}/${d.slug}`, d.name])),
      links('ქალაქები', activeCities.map(city => [`${path}/city/${city.slug}`, city.name])),
      links('სხვა კატეგორიები', categories.filter(c => c !== category).map(c => [`/category/${c.slug}`, c.name])),
    ],
  };
}

function locationPage(route, ctx) {
  const match = route.match(/^(?:\/category\/([a-z0-9-]+))?\/city\/([a-z0-9-]+)$/);
  if (!match) return null;
  const { copy, cities, categories, services } = ctx;
  const ui = copy.UI_STRINGS.ka;
  const city = cities.find(c => c.slug === match[2]);
  const category = match[1] ? categories.find(c => c.slug === match[1]) : null;
  if (!city || (match[1] && !category)) return null;
  const local = services.filter(s => s.city?.trim() === city.name);
  const matching = category ? local.filter(s => s.category_id === category.id) : local;
  const heading = category ? `${category.name} ${city.locative}` : `ავტოსერვისები ${city.locative}`;
  const counts = new Map();
  for (const s of local) if (s.category_id != null) counts.set(s.category_id, (counts.get(s.category_id) || 0) + 1);
  return {
    title: `${heading} — ხელოსნები და მომსახურება | FixUp`,
    description: `${heading}. ${matching.length} აქტიური სერვისი, ${providers(matching)} მიმწოდებელი. ${category ? copy.getCategorySubtitle(category) : 'კატეგორიები, ხელოსნების მისამართები და მითითებული ფასები FixUp-ზე.'}`,
    h1: heading,
    lead: category ? copy.getCategorySubtitle(category)
      : `${city.name} — მოძებნეთ ავტოხელოსანი მომსახურების კატეგორიის მიხედვით, შეადარეთ მითითებული ფასები და მისამართები.`,
    index: ctx.indexableLocations.has(route),
    crumbs: [[ui.services, '/services'], [city.name, `/city/${city.slug}`], ...(category ? [[category.name, route]] : [])],
    sections: [
      serviceList(`სერვისები ${city.locative}`, matching),
      links(`კატეგორიები ${city.locative}`, categories.filter(c => counts.has(c.id) && c.id !== category?.id)
        .sort((a, b) => counts.get(b.id) - counts.get(a.id))
        .map(c => [`/category/${c.slug}/city/${city.slug}`, `${c.name} (${counts.get(c.id)})`])),
      category ? links('სხვა ქალაქები', [[`/category/${category.slug}`, `${category.name} ყველა ქალაქში`],
        ...cities.filter(c => c.slug !== city.slug && services.some(s => s.category_id === category.id && s.city?.trim() === c.name))
          .map(c => [`/category/${category.slug}/city/${c.slug}`, `${category.name} ${c.locative}`])]) : '',
    ],
  };
}

function modelLinks(brand, ctx, currentPath) {
  const { copy, services } = ctx;
  const found = new Map();
  for (const model of copy.getPopularModelsByBrandSlug(brand.slug)) {
    found.set(copy.modelPath(brand.slug, model.slug), `${model.modelKa} (${brand.name} ${model.model})`);
    for (const slug of model.serviceSlugs) found.set(copy.modelPath(brand.slug, model.slug, slug), `${model.model} — ${copy.getModelServiceLabel(slug, 'ka')}`);
  }
  for (const s of services) {
    if (!s.car_brands?.includes(brand.name)) continue;
    for (const model of s.models.filter(m => m.brand === brand.name)) {
      const add = (path, label) => { if (!found.has(path)) found.set(path, label); };
      add(copy.modelPath(brand.slug, model.slug), `${brand.nameKa} ${model.model}`);
      if (!s.category) continue;
      const slug = copy.createCategorySlug(s.category.name);
      add(copy.modelPath(brand.slug, model.slug, slug), `${model.model} — ${s.category.name}`);
      const district = copy.DISTRICTS.find(d => d.name === s.district);
      if (district) add(copy.modelPath(brand.slug, model.slug, slug, district.slug), `${model.model} — ${s.category.name} ${district.nameLocative}`);
    }
  }
  found.delete(currentPath);
  return links(`${brand.nameKaGen} მოდელები და პოპულარული სერვისები`, [...found]);
}

function brandPage(route, ctx) {
  const match = route.match(/^\/brand\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/);
  if (!match) return null;
  const { copy, services } = ctx;
  const ui = copy.UI_STRINGS.ka;
  const brand = copy.getBrandBySlug(match[1]);
  const district = copy.getDistrictBySlug(match[2]);
  if (!brand || (match[2] && !district)) return null;
  const inScope = services.filter(s => s.car_brands?.includes(brand.name));
  const local = district ? inScope.filter(s => s.district === district.name) : inScope;
  const specialists = local.filter(s => copy.isSpecialist(s.car_brands));
  const generalists = local.filter(s => !copy.isSpecialist(s.car_brands));
  const loc = district ? ` ${district.nameLocative}` : '';
  const heading = `${brand.nameKaGen} ავტოსერვისი${loc}`;
  const districts = copy.DISTRICTS.filter(d => d.slug !== district?.slug
    && inScope.some(s => s.district === d.name && copy.isSpecialist(s.car_brands)));
  return {
    title: `${heading} — ხელოსნები${district ? '' : ' საქართველოში'} | FixUp`,
    description: `${brand.nameKaGen} (${brand.name}) მანქანის შეკეთება${loc} — ${specialists.length} შესაბამისი მომსახურება, ${providers(specialists)} მიმწოდებელი. ფასები, შეფასებები და ონლაინ ჯავშანი FixUp-ის პლატფორმაზე.`,
    h1: heading,
    lead: `იპოვეთ ${brand.nameKa} (${brand.name}) მარკის ხელოსანი${loc} — შეადარეთ მომსახურებები, მითითებული ფასები და მისამართები.`,
    index: !district || specialists.length >= copy.BRAND_MIN_SPECIALISTS,
    crumbs: [[ui.brands, '/brand'], [brand.nameKa, `/brand/${brand.slug}`], ...(district ? [[district.name, route]] : [])],
    sections: [
      serviceList(`${brand.nameKaGen} სპეციალისტები${loc}`, specialists),
      serviceList(`ასევე ემსახურება ${brand.nameKa} მარკას`, generalists.slice(0, 12)),
      // Repository copy with its own links, not user input.
      `<section class="prose max-w-none">${copy.getBrandIntro(brand, specialists.length)}</section>`,
      questions('ხშირად დასმული კითხვები', copy.getBrandFAQ(brand)),
      modelLinks(brand, ctx),
      links(`${brand.nameKaGen} ხელოსანი უბნების მიხედვით`, districts.map(d => [`/brand/${brand.slug}/${d.slug}`, `${brand.nameKa} ${d.nameLocative}`])),
    ],
  };
}

function modelPage(route, ctx) {
  const match = route.match(/^\/brand\/([a-z0-9-]+)\/model\/([a-z0-9]{1,64})(?:\/service\/([a-z0-9-]+)(?:\/district\/([a-z0-9-]+))?)?$/);
  if (!match) return null;
  const [, brandSlug, slug, categorySlug, districtSlug] = match;
  const { copy, services, categories } = ctx;
  const ui = copy.UI_STRINGS.ka;
  const brand = copy.getBrandBySlug(brandSlug);
  const district = copy.getDistrictBySlug(districtSlug);
  const category = categorySlug ? categories.find(c => c.slug === categorySlug) : null;
  if (!brand || (districtSlug && !district) || (categorySlug && !category)) return null;
  const candidates = services.filter(s => s.car_brands?.includes(brand.name)
    && (!category || s.category_id === category.id) && (!district || s.district === district.name));
  const isModel = m => m.brand === brand.name && m.slug === slug;
  const exact = candidates.filter(s => s.models.some(isModel));
  const popularModel = copy.getPopularModelSeo(brand.slug, slug);
  const catalogModel = copy.modelsForBrand(brand.name).find(m => copy.modelSlug(m.model) === slug);
  const model = exact.flatMap(s => s.models).find(isModel)?.model || popularModel?.model || catalogModel?.model || slug;
  const aliases = (catalogModel?.aliases || [slug]).map(a => a.toLowerCase());
  const rest = candidates.filter(s => !exact.includes(s));
  const named = rest.filter(s => aliases.some(a => a && `${s.name} ${s.description || ''}`.toLowerCase().includes(a)));
  const related = [...named, ...rest.filter(s => !named.includes(s) && copy.isSpecialist(s.car_brands))].slice(0, 12);
  const shown = exact.length ? exact : related;
  const content = copy.buildLocalizedModelServiceSeoContent({
    brandName: brand.name, brandKa: brand.nameKa, model, popularModel, categorySlug,
    categoryName: category?.name, districtLocative: district?.nameLocative,
  }, 'ka');
  const label = popularModel?.modelKa || `${brand.nameKa} ${model}`;
  const modelRoute = copy.modelPath(brand.slug, slug);
  return {
    title: content.metaTitle,
    description: shown.length
      ? `${content.h1}: ${shown.length} შესაბამისი სერვისი FixUp-ზე. ${content.leadKa.slice(0, 110)} ტელ: ${PHONE}.`
      : `${content.leadKa.slice(0, 135)} დაგვირეკეთ FixUp-ის ცხელ ხაზზე: ${PHONE}.`,
    h1: content.h1,
    lead: content.leadKa,
    index: exact.length > 0 || (!district && Boolean(popularModel || catalogModel)),
    crumbs: [[ui.brands, '/brand'], [brand.nameKa, `/brand/${brand.slug}`], [`${brand.name} ${model}`, modelRoute], ...(category ? [[category.name, route]] : [])],
    faqs: content.faqs,
    sections: [
      serviceList(exact.length ? `${label} — დადასტურებული სერვისები (${exact.length})` : `${brand.nameKaGen} სპეციალისტები${category ? ` (${category.name})` : ''}`, shown),
      list(`რას მოიცავს ${label}-ის ${category?.name || 'სერვისი და დიაგნოსტიკა'}?`, content.checklistKa),
      prices(`სავარაუდო ფასები (${brand.name} ${model})`, content.priceRows),
      questions(`ხშირად დასმული კითხვები — ${content.h1}`, content.faqs),
      modelLinks(brand, ctx, route),
    ],
  };
}

function servicePage(route, ctx) {
  const id = route.match(/^\/service\/(\d+)(?:-|$)/)?.[1];
  const service = id && ctx.servicesById.get(Number(id));
  if (!service || service.path !== route) return null;
  const { copy, services, cities } = ctx;
  const seo = ctx.seoById.get(id);
  const meta = copy.listingSeo(service, 'ka', undefined, seo);
  const category = service.category;
  const categoryPath = category && `/category/${copy.createCategorySlug(category.name)}`;
  const city = cities.find(c => c.name === service.city?.trim());
  const cost = price(service);
  const siblings = services.filter(s => s.id !== service.id && s.category_id === service.category_id);
  const nearby = [...siblings.filter(s => s.city === service.city), ...siblings.filter(s => s.city !== service.city)];
  const start = nearby.findIndex(s => s.id > service.id);
  const related = [...nearby.slice(Math.max(start, 0)), ...nearby.slice(0, Math.max(start, 0))].slice(0, 6);
  const image = ctx.images[service.photos?.[0]] || '';
  const brands = copy.brandsForService(service.car_brands);
  return {
    title: meta.title, description: meta.description,
    h1: seo?.h1_title || service.name,
    lead: seo?.h2_description || place(service),
    index: copy.isServiceIndexable(service),
    crumbs: [['სერვისები', '/services'], ...(category ? [[category.name, categoryPath]] : []), [service.name, route]],
    image, imageAlt: service.name,
    ogImage: service.photos?.[0],
    sections: [
      `<section class="space-y-3"><p class="text-lg font-bold">${esc(cost || 'ფასი შეთანხმებით')}</p><h2 class="text-lg font-bold">აღწერა</h2><p class="leading-relaxed whitespace-pre-line">${
        esc(service.description || 'დეტალური აღწერა არ არის მითითებული.')}</p></section>`,
      links('ხელოსანი და მიმართულება', [
        ...(service.mechanicPath ? [[service.mechanicPath, service.mechanicName]] : []),
        ...(category ? [[categoryPath, category.name]] : []),
        ...(category && city ? [[`${categoryPath}/city/${city.slug}`, `${category.name} ${city.locative}`]] : []),
        ...brands.map(b => [`/brand/${b.slug}`, `${b.nameKaGen} ავტოსერვისი`]),
      ]),
      serviceList('მსგავსი სერვისები', related),
    ],
  };
}

function vacancyPage(route, ctx) {
  const id = route.match(/^\/vacancy\/(\d+)$/)?.[1];
  const vacancy = id && ctx.vacancies.find(item => item.id === Number(id));
  const provider = one(vacancy?.profiles);
  if (!vacancy || !provider) return null;
  const meta = ctx.copy.vacancySeo(vacancy, provider);
  return {
    ...meta, h1: vacancy.title, lead: meta.label, index: true, ogType: 'article',
    crumbs: [['ვაკანსიები', '/vacancies'], [vacancy.title, route]],
    sections: [
      vacancy.description ? `<section><h2>სამუშაოს აღწერა</h2><p class="whitespace-pre-line">${esc(vacancy.description)}</p></section>` : '',
      links('სხვა ვაკანსიები', ctx.vacancies.filter(item => item.id !== vacancy.id && one(item.profiles))
        .slice(0, 6).map(item => [`/vacancy/${item.id}`, item.title])),
    ],
  };
}

function mechanicPage(route, ctx) {
  const id = route.match(/^\/mechanic\/(\d+)(?:-|$)/)?.[1];
  const mechanic = id && ctx.mechanicsByDisplayId.get(Number(id));
  if (!mechanic) return null;
  const { copy, services } = ctx;
  const info = one(mechanic.mechanic_profiles);
  if (`/mechanic/${copy.createMechanicSlug(info.display_id, mechanic.first_name, mechanic.last_name)}` !== route) return null;
  const own = services.filter(s => s.mechanic_id === mechanic.id);
  // The React page interpolates both columns; an empty surname must not print "null".
  const name = [mechanic.first_name, mechanic.last_name].filter(Boolean).join(' ').trim();
  const data = { name, city: mechanic.city, district: mechanic.district, rating: info.rating, review_count: info.review_count, specialization: info.specialization };
  return {
    title: copy.generateSEOTitle('mechanic', data),
    description: copy.generateSEODescription('mechanic', data),
    h1: name,
    lead: [info.specialization || 'ავტოხელოსანი', mechanic.city, mechanic.district].filter(Boolean).join(' · '),
    index: copy.isMechanicIndexable({ ...info, ...mechanic, display_id: info.display_id, description: info.description, hasActiveService: own.length > 0 }),
    ogType: 'profile',
    crumbs: [['ხელოსნები', '/mechanic'], [name, route]],
    sections: [
      info.description?.trim() ? `<section class="space-y-3"><h2 class="text-lg font-bold">ხელოსნის შესახებ</h2><p class="leading-relaxed whitespace-pre-line">${esc(info.description)}</p></section>` : '',
      serviceList('სერვისები', own),
      links('კატეგორიები', [...new Map(own.filter(s => s.category).map(s => [`/category/${copy.createCategorySlug(s.category.name)}`, s.category.name]))]),
    ],
  };
}

function solutionPage(route, ctx) {
  const { copy, services } = ctx;
  const ui = copy.UI_STRINGS.ka;
  const slug = route.match(/^\/servisi\/([a-z0-9-]+)$/)?.[1];
  const topic = slug && copy.SEO_SOLUTIONS.find(s => s.slug === slug);
  if (!topic) return null;
  const loc = copy.getLocalizedSolution(topic, 'ka');
  const category = ctx.categories.find(c => c.slug === topic.categorySlug);
  const matching = category ? services.filter(s => s.category_id === category.id)
    : topic.onSitePreferred ? services.filter(s => s.on_site_service) : [];
  const terms = topic.searchTerms.map(t => t.toLowerCase());
  const score = s => (topic.onSitePreferred && s.on_site_service ? 3 : 0)
    + (terms.some(t => `${s.name} ${s.description || ''}`.toLowerCase().includes(t)) ? 2 : 0);
  return {
    title: loc.metaTitle, description: loc.metaDescription, h1: loc.title, lead: loc.intro, index: true,
    crumbs: [['24/7 და სერვისები', '/servisi'], [loc.shortTitle, route]],
    faqs: loc.faqs,
    sections: [
      serviceList(`${loc.shortTitle} — ხელოსნები და სერვისცენტრები`, [...matching].sort((a, b) => score(b) - score(a)).slice(0, 16)),
      list(`რას მოიცავს ${loc.shortTitle}?`, loc.checklist),
      questions(`ხშირად დასმული კითხვები — ${loc.shortTitle}`, loc.faqs),
      links(ui.emergency247, [...(category ? [[`/category/${category.slug}`, category.name]] : []),
        ...copy.SEO_SOLUTIONS.filter(s => s.slug !== slug).slice(0, 9).map(s => [`/servisi/${s.slug}`, s.shortTitle])]),
    ],
  };
}

function evacuatorPage(route, ctx) {
  const slug = route.match(/^\/evakuatori\/([a-z0-9-]+)$/)?.[1];
  const city = slug && ctx.cities.find(c => c.slug === slug);
  if (!city) return null;
  const ui = ctx.copy.UI_STRINGS.ka;
  const faqs = [
    { question: `რამდენ ხანში მოდის ევაკუატორი ${city.locative}?`, answer: `${city.locative} ევაკუატორის მისვლის საშუალო დრო 20–35 წუთია. დაგვირეკეთ პირდაპირ ${PHONE}-ზე და ოპერატორი უახლოეს ეკიპაჟს გამოგიგზავნით.` },
    { question: 'რა ღირს ევაკუატორის მომსახურება?', answer: 'ქალაქის შიგნით სედანის გადაყვანა საშუალოდ 50–80 ლარიდან იწყება, ჯიპისა და მიკროავტობუსის — 70–120 ლარიდან, ხოლო ამწე-მანიპულატორის („ობობას“) გამოძახება — 100–160 ლარიდან.' },
    { question: 'ევაკუატორთან ერთად ხელოსნის შერჩევაშიც მეხმარებით?', answer: 'დიახ! FixUp-ის უპირატესობა სწორედ ისაა, რომ მანქანას არა მხოლოდ გადავიყვანთ, არამედ წინასწარ შეგირჩევთ შესაბამისი პროფილის გადამოწმებულ ავტოსერვისს, სადაც თქვენს ავტომობილს მიიღებენ.' },
    { question: 'ბლოკირებული ბორბლებით ან ავტომატიკის ჩაკეტილი კოლოფით გადაიყვანთ მანქანას?', answer: 'დიახ, ასეთ დროს გამოიყენება სპეციალური გორგოლაჭები ან ობობა (ამწე-მანიპულატორი) ევაკუატორი, რომელიც მანქანას ტრანსმისიის დაუზიანებლად ტვირთავს.' },
  ];
  const description = `სასწრაფო ევაკუატორის გამოძახება (evakuatori 24/7) ${city.locative}. სტანდარტული და ობობა ევაკუატორი 50₾-დან, 20–30 წთ-ში მისვლა და სახელოსნოს უფასო შერჩევა. ტელ: ${PHONE}.`;
  return {
    title: `ევაკუატორი ${city.locative} 24/7 (50₾-დან) — გამოძახება 20-30 წუთში | FixUp`,
    description, h1: `ევაკუატორი ${city.locative} 24/7 — სწრაფი გამოძახება იაფად`, lead: description, index: true,
    crumbs: [[ui.emergency247, '/servisi'], [ui.evacuator247, '/evakuatori'], [city.name, route]],
    faqs,
    sections: [
      questions('ხშირად დასმული კითხვები', faqs),
      links('ევაკუატორი სხვა ქალაქებში', ctx.cities.filter(c => c.slug !== slug).map(c => [`/evakuatori/${c.slug}`, `ევაკუატორი ${c.locative}`])),
      ctx.services.some(s => s.city?.trim() === city.name) ? links('ავტოსერვისები', [[`/city/${city.slug}`, `ავტოსერვისები ${city.locative}`]]) : '',
    ],
  };
}

const attribute = (tag, name) => tag?.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '';
const decode = value => value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Title, description and index policy of a generated page, for prerender.mjs. */
export function readPageHead(html) {
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const content = name => decode(attribute(metas.find(tag => attribute(tag, 'name') === name), 'content'));
  return {
    title: decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || ''),
    description: content('description'),
    noindex: /noindex/.test(content('robots')),
  };
}

/** Page content for a route, or null when the app itself would show "not found". */
export function buildPage(route, ctx) {
  for (const builder of [categoryPage, locationPage, modelPage, brandPage, servicePage, mechanicPage, vacancyPage, solutionPage, evacuatorPage]) {
    const page = builder(route, ctx);
    if (page) return page;
  }
  return null;
}

// Tags SEOHead owns. data-rh lets react-helmet-async replace them on mount.
const OWNED = /<title>[\s\S]*?<\/title>|<meta\b[^>]*\b(?:name="(?:description|keywords|author|language|robots|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/gi;

export function renderPage(shell, route, page, { header = '', alternates = {}, inlineCss } = {}) {
  const canonical = `${SITE}${route}`;
  // Same rule as SEOHead: titles without the brand get the site suffix.
  const title = /ავტოხელოსან|fixup/i.test(page.title) ? page.title : `${page.title} | ავტოხელოსანი`;
  const image = page.ogImage || `${SITE}/fixup-og-image.jpg`;
  const crumbs = [['მთავარი', '/'], ...page.crumbs];
  const meta = (attribute, name, content) => `<meta ${attribute}="${name}" content="${esc(content)}" data-rh="true">`;
  const alternate = (lang, href) => href ? `<link rel="alternate" hreflang="${lang}" href="${esc(href)}" data-rh="true">` : '';
  const head = [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', page.index ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : 'noindex, follow'),
    meta('name', 'author', 'ავტოხელოსანი'), meta('name', 'language', 'ka'),
    `<link rel="canonical" href="${esc(canonical)}" data-rh="true">`,
    alternate('ka-ge', canonical), alternate('en', alternates.en), alternate('ru', alternates.ru), alternate('x-default', canonical),
    meta('property', 'og:title', page.title), meta('property', 'og:description', page.description),
    meta('property', 'og:type', page.ogType || 'website'), meta('property', 'og:url', canonical),
    meta('property', 'og:image', image), meta('property', 'og:site_name', 'ავტოხელოსანი'), meta('property', 'og:locale', 'ka_GE'),
    meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description), meta('name', 'twitter:image', image),
    jsonLd({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${SITE}${path}` })) }),
    page.faqs?.length ? jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: page.faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }) : '',
  ].join('');
  const picture = page.image
    ? `<div style="max-width:820px;aspect-ratio:16/10;background:#eef2f6;border-radius:16px;overflow:hidden"><img src="${esc(page.image)}" alt="${esc(page.imageAlt)}" loading="eager" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:cover"></div>` : '';
  const body = `<div class="min-h-screen flex flex-col">${header}<main class="flex-grow mx-auto w-full max-w-[1312px] px-4 py-6 space-y-6"><nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">${
    crumbs.map(([name, path], index) => index === crumbs.length - 1 ? `<span>${esc(name)}</span>` : `<a href="${esc(path)}">${esc(name)}</a><span>›</span>`).join('')
  }</nav><div><h1 class="text-2xl md:text-3xl font-bold">${esc(page.h1)}</h1><p class="text-sm md:text-base text-muted-foreground mt-2">${esc(page.lead)}</p></div>${picture}${page.sections.join('')}</main></div>`;

  // Function replacements: listing text may contain "$&" or "$1".
  let html = shell.replace(OWNED, '')
    .replace(/<html\b[^>]*>/i, () => `<html lang="ka" data-ssg="${esc(route)}">`)
    .replace('</head>', () => `${head}</head>`)
    .replace(/<div id="root">\s*<\/div>/, () => `<div id="root">${body}</div>`);
  if (inlineCss) html = inlineCss(html);
  // Keep this content on screen while the route's own code downloads.
  return prepareServiceSnapshot(html, page.image || null);
}

export async function writeAllKaSeoShells({ distRoot = new URL('dist/', root), data } = {}) {
  const shell = await readFile(new URL('index.html', distRoot), 'utf8');
  if (!/<div id="root">\s*<\/div>/.test(shell)) {
    throw new Error('dist/index.html is already prerendered; run this step right after `vite build`');
  }
  const [copy, publicData, cities, images, boot, renderRoutes] = await Promise.all([
    loadCopyModules(), data ?? fetchPublicData(), readJson('src/data/cities.json'), readJson('src/data/service-display-images.json'),
    readJson('scripts/category-boot-data.json'), readJson('scripts/location-render-routes.json'),
  ]);
  const ctx = createContext(copy, publicData, { cities, images });

  const routes = new Set([...renderRoutes, '/category']);
  const leaves = readdirSync(distRoot).filter(name => /^(?:category|city|brand|model|service|mechanic|vacancy|solutions)-sitemap\d*\.xml$/.test(name));
  for (const leaf of leaves) {
    const xml = await readFile(new URL(leaf, distRoot), 'utf8');
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) routes.add(new URL(loc.trim()).pathname.replace(/(.)\/$/, '$1'));
  }

  // Thin listings stay out of the sitemaps, but other pages link to them.
  for (const service of ctx.services) for (const path of [service.path, service.mechanicPath]) if (path) routes.add(path);

  const css = await readFile(new URL(`.${shell.match(/href="(\/assets\/index-[^"]+\.css)"/)[1]}`, distRoot), 'utf8');
  const criticalCache = new Map();
  const inlineCss = html => html.replace(/<link\s+rel="stylesheet"\s+[^>]*href="(\/assets\/index-[^"]+\.css)"[^>]*>/g, (tag, href) => {
    const classes = [...new Set([...html.matchAll(/\sclass="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)))].sort();
    const key = classes.join(' ');
    if (!criticalCache.has(key)) criticalCache.set(key, getSnapshotCSS(css, classes));
    return `<style data-snapshot-css>${criticalCache.get(key)}</style><link rel="stylesheet" crossorigin href="${href}" media="print" onload="this.media='all'"><noscript>${tag}</noscript>`;
  });

  let written = 0;
  const skipped = [];
  for (const route of routes) {
    // Hubs such as /servisi and /brand are always captured first by Puppeteer.
    if (/^\/(?:servisi|evakuatori|brand|mechanic)$/.test(route)) continue;
    const page = buildPage(route, ctx);
    if (!page) { skipped.push(route); continue; }
    const { en, ru } = copy.getHreflangAlternates(`${SITE}${route}`);
    const html = renderPage(shell, route, page, { header: boot.header, alternates: { en, ru }, inlineCss });
    assertPageDocument(html);
    assertRouteDocument(html, route);
    const directory = new URL(`.${route}/`, distRoot);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('index.html', directory), html);
    written++;
  }
  console.log(`[ka seo shells] wrote ${written} Georgian pages`);
  if (skipped.length) console.warn(`[ka seo shells] ${skipped.length} sitemap routes have no matching data: ${skipped.slice(0, 10).join(', ')}`);
  return { written, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await writeAllKaSeoShells();
