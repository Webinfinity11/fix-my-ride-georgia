#!/usr/bin/env node
// Fast static SEO HTML generator for all English (/en/*) and Russian (/ru/*)
// routes in public/i18n-sitemap.xml that weren't already rendered by Puppeteer
// inside the 7-minute prerender budget.
//
// Completes ~560 localized HTML files in < 2 seconds while preserving every
// Vite production asset tag, SSG guard (`<html lang="en|ru" data-ssg="...">`),
// self-referencing canonical, 4-way hreflang, BreadcrumbList JSON-LD, and
// localized H1 + crawlable hub links inside <div id="root">.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';
import { computeMultilingualBasePaths } from './update-i18n-sitemap.mjs';

const root = new URL('../', import.meta.url);
const distDir = new URL('../dist/', import.meta.url);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadI18nModules() {
  const translationsCode = await readFile(new URL('src/i18n/translations.ts', root), 'utf8');
  const solutionsDataCode = await readFile(new URL('src/data/seo-solutions.ts', root), 'utf8');
  const solutionTransCode = await readFile(new URL('src/i18n/solutionTranslations.ts', root), 'utf8');

  const transMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(translationsCode, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    { exports: transMod.exports, module: transMod, URL, require: () => ({}) },
  );

  const solDataMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(solutionsDataCode, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    { exports: solDataMod.exports, module: solDataMod, require: () => ({}) },
  );

  const solTransMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(solutionTransCode, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    {
      exports: solTransMod.exports,
      module: solTransMod,
      require: (id) => {
        if (id.includes('translations')) return transMod.exports;
        if (id.includes('seo-solutions')) return solDataMod.exports;
        return {};
      },
    },
  );

  const brands = JSON.parse(await readFile(new URL('src/data/brand-pages.json', root), 'utf8'));
  const cities = JSON.parse(await readFile(new URL('src/data/cities.json', root), 'utf8'));
  const fuelCompanies = JSON.parse(await readFile(new URL('src/data/fuel-companies.json', root), 'utf8'));
  const popularModelsCode = await readFile(new URL('src/data/popular-models-seo.ts', root), 'utf8');
  const popMod = { exports: {} };
  vm.runInNewContext(
    ts.transpileModule(popularModelsCode, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    { exports: popMod.exports, module: popMod, require: () => ({}) },
  );
  const serviceTranslations = existsSync(new URL('src/data/service-translations.json', root))
    ? JSON.parse(await readFile(new URL('src/data/service-translations.json', root), 'utf8'))
    : {};
  const serviceSitemapXml = existsSync(new URL('public/service-sitemap.xml', root))
    ? await readFile(new URL('public/service-sitemap.xml', root), 'utf8')
    : '';
  const allServicePaths = [...serviceSitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => {
      try {
        return new URL(m[1].trim()).pathname.replace(/\/+$/, '');
      } catch {
        return null;
      }
    })
    .filter((p) => p && /^\/service\/\d+/.test(p));

  return {
    translations: transMod.exports,
    solutions: solDataMod.exports.SEO_SOLUTIONS || [],
    solutionTranslations: solTransMod.exports,
    popularModelsSeo: popMod.exports,
    cities,
    brandsBySlug: new Map(brands.map((b) => [b.slug, b])),
    fuelCompaniesBySlug: new Map(fuelCompanies.map((c) => [c.slug, c])),
    serviceTranslations,
    allServicePaths,
  };
}

export function buildLocalizedRouteMeta(basePath, lang, ctx) {
  const { translations, solutions, solutionTranslations, brandsBySlug, fuelCompaniesBySlug } = ctx;
  const ui = translations.UI_STRINGS[lang];
  const prefix = `/${lang}`;
  const route = basePath === '/' ? prefix : `${prefix}${basePath}`;
  const homeUrl = `https://fixup.ge${prefix}`;
  const canonical = `https://fixup.ge${route}`;

  const crumbs = [{ name: ui.home, url: homeUrl }];

  // 1. Homepage (/en or /ru)
  if (basePath === '/') {
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Car Mechanic & Auto Repair in Georgia (Tbilisi, Batumi, Kutaisi) — 24/7 Tow Truck | FixUp'
          : 'Автосервисы и автомеханики в Грузии (Тбилиси, Батуми, Кутаиси) — Эвакуатор 24/7 | FixUp',
      h1:
        lang === 'en'
          ? 'Find a Trusted Car Mechanic & 24/7 Roadside Help Anywhere in Georgia'
          : 'Проверенные автосервисы, мастера и срочная автопомощь 24/7 в Тбилиси и по всей Грузии',
      description:
        lang === 'en'
          ? "Georgia's #1 automotive marketplace: 550+ verified car mechanics, 24/7 tow truck, mobile mechanic, live fuel prices & EV chargers map. Hotline: +995 574 04 79 94."
          : 'Крупнейшая платформа автосервисов Грузии: 550+ проверенных мастеров и СТО, эвакуатор 24/7, выездной автомеханик, цены на бензин и карта электрозарядок. Тел.: +995 574 04 79 94.',
      crumbs,
    };
  }

  // 2. /services
  if (basePath === '/services') {
    crumbs.push({ name: ui.services, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Auto Repair Shops & Car Mechanics in Georgia — Search 550+ Services | FixUp'
          : 'Автосервисы и автомеханики в Грузии — поиск из 550+ СТО | FixUp',
      h1: lang === 'en' ? 'Auto Repair Shops & Mechanics in Georgia' : 'Автосервисы и автомеханики в Грузии',
      description:
        lang === 'en'
          ? 'Search and filter 550+ verified auto repair shops and mechanics across Tbilisi, Batumi, Kutaisi & Georgia by category, city, car brand, price, and rating.'
          : 'Поиск и фильтрация 550+ проверенных автосервисов и мастеров в Тбилиси, Батуми, Кутаиси и по всей Грузии по категории, городу, марке авто, цене и рейтингу.',
      crumbs,
    };
  }

  // 2b. /service/:id-:slug (Individual AI-translated mechanic service listings)
  const serviceMatch = basePath.match(/^\/service\/(\d+)(?:-(.+))?$/);
  if (serviceMatch) {
    const [, idStr, rawSlug = ''] = serviceMatch;
    const tr = (ctx.serviceTranslations || {})[idStr];
    const fallbackName = rawSlug ? rawSlug.replace(/-/g, ' ') : `Auto Service #${idStr}`;
    const serviceName =
      lang === 'en'
        ? tr?.name_en || fallbackName
        : tr?.name_ru || fallbackName;
    const serviceDesc =
      lang === 'en'
        ? tr?.description_en || ''
        : tr?.description_ru || '';
    crumbs.push({ name: ui.services, url: `https://fixup.ge${prefix}/services` }, { name: serviceName, url: canonical });

    // Pick 6 deterministic neighboring translated services for dense crawlable mesh (prevents orphan/Crawled-not-indexed pages)
    const svcList = ctx.allServicePaths || [];
    const curIdx = svcList.indexOf(basePath);
    const neighborPaths = [];
    if (svcList.length > 0) {
      const start = curIdx >= 0 ? curIdx + 1 : Number(idStr) % svcList.length;
      for (let step = 0; step < Math.min(6, svcList.length - 1); step++) {
        const np = svcList[(start + step) % svcList.length];
        if (np && np !== basePath) neighborPaths.push(np);
      }
    }
    const relatedLinks = neighborPaths.map((np) => {
      const nId = np.match(/^\/service\/(\d+)/)?.[1] || '';
      const nTr = (ctx.serviceTranslations || {})[nId];
      const nTitle =
        lang === 'en'
          ? nTr?.name_en || `Auto Service #${nId}`
          : nTr?.name_ru || `Автосервис #${nId}`;
      return [`${prefix}${np}`, nTitle];
    });

    const faqs =
      lang === 'en'
        ? [
            {
              question: `How do I book or ask the price for "${serviceName}"?`,
              answer: `Open this listing on FixUp.ge to call the mechanic directly or phone FixUp's English-friendly hotline at +995 574 04 79 94 for free appointment assistance.`,
            },
            {
              question: `Is 24/7 towing available to this workshop if my car won't start?`,
              answer: `Yes — FixUp operates 24/7 flatbed and crane tow trucks across Georgia (from 50 GEL) that deliver your vehicle straight to the workshop.`,
            },
          ]
        : [
            {
              question: `Как уточнить стоимость и записаться на «${serviceName}»?`,
              answer: `Откройте карточку услуги на FixUp.ge для прямого звонка мастеру или позвоните на горячую линию FixUp +995 574 04 79 94 для бесплатной записи.`,
            },
            {
              question: `Можно ли вызвать эвакуатор 24/7 сразу до этого автосервиса?`,
              answer: `Да, служба эвакуации FixUp работает 24/7 (от 50 ₾) и доставит автомобиль прямо к мастеру.`,
            },
          ];

    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? `${serviceName} — Verified Auto Service in Georgia | FixUp`
          : `${serviceName} — проверенный автосервис в Грузии | FixUp`,
      h1: serviceName,
      description:
        lang === 'en'
          ? (serviceDesc
              ? `${serviceDesc.slice(0, 150)} Book or call on FixUp.ge (+995 574 04 79 94).`
              : `${serviceName} — verified automotive repair service on FixUp.ge. Compare GEL prices, location, reviews, and call directly (+995 574 04 79 94).`)
          : (serviceDesc
              ? `${serviceDesc.slice(0, 150)} Контакты мастера и запись на FixUp.ge (+995 574 04 79 94).`
              : `${serviceName} — проверенный автосервис на платформе FixUp.ge. Цены, контакты мастера, отзывы и бесплатный подбор (+995 574 04 79 94).`),
      fullDescription: serviceDesc,
      faqs,
      relatedLinks,
      crumbs,
    };
  }

  // 3. /category & /category/:slug
  if (basePath === '/category') {
    crumbs.push({ name: ui.categories, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Auto Repair Categories in Georgia — All 40 Car Service Types | FixUp.ge'
          : 'Категории автосервисов в Грузии — все 40 видов ремонта авто | FixUp.ge',
      h1:
        lang === 'en'
          ? 'What Does Your Car Need? — Auto Repair Categories in Georgia'
          : 'Какой ремонт нужен вашему авто? — Категории автосервисов Грузии',
      description:
        lang === 'en'
          ? 'Browse all 40 car repair and maintenance categories in Tbilisi, Batumi, Kutaisi & Georgia. Compare verified mechanics, prices, and 24/7 emergency services.'
          : 'Все 40 категорий ремонта и обслуживания автомобилей в Тбилиси, Батуми, Кутаиси и по всей Грузии. Проверенные мастера, цены и автопомощь 24/7.',
      crumbs,
    };
  }

  const catCityMatch = basePath.match(/^\/category\/([a-z0-9-]+)\/city\/([a-z0-9-]+)$/);
  if (catCityMatch) {
    const [, catSlug, citySlug] = catCityMatch;
    const catName = translations.translateCategoryName(catSlug, lang);
    const cityName = translations.translateCityName(citySlug, lang);
    const cityLoc = translations.translateCityLocative(citySlug, lang);
    const catDesc = translations.getCategoryLocalizedDescription(catSlug, lang, '');
    const h1 = `${catName} ${cityLoc}`;
    crumbs.push(
      { name: ui.services, url: `https://fixup.ge${prefix}/services` },
      { name: cityName, url: `https://fixup.ge${prefix}/city/${citySlug}` },
      { name: catName, url: canonical },
    );
    return {
      route,
      canonical,
      title: lang === 'en' ? `${h1} — Verified Mechanics & Workshops | FixUp` : `${h1} — мастера и СТО | FixUp`,
      h1,
      description:
        lang === 'en'
          ? `${h1}: compare verified workshops, GEL pricing, addresses, and call FixUp's concierge (+995 574 04 79 94). ${catDesc}`
          : `${h1}: сравните проверенные СТО, цены в лари и адреса мастеров или позвоните на горячую линию FixUp (+995 574 04 79 94). ${catDesc}`,
      crumbs,
    };
  }

  const catMatch = basePath.match(/^\/category\/([a-z0-9-]+)$/);
  if (catMatch) {
    const [, catSlug] = catMatch;
    const catName = translations.translateCategoryName(catSlug, lang);
    const catDesc = translations.getCategoryLocalizedDescription(catSlug, lang, '');
    crumbs.push(
      { name: ui.categories, url: `https://fixup.ge${prefix}/category` },
      { name: catName, url: canonical },
    );
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? `${catName} in Tbilisi & Georgia — Verified Mechanics | FixUp`
          : `${catName} в Тбилиси и Грузии — проверенные автосервисы | FixUp`,
      h1: lang === 'en' ? `${catName} in Georgia` : `${catName} в Грузии`,
      description:
        lang === 'en'
          ? `${catName} across Tbilisi, Batumi, Kutaisi & Georgia. ${catDesc} English hotline: +995 574 04 79 94.`
          : `${catName} в Тбилиси, Батуми, Кутаиси и по всей Грузии. ${catDesc} Тел.: +995 574 04 79 94.`,
      crumbs,
    };
  }

  // 4. /city/:citySlug
  const cityMatch = basePath.match(/^\/city\/([a-z0-9-]+)$/);
  if (cityMatch) {
    const [, citySlug] = cityMatch;
    const cityName = translations.translateCityName(citySlug, lang);
    const cityLoc = translations.translateCityLocative(citySlug, lang);
    const h1 = lang === 'en' ? `Auto Repair & Car Mechanics ${cityLoc}` : `Автосервисы и автомеханики ${cityLoc}`;
    crumbs.push({ name: ui.services, url: `https://fixup.ge${prefix}/services` }, { name: cityName, url: canonical });
    return {
      route,
      canonical,
      title: lang === 'en' ? `${h1} — Verified Mechanics & Workshops | FixUp` : `${h1} — мастера и СТО | FixUp`,
      h1,
      description:
        lang === 'en'
          ? `${cityName} — find verified car mechanics by service category, compare transparent GEL prices, addresses, and call directly (+995 574 04 79 94).`
          : `${cityName} — найдите проверенного автомеханика по категории работ, сравните цены в лари, адреса и свяжитесь напрямую (+995 574 04 79 94).`,
      crumbs,
    };
  }

  // 5. /brand & /brand/:brandSlug
  if (basePath === '/brand') {
    crumbs.push({ name: ui.brands, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Auto Repair by Car Brand in Georgia — 52 Specialized Workshops | FixUp'
          : 'Автосервисы по маркам авто в Грузии — профильные СТО для 52 брендов | FixUp',
      h1:
        lang === 'en'
          ? 'Auto Repair & Mechanics by Car Brand'
          : 'Автосервис и мастера по марке автомобиля',
      description:
        lang === 'en'
          ? 'Find car mechanics specialized in your vehicle make — Toyota, Mercedes-Benz, BMW, Ford, Tesla, Subaru, Lexus, VW & more across Georgia.'
          : 'Найдите профильного автомеханика по марке автомобиля — Toyota, Mercedes-Benz, BMW, Ford, Tesla, Subaru, Lexus, VW и др. в Грузии.',
      crumbs,
    };
  }

  const brandModelMatch = basePath.match(/^\/brand\/([a-z0-9-]+)\/model\/([a-z0-9]+)(?:\/service\/([a-z0-9-]+))?$/);
  if (brandModelMatch) {
    const [, brandSlug, modelSlug, catSlug] = brandModelMatch;
    const brand = brandsBySlug.get(brandSlug) || { name: brandSlug.toUpperCase(), nameKa: brandSlug };
    const popSeo = ctx.popularModelsSeo;
    const popularModel = popSeo?.getPopularModelSeo ? popSeo.getPopularModelSeo(brandSlug, modelSlug) : null;
    const modelName = popularModel?.model || modelSlug.toUpperCase();
    const content = popSeo?.buildLocalizedModelServiceSeoContent
      ? popSeo.buildLocalizedModelServiceSeoContent(
          {
            brandName: brand.name,
            brandKa: brand.nameKa || brand.name,
            model: modelName,
            popularModel,
            categorySlug: catSlug,
          },
          lang,
        )
      : {
          metaTitle: `${brand.name} ${modelName} Repair & Parts in Georgia | FixUp`,
          h1: `${brand.name} ${modelName} — Service & Parts`,
          leadKa: `${brand.name} ${modelName} specialist mechanics and parts in Georgia.`,
          checklistKa: [],
          faqs: [],
        };

    crumbs.push(
      { name: ui.brands, url: `https://fixup.ge${prefix}/brand` },
      { name: brand.name, url: `https://fixup.ge${prefix}/brand/${brandSlug}` },
    );
    if (catSlug) {
      const catLabel = popSeo?.getModelServiceLabel ? popSeo.getModelServiceLabel(catSlug, lang) : catSlug;
      crumbs.push(
        { name: `${brand.name} ${modelName}`, url: `https://fixup.ge${prefix}/brand/${brandSlug}/model/${modelSlug}` },
        { name: catLabel, url: canonical },
      );
    } else {
      crumbs.push({ name: `${brand.name} ${modelName}`, url: canonical });
    }

    const svcSlugs = popularModel?.serviceSlugs || ['dashlilebi', 'diagnostika', 'dzravis-sheketeba', 'gadatsemata-kolopi'];
    const relatedLinks = [
      [`${prefix}/brand/${brandSlug}/model/${modelSlug}`, `${brand.name} ${modelName}`],
      ...svcSlugs
        .filter((s) => s !== catSlug)
        .map((s) => [
          `${prefix}/brand/${brandSlug}/model/${modelSlug}/service/${s}`,
          `${brand.name} ${modelName} — ${popSeo?.getModelServiceLabel ? popSeo.getModelServiceLabel(s, lang) : s}`,
        ]),
    ];

    return {
      route,
      canonical,
      title: content.metaTitle,
      h1: content.h1,
      description: `${content.leadKa.slice(0, 155)} (+995 574 04 79 94)`,
      fullDescription: content.leadKa,
      checklist: content.checklistKa,
      faqs: content.faqs,
      relatedLinks,
      crumbs,
    };
  }

  const brandMatch = basePath.match(/^\/brand\/([a-z0-9-]+)$/);
  if (brandMatch) {
    const [, brandSlug] = brandMatch;
    const brand = brandsBySlug.get(brandSlug) || { name: brandSlug.toUpperCase() };
    const brandModels = ctx.popularModelsSeo?.getPopularModelsByBrandSlug
      ? ctx.popularModelsSeo.getPopularModelsByBrandSlug(brandSlug)
      : [];
    const relatedLinks = brandModels.map((m) => [
      `${prefix}/brand/${brandSlug}/model/${m.slug}`,
      `${brand.name} ${m.model}`,
    ]);
    crumbs.push({ name: ui.brands, url: `https://fixup.ge${prefix}/brand` }, { name: brand.name, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? `${brand.name} Auto Repair & Specialist Mechanics in Georgia | FixUp`
          : `Автосервис и ремонт ${brand.name} в Тбилиси и Грузии — профильные мастера | FixUp`,
      h1:
        lang === 'en'
          ? `${brand.name} Auto Service & Specialist Mechanics`
          : `Автосервис и профильные мастера ${brand.name}`,
      description:
        lang === 'en'
          ? `Find verified ${brand.name} specialist mechanics & auto repair shops in Tbilisi, Batumi, Kutaisi & Georgia. Transparent GEL pricing & concierge: +995 574 04 79 94.`
          : `Профильный ремонт и обслуживание ${brand.name} в Тбилиси, Батуми, Кутаиси и Грузии. Диагностика, запчасти, цены и запись на FixUp: +995 574 04 79 94.`,
      relatedLinks,
      crumbs,
    };
  }

  // 6. /evakuatori & /evakuatori/:citySlug
  const evacMatch = basePath.match(/^\/evakuatori(?:\/([a-z0-9-]+))?$/);
  if (evacMatch) {
    const citySlug = evacMatch[1];
    const cityName = citySlug ? translations.translateCityName(citySlug, lang) : '';
    const loc = citySlug
      ? translations.translateCityLocative(citySlug, lang)
      : lang === 'en'
        ? 'in Tbilisi & across Georgia'
        : 'в Тбилиси и по всей Грузии';
    crumbs.push({ name: ui.emergency247, url: `https://fixup.ge${prefix}/servisi` });
    if (citySlug) {
      crumbs.push({ name: ui.evacuator247, url: `https://fixup.ge${prefix}/evakuatori` }, { name: cityName, url: canonical });
    } else {
      crumbs.push({ name: ui.evacuator247, url: canonical });
    }
    const relatedLinks = (ctx.cities || [])
      .filter((c) => c.slug !== citySlug)
      .slice(0, 8)
      .map((c) => [
        `${prefix}/evakuatori/${c.slug}`,
        lang === 'en'
          ? `24/7 Tow Truck ${translations.translateCityLocative(c.slug, 'en')}`
          : `Эвакуатор 24/7 ${translations.translateCityLocative(c.slug, 'ru')}`,
      ]);
    if (citySlug) {
      relatedLinks.unshift([
        `${prefix}/city/${citySlug}`,
        lang === 'en' ? `Auto Mechanics ${loc}` : `Автосервисы ${loc}`,
      ]);
    }
    const faqs =
      lang === 'en'
        ? [
            {
              question: `How fast does a tow truck arrive ${loc}?`,
              answer: `Average flatbed tow truck arrival time ${loc} is 20–35 minutes, 24/7. Call +995 574 04 79 94 for immediate dispatch.`,
            },
            {
              question: `How much does towing cost ${loc}?`,
              answer: `Standard city towing starts from 50–80 GEL for sedans, 70–120 GEL for SUVs/EVs, and 100–160 GEL for crane manipulator ('spider') recovery.`,
            },
          ]
        : [
            {
              question: `За сколько минут приедет эвакуатор ${loc}?`,
              answer: `Среднее время подачи эвакуатора ${loc} составляет 20–35 минут круглосуточно. Звоните: +995 574 04 79 94.`,
            },
            {
              question: `Сколько стоит вызов эвакуатора ${loc}?`,
              answer: `Эвакуация легкового автомобиля стоит от 50–80 ₾, кроссовера/электромобиля — 70–120 ₾, манипулятора («паук») — 100–160 ₾.`,
            },
          ];
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? citySlug
            ? `24/7 Tow Truck ${loc} (From 50 GEL) — Arrival in 20–30 Min | FixUp`
            : '24/7 Tow Truck in Tbilisi & Georgia — Flatbed & Crane Towing From 50 GEL | FixUp'
          : citySlug
            ? `Эвакуатор ${loc} 24/7 недорого (от 50 ₾) — подача 20–30 мин | FixUp`
            : 'Эвакуатор 24/7 в Тбилиси и Грузии — дёшево, платформа и манипулятор | FixUp',
      h1:
        lang === 'en'
          ? citySlug
            ? `24/7 Tow Truck ${loc} — Fast Flatbed & Crane Recovery`
            : '24/7 Tow Truck in Tbilisi & Georgia — Fast Emergency Roadside Towing'
          : citySlug
            ? `Эвакуатор 24/7 ${loc} — быстрая подача от 50 ₾`
            : 'Эвакуатор 24/7 в Тбилиси и по всей Грузии — подача за 20–35 минут',
      description:
        lang === 'en'
          ? `Order a 24/7 emergency tow truck ${loc}. Standard flatbed & crane manipulator towing from 50 GEL, 20–35 min arrival + direct delivery to a verified repair shop. Call: +995 574 04 79 94.`
          : `Срочный вызов эвакуатора ${loc} 24/7. Эвакуатор-платформа и кран-манипулятор («паук») от 50 ₾, подача за 20–35 минут и подбор профильного СТО. Звоните: +995 574 04 79 94.`,
      faqs,
      relatedLinks,
      crumbs,
    };
  }

  // 7. /servisi & /servisi/:topicSlug
  if (basePath === '/servisi') {
    crumbs.push({ name: ui.emergency247, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? '24/7 Emergency Roadside Help, Mobile Mechanics & Specialized Auto Services | FixUp'
          : 'Срочная автопомощь 24/7, мастер с выездом и профильные автосервисы Грузии | FixUp',
      h1:
        lang === 'en'
          ? '24/7 Roadside Assistance & Most Requested Auto Repair Services'
          : 'Срочная автопомощь 24/7 и самые востребованные автосервисы в Грузии',
      description:
        lang === 'en'
          ? '24/7 tow truck, mobile tire repair, mobile auto electrician, battery jump start, 3D wheel alignment, CO inspection prep, CVT/gearbox & hybrid service on FixUp. Hotline: +995 574 04 79 94.'
          : 'Эвакуатор 24/7, выездной шиномонтаж, автоэлектрик с выездом, прикурить авто, 3D развал-схождение, настройка CO для техосмотра, ремонт вариаторов и гибридов. Тел.: +995 574 04 79 94.',
      crumbs,
    };
  }

  const solMatch = basePath.match(/^\/servisi\/([a-z0-9-]+)$/);
  if (solMatch) {
    const [, topicSlug] = solMatch;
    const topic = solutions.find((s) => s.slug === topicSlug);
    if (topic) {
      const loc = solutionTranslations.getLocalizedSolution(topic, lang);
      crumbs.push({ name: ui.emergency247, url: `https://fixup.ge${prefix}/servisi` }, { name: loc.shortTitle, url: canonical });
      const relatedLinks = solutions
        .filter((s) => s.slug !== topicSlug && s.group === topic.group)
        .slice(0, 6)
        .map((s) => [`${prefix}/servisi/${s.slug}`, solutionTranslations.getLocalizedSolution(s, lang).shortTitle]);
      return {
        route,
        canonical,
        title: loc.metaTitle,
        h1: loc.title,
        description: loc.metaDescription,
        fullDescription: loc.intro,
        checklist: loc.checklist,
        faqs: loc.faqs,
        relatedLinks,
        crumbs,
      };
    }
  }

  // 8. Fuel pages (/fuel-importers, /fuel-prices/company/:slug, /fuel-prices/*)
  if (basePath === '/fuel-importers') {
    crumbs.push({ name: ui.fuelPrices, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Fuel Prices in Georgia Today — Petrol, Diesel, LPG & CNG Comparison | FixUp'
          : 'Цены на топливо в Грузии сегодня — Бензин, Дизель, Газ LPG/CNG | FixUp',
      h1:
        lang === 'en'
          ? 'Live Fuel Prices in Georgia Today — Petrol, Diesel, LPG & CNG'
          : 'Цены на бензин, дизель и газ в Грузии сегодня',
      description:
        lang === 'en'
          ? 'Compare live daily petrol (Regular, Premium, Super), diesel, LPG & CNG prices across Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal, Connect & Neogas.'
          : 'Сравните актуальные цены на бензин (Регуляр, Премиум, Супер), дизель, пропан LPG и метан CNG в сетях Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal, Connect и Neogas.',
      crumbs,
    };
  }

  const fuelCoMatch = basePath.match(/^\/fuel-prices\/company\/([a-z0-9-]+)$/);
  if (fuelCoMatch) {
    const [, coSlug] = fuelCoMatch;
    const co = fuelCompaniesBySlug.get(coSlug) || { name: coSlug.toUpperCase() };
    crumbs.push({ name: ui.fuelPrices, url: `https://fixup.ge${prefix}/fuel-importers` }, { name: co.name, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? `${co.name} Fuel Prices Today in Georgia — Petrol, Diesel & Self-Service | FixUp`
          : `Цены на бензин и дизель ${co.name} в Грузии сегодня | FixUp`,
      h1: lang === 'en' ? `${co.name} Fuel Prices Today in Georgia` : `Цены на топливо ${co.name} сегодня в Грузии`,
      description:
        lang === 'en'
          ? `${co.name} live fuel prices in Georgia today — compare standard and self-service petrol, diesel, and gas tariffs per liter on FixUp.`
          : `Актуальные цены на топливо на заправках ${co.name} в Грузии сегодня — таблица стандартных тарифов и цен на колонках самообслуживания.`,
      crumbs,
    };
  }

  const fuelTopicMatch = basePath.match(/^\/fuel-prices\/(.+)$/);
  if (fuelTopicMatch) {
    const [, fuelSlug] = fuelTopicMatch;
    const tLoc = solutionTranslations.FUEL_TOPIC_TRANSLATIONS[fuelSlug];
    const topicName = lang === 'en' ? tLoc?.en || fuelSlug : tLoc?.ru || fuelSlug;
    const intro = lang === 'en' ? tLoc?.introEn || '' : tLoc?.introRu || '';
    crumbs.push({ name: ui.fuelPrices, url: `https://fixup.ge${prefix}/fuel-importers` }, { name: topicName, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? `${topicName} in Georgia — Live Pump & Self-Service Tariffs | FixUp`
          : `${topicName} в Грузии — актуальные тарифы АЗС | FixUp`,
      h1: lang === 'en' ? `${topicName} in Georgia` : `${topicName} в Грузии`,
      description: `${topicName} — ${intro} FixUp.ge.`,
      crumbs,
    };
  }

  // 9. Maps (/map, /map/chargers, /map/stations)
  if (basePath === '/map' || basePath === '/map/chargers' || basePath === '/map/stations') {
    if (basePath === '/map/chargers') {
      crumbs.push({ name: ui.map, url: `https://fixup.ge${prefix}/map` }, { name: ui.evChargersMap, url: canonical });
      return {
        route,
        canonical,
        title:
          lang === 'en'
            ? 'EV Charging Stations Map in Georgia — DC Fast & Free Chargers | FixUp'
            : 'Карта зарядок электромобилей в Грузии — быстрые DC и бесплатные станции | FixUp',
        h1:
          lang === 'en'
            ? 'EV Charging Stations Map in Georgia (DC Fast & Free Municipal Chargers)'
            : 'Карта зарядок электромобилей в Грузии (быстрые DC и бесплатные станции)',
        description:
          lang === 'en'
            ? 'Interactive EV chargers map in Tbilisi, Batumi, Kutaisi & Georgian highways: 100+ DC Fast (CCS2, CHAdeMO, GB/T) and free municipal Type 2 stations.'
            : 'Интерактивная карта электрозарядок в Тбилиси, Батуми, Кутаиси и на трассах Грузии: 100+ быстрых DC (CCS2, CHAdeMO, GB/T) и бесплатных городских зарядок.',
        crumbs,
      };
    }
    if (basePath === '/map/stations') {
      crumbs.push({ name: ui.map, url: `https://fixup.ge${prefix}/map` }, { name: ui.gasStationsMap, url: canonical });
      return {
        route,
        canonical,
        title:
          lang === 'en'
            ? 'Gas Stations Map in Georgia — 559+ SOCAR, Wissol, Rompetrol, Gulf & Portal Locations | FixUp'
            : 'Карта АЗС Грузии — 559+ заправок SOCAR, Wissol, Rompetrol, Gulf и Portal | FixUp',
        h1:
          lang === 'en'
            ? 'Gas Stations Map Across Georgia (Petrol, Diesel, LPG & CNG)'
            : 'Карта АЗС и газовых заправок по всей Грузии',
        description:
          lang === 'en'
            ? 'Find the nearest petrol, diesel, LPG, and CNG gas station on the map across Tbilisi, Batumi, Kutaisi & Georgian highways.'
            : 'Найдите ближайшую автозаправку (бензин, дизель, газ пропан LPG и метан CNG) на интерактивной карте Тбилиси, Батуми и трасс Грузии.',
        crumbs,
      };
    }
    crumbs.push({ name: ui.map, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Auto Repair Shops & Mechanics Map in Georgia — Find Nearby Workshops | FixUp'
          : 'Карта автосервисов и СТО Грузии — найдите ближайшего мастера | FixUp',
      h1:
        lang === 'en'
          ? 'Auto Repair Shops & Car Mechanics Map in Georgia'
          : 'Карта автосервисов и автомехаников в Грузии',
      description:
        lang === 'en'
          ? 'Interactive map of verified car mechanics and auto repair shops in Tbilisi, Batumi, Kutaisi & across Georgia.'
          : 'Интерактивная карта проверенных автосервисов и автомехаников в Тбилиси, Батуми, Кутаиси и по всей Грузии.',
      crumbs,
    };
  }

  // 10. /request, /about, /contact
  if (basePath === '/request') {
    crumbs.push({ name: lang === 'en' ? 'Request Mechanic' : 'Заявка мастеру', url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? 'Request a Car Mechanic Callback in Georgia | FixUp.ge'
          : 'Оставить заявку на подбор автомеханика в Грузии | FixUp.ge',
      h1: lang === 'en' ? 'Request a Car Mechanic Callback' : 'Заявка на подбор автомеханика',
      description:
        lang === 'en'
          ? 'Describe your car problem and leave your Georgian mobile number — a verified mechanic or FixUp concierge will contact you.'
          : 'Опишите поломку автомобиля и оставьте номер телефона — проверенный мастер или оператор FixUp свяжется с вами.',
      crumbs,
    };
  }

  if (basePath === '/about') {
    crumbs.push({ name: ui.aboutUs, url: canonical });
    return {
      route,
      canonical,
      title:
        lang === 'en'
          ? "About FixUp.ge — Georgia's #1 Automotive Service Marketplace"
          : 'О платформе FixUp.ge — сервис поиска автомехаников в Грузии',
      h1: lang === 'en' ? 'About Us — FixUp.ge' : 'О платформе — FixUp.ge',
      description:
        lang === 'en'
          ? 'FixUp.ge connects car owners across Georgia with verified mechanics, 24/7 tow trucks, live fuel prices, and EV chargers.'
          : 'FixUp.ge объединяет автовладельцев и проверенных автомехаников по всей Грузии: ремонт авто, эвакуатор 24/7, цены на топливо и электрозарядки.',
      crumbs,
    };
  }

  crumbs.push({ name: ui.contact, url: canonical });
  return {
    route,
    canonical,
    title:
      lang === 'en'
        ? 'Contact FixUp.ge — 24/7 Hotline & Support in Georgia'
        : 'Контакты FixUp.ge — горячая линия и поддержка в Грузии',
    h1: lang === 'en' ? 'Contact FixUp.ge' : 'Свяжитесь с FixUp.ge',
    description:
      lang === 'en'
        ? 'Contact FixUp.ge in Tbilisi & Batumi. 24/7 mechanic matching & roadside hotline: +995 574 04 79 94.'
        : 'Свяжитесь с командой FixUp.ge в Тбилиси и Батуми. Горячая линия подбора автосервиса и эвакуатора: +995 574 04 79 94.',
    crumbs,
  };
}

export function extractDistAssets(distHtml) {
  const stylesheets = [...distHtml.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="\/assets\/[^"]+"[^>]*>/gi)].map(
    (m) => m[0],
  );
  const preloads = [...distHtml.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*\bhref="\/assets\/[^"]+"[^>]*>/gi)].map(
    (m) => m[0],
  );
  const entryScripts = [
    ...distHtml.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="\/assets\/[^"]+"[^>]*><\/script>/gi),
  ].map((m) => m[0]);
  const recoveryScript = distHtml.match(/<script id="app-update-recovery">[\s\S]*?<\/script>/i)?.[0] || '';
  // index.html is the only place that loads Google Analytics: without this block
  // a visit that starts on a generated page is never counted.
  const analytics = [...distHtml.matchAll(/<script>[\s\S]*?<\/script>/gi)]
    .map((m) => m[0])
    .find((script) => script.includes("gtag('config'"));
  if (!analytics) throw new Error('Google Analytics block not found in dist/index.html');
  return {
    headAssets: [...new Set([...stylesheets, ...preloads, ...entryScripts, analytics])].join('\n    '),
    recoveryScript,
  };
}

export function renderStaticI18nHtml(meta, basePath, lang, assets) {
  const kaUrl = `https://fixup.ge${basePath === '/' ? '/' : basePath}`;
  const enUrl = `https://fixup.ge/en${basePath === '/' ? '' : basePath}`;
  const ruUrl = `https://fixup.ge/ru${basePath === '/' ? '' : basePath}`;
  const ogLocale = lang === 'en' ? 'en_US' : 'ru_RU';
  const prefix = `/${lang}`;

  const breadcrumbSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: meta.crumbs.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  });

  const faqSchema =
    Array.isArray(meta.faqs) && meta.faqs.length > 0
      ? JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: meta.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        })
      : '';

  const navLinks =
    lang === 'en'
      ? [
          [`${prefix}`, 'Home'],
          [`${prefix}/services`, 'All 550+ Services'],
          [`${prefix}/category`, '40 Repair Categories'],
          [`${prefix}/evakuatori`, '24/7 Tow Truck'],
          [`${prefix}/servisi`, '24/7 Emergency & Specialized Hubs'],
          [`${prefix}/brand`, '52 Car Brands'],
          [`${prefix}/city/tbilisi`, 'Auto Repair in Tbilisi'],
          [`${prefix}/city/batumi`, 'Auto Repair in Batumi'],
          [`${prefix}/city/kutaisi`, 'Auto Repair in Kutaisi'],
          [`${prefix}/fuel-importers`, 'Live Fuel Prices Today'],
          [`${prefix}/map/chargers`, 'EV Chargers Map'],
          [`${prefix}/map/stations`, 'Gas Stations Map'],
          [`${prefix}/request`, 'Request a Mechanic Callback'],
        ]
      : [
          [`${prefix}`, 'Главная'],
          [`${prefix}/services`, 'Все 550+ автосервисов'],
          [`${prefix}/category`, '40 категорий ремонта'],
          [`${prefix}/evakuatori`, 'Эвакуатор 24/7'],
          [`${prefix}/servisi`, 'Автопомощь 24/7 и спецсервисы'],
          [`${prefix}/brand`, '52 марки автомобилей'],
          [`${prefix}/city/tbilisi`, 'Автосервисы в Тбилиси'],
          [`${prefix}/city/batumi`, 'Автосервисы в Батуми'],
          [`${prefix}/city/kutaisi`, 'Автосервисы в Кутаиси'],
          [`${prefix}/fuel-importers`, 'Цены на топливо сегодня'],
          [`${prefix}/map/chargers`, 'Карта электрозарядок (EV)'],
          [`${prefix}/map/stations`, 'Карта АЗС Грузии'],
          [`${prefix}/request`, 'Заявка на подбор мастера'],
        ];

  const conciergeCopy =
    lang === 'en'
      ? 'Need help finding a verified mechanic or 24/7 tow truck in Georgia without a language barrier? Call FixUp’s English-friendly concierge hotline at +995 574 04 79 94 — we match your vehicle with vetted local workshops in Tbilisi, Batumi, Kutaisi, and Rustavi with upfront GEL pricing.'
      : 'Нужна помощь с подбором проверенного автомеханика, профильного СТО или вызовом эвакуатора 24/7 в Грузии без языкового барьера? Позвоните на горячую линию FixUp +995 574 04 79 94 — мы бесплатно подберём специалиста в Тбилиси, Батуми, Кутаиси или Рустави по честным местным ценам в лари.';

  return `<!DOCTYPE html>
<html lang="${lang}" data-ssg="${esc(meta.route)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes" />
    ${assets.recoveryScript}
    <script>
      (function () {
        try {
          var pre = document.documentElement.getAttribute('data-ssg');
          if (!pre) return;
          var norm = function (p) { return p.length > 1 && p.charAt(p.length - 1) === '/' ? p.slice(0, -1) : p; };
          if (norm(pre) === norm(location.pathname)) return;
          var stale = document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang], meta[property="og:url"]');
          for (var i = 0; i < stale.length; i++) stale[i].remove();
          var st = document.createElement('style');
          st.id = '__ssg_guard__';
          st.textContent = '#root>*{display:none!important}';
          document.head.appendChild(st);
          var arm = function () {
            var r = document.getElementById('root');
            if (!r) { return void setTimeout(arm, 10); }
            var obs = new MutationObserver(function () {
              var g = document.getElementById('__ssg_guard__');
              if (g) g.remove();
              obs.disconnect();
            });
            obs.observe(r, { childList: true });
          };
          arm();
        } catch (e) {}
      })();
    </script>
    <title>${esc(meta.title)}</title>
    <meta name="description" content="${esc(meta.description)}" />
    <meta name="robots" content="index, follow" />
    <meta name="language" content="${lang}" />
    <link rel="canonical" href="${esc(meta.canonical)}" data-rh="true" />
    <link rel="alternate" hreflang="ka-ge" href="${esc(kaUrl)}" data-rh="true" />
    <link rel="alternate" hreflang="en" href="${esc(enUrl)}" data-rh="true" />
    <link rel="alternate" hreflang="ru" href="${esc(ruUrl)}" data-rh="true" />
    <link rel="alternate" hreflang="x-default" href="${esc(kaUrl)}" data-rh="true" />
    <meta property="og:title" content="${esc(meta.title)}" data-rh="true" />
    <meta property="og:description" content="${esc(meta.description)}" data-rh="true" />
    <meta property="og:type" content="website" data-rh="true" />
    <meta property="og:url" content="${esc(meta.canonical)}" data-rh="true" />
    <meta property="og:image" content="https://fixup.ge/fixup-og-image.jpg" />
    <meta property="og:site_name" content="FixUp.ge" />
    <meta property="og:locale" content="${ogLocale}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(meta.title)}" />
    <meta name="twitter:description" content="${esc(meta.description)}" />
    <meta name="twitter:image" content="https://fixup.ge/fixup-og-image.jpg" />
    <link rel="icon" type="image/png" href="/icons/service-pin.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/icons/service-pin.png" />
    <link rel="preconnect" href="https://kwozniwtygkdoagjegom.supabase.co" crossorigin>
    <script type="application/ld+json">${breadcrumbSchema}</script>
    ${faqSchema ? `<script type="application/ld+json">${faqSchema}</script>` : ''}
    ${assets.headAssets}
    <script id="vite-plugin-pwa:register-sw" src="/registerSW.js?v=public-documents-20261013" defer></script>
  </head>
  <body>
    <div id="root">
      <header class="border-b bg-background">
        <div class="mx-auto flex max-w-[1312px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <a href="${esc(prefix)}" class="text-lg font-extrabold text-primary">FixUp.ge</a>
          <nav aria-label="Language switcher" class="flex items-center gap-2 text-xs font-bold">
            <a href="${esc(basePath === '/' ? '/' : basePath)}">GE</a>
            <span>·</span>
            <a href="${esc(basePath === '/' ? '/en' : `/en${basePath}`)}">EN</a>
            <span>·</span>
            <a href="${esc(basePath === '/' ? '/ru' : `/ru${basePath}`)}">RU</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto w-full max-w-[1312px] flex-1 space-y-6 px-4 py-8">
        <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          ${meta.crumbs
            .map((c, i) =>
              i === meta.crumbs.length - 1
                ? `<span>${esc(c.name)}</span>`
                : `<a href="${esc(new URL(c.url).pathname)}">${esc(c.name)}</a><span>›</span>`,
            )
            .join('')}
        </nav>
        <section class="space-y-3">
          <h1 class="text-2xl font-extrabold text-foreground md:text-4xl">${esc(meta.h1)}</h1>
          <p class="max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">${esc(meta.fullDescription || meta.description)}</p>
        </section>
        ${
          Array.isArray(meta.checklist) && meta.checklist.length > 0
            ? `<section class="rounded-2xl border bg-card p-5 space-y-2.5">
          <h2 class="text-base font-bold text-foreground">${lang === 'en' ? 'What Is Included' : 'Что входит в услугу'}</h2>
          <ul class="list-disc pl-5 space-y-1.5 text-sm text-foreground">
            ${meta.checklist.map((item) => `<li>${esc(item)}</li>`).join('\n            ')}
          </ul>
        </section>`
            : ''
        }
        ${
          Array.isArray(meta.faqs) && meta.faqs.length > 0
            ? `<section class="rounded-2xl border bg-card p-5 space-y-3">
          <h2 class="text-base font-bold text-foreground">${lang === 'en' ? 'Frequently Asked Questions' : 'Частые вопросы'}</h2>
          <dl class="space-y-2.5 text-sm">
            ${meta.faqs
              .map(
                (f) =>
                  `<div><dt class="font-semibold text-foreground">${esc(f.question)}</dt><dd class="mt-0.5 text-muted-foreground">${esc(f.answer)}</dd></div>`,
              )
              .join('\n            ')}
          </dl>
        </section>`
            : ''
        }
        ${
          Array.isArray(meta.relatedLinks) && meta.relatedLinks.length > 0
            ? `<section class="space-y-2.5">
          <h2 class="text-base font-bold text-foreground">${lang === 'en' ? 'Related Services & Models' : 'Связанные услуги и модели'}</h2>
          <ul class="flex flex-wrap gap-2 text-xs">
            ${meta.relatedLinks
              .map(
                ([href, label]) =>
                  `<li><a href="${esc(href)}" class="inline-block rounded-lg border px-3 py-1.5 font-medium">${esc(label)}</a></li>`,
              )
              .join('\n            ')}
          </ul>
        </section>`
            : ''
        }
        <section class="rounded-2xl border bg-card p-5 space-y-3">
          <h2 class="text-lg font-bold text-foreground">${
            lang === 'en' ? '24/7 Concierge & Mechanic Matching Hotline' : 'Горячая линия подбора автомеханика и эвакуатора 24/7'
          }</h2>
          <p class="text-sm text-muted-foreground">${esc(conciergeCopy)}</p>
          <p><a href="tel:+995574047994" class="inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">+995 574 04 79 94</a></p>
        </section>
        <section class="space-y-3">
          <h2 class="text-base font-bold text-foreground">${
            lang === 'en' ? 'Explore FixUp Automotive Hubs in Georgia' : 'Разделы автосервисной платформы FixUp в Грузии'
          }</h2>
          <ul class="flex flex-wrap gap-2 text-xs">
            ${navLinks
              .map(
                ([href, label]) =>
                  `<li><a href="${esc(href)}" class="inline-block rounded-lg border px-3 py-1.5 font-medium">${esc(label)}</a></li>`,
              )
              .join('\n            ')}
          </ul>
        </section>
      </main>
    </div>
  </body>
</html>
`;
}

export async function writeAllI18nSeoShells({ distRoot = distDir } = {}) {
  const indexHtmlPath = new URL('index.html', distRoot);
  if (!existsSync(indexHtmlPath)) {
    throw new Error('dist/index.html not found — run vite build before write-i18n-seo-shells.mjs');
  }
  const distHtml = await readFile(indexHtmlPath, 'utf8');
  const assets = extractDistAssets(distHtml);
  const ctx = await loadI18nModules();
  const basePaths = await computeMultilingualBasePaths();

  let written = 0;
  let skippedPrerendered = 0;

  for (const basePath of basePaths) {
    for (const lang of ['en', 'ru']) {
      const meta = buildLocalizedRouteMeta(basePath, lang, ctx);
      const outDir = new URL(`.${meta.route}/`, distRoot);
      const outFile = new URL('index.html', outDir);

      if (existsSync(outFile)) {
        const existing = await readFile(outFile, 'utf8');
        if (existing.includes(`data-ssg="${meta.route}"`)) {
          skippedPrerendered++;
          continue;
        }
      }

      const html = renderStaticI18nHtml(meta, basePath, lang, assets);
      await mkdir(outDir, { recursive: true });
      await writeFile(outFile, html);
      written++;
    }
  }

  console.log(
    `[i18n seo shells] wrote ${written} static localized HTML pages (${skippedPrerendered} full Puppeteer snapshots kept)`,
  );
  return { written, skippedPrerendered };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeAllI18nSeoShells();
}
