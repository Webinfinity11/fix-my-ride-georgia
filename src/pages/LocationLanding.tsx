import CatalogueLoadError from "@/components/services/CatalogueLoadError";
import { useCatalogueState, useCatalogueResume } from "@/hooks/useCatalogueState";
import { cataloguePath, readBrandQuery } from "@/utils/catalogueNavigation";
import { Fragment, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Layout from '@/components/layout/Layout';
import SEOHead from '@/components/seo/SEOHead';
import { BreadcrumbSchema, CollectionPageSchema } from '@/components/seo/StructuredData';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import ModernServiceFilters from '@/components/services/ModernServiceFilters';
import ServiceCatalogueHeading from '@/components/services/ServiceCatalogueHeading';
import ServiceCard from '@/components/services/ServiceCard';
import ServiceCardSkeleton from '@/components/services/ServiceCardSkeleton';
import FixupConciergeCard from '@/components/services/FixupConciergeCard';
import { catalogueContainerClassName } from '@/components/services/catalogueLayout';
import { useServices } from '@/hooks/useServices';
import { getPublicServiceCategories, publicCategoriesKey } from '@/lib/serviceMetadata';
import { locationCatalogueOptions } from '@/lib/locationCatalogue';
import { CITIES, getCityByName, getCityBySlug, locationIndexable, locationPath } from '@/utils/locationCatalogue';
import { createCategorySlug, createSlug } from '@/utils/slugUtils';
import { getCategorySubtitle } from '@/utils/categorySubtitles';
import { DISTRICTS } from '@/utils/districts';
import { useLanguage } from '@/i18n/useLanguage';
import { getCategoryLocalizedDescription } from '@/i18n/translations';
import NotFound from '@/pages/NotFound';

export default function LocationLanding() {
  const { lang, t, lPath, translateCategory, translateCity, translateCityLocative } = useLanguage();
  const { citySlug, categorySlug } = useParams();
  const city = getCityBySlug(citySlug);
  const resumeCatalogue = useCatalogueResume();
  const [searchParams] = useSearchParams();
  const { data: categories, isPending: categoriesPending, isError: categoriesError } = useQuery({ queryKey: [...publicCategoriesKey, 'location'], queryFn: getPublicServiceCategories });
  const { data: inventory, isPending: inventoryPending, isError: inventoryError } = useQuery(locationCatalogueOptions);
  const category = categories?.find(item => createCategorySlug(item.name) === categorySlug);
  const { services, loading, loadingMore, loadMoreServices, loadFailed, retryServices, totalCount, hasMore, fetchServices, fetchInitialData, cities } = useServices(undefined, { inlineError: true });
  const [searchInput, setSearchInput] = useCatalogueState('', "searchInput");
  const [filters, setFilters] = useCatalogueState({ searchTerm: '', selectedDistrict: null as string | null, selectedBrands: readBrandQuery(searchParams), onSiteOnly: false, minRating: null as number | null }, "filters");

  useEffect(() => {
    void fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!city || (categorySlug && !category)) return;
    if (resumeCatalogue.current) { resumeCatalogue.current = false; return; }
    void fetchServices({ ...filters, selectedCity: city.name, selectedCategory: category?.id ?? 'all' }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?.name, categorySlug, category?.id, filters]);

  if (!city || (categorySlug && !categoriesPending && !categoriesError && !category)) return <NotFound />;

  const categoryPending = Boolean(categorySlug && categoriesPending);
  const baseRows = (inventory || []).filter(row => row.city?.trim() === city.name);
  const matching = category ? baseRows.filter(row => row.category_id === category.id) : baseRows;
  const providerCount = new Set(matching.map(row => row.mechanic_id).filter(Boolean)).size;
  const indexable = !inventoryError && !categoriesError && !inventoryPending && !categoryPending && locationIndexable(matching.length, providerCount);

  const rawPath = locationPath(city.slug, categorySlug);
  const localizedPath = lPath(rawPath);
  const canonical = `https://fixup.ge${localizedPath}`;

  const cityDisplay = translateCity(city.slug);
  const cityLoc = translateCityLocative(city.slug);
  const catDisplay = category ? translateCategory(category.name) : "";
  const catSlugResolved = category ? createCategorySlug(category.name) : categorySlug || "";

  const title =
    lang === "en"
      ? category
        ? `${catDisplay} ${cityLoc}`
        : `Auto Repair & Car Mechanics ${cityLoc}`
      : lang === "ru"
        ? category
          ? `${catDisplay} ${cityLoc}`
          : `Автосервисы и автомеханики ${cityLoc}`
        : category
          ? `${category.name} ${city.locative}`
          : `ავტოსერვისები ${city.locative}`;

  const subtitle =
    lang === "ka"
      ? category
        ? getCategorySubtitle(category)
        : `${city.name} — მოძებნეთ ავტოხელოსანი მომსახურების კატეგორიის მიხედვით, შეადარეთ მითითებული ფასები და მისამართები.`
      : category
        ? getCategoryLocalizedDescription(catSlugResolved, lang, category.description)
        : lang === "en"
          ? `${cityDisplay} — find verified car mechanics by service category, compare transparent GEL prices, addresses, and call directly.`
          : `${cityDisplay} — найдите проверенного автомеханика по категории работ, сравните цены в лари, адреса и свяжитесь напрямую.`;

  const seoTitle =
    lang === "en"
      ? `${title} — Verified Mechanics & Workshops | FixUp`
      : lang === "ru"
        ? `${title} — мастера и СТО | FixUp`
        : `${title} — ხელოსნები და მომსახურება | FixUp`;

  const description =
    lang === "en"
      ? `${title}: ${matching.length} active services, ${providerCount} verified providers. ${subtitle}`
      : lang === "ru"
        ? `${title}: ${matching.length} активных услуг, ${providerCount} мастеров и СТО. ${subtitle}`
        : `${title}. ${matching.length} აქტიური სერვისი, ${providerCount} მიმწოდებელი. ${category ? getCategorySubtitle(category) : 'კატეგორიები, ხელოსნების მისამართები და მითითებული ფასები FixUp-ზე.'}`;

  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath('/')}` },
    { name: t.services, url: `https://fixup.ge${lPath('/services')}` },
    { name: cityDisplay, url: `https://fixup.ge${lPath(`/city/${city.slug}`)}` },
    ...(category ? [{ name: catDisplay, url: canonical }] : []),
  ];

  const counts = new Map<number, number>();
  for (const row of baseRows) if (row.category_id != null) counts.set(row.category_id, (counts.get(row.category_id) || 0) + 1);
  const localCategories = (categories || []).filter(item => counts.has(item.id)).sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));
  const reset = () => window.location.assign(lPath(categorySlug ? `/category/${categorySlug}` : "/services"));

  return (
    <Layout>
      <SEOHead title={seoTitle} description={description} url={canonical} canonical={canonical} noindex={!indexable || searchParams.has("brands")} />
      <BreadcrumbSchema items={breadcrumbs} />
      <CollectionPageSchema name={title} description={description} numberOfItems={totalCount} itemList={services.slice(0,20).map(service => ({ name: service.name, url: `https://fixup.ge/service/${service.id}-${createSlug(service.name)}`, image: service.photos?.[0], price: service.price_from || undefined }))} />
      <div data-location-ready={!loading && !loadFailed && !categoryPending && !inventoryPending && !inventoryError && !categoriesError} className={`${catalogueContainerClassName} py-4 md:py-8`}>
        <Breadcrumb className="mb-3"><BreadcrumbList className="text-xs">{breadcrumbs.map((item, index) => <Fragment key={item.url}>{index > 0 && <BreadcrumbSeparator />}<BreadcrumbItem>{index === breadcrumbs.length - 1 ? <BreadcrumbPage>{item.name}</BreadcrumbPage> : <BreadcrumbLink href={new URL(item.url).pathname}>{item.name}</BreadcrumbLink>}</BreadcrumbItem></Fragment>)}</BreadcrumbList></Breadcrumb>
        <ServiceCatalogueHeading title={title} subtitle={subtitle} />
        {categoriesError || inventoryError ? <p role="alert" className="mb-4 text-destructive">{lang === "en" ? "Failed to load data. Please refresh." : lang === "ru" ? "Не удалось загрузить данные. Обновите страницу." : "მონაცემები ვერ ჩაიტვირთა. გთხოვთ, განაახლოთ გვერდი."}</p> : null}
        <ModernServiceFilters searchTerm={searchInput} setSearchTerm={setSearchInput} selectedCategory={category?.id ?? 'all'} selectedCity={city.name} setSelectedCity={name => { const next=getCityByName(name);window.location.assign(lPath(cataloguePath({ categorySlug, citySlug: next?.slug, brands: filters.selectedBrands }))); }} cities={cities.length ? cities : CITIES.map(item => item.name)} selectedDistrict={filters.selectedDistrict} setSelectedDistrict={selectedDistrict => setFilters(prev => ({ ...prev, selectedDistrict }))} districts={DISTRICTS.map(item => item.name)} selectedBrands={filters.selectedBrands} setSelectedBrands={brands => window.location.assign(lPath(cataloguePath({ categorySlug, citySlug, brands })))} onSiteOnly={filters.onSiteOnly} setOnSiteOnly={onSiteOnly => setFilters(prev => ({ ...prev, onSiteOnly }))} minRating={filters.minRating} setMinRating={minRating => setFilters(prev => ({ ...prev, minRating }))} onSearch={() => setFilters(prev => ({ ...prev, searchTerm: searchInput.trim() }))} onClearSearch={() => { setSearchInput(''); setFilters(prev => ({ ...prev, searchTerm: '' })); }} onResetFilters={reset} />
        {loadFailed ? <CatalogueLoadError retry={retryServices} /> :
          <p className="my-5 text-sm text-muted-foreground" aria-live="polite">{loading || categoryPending ? t.loading : t.foundServices(totalCount)}</p>}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading || categoryPending ? Array.from({length:4}, (_, i) => <ServiceCardSkeleton key={i} />) : services.map((service,i) => <ServiceCard key={service.id} service={service} priorityImage={i===0} />)}
        </div>
        {!loading && !categoryPending && !loadFailed && !services.length && (
          <FixupConciergeCard
            topic={category ? catDisplay : (lang === "en" ? "Car Mechanic" : lang === "ru" ? "Автомеханик" : "ავტოხელოსანი")}
            locationLocative={cityLoc}
            cityName={city.name}
            variant="empty"
          />
        )}
        {!loading && !categoryPending && services.length > 0 && services.length <= 3 && (
          <div className="mt-6">
            <FixupConciergeCard
              topic={category ? catDisplay : (lang === "en" ? "Car Mechanic" : lang === "ru" ? "Автомеханик" : "ავტოხელოსანი")}
              locationLocative={cityLoc}
              cityName={city.name}
              variant="assist"
            />
          </div>
        )}
        {!loading && hasMore && <div className="mt-6 text-center"><Button variant="outline" disabled={loadingMore} onClick={loadMoreServices}>{loadingMore ? t.loading : t.showMore}</Button></div>}
        <details className="mt-8 rounded-2xl border bg-card p-5">
          <summary className="cursor-pointer text-base font-semibold marker:text-primary">
            {lang === "en" ? `${title} — Local Categories & Mechanics` : lang === "ru" ? `${title} — категории и мастера` : `${title} — კატეგორიები და ხელოსნები`}
          </summary>
          <div className="mt-4 space-y-4 border-t pt-4">
            <p className="text-sm text-muted-foreground">
              {lang === "en"
                ? `There are ${matching.length} active services and ${providerCount} verified providers ${cityLoc}. Check each listing for address, service details, and GEL pricing, or call FixUp's hotline (+995 574 04 79 94) for instant matching.`
                : lang === "ru"
                  ? `В разделе ${cityLoc} доступно ${matching.length} активных услуг от ${providerCount} проверенных мастеров и СТО. Сравните адреса, описание работ и цены или позвоните на горячую линию FixUp (+995 574 04 79 94).`
                  : `${inventoryPending ? 'მონაცემები იტვირთება.' : `${city.locative} ამ განყოფილებაში ${matching.length} აქტიური მომსახურება და ${providerCount} განსხვავებული მიმწოდებელია.`} განცხადებებში შეამოწმეთ მისამართი, სამუშაოს აღწერა და ფასი. ვიზიტამდე დაუკავშირდით ხელოსანს მომსახურების პირობებისა და თავისუფალი დროის დასაზუსტებლად.`}
            </p>
            {category && <a className="inline-block text-sm text-primary hover:underline" href={lPath(`/category/${catSlugResolved}`)}>{catDisplay} — {lang === "en" ? "All Cities" : lang === "ru" ? "все города" : "ყველა ქალაქში"}</a>}
            <div className="flex flex-wrap gap-2">{localCategories.map(item => <a key={item.id} href={lPath(locationPath(city.slug,createCategorySlug(item.name)))} className="rounded-lg border px-3 py-2 text-sm hover:border-primary">{translateCategory(item.name)} · {counts.get(item.id)}</a>)}</div>
            <a className="inline-block text-sm text-primary hover:underline" href={lPath(category ? locationPath(city.slug) : '/services')}>{category ? `${cityDisplay} — ${t.allServices}` : t.allServices}</a>
          </div>
        </details>
      </div>
    </Layout>
  );
}
