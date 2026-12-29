import { useCatalogueState } from "@/hooks/useCatalogueState";
import { readBrandQuery, withBrandQuery } from "@/utils/catalogueNavigation";
import { getCityByName, locationPath } from "@/utils/locationCatalogue";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { getCategorySubtitle } from "@/utils/categorySubtitles";
import ServiceCatalogueHeading from "@/components/services/ServiceCatalogueHeading";
import ModernServiceFilters from "@/components/services/ModernServiceFilters";
import CategoryDistrictGuide from "@/components/seo/CategoryDistrictGuide";
import NotFound from "@/pages/NotFound";
import CategoryDecisionGuide from "@/components/seo/CategoryDecisionGuide";
import { useState, useEffect, useRef, Fragment } from "react";
import { CategoryBootShell } from "@/components/layout/CategoryBootShell";
import ServicesGridBanner from "@/components/banners/ServicesGridBanner";
import { useParams, useSearchParams, Navigate, Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import ServiceCard from "@/components/services/ServiceCard";
import FixupConciergeCard from "@/components/services/FixupConciergeCard";
import { supabase } from "@/integrations/supabase/client";
import { CollectionPageSchema, BreadcrumbSchema } from "@/components/seo/StructuredData";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { trackSearch } from "@/utils/tracking";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { getCategoryFromSlug, createCategorySlug, createSlug } from "@/utils/slugUtils";
import { useServices, ServiceType } from "@/hooks/useServices";
import { readCategorySnapshot } from "@/lib/categorySnapshot";
import {
  getCategoryMetaTitle,
  getCategoryMetaDescription,
  getCategoryIntro,
  getCategoryHighlights,
  getCategoryTips,
  getCategoryFAQ,
  type CategoryStats,
  type FAQItem,
} from "@/utils/categoryContent";
import { CATEGORY_OVERRIDES } from "@/utils/categoryOverrides";
import { DISTRICTS, getDistrictBySlug } from "@/utils/districts";
import { CategoryIntroSection, CategoryFAQSection, RelatedCategories } from "@/components/seo/CategorySeoSections";
import { DistrictsNav } from "@/components/seo/DistrictsNav";
import { RelatedBlogPosts } from "@/components/seo/InternalLinkWidgets";
import { FAQSchema } from "@/components/seo/StructuredData";
import { useLanguage } from "@/i18n/useLanguage";
import { getCategoryLocalizedDescription } from "@/i18n/translations";

type CategoryType = {
  id: number;
  name: string;
  description: string;
  icon: string;
  seo_intro?: string | null;
  seo_faq?: FAQItem[] | null;
  seo_meta_title?: string | null;
  seo_meta_description?: string | null;
};

const ServiceCategory = () => {
  const { lang, t, lPath, translateCategory } = useLanguage();
  const { categoryId, categorySlug, district: districtSlug } = useParams<{
    categoryId?: string;
    categorySlug?: string;
    district?: string;
  }>();
  const [searchParams] = useSearchParams();
  const districtInfo = getDistrictBySlug(districtSlug);
  const categoryParam = categoryId || categorySlug;
  const [initialData] = useState(readCategorySnapshot);
  const [category, setCategory] = useState<CategoryType | null>(initialData?.category ?? null);
  const [resolvedCategoryParam, setResolvedCategoryParam] = useState<string | null>(initialData ? categoryParam ?? null : null);
  // Numeric routes already contain the filter ID; slug routes must resolve it first.
  const serviceCategoryId = categoryParam && /^\d+$/.test(categoryParam)
    ? Number(categoryParam)
    : resolvedCategoryParam === categoryParam ? category?.id : undefined;
  // Reuse the shared services pipeline (same as /services) so the cards render
  // identically (VIP badges/sorting included) and the fetch/transform logic
  // isn't duplicated here.
  const { services, loading: servicesLoading, fetchServices, totalCount, hasMore } = useServices(initialData);
  const [categoryLoading, setCategoryLoading] = useState(!initialData);
  const initialMetadataRefresh = useRef(!!initialData);
  const initialServicesRefresh = useRef(!!initialData);
  // The snapshot belongs only to the initial route. Once live data has arrived,
  // subsequent filtering/navigation must use the interactive loading states.
  const initialSnapshotPath = useRef(window.__fixupCategoryBoot?.snapshot
    ? window.__fixupCategoryBoot.path : null);
  const snapshotReleased = useRef(false);
  if (!categoryLoading && !servicesLoading) snapshotReleased.current = true;
  useEffect(() => {
    if (categoryLoading || servicesLoading) return;
    const boot = window.__fixupCategoryBoot;
    if (boot?.path === initialSnapshotPath.current && boot.fallbackHtml) {
      boot.html = boot.fallbackHtml;
      boot.snapshot = false;
    }
  }, [categoryLoading, servicesLoading]);
  const [filters, setFilters] = useCatalogueState({
    searchTerm: "",
    selectedCity: searchParams.get("city") || (districtInfo ? "თბილისი" : null) as string | null,
    selectedDistrict: districtInfo?.name ?? (null as string | null),
    selectedBrands: readBrandQuery(searchParams),
    onSiteOnly: false,
    minRating: null as number | null
  }, "filters");
  // Text search is decoupled from `filters` so typing doesn't auto-fetch;
  // it's applied to filters.searchTerm only on manual submit (button/Enter).
  const [searchInput, setSearchInput] = useCatalogueState("", "searchInput");

  useEffect(() => {
    let active = true;
    const background = initialMetadataRefresh.current;
    initialMetadataRefresh.current = false;
    if (!background) {
      setCategoryLoading(true);
      setCategory(null);
    }
    if (!categoryParam) {
      setCategoryLoading(false);
      return;
    }
    void (async () => {
      try {
        const data = await getCategoryFromSlug(categoryParam);
        if (!active) return;
        if (!data) {
          setCategory(null);
          throw new Error("Category not found");
        }
        setCategory(data);
        setResolvedCategoryParam(categoryParam);
      } catch (error) {
        if (!active) return;
        console.error("Error fetching category:", error);
        toast.error("კატეგორიის ჩატვირთვისას შეცდომა დაფიქსირდა");
      } finally {
        if (active) setCategoryLoading(false);
      }
    })();
    return () => { active = false; };
  }, [categoryParam]);

  useEffect(() => {
    if (serviceCategoryId !== undefined) {
      const background = initialServicesRefresh.current;
      initialServicesRefresh.current = false;
      void fetchServices({
        searchTerm: filters.searchTerm,
        selectedCategory: serviceCategoryId,
        selectedCity: filters.selectedCity,
        selectedDistrict: filters.selectedDistrict,
        selectedBrands: filters.selectedBrands,
        onSiteOnly: filters.onSiteOnly,
        minRating: filters.minRating,
      }, 0, { background });
    }
    // fetchServices is recreated on render; depend on the actual filter inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, serviceCategoryId, districtSlug, districtInfo?.name]);

  useEffect(() => {
    if (window.__fixupPrerenderCapture && category && !categoryLoading && !servicesLoading) {
      window.__fixupCategorySnapshotCapture = {
        path: window.location.pathname.replace(/\/$/, ""), category, services, totalCount, hasMore,
      };
    }
  }, [category, categoryLoading, servicesLoading, services, totalCount, hasMore]);

  if (districtSlug && !districtInfo) return <NotFound />;

  if (!snapshotReleased.current && initialSnapshotPath.current === window.location.pathname.replace(/\/$/, "")
    && (categoryLoading || (category && servicesLoading))) {
    return <CategoryBootShell />;
  }

  if (categoryLoading) {
    if (window.__fixupCategoryBoot?.path === window.location.pathname.replace(/\/$/, "")) {
      return <CategoryBootShell />;
    }
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className={`${catalogueContainerClassName} flex-grow py-8`}>
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!category || (districtSlug && !districtInfo)) return <NotFound />;

  const legacyCity = getCityByName(searchParams.get('city'));
  if (legacyCity && !districtSlug && [...searchParams.keys()].every(key => key === 'city')) {
    return <Navigate replace to={lPath(locationPath(legacyCity.slug, createCategorySlug(category.name)))} />;
  }

  const catSlug = createCategorySlug(category.name);
  const catDisplay = translateCategory(category.name);
  const catLocalizedDesc = getCategoryLocalizedDescription(catSlug, lang, category.description);

  // Breadcrumb data — district pages extend the parent crumb chain.
  const breadcrumbItems = [
    { name: t.home, url: `https://fixup.ge${lPath('/')}` },
    { name: t.categories, url: `https://fixup.ge${lPath('/category')}` },
    { name: catDisplay, url: `https://fixup.ge${lPath(`/category/${catSlug}`)}` },
    ...(districtInfo ? [{
      name: districtInfo.name,
      url: `https://fixup.ge/category/${catSlug}/${districtInfo.slug}`,
    }] : []),
  ];

  // SEO content — DB override OR template fallback. Price range computed from
  // the actual services in this category so the meta description reflects reality.
  const priceMin = services.reduce<number | null>(
    (m, s) => (s.price_from != null && (m == null || s.price_from < m) ? s.price_from : m),
    null
  );
  const priceMax = services.reduce<number | null>(
    (m, s) => (s.price_to != null && (m == null || s.price_to > m) ? s.price_to : m),
    null
  );
  const cities = Array.from(new Set(services.map((s) => s.city).filter(Boolean) as string[]));

  const seoStats: CategoryStats = {
    name: category.name,
    serviceCount: totalCount,
    priceMin,
    priceMax,
    cities,
  };

  // Resolution order: DB row → code override → template fallback.
  // DB row wins so editorial can hot-fix without a deploy; code overrides cover
  // high-traffic categories (Search Console top queries) before the DB is filled.
  const override = CATEGORY_OVERRIDES[category.name];
  const baseMetaTitle = getCategoryMetaTitle(seoStats, category.seo_meta_title ?? override?.seo_meta_title);
  const baseMetaDescription = getCategoryMetaDescription(seoStats, category.seo_meta_description ?? override?.seo_meta_description);
  const introHtml = getCategoryIntro(seoStats, category.seo_intro ?? override?.seo_intro);
  const highlights = getCategoryHighlights(seoStats);
  const tips = getCategoryTips(seoStats);
  const faqItems = getCategoryFAQ(seoStats, category.seo_faq ?? override?.seo_faq);

  // District-aware & language-aware SEO
  const categoryUrl = `https://fixup.ge${lPath(`/category/${catSlug}`)}`;
  const canonicalUrl = districtInfo ? `https://fixup.ge/category/${catSlug}/${districtInfo.slug}` : categoryUrl;
  const metaTitle =
    lang === "en"
      ? `${catDisplay} in Tbilisi & Georgia — ${totalCount} Verified Mechanics | FixUp`
      : lang === "ru"
        ? `${catDisplay} в Тбилиси и Грузии — ${totalCount} автосервисов | FixUp`
        : districtInfo
          ? `${category.name} ${districtInfo.nameLocative} — ${totalCount} მომსახურება | FixUp`
          : baseMetaTitle;
  const metaDescription =
    lang === "en"
      ? `${catDisplay} across Tbilisi, Batumi, Kutaisi & Georgia (${totalCount} active listings${priceMin ? `, from ${priceMin} GEL` : ""}). ${catLocalizedDesc} English hotline: +995 574 04 79 94.`
      : lang === "ru"
        ? `${catDisplay} в Тбилиси, Батуми, Кутаиси и по всей Грузии (${totalCount} предложений${priceMin ? `, от ${priceMin} ₾` : ""}). ${catLocalizedDesc} Тел.: +995 574 04 79 94.`
        : districtInfo
          ? `${category.name} ${districtInfo.nameLocative} — ${totalCount} მომსახურება. ფასები, შეფასებები, ჯავშანი ონლაინ. FixUp-ის პლატფორმაზე.`
          : baseMetaDescription;

  const localizedCategoryFaqs: Array<{ question: string; answer: string }> =
    lang === "en"
      ? [
          {
            question: `How much does ${catDisplay} cost in Tbilisi & Georgia?`,
            answer: priceMin
              ? `Listed prices for ${catDisplay} on FixUp start from ${priceMin} GEL${priceMax ? ` up to ${priceMax} GEL` : ""} depending on vehicle make and repair complexity.`
              : `Pricing depends on your car model and diagnostic check. Call FixUp's English concierge at +995 574 04 79 94 for an upfront quote.`,
          },
          {
            question: `How can I book ${catDisplay} if I don't speak Georgian?`,
            answer: `Browse the ${totalCount} verified listings above or call +995 574 04 79 94 — our team translates your issue and books the right specialist near you in Tbilisi, Batumi, Kutaisi, or Rustavi.`,
          },
        ]
      : lang === "ru"
        ? [
            {
              question: `Сколько стоит «${catDisplay}» в Тбилиси и Грузии?`,
              answer: priceMin
                ? `Стоимость услуг в категории «${catDisplay}» на FixUp начинается от ${priceMin} ₾${priceMax ? ` до ${priceMax} ₾` : ""} и зависит от марки авто и объёма работ.`
                : `Точная стоимость определяется после осмотра автомобиля. Позвоните на горячую линию FixUp +995 574 04 79 94 для бесплатного подбора мастера и расчёта цены.`,
            },
            {
              question: `Как записаться в автосервис без знания грузинского языка?`,
              answer: `Выберите подходящего мастера из ${totalCount} объявлений выше или позвоните по номеру +995 574 04 79 94 — оператор поможет объяснить задачу и запишет вас в проверенный сервис.`,
            },
          ]
        : [];

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={metaTitle}
        description={metaDescription}
        keywords={districtInfo
          ? `${category.name} ${districtInfo.name}, ${category.name} ${districtInfo.nameLocative}, ავტოსერვისი ${districtInfo.name}, ხელოსანი ${districtInfo.name}, ${category.name} თბილისი`
          : (override?.seo_keywords || `${category.name}, ავტოსერვისი, მექანიკოსი, ${category.name} ფასები, ${category.name} თბილისი, ${category.name} ბათუმი, ავტომობილის რემონტი`)}
        url={canonicalUrl}
        canonical={canonicalUrl}
        noindex={
          searchParams.has("brands") ||
          Boolean(filters.searchTerm) ||
          Boolean(districtInfo && !servicesLoading && totalCount === 0)
        }
      />

      {/* CollectionPage Schema for category */}
      <CollectionPageSchema
        name={`${category.name} სერვისები`}
        description={category.description || `იპოვეთ საუკეთესო ${category.name} სერვისები საქართველოში`}
        numberOfItems={services.length}
        itemList={services.slice(0, 20).map(service => ({
          name: service.name,
          url: `https://fixup.ge/service/${service.id}-${createSlug(service.name)}`,
          image: service.photos?.[0],
          price: service.price_from || undefined
        }))}
      />

      <BreadcrumbSchema items={breadcrumbItems} />
      {localizedCategoryFaqs.length > 0 && <FAQSchema faqs={localizedCategoryFaqs} />}
      
      <Header />
      
      <main className="flex-grow">
        {/* Breadcrumb */}
        <div data-category-shell="breadcrumb" className="pt-4 md:pt-8 pb-3">
          <div className={catalogueContainerClassName}>
            <Breadcrumb>
              <BreadcrumbList className="text-xs">
                <BreadcrumbItem>
                  <BreadcrumbLink href={lPath("/")}>{t.home}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href={lPath("/category")}>{t.categories}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {districtInfo ? <BreadcrumbLink href={lPath(`/category/${catSlug}`)}>{catDisplay}</BreadcrumbLink> : <BreadcrumbPage>{catDisplay}</BreadcrumbPage>}
                </BreadcrumbItem>
                {districtInfo && <><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{districtInfo.name}</BreadcrumbPage></BreadcrumbItem></>}
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>

        <div data-category-shell="hero" className={catalogueContainerClassName}>
          <div className="min-w-0">
            <ServiceCatalogueHeading
              title={
                lang === "en"
                  ? `${catDisplay} in Georgia`
                  : lang === "ru"
                    ? `${catDisplay} в Грузии`
                    : `${category.name} ${districtInfo ? districtInfo.nameLocative : 'საქართველოში'}`
              }
              subtitle={lang === "ka" ? getCategorySubtitle(category, districtInfo) : catLocalizedDesc}
            />
          </div>
        </div>

        <div className={`${catalogueContainerClassName} pb-3 md:pb-8`}>
          <div className="min-w-0">
          <ModernServiceFilters
            selectedCategory={category.id}
            searchTerm={searchInput}
            setSearchTerm={setSearchInput}
            selectedCity={filters.selectedCity}
            setSelectedCity={selectedCity => {
              if (districtInfo && selectedCity !== "თბილისი") {
                const query = selectedCity ? `?${new URLSearchParams({ city: selectedCity })}` : "";
                window.location.assign(`/category/${createCategorySlug(category.name)}${query}`);
              } else {
                setFilters(prev => ({ ...prev, selectedCity, selectedDistrict: selectedCity === "თბილისი" ? prev.selectedDistrict : null }));
              }
            }}
            cities={Array.from(new Set(["თბილისი", "ბათუმი", "ქუთაისი", "რუსთავი", "გორი", "ზუგდიდი", "ფოთი", ...cities]))}
            selectedDistrict={filters.selectedDistrict}
            setSelectedDistrict={selectedDistrict => {
              if (districtInfo && selectedDistrict !== districtInfo.name) {
                const district = DISTRICTS.find(item => item.name === selectedDistrict);
                window.location.assign(`/category/${createCategorySlug(category.name)}${district ? `/${district.slug}` : ""}`);
              } else {
                setFilters(prev => ({ ...prev, selectedDistrict }));
              }
            }}
            districts={DISTRICTS.map(district => district.name)}
            selectedBrands={filters.selectedBrands}
            setSelectedBrands={brands => window.location.assign(withBrandQuery(window.location.pathname, brands))}
            onSiteOnly={filters.onSiteOnly}
            setOnSiteOnly={onSiteOnly => setFilters(prev => ({ ...prev, onSiteOnly }))}
            minRating={filters.minRating}
            setMinRating={minRating => setFilters(prev => ({ ...prev, minRating }))}
            onSearch={() => {
              const q = searchInput.trim();
              setFilters(prev => ({ ...prev, searchTerm: q }));
              if (q.length >= 2) trackSearch(q, "category");
            }}
            onClearSearch={() => { setSearchInput(""); setFilters(prev => ({ ...prev, searchTerm: "" })); }}
            onResetFilters={() => {
              if (searchParams.has("brands")) { window.location.assign(window.location.pathname); return; }
              setSearchInput("");
              setFilters({ searchTerm: "", selectedCity: null, selectedDistrict: districtInfo?.name ?? null, selectedBrands: [], onSiteOnly: false, minRating: null });
            }}
          />
          </div>
        </div>

        {/* Services Grid */}
        <div className={`${catalogueContainerClassName} pb-12`}>
          <p data-service-count className="mb-3 text-sm text-muted-foreground md:mb-6" aria-live="polite">
            {servicesLoading ? t.loading : t.foundServices(totalCount)}
          </p>
          {servicesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : services.length > 0 ? (
            <>
              {/* Fresh data rotates the card order. Remount the grid for a new order:
                  moving the existing cards counts as a layout shift. */}
              <div key={services.map(service => service.id).join("-")} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {services.map((service, index) => (
                  <Fragment key={service.id}>
                    <ServiceCard service={service} priorityImage={index === 0} />
                    {/* Banner after the first row (after 4th card, matches 4-col grid) */}
                    {index === 3 && <ServicesGridBanner />}
                  </Fragment>
                ))}
              </div>
              {services.length <= 3 && (
                <div className="mt-6">
                  <FixupConciergeCard
                    topic={category.name}
                    locationLocative={
                      districtInfo?.nameLocative ||
                      (filters.selectedCity ? getCityByName(filters.selectedCity)?.locative : undefined)
                    }
                    cityName={filters.selectedCity || "თბილისი"}
                    variant="assist"
                  />
                </div>
              )}
            </>
          ) : (
            <FixupConciergeCard
              topic={category.name}
              locationLocative={
                districtInfo?.nameLocative ||
                (filters.selectedCity ? getCityByName(filters.selectedCity)?.locative : undefined)
              }
              cityName={filters.selectedCity || "თბილისი"}
              variant="empty"
            />
          )}
        </div>

        <div className={`${catalogueContainerClassName} mb-8`}>
          <details className="group rounded-2xl border bg-card [&_.container]:max-w-none [&_.container]:px-0 [&_.container]:py-5">
            <summary className="cursor-pointer px-5 py-4 text-base font-semibold text-foreground marker:text-primary md:px-6">
              {lang === "en"
                ? `${catDisplay} — Guide, Pricing & Frequently Asked Questions`
                : lang === "ru"
                  ? `${catDisplay} — цены, описание и частые вопросы`
                  : `${category.name} — ინფორმაცია და ხშირად დასმული კითხვები`}
            </summary>
            <div className="border-t px-5 pb-4 md:px-6">
              {lang === "ka" ? (
                <>
                  {!districtInfo && <CategoryDecisionGuide slug={catSlug} name={category.name} services={services} />}
                  <DistrictsNav
                    categoryId={category.id}
                    categorySlug={catSlug}
                    categoryName={category.name}
                    currentDistrictSlug={districtInfo?.slug}
                  />
                  {districtInfo ? (
                    <CategoryDistrictGuide categoryId={category.id} categorySlug={catSlug} categoryName={category.name} district={districtInfo} />
                  ) : (
                    <>
                      <CategoryIntroSection stats={seoStats} introHtml={introHtml} highlights={highlights} tips={tips} />
                      <CategoryFAQSection items={faqItems} categoryName={category.name} />
                    </>
                  )}
                  <RelatedCategories currentId={category.id} limit={6} />
                </>
              ) : (
                <div className="space-y-4 pt-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">{catLocalizedDesc}</p>
                  <div className="space-y-2.5">
                    {localizedCategoryFaqs.map((faq) => (
                      <div key={faq.question} className="rounded-xl border bg-background p-4">
                        <h3 className="text-sm font-semibold text-foreground">{faq.question}</h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </details>
        </div>

        <RelatedBlogPosts limit={3} />
      </main>

      <Footer />
    </div>
  );
};

export default ServiceCategory;
