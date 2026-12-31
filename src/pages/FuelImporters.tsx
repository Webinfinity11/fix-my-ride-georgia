import companies from "@/data/fuel-companies.json";
import FuelCompanyLanding from "@/components/fuel/FuelCompanyLanding";
import FuelCompanyLinks from "@/components/fuel/FuelCompanyLinks";
import HorizontalScroll from "@/components/fuel/HorizontalScroll";
import { fuelLandingPages, matchesFuelLanding, initialFuelTier } from "@/lib/fuelLandingPages";
import { fuelOffers, fuelTimestamp } from "@/lib/fuelComparison";
import { ChevronRight, MapPin, RefreshCw, Clock3 } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useFuelImporters } from "@/hooks/useFuelImporters";
import FuelHero from "@/components/fuel/FuelHero";
import FuelCompanyPrices from "@/components/fuel/FuelCompanyPrices";
import FuelPriceExplorer from "@/components/fuel/FuelPriceExplorer";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/seo/StructuredData";
import { RelatedBlogPosts } from "@/components/seo/InternalLinkWidgets";
import NotFound from "./NotFound";
import { toast } from "sonner";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/mobile/PullToRefreshIndicator";
import { useLanguage } from "@/i18n/useLanguage";
import { stripLangPrefix } from "@/i18n/translations";
import { FUEL_TOPIC_TRANSLATIONS, formatFuelProductLabel } from "@/i18n/solutionTranslations";

const FuelImporters = () => {
  const { lang, t, lPath } = useLanguage();
  const { pathname: route, search } = useLocation();
  const rawPathname = route.replace(/\/$/, "");
  const pathname = stripLangPrefix(rawPathname).replace(/\/$/, "") || "/";
  const slug = pathname.startsWith("/fuel-prices/") ? pathname.slice("/fuel-prices/".length) : "";
  const topic = fuelLandingPages.find((page) => page.slug === slug);
  const topicLoc = slug ? FUEL_TOPIC_TRANSLATIONS[slug] : undefined;
  const localizedTopicName = topic
    ? lang === "en"
      ? topicLoc?.en || topic.name
      : lang === "ru"
        ? topicLoc?.ru || topic.name
        : topic.name
    : "";
  const heading = topic
    ? lang === "en"
      ? `${localizedTopicName} in Georgia`
      : lang === "ru"
        ? `${localizedTopicName} в Грузии`
        : `${topic.name} საქართველოში`
    : lang === "en"
      ? "Fuel Prices in Georgia Today"
      : lang === "ru"
        ? "Цены на топливо в Грузии сегодня"
        : "საწვავის ფასები დღეს საქართველოში";
  const { data: importers = [], isLoading, refetch, isRefetching } = useFuelImporters({ english: true });

  const visibleImporters = topic
    ? importers
        .map((company) => ({
          ...company,
          fuelPrices: company.fuelPrices?.filter((fuel) => matchesFuelLanding(fuel, topic)),
        }))
        .filter((company) => company.fuelPrices?.length)
    : importers;
  useEffect(() => {
    if (window.__fixupPrerenderCapture && importers.some((company) => company.fuelPrices?.length)) {
      const dates = importers.map((company) => Date.parse(company.lastUpdated ?? "")).filter(Number.isFinite);
      window.__fixupFuelSnapshotCapture = { data: importers, ts: dates.length ? Math.min(...dates) : 0 };
    }
  }, [importers]);

  const tr = (ka: string, en: string, ru: string) => ({ ka, en, ru })[lang];
  const handleRefresh = async () => {
    const result = await refetch();
    if (result.isError || !result.data?.some((c) => c.fuelPrices?.length)) {
      toast.error(tr("ფასები ვერ განახლდა", "Could not refresh prices", "Не удалось обновить цены"));
      return;
    }
    toast.success(tr("ფასები გადამოწმდა", "Prices checked", "Цены проверены"));
  };

  // Pull to refresh functionality
  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handleRefresh,
    threshold: 80,
  });

  const company = slug.startsWith("company/")
    ? companies.find((item) => `company/${item.slug}` === slug)
    : undefined;
  if (company)
    return (
      <FuelCompanyLanding
        key={company.slug}
        company={company}
        importer={importers.find((item) => item.name.toLowerCase() === company.slug)}
        isLoading={isLoading}
      />
    );
  if (slug && !topic) return <NotFound />;

  const offers = fuelOffers(importers, Boolean(topic?.selfService));
  const grade = new URLSearchParams(search).get("grade");
  const gasGrade = slug === "self-service" && (grade === "cng" || grade === "lpg") ? grade : undefined;
  const dates = importers.map((c) => Date.parse(c.lastUpdated ?? "")).filter(Number.isFinite);
  const fetched = dates.length ? new Date(Math.min(...dates)) : null;
  const canonicalUrl = "https://fixup.ge" + lPath(topic ? "/fuel-prices/" + slug : "/fuel-importers");
  const seoTitle = topic
    ? heading + " | FixUp"
    : tr(
        "საწვავის ფასები დღეს საქართველოში – ბენზინი, დიზელი და გაზი | FixUp",
        "Fuel Prices in Georgia Today – Petrol, Diesel & Gas | FixUp",
        "Цены на топливо в Грузии сегодня – бензин, дизель и газ | FixUp",
      );
  const intro = topic
    ? tr(topic.intro, topicLoc?.introEn ?? heading, topicLoc?.introRu ?? heading)
    : tr(
        "შეადარეთ საწვავის ფასები საქართველოში. ნახეთ რეგულარის, პრემიუმის, სუპერის, დიზელის, LPG და CNG-ის ფასები ქსელების მიხედვით და გამოთვალეთ ხარჯი.",
        "Compare petrol, diesel, LPG and CNG prices in Georgia by network, check self-service rates and calculate your fuel cost.",
        "Сравните цены на бензин, дизель, LPG и CNG в Грузии по сетям АЗС. Проверьте тарифы самообслуживания и рассчитайте стоимость топлива.",
      );
  const seoDescription = topic ? heading + ". " + intro.split(". ")[0].replace(/\.$/, "") + "." : intro;
  const faqs = [
    {
      question: tr(
        "როგორ ვიპოვო ყველაზე იაფი საწვავი?",
        "How can I find the lowest price?",
        "Как найти минимальную цену?",
      ),
      answer: tr(
        "აირჩიეთ ტარიფი და საწვავის ტიპი. სიაში თითოეული ქსელის ყველაზე იაფი პროდუქტია. სხვაობა აჩვენებს, რამდენით მეტს გადაიხდით ერთ ერთეულში ყველაზე დაბალ ფასთან შედარებით.",
        "Select a tariff and a grade. The list shows the lowest-priced product at each network and the difference per unit from the lowest offer.",
        "Выберите тариф и вид топлива. В списке показаны самый дешёвый продукт каждой сети и разница за единицу по сравнению с минимальной ценой.",
      ),
    },
    {
      question: tr("რამდენად ახალია ფასები?", "How recent are the prices?", "Насколько актуальны цены?"),
      answer: tr(
        "მიღების დრო გვიჩვენებს, როდის მივიღეთ მონაცემები. სრული ცხრილი თითოეული პროდუქტის წყაროსა და დროს აჩვენებს. ფილიალში ფასი შეიძლება განსხვავდებოდეს.",
        "The timestamp shows when we received the data. The full table lists sources and times for each product. Individual stations may charge different prices.",
        "Время указывает на получение данных. Источник и время для каждого продукта есть в полной таблице. На конкретной АЗС цена может отличаться.",
      ),
    },
    {
      question: tr(
        "რატომ არ ჩანს ყველა კომპანია თვითმომსახურების რეჟიმში?",
        "Why are some networks missing in self-service mode?",
        "Почему при самообслуживании видны не все сети?",
      ),
      answer: tr(
        "ვაჩვენებთ მხოლოდ ცალკე მითითებულ თვითმომსახურების ტარიფს. ფასდაკლება და სადგურზე ხელმისაწვდომობა გადაამოწმეთ უშუალოდ კომპანიასთან.",
        "Only explicitly reported self-service rates appear. Check station availability and discounts with the network.",
        "Показаны только отдельно указанные тарифы самообслуживания. Уточняйте доступность и скидки у сети АЗС.",
      ),
    },
    {
      question: tr(
        "როგორ გამოვთვალო საწვავის ხარჯი?",
        "How do I calculate the cost?",
        "Как рассчитать стоимость?",
      ),
      answer: tr(
        "კალკულატორში აირჩიეთ კომპანია და პროდუქტი. მაგალითად, თუ ლიტრი 3,50 ₾ ღირს, 40 ლიტრში 140 ₾-ს გადაიხდით. თანხის რეჟიმში მიუთითეთ ბიუჯეტი და ნახავთ, რამდენ საწვავს მიიღებთ.",
        "Select a network and product. For example, at 3.50 GEL per litre, 40 litres cost 140 GEL. Switch to budget mode to calculate the volume instead.",
        "Выберите сеть и продукт. Например, при цене 3,50 ₾ за литр 40 литров стоят 140 ₾. Выберите расчёт по сумме, чтобы узнать объём.",
      ),
    },
  ];
  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath("/")}` },
    { name: t.fuelPrices, url: `https://fixup.ge${lPath("/fuel-importers")}` },
    ...(topic ? [{ name: localizedTopicName, url: canonicalUrl }] : []),
  ];

  return (
    <Layout hideListingButton>
      <SEOHead
        title={seoTitle}
        canonical={canonicalUrl}
        description={seoDescription}
        noindex={Boolean(topic) && importers.length > 0 && visibleImporters.length === 0}
        keywords="საწვავის ფასები დღეს, ბენზინის ფასი დღეს, ბენზინის ფასები, დიზელის ფასი, თხევადი გაზის ფასი, საწვავის ფასები live, საწვავის ფასები საქართველოში, sawvavis fasebi, sacvavis pasebi, benzinis fasi, რომპეტროლის ფასები, გალფის ფასები, ვისოლის ფასები, სოკარის ფასები, პორტალის ფასები, ქონექთის ფასები, SOCAR, WISSOL, GULF, ROMPETROL, LUKOIL, PORTAL, CONNECT"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      {!topic && <FAQSchema faqs={faqs} />}

      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} threshold={80} />

      <div className="mx-auto max-w-[1248px] px-3 py-4 sm:px-6 sm:py-6">
        <nav
          aria-label={tr("ნავიგაცია", "Breadcrumb", "Навигация")}
          className="mb-2 flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
        >
          {breadcrumbs.map((item, i) =>
            i === breadcrumbs.length - 1 ? (
              <span className="truncate" key={item.url} aria-current="page">
                {item.name}
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-1" key={item.url}>
                <Link className="hover:underline" to={new URL(item.url).pathname}>
                  {item.name}
                </Link>
                <ChevronRight aria-hidden className="h-3 w-3" />
              </span>
            ),
          )}
        </nav>
        <header className="mb-3 flex flex-wrap items-center justify-between gap-x-1 md:mb-4">
          <h1 className="w-full text-lg font-bold leading-snug min-[380px]:text-xl sm:text-2xl md:text-3xl">
            {heading}
          </h1>
          <div className="flex items-center gap-1 text-xs text-muted-foreground sm:gap-2 sm:text-sm">
            <Clock3 aria-hidden className="hidden h-4 w-4 sm:block" />
            <span className="hidden sm:inline">
              {importers.length} {tr("კომპანია", "networks", "сетей АЗС")} ·{" "}
            </span>
            {fetched && (
              <time dateTime={fetched.toISOString()}>
                {tr("მიღებულია", "Fetched", "Получено")} {fuelTimestamp(fetched)}
              </time>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefetching || isLoading}
              className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg text-primary hover:bg-muted disabled:opacity-60 sm:px-2"
            >
              <RefreshCw aria-hidden className={isRefetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              <span className="sr-only sm:not-sr-only">{tr("განახლება", "Refresh", "Обновить")}</span>
            </button>
          </div>
          <Link
            to={lPath("/map/stations")}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-xs font-semibold text-primary hover:underline sm:text-sm"
          >
            <MapPin aria-hidden className="h-4 w-4" />
            <span className="hidden sm:inline">{tr("სადგურები რუკაზე", "Station map", "Карта АЗС")}</span>
            <span className="sm:hidden">{tr("რუკა", "Map", "Карта")}</span>
          </Link>
        </header>
        <FuelPriceExplorer
          key={pathname + (gasGrade ?? "")}
          offers={offers}
          isLoading={isLoading}
          landingSlug={slug}
          initialTier={gasGrade ?? initialFuelTier(topic)}
          selfService={topic?.selfService}
        />
        <p className="my-4 text-xs leading-relaxed text-muted-foreground">
          {tr(
            "ფასები მოცემულია ლარში ერთ ლიტრზე, ბუნებრივი აირისთვის (CNG) — ერთ მ³-ზე. საბოლოო ფასი გადაამოწმეთ სადგურზე.",
            "Rates are in GEL per litre or per m³ for CNG. Confirm the final price at the station.",
            "Цены в лари за литр, для CNG — за м³. Уточняйте итоговую цену на АЗС.",
          )}
        </p>
        <FuelCompanyPrices
          key={pathname + "-companies"}
          importers={visibleImporters}
          initialSelfService={topic?.selfService}
        />
        <details className="group mt-5 rounded-xl border bg-card">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold flex justify-between gap-3">
            <span>
              {lang === "en"
                ? `${localizedTopicName || "Fuel Prices Today"} — Full Price Table (GEL)`
                : lang === "ru"
                  ? `${localizedTopicName || "Цены на топливо сегодня"} — полная таблица (₾)`
                  : `${topic?.name ?? "საწვავის ფასები დღეს"} — სრული საფასო ცხრილი (₾)`}
            </span>
            <span className="text-primary group-open:hidden">+</span>
            <span className="text-primary hidden group-open:inline">−</span>
          </summary>
          <section className="p-4 border-t" aria-label="Fuel price table">
            <h2 className="text-xl font-bold mb-3">
              {lang === "en"
                ? `${localizedTopicName || "Fuel Prices"} — By Network`
                : lang === "ru"
                  ? `${localizedTopicName || "Цены на топливо"} — по сетям АЗС`
                  : `${topic?.name ?? "საწვავის ფასები"} — ბრენდების მიხედვით`}
            </h2>
            <p className="text-sm text-muted-foreground mb-3">
              {lang === "en"
                ? "Standard pump prices and self-service prices (where provided) in Georgian Lari (GEL) per litre or per m³ for CNG."
                : lang === "ru"
                  ? "Указаны стандартные цены и тарифы на колонках самообслуживания (где доступно) в грузинских лари (₾) за литр или м³ для CNG."
                  : "მოცემულია სტანდარტული და, სადაც წყაროში არის მითითებული, თვითმომსახურების ფასები. მიღების დრო ასახავს მონაცემის ჩამოტვირთვას და არა კომპანიის მიერ ფასის შეცვლის დროს. სადგურის პირობები გადაამოწმეთ."}
            </p>
            <HorizontalScroll aria-label="Fuel table scroll">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr>
                    <th className="p-2">{lang === "en" ? "Company" : lang === "ru" ? "Сеть АЗС" : "კომპანია"}</th>
                    <th className="p-2">{lang === "en" ? "Product" : lang === "ru" ? "Топливо" : "პროდუქტი"}</th>
                    <th className="p-2">
                      {lang === "en" ? "Price (GEL)" : lang === "ru" ? "Цена, ₾" : "ფასი, ₾"}
                    </th>
                    <th className="p-2">
                      {lang === "en"
                        ? "Self-Service (GEL)"
                        : lang === "ru"
                          ? "Самообслуживание, ₾"
                          : "თვითმომსახურება, ₾"}
                    </th>
                    <th className="p-2">
                      {lang === "en" ? "Fetched At" : lang === "ru" ? "Обновлено" : "მიღების დრო"}
                    </th>
                    <th className="p-2">{lang === "en" ? "Source" : lang === "ru" ? "Источник" : "წყარო"}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleImporters.flatMap((company) =>
                    (company.fuelPrices ?? [])
                      .filter((fuel) => Number.isFinite(fuel.price) && fuel.price > 0)
                      .map((fuel, index) => (
                        <tr key={`${company.name}-${index}`} className="border-t">
                          <td className="p-2">{company.name}</td>
                          <td className="p-2">
                            {formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)}
                          </td>
                          <td className="p-2 tabular-nums">{fuel.price.toFixed(2)}</td>
                          <td className="p-2 tabular-nums">
                            {typeof fuel.selfServicePrice === "number" &&
                            Number.isFinite(fuel.selfServicePrice) &&
                            fuel.selfServicePrice > 0
                              ? fuel.selfServicePrice.toFixed(2)
                              : "—"}
                          </td>
                          <td className="p-2">
                            {company.lastUpdated && Number.isFinite(Date.parse(company.lastUpdated)) ? (
                              <time dateTime={company.lastUpdated}>{fuelTimestamp(company.lastUpdated)}</time>
                            ) : lang === "en" ? (
                              "Not specified"
                            ) : lang === "ru" ? (
                              "Не указано"
                            ) : (
                              "დრო არ არის მითითებული"
                            )}
                          </td>
                          <td className="p-2">
                            {company.sourceUrl?.startsWith("https://priceshub.ge/") ? (
                              <a
                                className="text-primary underline"
                                href={company.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                PricesHub.ge
                              </a>
                            ) : lang === "en" ? (
                              "Official feed"
                            ) : lang === "ru" ? (
                              "Прямой источник"
                            ) : (
                              "პირდაპირი წყარო"
                            )}
                          </td>
                        </tr>
                      )),
                  )}
                </tbody>
              </table>
            </HorizontalScroll>
            {!isLoading && !visibleImporters.some((company) => company.fuelPrices?.length) && (
              <p>
                {lang === "en"
                  ? "Prices temporarily unavailable."
                  : lang === "ru"
                    ? "Цены временно недоступны."
                    : "ფასები დროებით მიუწვდომელია. სცადეთ განახლება."}
              </p>
            )}
          </section>
        </details>

        <section className="mt-6 rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="text-lg font-bold">
            {topic
              ? localizedTopicName + tr(" — როგორ შევადაროთ", " — comparison guide", " — как сравнить")
              : tr("საწვავის ფასების შედარება", "Compare fuel prices", "Сравнение цен на топливо")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{intro}</p>
          <nav
            aria-label={
              lang === "en"
                ? "Fuel price pages"
                : lang === "ru"
                  ? "Страницы цен на топливо"
                  : "საწვავის ფასების გვერდები"
            }
            className="mt-4 flex flex-wrap gap-2"
          >
            <Link
              className="rounded-lg border px-3 py-2 text-xs text-primary hover:bg-muted"
              to={lPath("/fuel-importers")}
            >
              {lang === "en" ? "All Fuel Types" : lang === "ru" ? "Все виды топлива" : "ყველა საწვავი"}
            </Link>
            {fuelLandingPages
              .filter((page) => page.selfService === Boolean(topic?.selfService) || page.slug === "self-service")
              .map((page) => {
                const pLoc = FUEL_TOPIC_TRANSLATIONS[page.slug];
                const pName =
                  lang === "en" ? pLoc?.en || page.name : lang === "ru" ? pLoc?.ru || page.name : page.name;
                return (
                  <Link
                    key={page.slug}
                    className="rounded-lg border px-3 py-2 text-xs text-primary hover:bg-muted"
                    aria-current={page === topic ? "page" : undefined}
                    to={lPath(`/fuel-prices/${page.slug}`)}
                  >
                    {pName}
                  </Link>
                );
              })}
          </nav>
          <FuelCompanyLinks />
        </section>
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-bold">
            {tr("ხშირად დასმული კითხვები", "Frequently asked questions", "Частые вопросы")}
          </h2>
          <div className="divide-y rounded-2xl border bg-card">
            {faqs.map(({ question, answer }) => (
              <details key={question} className="group px-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-4 text-sm font-semibold">
                  {question}
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-primary group-open:rotate-90" />
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
        {(!topic || slug === "lpg" || slug === "cng") && (
          <section className="my-6">
            <h2 className="mb-3 text-base font-bold">{tr("მძღოლებისთვის", "For drivers", "Водителям")}</h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {lang === "ka" && (
                <>
                  <Link className="rounded-lg border bg-card px-3 py-2" to="/fuel-brands">
                    ბრენდების რეიტინგი
                  </Link>
                  <Link className="rounded-lg border bg-card px-3 py-2" to="/category/dzravis-sheketeba">
                    ძრავის შეკეთება
                  </Link>
                  <Link className="rounded-lg border bg-card px-3 py-2" to="/category/diagnostika">
                    დიაგნოსტიკა
                  </Link>
                </>
              )}
              <Link
                to={lPath("/servisi/gazis-aparaturis-montazhi-regulireba")}
                className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-primary hover:border-primary"
              >
                {lang === "en"
                  ? "LPG/CNG Autogas Mechanic & Calibration →"
                  : lang === "ru"
                    ? "Мастер ГБО (установка и регулировка) →"
                    : "გაზის ხელოსანი და რეგულირება (LPG/CNG) →"}
              </Link>
              <Link
                to={lPath("/evakuatori/tbilisi")}
                className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary"
              >
                {lang === "en"
                  ? "24/7 Tow Truck Tbilisi"
                  : lang === "ru"
                    ? "Эвакуатор 24/7 Тбилиси"
                    : "ევაკუატორი თბილისში 24/7"}
              </Link>
              <Link
                to={lPath("/evakuatori/batumi")}
                className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary"
              >
                {lang === "en"
                  ? "24/7 Tow Truck Batumi"
                  : lang === "ru"
                    ? "Эвакуатор 24/7 Батуми"
                    : "ევაკუატორი ბათუმში 24/7"}
              </Link>
              <Link
                to={lPath("/servisi/modzravi-vulkanizacia")}
                className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary"
              >
                {lang === "en"
                  ? "24/7 Mobile Tire Repair"
                  : lang === "ru"
                    ? "Выездной шиномонтаж 24/7"
                    : "ვულკანიზაცია გამოძახებით 24/7"}
              </Link>
              <Link
                to={lPath("/servisi/vulkanizacia-24-saati")}
                className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary"
              >
                {lang === "en"
                  ? "24-Hour Tire Shops"
                  : lang === "ru"
                    ? "Шиномонтаж 24 часа"
                    : "24 საათიანი ვულკანიზაცია"}
              </Link>
            </div>
          </section>
        )}
        {lang === "ka" && !topic && <RelatedBlogPosts />}
      </div>
      <FuelHero />
    </Layout>
  );
};

export default FuelImporters;
