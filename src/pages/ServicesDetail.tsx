import { useCatalogueState, useCatalogueResume } from "@/hooks/useCatalogueState";
import { cataloguePath, readBrandQuery } from "@/utils/catalogueNavigation";
import { getCityByName } from "@/utils/locationCatalogue";
import { categoryNavigationSnapshot } from "@/lib/categoryNavigation";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import ServiceCatalogueHeading from "@/components/services/ServiceCatalogueHeading";
import { useEffect, useRef, Fragment } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import ServiceCard from "@/components/services/ServiceCard";
import ServiceCardSkeleton from "@/components/services/ServiceCardSkeleton";
import ModernServiceFilters from "@/components/services/ModernServiceFilters";
import ServicesGridBanner from "@/components/banners/ServicesGridBanner";
import ServicesPageBanner from "@/components/banners/ServicesPageBanner";
import { useServices } from "@/hooks/useServices";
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
type SortOption = "rotation" | "newest" | "oldest" | "price_low" | "price_high" | "rating" | "popular";
const ServicesDetail = () => {
  const { lang, t, lPath } = useLanguage();
  const resumeCatalogue = useCatalogueResume();
  const [searchParams, setSearchParams] = useSearchParams();
  const legacyCity = getCityByName(searchParams.get('city'));
  const legacyCategory = categoryNavigationSnapshot.find(item => item.id === Number(searchParams.get('category')));
  const rawRedirect = (legacyCity || legacyCategory) && [...searchParams.keys()].every(key => ['city', 'category', 'brands'].includes(key)) && (!searchParams.has('city') || legacyCity) && (!searchParams.has('category') || legacyCategory)
    ? cataloguePath({ citySlug: legacyCity?.slug, categorySlug: legacyCategory ? createCategorySlug(legacyCategory.name) : undefined, brands: readBrandQuery(searchParams) }) : null;
  const redirectToCatalogue = rawRedirect ? lPath(rawRedirect) : null;
  const [page, setPage] = useCatalogueState(0, "page");
  const searchRequest = useRef(0);
  const [sortBy, setSortBy] = useCatalogueState<SortOption>("rotation", "sortBy");
  const {
    services,
    cities,
    districts,
    loading,
    loadingMore,
    totalCount,
    hasMore,
    fetchInitialData,
    fetchDistricts,
    fetchServices,
  } = useServices();

  // Filter states - initialized from URL params
  const [searchTerm, setSearchTerm] = useCatalogueState(searchParams.get("q") || "", "searchTerm");
  const [selectedCategory, setSelectedCategory] = useCatalogueState<number | "all">(
    searchParams.get("category") ? parseInt(searchParams.get("category")!) : "all", "selectedCategory",
  );
  const [selectedCity, setSelectedCity] = useCatalogueState<string | null>(searchParams.get("city") || null, "selectedCity");
  const [selectedDistrict, setSelectedDistrict] = useCatalogueState<string | null>(searchParams.get("district") || null, "selectedDistrict");
  const [selectedBrands, setSelectedBrands] = useCatalogueState<string[]>(
    searchParams.get("brands") ? searchParams.get("brands")!.split(",") : [], "selectedBrands",
  );
  const [onSiteOnly, setOnSiteOnly] = useCatalogueState(searchParams.get("onSite") === "true", "onSiteOnly");
  const [minRating, setMinRating] = useCatalogueState<number | null>(
    searchParams.get("minRating") ? parseInt(searchParams.get("minRating")!) : null, "minRating",
  );
  console.log("🏁 ServicesDetail component mounted");
  console.log("🔧 Initial filter states:", {
    searchTerm,
    selectedCategory,
    selectedCity,
    selectedDistrict,
    selectedBrands,
    onSiteOnly,
    minRating,
  });

  // Initialize data on component mount
  useEffect(() => {
    // A late search URL update must not cancel a legacy location redirect.
    if (redirectToCatalogue) return;
    console.log("🚀 Initializing component data...");
    const initializeData = async () => {
      await fetchInitialData();
    };
    initializeData();
    const requestCounter = searchRequest;
    return () => { ++requestCounter.current; };
    // Fetch functions are recreated on render; initialize only for route changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redirectToCatalogue]);

  // Handle districts when city changes.
  // fetchDistricts is intentionally NOT a dependency — it's re-created every
  // render, and depending on it caused an infinite loop (fetch → setDistricts →
  // re-render → fetch …) whenever თბილისი was selected. Depend only on selectedCity.
  useEffect(() => {
    if (selectedCity === "თბილისი") {
      fetchDistricts(selectedCity);
    } else {
      setSelectedDistrict(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity]);

  // Auto-search when a filter changes (NOT searchTerm — text search is manual,
  // triggered only by the search button / Enter via handleSearch).
  useEffect(() => {
    if (redirectToCatalogue) return;
    if (resumeCatalogue.current) { resumeCatalogue.current = false; return; }
    console.log("🔄 Filters changed, triggering search...");
    console.log("📊 Current filter values:", {
      searchTerm,
      selectedCategory,
      selectedCity,
      selectedDistrict,
      selectedBrands,
      onSiteOnly,
      minRating,
    });
    // URL/filter state is sufficient to fetch services; filter metadata loads independently.
    performSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedCity, selectedDistrict, selectedBrands, onSiteOnly, minRating, sortBy, redirectToCatalogue]);
  const performSearch = async () => {
    const request = ++searchRequest.current;
    const filters = {
      searchTerm: searchTerm.trim(),
      selectedCategory,
      selectedCity,
      selectedDistrict,
      selectedBrands,
      onSiteOnly,
      minRating,
      sortBy,
    };
    setPage(0);
    await fetchServices(filters, 0);
    // Only the latest search may update the URL after the network response.
    if (request === searchRequest.current) updateURL();
  };
  const updateURL = (term: string = searchTerm) => {
    console.log("🔗 Updating URL with current filters");
    const params = new URLSearchParams();
    if (term.trim()) params.set("q", term.trim());
    if (selectedCategory !== "all") params.set("category", selectedCategory.toString());
    if (selectedCity) params.set("city", selectedCity);
    if (selectedDistrict) params.set("district", selectedDistrict);
    if (selectedBrands.length > 0) params.set("brands", selectedBrands.join(","));
    if (onSiteOnly) params.set("onSite", "true");
    if (minRating) params.set("minRating", minRating.toString());
    console.log("🔗 New URL params:", params.toString());
    setSearchParams(params);
  };
  // Clear only the text search and re-show results (other filters kept).
  const handleClearSearch = async () => {
    console.log("❌ Clearing search term");
    const request = ++searchRequest.current;
    setSearchTerm("");
    setPage(0);
    await fetchServices({
      searchTerm: "",
      selectedCategory,
      selectedCity,
      selectedDistrict,
      selectedBrands,
      onSiteOnly,
      minRating,
      sortBy,
    }, 0);
    if (request === searchRequest.current) updateURL("");
  };
  const handleResetFilters = async () => {
    console.log("🧹 Resetting all filters");
    ++searchRequest.current;
    setSearchTerm("");
    setSelectedCategory("all");
    setSelectedCity(null);
    setSelectedDistrict(null);
    setSelectedBrands([]);
    setOnSiteOnly(false);
    setMinRating(null);
    setSearchParams({});
    setPage(0);
    // Explicitly refetch with empty filters — state updates are async, and the
    // auto-search effect no longer watches searchTerm, so a text-only reset
    // wouldn't otherwise re-trigger a search.
    await fetchServices({
      searchTerm: "",
      selectedCategory: "all",
      selectedCity: null,
      selectedDistrict: null,
      selectedBrands: [],
      onSiteOnly: false,
      minRating: null,
      sortBy,
    }, 0);
  };
  const handleSearch = async () => {
    console.log("🚀 Manual search button clicked");
    if (searchTerm.trim()) trackSearch(searchTerm, "services");
    await performSearch();
  };
  // Fetch the next page and append (results come back already ordered from the
  // server: active VIP first, then the chosen sort).
  const loadMoreServices = () => {
    const next = page + 1;
    setPage(next);
    fetchServices(
      {
        searchTerm: searchTerm.trim(),
        selectedCategory,
        selectedCity,
        selectedDistrict,
        selectedBrands,
        onSiteOnly,
        minRating,
        sortBy,
      },
      next,
    );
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
                setSelectedCity={setSelectedCity}
                cities={availableCities}
                selectedDistrict={selectedDistrict}
                setSelectedDistrict={setSelectedDistrict}
                districts={availableDistricts}
                selectedBrands={selectedBrands}
                setSelectedBrands={setSelectedBrands}
                onSiteOnly={onSiteOnly}
                setOnSiteOnly={setOnSiteOnly}
                minRating={minRating}
                setMinRating={setMinRating}
                onSearch={handleSearch}
                onClearSearch={handleClearSearch}
                onResetFilters={handleResetFilters}
              />
            </div>

            {/* Choose a Craftsman Promotional Box */}
            <div
              className="bg-card/80 backdrop-blur-sm rounded-xl md:rounded-2xl shadow-md md:shadow-lg p-3 md:p-6 border border-border mb-4 md:mb-8 cursor-pointer hover:shadow-xl transition-all duration-300"
              onClick={() => (window.location.href = "tel:+995574047994")}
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
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    window.location.href = "tel:+995574047994";
                  }}
                  className="bg-primary text-primary-foreground px-4 py-2 md:px-6 md:py-3 rounded-lg text-sm md:text-base font-semibold hover:bg-primary/90 transition-colors duration-200 flex items-center gap-2 shrink-0"
                >
                  📞 <span className="hidden md:inline">{t.call}</span>
                </button>
              </div>
            </div>

            {/* Results Section */}
            {loading ? (
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(8)].map((_, i) => (
                  <ServiceCardSkeleton key={i} />
                ))}
              </div>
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
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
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
                  <h3 className="text-xl font-semibold text-foreground mb-2">სერვისები ვერ მოიძებნა</h3>
                  <p className="text-muted-foreground mb-6">
                    {hasActiveFilters
                      ? "შეცვალეთ საძიებო კრიტერიუმები ან გაასუფთავეთ ფილტრები"
                      : "ჯერ არ არის დამატებული სერვისები"}
                  </p>
                  {hasActiveFilters && (
                    <Button onClick={handleResetFilters} variant="outline">
                      ფილტრების გასუფთავება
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
