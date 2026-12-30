import { BreadcrumbSchema } from "@/components/seo/StructuredData";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { getCategoryImage } from "@/utils/categoryImages";
import { createCategorySlug } from "@/utils/slugUtils";
import { SEO_SOLUTIONS } from "@/data/seo-solutions";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { useLanguage } from "@/i18n/useLanguage";
import { getCategoryLocalizedDescription } from "@/i18n/translations";
import { getLocalizedSolution } from "@/i18n/solutionTranslations";

type ServiceCategory = {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
};

const CategoryList = () => {
  const { lang, t, lPath, translateCategory } = useLanguage();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("service_categories")
        .select("*")
        .order("name");

      if (error) throw error;

      const featuredOrder = [11, 15, 14, 17, 16, 20, 13, 25];
      setCategories([...(data || [])].sort((a, b) => {
        const aRank = featuredOrder.indexOf(a.id);
        const bRank = featuredOrder.indexOf(b.id);
        return (aRank === -1 ? featuredOrder.length : aRank)
          - (bRank === -1 ? featuredOrder.length : bRank);
      }));
    } catch (error: unknown) {
      console.error("Error fetching categories:", error);
      toast.error(lang === "en" ? "Failed to load categories" : lang === "ru" ? "Ошибка загрузки категорий" : "კატეგორიების ჩატვირთვისას შეცდომა დაფიქსირდა");
    } finally {
      setLoading(false);
    }
  };

  const canonicalUrl = `https://fixup.ge${lPath("/category")}`;
  const seoTitle =
    lang === "en"
      ? "Auto Repair Categories in Georgia — All 40 Car Service Types | FixUp.ge"
      : lang === "ru"
        ? "Категории автосервисов в Грузии — все 40 видов ремонта авто | FixUp.ge"
        : "სერვისის კატეგორიები - FixUp.ge";
  const seoDesc =
    lang === "en"
      ? "Browse all 40 car repair and maintenance categories in Tbilisi, Batumi, Kutaisi & Georgia. Compare verified mechanics, prices, and 24/7 emergency services."
      : lang === "ru"
        ? "Все 40 категорий ремонта и обслуживания автомобилей в Тбилиси, Батуми, Кутаиси и по всей Грузии. Проверенные мастера, цены и автопомощь 24/7."
        : "ყველა ავტოსერვისის კატეგორია ერთ ადგილას. აირჩიეთ სასურველი სერვისი და იპოვეთ საუკეთესო მექანიკოსები.";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: seoTitle,
    description: seoDesc,
    url: canonicalUrl,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: categories.map((category, index) => {
        const slug = createCategorySlug(category.name);
        return {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Service",
            name: translateCategory(category.name),
            description: getCategoryLocalizedDescription(slug, lang, category.description),
            url: `https://fixup.ge${lPath(`/category/${slug}`)}`,
          },
        };
      }),
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-grow container max-w-[1120px] mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-muted rounded-2xl"></div>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        keywords={
          lang === "en"
            ? "auto repair categories georgia, car service tbilisi, mechanic categories, fixup"
            : lang === "ru"
              ? "категории автосервисов грузия, ремонт авто тбилиси, виды ремонта автомобиля"
              : "ავტოსერვისი, კატეგორიები, მექანიკოსი, ავტომობილის რემონტი, სერვისი, საქართველო"
        }
        url={canonicalUrl}
        canonical={canonicalUrl}
        structuredData={structuredData}
      />
      
      <BreadcrumbSchema items={[
        { name: t.home, url: `https://fixup.ge${lPath("/")}` },
        { name: t.categories, url: canonicalUrl },
      ]} />
      <Header />

      <main className="flex-grow bg-[#eef2f7] dark:bg-background">
        {/* Breadcrumb */}
        <div className="bg-muted py-4">
          <div className="container max-w-[1120px] mx-auto px-4">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href={lPath("/")}>{t.home}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{t.categories}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>

        {/* Header Section */}
        <div className="pt-10 md:pt-14 pb-2">
          <div className="container max-w-[1120px] mx-auto px-4">
            <div className="max-w-3xl">
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                {lang === "en" ? (
                  "What Does Your Car Need? — Auto Repair Categories in Georgia"
                ) : lang === "ru" ? (
                  "Какой ремонт нужен вашему авто? — Категории автосервисов Грузии"
                ) : (
                  <>
                    რა გჭირდება?<span className="sr-only"> — ავტოსერვისის კატეგორიები საქართველოში</span>
                  </>
                )}
              </h1>
              <p className="text-lg text-muted-foreground mb-6">
                {lang === "en"
                  ? "Choose a service category below to find verified car mechanics and workshops near you."
                  : lang === "ru"
                    ? "Выберите нужную категорию обслуживания и найдите проверенного мастера в вашем районе."
                    : "აირჩიეთ სასურველი სერვისი და იპოვეთ ავტოხელოსანი თქვენს უბანში."}
              </p>
              <div className="text-sm text-muted-foreground">
                {lang === "en"
                  ? `${categories.length} categories available`
                  : lang === "ru"
                    ? `Всего категорий: ${categories.length}`
                    : `სულ ${categories.length} კატეგორია`}
              </div>
            </div>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="container max-w-[1120px] mx-auto px-4 pt-6 pb-12">
          {categories.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
              {categories.map((category) => {
                const slug = createCategorySlug(category.name);
                const displayName = translateCategory(category.name);
                const displayDesc =
                  lang === "ka"
                    ? category.description || "ხელოსნების ნახვა"
                    : getCategoryLocalizedDescription(slug, lang, category.description);
                return (
                  <Link
                    key={category.id}
                    to={lPath(`/category/${slug}`)}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-950 transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 dark:border-border dark:bg-card dark:text-card-foreground"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#e1e9f1]">
                      <img
                        src={getCategoryImage(category.id)}
                        alt={displayName}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-end gap-2 p-3 md:p-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-sm md:text-base font-bold leading-snug">{displayName}</h2>
                        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{displayDesc}</p>
                      </div>
                      <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-primary transition-transform motion-safe:group-hover:translate-x-1" />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <h3 className="text-lg font-semibold mb-2">
                {lang === "en" ? "No categories found" : lang === "ru" ? "Категории не найдены" : "კატეგორიები ვერ მოიძებნა"}
              </h3>
            </Card>
          )}

          {/* 24/7 Emergency & High-Demand SEO Solutions Directory */}
          <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-5 md:p-7 dark:border-border dark:bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl md:text-2xl font-bold">
                  {lang === "en"
                    ? "24/7 Emergency & High-Demand Specialized Services"
                    : lang === "ru"
                      ? "Срочная автопомощь 24/7 и востребованные спецсервисы"
                      : "24/7 სასწრაფო და ყველაზე მოთხოვნადი სერვისები"}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {lang === "en"
                    ? "On-site mobile technicians, specialized diagnostics & FixUp concierge hotline: +995 574 04 79 94"
                    : lang === "ru"
                      ? "Выездные мастера, профильная диагностика и горячая линия FixUp: +995 574 04 79 94"
                      : "სწრაფი დახმარება გამოძახებით, სპეციალიზებული დიაგნოსტიკა და FixUp-ის ცხელი ხაზი: +995 574 04 79 94"}
                </p>
              </div>
              <Link to={lPath("/servisi")} className="text-sm font-semibold text-primary hover:underline">
                {lang === "en" ? "View all →" : lang === "ru" ? "Смотреть все →" : "ყველას ნახვა →"}
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to={lPath("/evakuatori")}
                className="rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-primary-foreground"
              >
                {t.evacuator247}
              </Link>
              {SEO_SOLUTIONS.map((s) => (
                <Link
                  key={s.slug}
                  to={lPath(`/servisi/${s.slug}`)}
                  className="rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:border-primary hover:text-primary"
                >
                  {getLocalizedSolution(s, lang).shortTitle}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default CategoryList;
