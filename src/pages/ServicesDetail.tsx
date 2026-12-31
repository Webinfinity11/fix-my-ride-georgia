import CatalogueLoadError from "@/components/services/CatalogueLoadError";
import { useCatalogueState } from "@/hooks/useCatalogueState";
import { cataloguePath, readBrandQuery } from "@/utils/catalogueNavigation";
import { getCityByName } from "@/utils/locationCatalogue";
import { categoryNavigationSnapshot } from "@/lib/categoryNavigation";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import ServiceCatalogueHeading from "@/components/services/ServiceCatalogueHeading";
import { useEffect, useMemo, useState, Fragment } from "react";
import { Navigate, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import ServiceCard from "@/components/services/ServiceCard";
import ServiceCardSkeleton from "@/components/services/ServiceCardSkeleton";
import ModernServiceFilters from "@/components/services/ModernServiceFilters";
import ServicesGridBanner from "@/components/banners/ServicesGridBanner";
import ServicesPageBanner from "@/components/banners/ServicesPageBanner";
import { useServices, type ServiceFilters, type ServiceSortOption } from "@/hooks/useServices";
import { RefreshCw } from "lucide-react";
import SEOHead from "@/components/seo/SEOHead";
import { CollectionPageSchema, BreadcrumbSchema } from "@/components/seo/StructuredData";
import { createSlug, createCategorySlug } from "@/utils/slugUtils";
import { trackSearch } from "@/utils/tracking";
import { useLanguage } from "@/i18n/useLanguage";

// საქართველოს მთავარი ქალაქები
const georgianCities = [
  "თბილისი",
  "ბათუმი",
  "ქუთაისი",
  "რუსთავი",
  "გორი",
  "ზუგდიდი",
  "ფოთი",
  "ხაშური",
  "სამტრედია",
  "ოზურგეთი",
];

// თბილისის უბნები
const tbilisiDistricts = [
  "ვაკე",
  "საბურთალო",
  "ვერე",
  "გლდანი",
  "ისანი",
  "ნაძალადევი",
  "ძველი თბილისი",
  "აბანოთუბანი",
  "ავლაბარი",
  "ჩუღურეთი",
  "სამგორი",
  "დიღომი",
  "ვაშლიჯვარი",
  "მთაწმინდა",
  "კრწანისი",
  "ავჭალა",
  "ლილო",
  "ორთაჭალა",
  "დიდუბე",
  "ფონიჭალა",
];
// Keep the open filter panel mounted on local changes. Back/Forward must
// re-read the destination entry before saving any state under its key.
const ServicesDetail = () => {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const [visit, setVisit] = useState({ key, revision: 0 });
  if (visit.key !== key) {
    setVisit({ key, revision: visit.revision + (navigation === "POP" ? 1 : 0) });
  }
  return <Catalogue key={visit.revision} />;
};

const Catalogue = () => {
  const { lang, t, lPath } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const legacyCity = getCityByName(searchParams.get('city'));
  const legacyCategory = categoryNavigationSnapshot.find(item => item.id === Number(searchParams.get('category')));
  const rawRedirect = (legacyCity || legacyCategory) && [...searchParams.keys()].every(key => ['city', 'category', 'brands'].includes(key)) && (!searchParams.has('city') || legacyCity) && (!searchParams.has('category') || legacyCategory)
    ? cataloguePath({ citySlug: legacyCity?.slug, categorySlug: legacyCategory ? createCategorySlug(legacyCategory.name) : undefined, brands: readBrandQuery(searchParams) }) : null;
  const redirectToCatalogue = rawRedirect ? lPath(rawRedirect) : null;
  const [sortBy, setSortBy] = useCatalogueState<ServiceSortOption>("rotation", "sortBy");
  const {
    services,
    cities,
    districts,
    loading,
    loadingMore,
    loadMoreServices,
    loadFailed,
    retryServices,
    totalCount,
    hasMore,
    fetchInitialData,
    fetchDistricts,
    fetchServices,
  } = useServices(undefined, { inlineError: true, fallbackCategories: categoryNavigationSnapshot });

  // Only a submitted query belongs to a history entry. A pending response
  // must never navigate, overwrite a newer query or capture the previous list.
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");
  const filters = useMemo<ServiceFilters>(() => {
    const city = searchParams.get("city") || null;
    return {
      searchTerm: (searchParams.get("q") || "").trim(),
      selectedCategory: Number(searchParams.get("category")) || "all",
      selectedCity: city,
      selectedDistrict: city === "თბილისი" ? searchParams.get("district") || null : null,
      selectedBrands: searchParams.get("brands")?.split(",").filter(Boolean) ?? [],
      onSiteOnly: searchParams.get("onSite") === "true",
      minRating: Number(searchParams.get("minRating")) || null,
      sortBy,
    };
  }, [searchParams, sortBy]);
  const { selectedCategory, selectedCity, selectedDistrict, selectedBrands, onSiteOnly, minRating } = filters;

  useEffect(() => {
    if (!redirectToCatalogue) void fetchInitialData();
    // The hook recreates its request functions on render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redirectToCatalogue]);
  useEffect(() => {
    if (!redirectToCatalogue && selectedCity === "თბილისი") void fetchDistricts(selectedCity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity, redirectToCatalogue]);
  useEffect(() => {
    if (!redirectToCatalogue) void fetchServices(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, redirectToCatalogue]);

  const apply = (change: Partial<ServiceFilters>) => {
    const next = { ...filters, ...change };
    const params = new URLSearchParams();
    if (next.searchTerm) params.set("q", next.searchTerm);
    if (next.selectedCategory !== "all") params.set("category", String(next.selectedCategory));
    if (next.selectedCity) params.set("city", next.selectedCity);
    if (next.selectedCity === "თბილისი" && next.selectedDistrict) params.set("district", next.selectedDistrict);
    if (next.selectedBrands.length) params.set("brands", next.selectedBrands.join(","));
    if (next.onSiteOnly) params.set("onSite", "true");
    if (next.minRating) params.set("minRating", String(next.minRating));
    if (params.toString() !== searchParams.toString()) setSearchParams(params);
    else if (loadFailed) retryServices();
  };
  const handleClearSearch = () => {
    setSearchTerm("");
    apply({ searchTerm: "" });
  };
  const handleResetFilters = () => {
    setSearchTerm("");
    if (searchParams.size) setSearchParams({});
    else if (loadFailed) retryServices();
  };
  const handleSearch = () => {
    if (searchTerm.trim()) trackSearch(searchTerm, "services");
    apply({ searchTerm: searchTerm.trim() });
  };
  const hasActiveFilters =
    searchTerm ||
    selectedCategory !== "all" ||
    selectedCity ||
    selectedDistrict ||
    selectedBrands.length > 0 ||
    onSiteOnly ||
    minRating;
  const availableCities = cities.length > 0 ? cities : georgianCities;
  const availableDistricts = selectedCity === "თბილისი" ? (districts.length > 0 ? districts : tbilisiDistricts) : [];
  if (redirectToCatalogue) return <Navigate replace to={redirectToCatalogue} />;
  const canonicalUrl = `https://fixup.ge${lPath("/services")}`;
  const seoTitle =
    lang === "en"
      ? "Auto Repair Shops & Car Mechanics in Georgia — Search 550+ Services | FixUp"
      : lang === "ru"
        ? "Автосервисы и автомеханики в Грузии — поиск из 550+ СТО | FixUp"
        : "ავტოსერვისები — დეტალური ძიება";
  const seoDesc =
    lang === "en"
      ? "Search and filter 550+ verified auto repair shops and mechanics across Tbilisi, Batumi, Kutaisi & Georgia by category, city, car brand, price, and rating."
      : lang === "ru"
        ? "Поиск и фильтрация 550+ проверенных автосервисов и мастеров в Тбилиси, Батуми, Кутаиси и по всей Грузии по категории, городу, марке авто, цене и рейтингу."
        : "დაათვალიერე ავტოსერვისები ფილტრებით: კატეგორია, ქალაქი, ფასი, რეიტინგი. იპოვე საუკეთესო ხელოსანი ერთ ადგილას.";
  const pageHeading =
    lang === "en"
      ? "Auto Repair Shops & Mechanics in Georgia"
      : lang === "ru"
        ? "Автосервисы и автомеханики в Грузии"
        : "ავტოსერვისები საქართველოში";
  return (
    <>
    <SEOHead
      title={seoTitle}
      description={seoDesc}
      keywords={
        lang === "en"
          ? "auto repair georgia, car mechanic tbilisi, car service batumi, mechanic search, fixup"
          : lang === "ru"
            ? "автосервисы грузии, сто тбилиси, автомеханик батуми, ремонт авто грузия"
            : "ავტოსერვისი, სერვისების ძიება, ფილტრი, ხელოსანი, საქართველო"
      }
      url={canonicalUrl}
      canonical={canonicalUrl}
      noindex={selectedBrands.length > 0}
    />
    <CollectionPageSchema
      name={pageHeading}
      description={seoDesc}
      numberOfItems={totalCount}
      itemList={services.slice(0, 20).map((s) => ({
        name: s.name,
        url: `https://fixup.ge/service/${s.id}-${createSlug(s.name)}`,
        image: s.photos?.[0],
        price: s.price_from || undefined,
      }))}
    />
    <BreadcrumbSchema items={[
      { name: t.home, url: `https://fixup.ge${lPath("/")}` },
      { name: t.services, url: canonicalUrl },
    ]} />
    <Layout>
      <div className="py-4 md:py-8">
        <div className={catalogueContainerClassName}>
          <div className="min-w-0">
            {/* Header Section */}
            <Breadcrumb className="mb-3"><BreadcrumbList className="text-xs"><BreadcrumbItem><BreadcrumbLink href={lPath("/")}>{t.home}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{t.services}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
            <ServiceCatalogueHeading title={pageHeading} />

            {/* Filters Section */}
            <div className="mb-3 md:mb-8">
              <ModernServiceFilters
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                selectedCategory={selectedCategory}
                selectedCity={selectedCity}
                setSelectedCity={value => apply({ selectedCity: value })}
                cities={availableCities}
                selectedDistrict={selectedDistrict}
                setSelectedDistrict={value => apply({ selectedDistrict: value })}
                districts={availableDistricts}
                selectedBrands={selectedBrands}
                setSelectedBrands={value => apply({ selectedBrands: value })}
                onSiteOnly={onSiteOnly}
                setOnSiteOnly={value => apply({ onSiteOnly: value })}
                minRating={minRating}
                setMinRating={value => apply({ minRating: value })}
                onSearch={handleSearch}
                onClearSearch={handleClearSearch}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Choose a Craftsman Promotional Box */}
            <a href="tel:+995574047994"
              className="block focus-visible:ring-2 focus-visible:ring-primary bg-card/80 backdrop-blur-sm rounded-xl md:rounded-2xl shadow-md md:shadow-lg p-3 md:p-6 border border-border mb-4 md:mb-8 cursor-pointer hover:shadow-xl transition-all duration-300"
            >
              <div className="flex flex-row items-center justify-between gap-3 md:gap-4">
                <div className="min-w-0">
                  <h3 className="text-base md:text-xl font-bold text-foreground mb-0.5 md:mb-2">
                    {lang === "en" ? "🔧 Need Help Finding a Mechanic?" : lang === "ru" ? "🔧 Помочь подобрать мастера?" : "🔧 მირჩიე ხელოსანი"}
                  </h3>
                  <p className="text-xs md:text-base text-muted-foreground hidden md:block">
                    {lang === "en"
                      ? "Call our English-friendly concierge and we will match you with the right specialist"
                      : lang === "ru"
                        ? "Позвоните нам — мы бесплатно подберём проверенного профильного автомеханика"
                        : "დაგვირეკეთ და ჩვენ შეგირჩევთ შესაფერის ხელოსანს"}
                  </p>
                  <p className="text-sm md:text-lg font-semibold text-primary mt-0.5 md:mt-1">+995 574 04 79 94</p>
                </div>
                <span aria-hidden="true" className="bg-primary text-primary-foreground inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg md:px-6">
                  📞 <span className="hidden md:inline">{t.call}</span>
                </span>
              </div>
            </a>

            {/* Results Section */}
            {loading ? (
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(8)].map((_, i) => (
                  <ServiceCardSkeleton key={i} />
                ))}
              </div>
            ) : loadFailed ? (
              <CatalogueLoadError retry={retryServices} />
            ) : services.length > 0 ? (
              <div>
                {/* Results Header */}
                <div className="flex items-center justify-between mb-3 md:mb-6">
                  <div className="flex items-center gap-3">
                    <p className="text-muted-foreground">
                      {t.foundServices(totalCount)}
                    </p>
                    {hasActiveFilters && (
                      <Badge variant="outline" className="bg-primary/10 text-primary">
                        {lang === "en" ? "Filtered" : lang === "ru" ? "С фильтрами" : "ფილტრებით"}
                      </Badge>
                    )}
                  </div>
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as ServiceSortOption)}>
                    <SelectTrigger className="w-[180px] h-9 text-sm border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rotation">{lang === "en" ? "Recommended" : lang === "ru" ? "Рекомендуемые" : "მონაცვლეობით"}</SelectItem>
                      <SelectItem value="newest">{lang === "en" ? "Newest first" : lang === "ru" ? "Сначала новые" : "ახალი → ძველი"}</SelectItem>
                      <SelectItem value="oldest">{lang === "en" ? "Oldest first" : lang === "ru" ? "Сначала старые" : "ძველი → ახალი"}</SelectItem>
                      <SelectItem value="rating">{lang === "en" ? "Top rated" : lang === "ru" ? "По рейтингу" : "რეიტინგით"}</SelectItem>
                      <SelectItem value="popular">{lang === "en" ? "Most popular" : lang === "ru" ? "По популярности" : "პოპულარობით"}</SelectItem>
                      <SelectItem value="price_low">{lang === "en" ? "Price: Low → High" : lang === "ru" ? "Цена: по возрастанию" : "ფასი: დაბალი → მაღალი"}</SelectItem>
                      <SelectItem value="price_high">{lang === "en" ? "Price: High → Low" : lang === "ru" ? "Цена: по убыванию" : "ფასი: მაღალი → დაბალი"}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Services Grid */}
                <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {services.map((service, index) => (
                    <Fragment key={service.id}>
                      <ServiceCard service={service} priorityImage={index === 0} />
                      {/* Banner after first row (after 4th item for 4-column grid) */}
                      {index === 3 && <ServicesGridBanner />}
                    </Fragment>
                  ))}
                </div>

                {/* Load More Button */}
                {hasMore && (
                  <div className="mt-12 text-center">
                    <Button
                      onClick={loadMoreServices}
                      disabled={loadingMore}
                      variant="outline"
                      size="lg"
                      className="px-8 py-3 rounded-xl border-2 border-primary text-primary hover:bg-primary hover:text-white transition-colors bg-white/80 backdrop-blur-sm"
                    >
                      {loadingMore ? t.loading : `${t.showMore} (${totalCount - services.length})`}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="max-w-md mx-auto">
                  <div className="w-24 h-24 mx-auto mb-6 bg-muted rounded-full flex items-center justify-center">
                    <span className="text-4xl">🔍</span>
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{lang === "en" ? "No services found" : lang === "ru" ? "Услуги не найдены" : "სერვისები ვერ მოიძებნა"}</h3>
                  <p className="text-muted-foreground mb-6">
                    {hasActiveFilters
                      ? lang === "en" ? "Change your search or clear the filters." : lang === "ru" ? "Измените запрос или сбросьте фильтры." : "შეცვალეთ საძიებო კრიტერიუმები ან გაასუფთავეთ ფილტრები"
                      : lang === "en" ? "No services have been added yet." : lang === "ru" ? "Услуг пока нет." : "ჯერ არ არის დამატებული სერვისები"}
                  </p>
                  {hasActiveFilters && (
                    <Button onClick={handleResetFilters} variant="outline">
                      {lang === "en" ? "Clear filters" : lang === "ru" ? "Сбросить фильтры" : "ფილტრების გასუფთავება"}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
    <ServicesPageBanner />
    </>
  );
};
export default ServicesDetail;
