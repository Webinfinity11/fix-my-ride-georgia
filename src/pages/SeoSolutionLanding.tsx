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
import NotFound from "@/pages/NotFound";

function SolutionsIndexHub() {
  const emergency = SEO_SOLUTIONS.filter((s) => s.group === "emergency");
  const specialized = SEO_SOLUTIONS.filter((s) => s.group === "specialized");
  const canonical = "https://fixup.ge/servisi";

  const breadcrumbs = [
    { name: "მთავარი", url: "https://fixup.ge/" },
    { name: "24/7 და პოპულარული სერვისები", url: canonical },
  ];

  return (
    <Layout>
      <SEOHead
        title="24/7 სასწრაფო ავტოდახმარება, ხელოსანი გამოძახებით და მოთხოვნადი სერვისები | FixUp"
        description="ევაკუატორი 24/7, მოძრავი ვულკანიზაცია, ავტოელექტრიკი გამოძახებით, მანქანის დაქოქვა, რაზვალის გასწორება, CO-ს შემოწმება, კარობკა და დიაგნოსტიკა FixUp-ზე. ტელ: +995 574 04 79 94."
        canonical={canonical}
        url={canonical}
      />
      <BreadcrumbSchema items={breadcrumbs} />

      <div className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        <nav aria-label="გვერდის მდებარეობა" className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary">მთავარი</Link>
          <span>›</span>
          <span className="font-medium text-foreground">24/7 და პოპულარული სერვისები</span>
        </nav>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold md:text-4xl">
            24/7 სასწრაფო ავტოდახმარება და ყველაზე მოთხოვნადი სერვისები
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            აირჩიეთ თქვენთვის საჭირო მომსახურება ან დაგვირეკეთ FixUp-ის ცხელ ხაზზე{" "}
            <a href="tel:+995574047994" className="font-bold text-primary hover:underline">
              +995 574 04 79 94
            </a>{" "}
            და ჩვენი გუნდი თავად შეგირჩევთ შესაბამის ხელოსანს.
          </p>
        </div>

        <FixupConciergeCard topic="ავტოხელოსნის ან ევაკუატორის შერჩევა" variant="assist" />

        {/* Group 1: Emergency & On-site */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            24/7 სასწრაფო დახმარება და ხელოსანი გამოძახებით
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              to="/evakuatori"
              className="rounded-2xl border-2 border-primary/30 bg-primary/[0.04] p-5 transition hover:border-primary hover:shadow-sm"
            >
              <span className="inline-block rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                24/7 ევაკუატორი • 50 ₾-დან
              </span>
              <h3 className="mt-2 text-base font-bold text-foreground">
                ევაკუატორი 24/7 თბილისში და მთელ საქართველოში
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                სტანდარტული, დაბალპლატფორმიანი და ობობა ევაკუატორის გამოძახება 20–35 წუთში + სახელოსნოს შერჩევა.
              </p>
            </Link>

            {emergency.map((item) => (
              <Link
                key={item.slug}
                to={`/servisi/${item.slug}`}
                className="rounded-2xl border bg-card p-5 transition hover:border-primary hover:shadow-sm"
              >
                <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {item.badge} • {item.priceHint}
                </span>
                <h3 className="mt-2 text-base font-bold text-foreground">{item.shortTitle}</h3>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{item.introKa}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Group 2: Specialized Services */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" />
            პოპულარული სპეციალიზებული ავტოსერვისები
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specialized.map((item) => (
              <Link
                key={item.slug}
                to={`/servisi/${item.slug}`}
                className="rounded-2xl border bg-card p-5 transition hover:border-primary hover:shadow-sm"
              >
                <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  {item.badge} • {item.priceHint}
                </span>
                <h3 className="mt-2 text-base font-bold text-foreground">{item.shortTitle}</h3>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{item.introKa}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}

export default function SeoSolutionLanding() {
  const { topicSlug } = useParams<{ topicSlug?: string }>();
  const topic = topicSlug ? getSeoSolutionBySlug(topicSlug) : null;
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
    const terms = topic.searchTerms.map((t) => t.toLowerCase());
    return [...services]
      .sort((a, b) => {
        const aText = `${a.name} ${a.description || ""}`.toLowerCase();
        const bText = `${b.name} ${b.description || ""}`.toLowerCase();
        const aHit = terms.some((t) => aText.includes(t)) ? 2 : 0;
        const bHit = terms.some((t) => bText.includes(t)) ? 2 : 0;
        const aOnSite = topic.onSitePreferred && a.on_site_service ? 3 : 0;
        const bOnSite = topic.onSitePreferred && b.on_site_service ? 3 : 0;
        return bOnSite + bHit - (aOnSite + aHit);
      })
      .slice(0, 16);
  }, [services, topic]);

  if (!topicSlug) return <SolutionsIndexHub />;
  if (!topic) return <NotFound />;

  const canonical = `https://fixup.ge/servisi/${topic.slug}`;
  const breadcrumbs = [
    { name: "მთავარი", url: "https://fixup.ge/" },
    { name: "24/7 და სერვისები", url: "https://fixup.ge/servisi" },
    { name: topic.shortTitle, url: canonical },
  ];

  const siblings = SEO_SOLUTIONS.filter((s) => s.slug !== topic.slug).slice(0, 9);

  return (
    <Layout>
      <SEOHead
        title={topic.metaTitle}
        description={topic.metaDescription}
        canonical={canonical}
        url={canonical}
        keywords={topic.keywords}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema items={topic.faqs} />
      {rankedServices.length > 0 && (
        <CollectionPageSchema
          name={topic.title}
          description={topic.metaDescription}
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
        <nav aria-label="გვერდის მდებარეობა" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary">მთავარი</Link>
          <span>›</span>
          <Link to="/servisi" className="hover:text-primary">24/7 და სერვისები</Link>
          <span>›</span>
          <span className="font-medium text-foreground">{topic.shortTitle}</span>
        </nav>

        {/* Hero Heading */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              {topic.badge}
            </span>
            <span className="rounded-full border bg-card px-3 py-1 text-xs font-semibold text-foreground">
              სავარაუდო ფასი: {topic.priceHint}
            </span>
            <a
              href="tel:+995574047994"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <PhoneCall className="h-3 w-3" />
              ცხელი ხაზი: +995 574 04 79 94
            </a>
          </div>
          <h1 className="text-2xl font-extrabold leading-tight md:text-4xl">{topic.title}</h1>
          <p className="max-w-4xl text-sm leading-relaxed text-muted-foreground md:text-base">{topic.introKa}</p>
        </header>

        {/* Concierge card always visible right upfront when emergency or <=3 listings */}
        {(topic.group === "emergency" || (!loading && rankedServices.length <= 3)) && (
          <FixupConciergeCard
            topic={topic.shortTitle}
            variant={rankedServices.length === 0 ? "empty" : "assist"}
          />
        )}

        {/* Matching Live Services */}
        {(loading || rankedServices.length > 0) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">
                {topic.shortTitle} — ხელოსნები და სერვისცენტრები ({loading ? "..." : rankedServices.length})
              </h2>
              {matchedCategory && (
                <Link
                  to={`/category/${topic.categorySlug}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  ყველა განცხადება კატეგორიაში „{matchedCategory.name}“ →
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
          <FixupConciergeCard topic={topic.shortTitle} variant="assist" />
        )}

        {/* What's Included Checklist */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg font-bold md:text-xl">რას მოიცავს {topic.shortTitle}?</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {topic.checklistKa.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg font-bold md:text-xl">ხშირად დასმული კითხვები — {topic.shortTitle}</h2>
          <div className="space-y-2.5">
            {topic.faqs.map((faq) => (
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
            <h2 className="text-lg font-bold">სხვა მოთხოვნადი ავტოსერვისები</h2>
            <Link to="/servisi" className="text-sm font-medium text-primary hover:underline">
              ყველა სერვისის გზამკვლევი →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/evakuatori"
              className="rounded-lg border bg-card px-3 py-2 text-xs font-semibold text-primary transition hover:border-primary"
            >
              ევაკუატორი 24/7
            </Link>
            {siblings.map((s) => (
              <Link
                key={s.slug}
                to={`/servisi/${s.slug}`}
                className="rounded-lg border bg-card px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
              >
                {s.shortTitle}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
