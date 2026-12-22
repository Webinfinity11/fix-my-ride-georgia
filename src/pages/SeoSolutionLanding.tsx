import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, PhoneCall, Truck, Wrench } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, CollectionPageSchema, FAQSchema } from "@/components/seo/StructuredData";
import ServiceCard from "@/components/services/ServiceCard";
import FixupConciergeCard from "@/components/services/FixupConciergeCard";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { SEO_SOLUTIONS, getSeoSolutionBySlug } from "@/data/seo-solutions";
import { getPublicServiceCategories } from "@/lib/serviceMetadata";
import { useServices } from "@/hooks/useServices";
import { createCategorySlug, createServiceSlug } from "@/utils/slugUtils";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocalizedSolution } from "@/i18n/solutionTranslations";
import NotFound from "@/pages/NotFound";

function SolutionsIndexHub() {
  const { lang, t, lPath } = useLanguage();
  const emergency = SEO_SOLUTIONS.filter((s) => s.group === "emergency");
  const specialized = SEO_SOLUTIONS.filter((s) => s.group === "specialized");
  const canonical = `https://fixup.ge${lPath("/servisi")}`;

  const hubTitle =
    lang === "en"
      ? "24/7 Emergency Roadside Help, Mobile Mechanics & Specialized Auto Services | FixUp"
      : lang === "ru"
        ? "Срочная автопомощь 24/7, мастер с выездом и профильные автосервисы Грузии | FixUp"
        : "24/7 სასწრაფო ავტოდახმარება, ხელოსანი გამოძახებით და მოთხოვნადი სერვისები | FixUp";

  const hubDesc =
    lang === "en"
      ? "24/7 tow truck, mobile tire repair, mobile auto electrician, battery jump start, 3D wheel alignment, CO inspection prep, CVT/gearbox & hybrid service on FixUp. Hotline: +995 574 04 79 94."
      : lang === "ru"
        ? "Эвакуатор 24/7, выездной шиномонтаж, автоэлектрик с выездом, прикурить авто, 3D развал-схождение, настройка CO для техосмотра, ремонт вариаторов и гибридов. Тел.: +995 574 04 79 94."
        : "ევაკუატორი 24/7, მოძრავი ვულკანიზაცია, ავტოელექტრიკი გამოძახებით, მანქანის დაქოქვა, რაზვალის გასწორება, CO-ს შემოწმება, კარობკა და დიაგნოსტიკა FixUp-ზე. ტელ: +995 574 04 79 94.";

  const hubCrumb =
    lang === "en"
      ? "24/7 & Specialized Services"
      : lang === "ru"
        ? "24/7 и популярные автосервисы"
        : "24/7 და პოპულარული სერვისები";

  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath("/")}` },
    { name: hubCrumb, url: canonical },
  ];

  return (
    <Layout>
      <SEOHead title={hubTitle} description={hubDesc} canonical={canonical} url={canonical} />
      <BreadcrumbSchema items={breadcrumbs} />

      <div className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to={lPath("/")} className="hover:text-primary">
            {t.home}
          </Link>
          <span>›</span>
          <span className="font-medium text-foreground">{hubCrumb}</span>
        </nav>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold md:text-4xl">
            {lang === "en"
              ? "24/7 Roadside Assistance & Most Requested Auto Repair Services"
              : lang === "ru"
                ? "Срочная автопомощь 24/7 и самые востребованные автосервисы в Грузии"
                : "24/7 სასწრაფო ავტოდახმარება და ყველაზე მოთხოვნადი სერვისები"}
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            {lang === "en" ? (
              <>
                Choose the automotive service you need or call FixUp&apos;s concierge hotline{" "}
                <a href="tel:+995574047994" className="font-bold text-primary hover:underline">
                  +995 574 04 79 94
                </a>{" "}
                and our team will match you with a verified specialist.
              </>
            ) : lang === "ru" ? (
              <>
                Выберите нужную услугу из каталога или позвоните на горячую линию FixUp{" "}
                <a href="tel:+995574047994" className="font-bold text-primary hover:underline">
                  +995 574 04 79 94
                </a>{" "}
                — наша команда бесплатно подберёт проверенного мастера.
              </>
            ) : (
              <>
                აირჩიეთ თქვენთვის საჭირო მომსახურება ან დაგვირეკეთ FixUp-ის ცხელ ხაზზე{" "}
                <a href="tel:+995574047994" className="font-bold text-primary hover:underline">
                  +995 574 04 79 94
                </a>{" "}
                და ჩვენი გუნდი თავად შეგირჩევთ შესაბამის ხელოსანს.
              </>
            )}
          </p>
        </div>

        <FixupConciergeCard
          topic={
            lang === "en"
              ? "Mechanic or Tow Truck Matching"
              : lang === "ru"
                ? "Подбор автомеханика или эвакуатора"
                : "ავტოხელოსნის ან ევაკუატორის შერჩევა"
          }
          variant="assist"
        />

        {/* Group 1: Emergency & On-site */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            {lang === "en"
              ? "24/7 Emergency Roadside Help & Mobile Technicians"
              : lang === "ru"
                ? "Срочная помощь 24/7 и мастера с выездом на место"
                : "24/7 სასწრაფო დახმარება და ხელოსანი გამოძახებით"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              to={lPath("/evakuatori")}
              className="rounded-2xl border-2 border-primary/30 bg-primary/[0.04] p-5 transition hover:border-primary hover:shadow-sm"
            >
              <span className="inline-block rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                {lang === "en"
                  ? "24/7 Tow Truck • From 50 GEL"
                  : lang === "ru"
                    ? "Эвакуатор 24/7 • от 50 ₾"
                    : "24/7 ევაკუატორი • 50 ₾-დან"}
              </span>
              <h3 className="mt-2 text-base font-bold text-foreground">
                {lang === "en"
                  ? "24/7 Tow Truck in Tbilisi & Across Georgia"
                  : lang === "ru"
                    ? "Эвакуатор 24/7 в Тбилиси и по всей Грузии"
                    : "ევაკუატორი 24/7 თბილისში და მთელ საქართველოში"}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {lang === "en"
                  ? "Standard flatbed, low-clearance, and crane ('spider') tow truck dispatch in 20–35 minutes + workshop matching."
                  : lang === "ru"
                    ? "Подача стандартного эвакуатора, низкорамной платформы или манипулятора «паук» за 20–35 минут + подбор СТО."
                    : "სტანდარტული, დაბალპლატფორმიანი და ობობა ევაკუატორის გამოძახება 20–35 წუთში + სახელოსნოს შერჩევა."}
              </p>
            </Link>

            {emergency.map((item) => {
              const loc = getLocalizedSolution(item, lang);
              return (
                <Link
                  key={item.slug}
                  to={lPath(`/servisi/${item.slug}`)}
                  className="rounded-2xl border bg-card p-5 transition hover:border-primary hover:shadow-sm"
                >
                  <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {loc.badge} • {loc.priceHint}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-foreground">{loc.shortTitle}</h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{loc.intro}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Group 2: Specialized Services */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" />
            {lang === "en"
              ? "Popular Specialized Auto Repair & Parts Hubs"
              : lang === "ru"
                ? "Популярные специализированные автосервисы и разборки"
                : "პოპულარული სპეციალიზებული ავტოსერვისები"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specialized.map((item) => {
              const loc = getLocalizedSolution(item, lang);
              return (
                <Link
                  key={item.slug}
                  to={lPath(`/servisi/${item.slug}`)}
                  className="rounded-2xl border bg-card p-5 transition hover:border-primary hover:shadow-sm"
                >
                  <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                    {loc.badge} • {loc.priceHint}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-foreground">{loc.shortTitle}</h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{loc.intro}</p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </Layout>
  );
}

export default function SeoSolutionLanding() {
  const { topicSlug } = useParams<{ topicSlug?: string }>();
  const topic = topicSlug ? getSeoSolutionBySlug(topicSlug) : null;
  const { lang, t, lPath, translateCategory } = useLanguage();
  const { data: categories } = useQuery({
    queryKey: ["solution-categories"],
    queryFn: getPublicServiceCategories,
    enabled: Boolean(topic),
  });
  const { services, loading, fetchServices } = useServices();

  const matchedCategory = useMemo(
    () => categories?.find((c) => createCategorySlug(c.name) === topic?.categorySlug),
    [categories, topic?.categorySlug],
  );

  useEffect(() => {
    if (!topic) return;
    if (categories && matchedCategory) {
      void fetchServices(
        {
          searchTerm: "",
          selectedCategory: matchedCategory.id,
          selectedCity: null,
          selectedDistrict: null,
          selectedBrands: [],
          onSiteOnly: false,
          minRating: null,
        },
        0,
        { all: true },
      );
    } else if (categories && !matchedCategory && topic.onSitePreferred) {
      void fetchServices(
        {
          searchTerm: "",
          selectedCategory: "all",
          selectedCity: null,
          selectedDistrict: null,
          selectedBrands: [],
          onSiteOnly: true,
          minRating: null,
        },
        0,
        { all: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic?.slug, Boolean(categories), matchedCategory?.id]);

  const rankedServices = useMemo(() => {
    if (!topic) return [];
    const terms = topic.searchTerms.map((term) => term.toLowerCase());
    return [...services]
      .sort((a, b) => {
        const aText = `${a.name} ${a.description || ""}`.toLowerCase();
        const bText = `${b.name} ${b.description || ""}`.toLowerCase();
        const aHit = terms.some((term) => aText.includes(term)) ? 2 : 0;
        const bHit = terms.some((term) => bText.includes(term)) ? 2 : 0;
        const aOnSite = topic.onSitePreferred && a.on_site_service ? 3 : 0;
        const bOnSite = topic.onSitePreferred && b.on_site_service ? 3 : 0;
        return bOnSite + bHit - (aOnSite + aHit);
      })
      .slice(0, 16);
  }, [services, topic]);

  if (!topicSlug) return <SolutionsIndexHub />;
  if (!topic) return <NotFound />;

  const loc = getLocalizedSolution(topic, lang);
  const canonical = `https://fixup.ge${lPath(`/servisi/${topic.slug}`)}`;
  const hubCrumb =
    lang === "en" ? "24/7 & Services" : lang === "ru" ? "24/7 и сервисы" : "24/7 და სერვისები";
  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath("/")}` },
    { name: hubCrumb, url: `https://fixup.ge${lPath("/servisi")}` },
    { name: loc.shortTitle, url: canonical },
  ];

  const siblings = SEO_SOLUTIONS.filter((s) => s.slug !== topic.slug).slice(0, 9);

  return (
    <Layout>
      <SEOHead
        title={loc.metaTitle}
        description={loc.metaDescription}
        canonical={canonical}
        url={canonical}
        keywords={loc.keywords}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={loc.faqs} />
      {rankedServices.length > 0 && (
        <CollectionPageSchema
          name={loc.title}
          description={loc.metaDescription}
          numberOfItems={rankedServices.length}
          itemList={rankedServices.slice(0, 16).map((s) => ({
            name: s.name,
            url: `https://fixup.ge/service/${createServiceSlug(s.id, s.name)}`,
            image: s.photos?.[0],
            price: s.price_from || undefined,
          }))}
        />
      )}

      <div className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        {/* Compact Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to={lPath("/")} className="hover:text-primary">
            {t.home}
          </Link>
          <span>›</span>
          <Link to={lPath("/servisi")} className="hover:text-primary">
            {hubCrumb}
          </Link>
          <span>›</span>
          <span className="font-medium text-foreground">{loc.shortTitle}</span>
        </nav>

        {/* Hero Heading */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{loc.badge}</span>
            <span className="rounded-full border bg-card px-3 py-1 text-xs font-semibold text-foreground">
              {lang === "en"
                ? `Est. price: ${loc.priceHint}`
                : lang === "ru"
                  ? `Ориентир: ${loc.priceHint}`
                  : `სავარაუდო ფასი: ${loc.priceHint}`}
            </span>
            <a
              href="tel:+995574047994"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <PhoneCall className="h-3 w-3" />
              {lang === "en"
                ? "Hotline: +995 574 04 79 94"
                : lang === "ru"
                  ? "Горячая линия: +995 574 04 79 94"
                  : "ცხელი ხაზი: +995 574 04 79 94"}
            </a>
          </div>
          <h1 className="text-2xl font-extrabold leading-tight md:text-4xl">{loc.title}</h1>
          <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground md:text-base">{loc.intro}</p>
        </header>

        {/* Concierge card always visible right upfront when emergency or <=3 listings */}
        {(topic.group === "emergency" || (!loading && rankedServices.length <= 3)) && (
          <FixupConciergeCard
            topic={loc.shortTitle}
            variant={rankedServices.length === 0 ? "empty" : "assist"}
          />
        )}

        {/* Matching Live Services */}
        {(loading || rankedServices.length > 0) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">
                {lang === "en"
                  ? `${loc.shortTitle} — Mechanics & Workshops (${loading ? "..." : rankedServices.length})`
                  : lang === "ru"
                    ? `${loc.shortTitle} — мастера и автосервисы (${loading ? "..." : rankedServices.length})`
                    : `${loc.shortTitle} — ხელოსნები და სერვისცენტრები (${loading ? "..." : rankedServices.length})`}
              </h2>
              {matchedCategory && (
                <Link
                  to={lPath(`/category/${topic.categorySlug}`)}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  {lang === "en"
                    ? `All listings in "${translateCategory(matchedCategory.name)}" →`
                    : lang === "ru"
                      ? `Все объявления в категории «${translateCategory(matchedCategory.name)}» →`
                      : `ყველა განცხადება კატეგორიაში „${matchedCategory.name}“ →`}
                </Link>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {rankedServices.map((s, idx) => (
                  <ServiceCard key={s.id} service={s} priorityImage={idx === 0} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Concierge card below grid for specialized topics with >3 listings */}
        {topic.group !== "emergency" && !loading && rankedServices.length > 3 && (
          <FixupConciergeCard topic={loc.shortTitle} variant="assist" />
        )}

        {/* What's Included Checklist */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg font-bold md:text-xl">
            {lang === "en"
              ? `What Does ${loc.shortTitle} Include?`
              : lang === "ru"
                ? `Что включает «${loc.shortTitle}»?`
                : `რას მოიცავს ${loc.shortTitle}?`}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {loc.checklist.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg font-bold md:text-xl">
            {lang === "en"
              ? `Frequently Asked Questions — ${loc.shortTitle}`
              : lang === "ru"
                ? `Частые вопросы — ${loc.shortTitle}`
                : `ხშირად დასმული კითხვები — ${loc.shortTitle}`}
          </h2>
          <div className="space-y-2.5">
            {loc.faqs.map((faq) => (
              <details key={faq.question} className="rounded-xl border bg-background px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Related Solution Links */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {lang === "en"
                ? "Other High-Demand Auto Services"
                : lang === "ru"
                  ? "Другие востребованные автоуслуги"
                  : "სხვა მოთხოვნადი ავტოსერვისები"}
            </h2>
            <Link to={lPath("/servisi")} className="text-sm font-medium text-primary hover:underline">
              {lang === "en"
                ? "All services directory →"
                : lang === "ru"
                  ? "Все услуги →"
                  : "ყველა სერვისის გზამკვლევი →"}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={lPath("/evakuatori")}
              className="rounded-lg border bg-card px-3 py-2 text-xs font-semibold text-primary transition hover:border-primary"
            >
              {t.evacuator247}
            </Link>
            {siblings.map((s) => (
              <Link
                key={s.slug}
                to={lPath(`/servisi/${s.slug}`)}
                className="rounded-lg border bg-card px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
              >
                {getLocalizedSolution(s, lang).shortTitle}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
