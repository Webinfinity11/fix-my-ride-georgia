import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema } from "@/components/seo/StructuredData";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { BrandsNav } from "@/components/seo/BrandsNav";
import { useLanguage } from "@/i18n/useLanguage";

/** Hub page listing every brand landing page — internal-link equity + entry point. */
const BrandIndex = () => {
  const { lang, t, lPath } = useLanguage();
  const canonical = `https://fixup.ge${lPath("/brand")}`;
  const breadcrumbItems = [
    { name: t.home, url: `https://fixup.ge${lPath("/")}` },
    { name: t.brands, url: canonical },
  ];

  const seoTitle =
    lang === "en"
      ? "Auto Repair by Car Brand in Georgia — 52 Specialized Workshops | FixUp"
      : lang === "ru"
        ? "Автосервисы по маркам авто в Грузии — профильные СТО для 52 брендов | FixUp"
        : "ავტოსერვისი მარკის მიხედვით — მანქანის ბრენდები | FixUp";

  const seoDesc =
    lang === "en"
      ? "Find car mechanics specialized in your vehicle make — Toyota, Mercedes-Benz, BMW, Ford, Tesla, Subaru, Lexus, VW & more across Tbilisi, Batumi, Kutaisi & Georgia."
      : lang === "ru"
        ? "Найдите профильного автомеханика по марке автомобиля — Toyota, Mercedes-Benz, BMW, Ford, Tesla, Subaru, Lexus, VW и др. в Тбилиси, Батуми и Кутаиси."
        : "იპოვე ავტოხელოსანი მანქანის მარკის მიხედვით — Ford, Toyota, Mercedes-Benz, BMW და სხვა. ვერიფიცირებული სპეციალისტები, ფასები და ონლაინ ჯავშანი FixUp-ზე.";

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead title={seoTitle} description={seoDesc} canonical={canonical} url={canonical} />
      <BreadcrumbSchema items={breadcrumbItems} />
      <Header />

      <main className="flex-grow">
        <div className="bg-muted py-4">
          <div className="container mx-auto px-4">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href={lPath("/")}>{t.home}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{t.brands}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary/5 to-primary/10 py-12">
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
              {lang === "en"
                ? "Auto Repair & Mechanics by Car Brand"
                : lang === "ru"
                  ? "Автосервис и мастера по марке автомобиля"
                  : "ავტოსერვისი მარკის მიხედვით"}
            </h1>
            <p className="text-lg text-muted-foreground">
              {lang === "en"
                ? "Select your car make to find verified workshops and mechanics who specialize specifically in your brand."
                : lang === "ru"
                  ? "Выберите марку вашего автомобиля и найдите профильный сервис, специализирующийся именно на ней."
                  : "აირჩიე მანქანის მარკა და იპოვე ხელოსანი, რომელიც სწორედ მასზე სპეციალიზდება."}
            </p>
          </div>
        </div>

        <BrandsNav
          heading={
            lang === "en" ? "Choose Your Car Brand" : lang === "ru" ? "Выберите марку автомобиля" : "აირჩიე მარკა"
          }
        />
      </main>

      <Footer />
    </div>
  );
};

export default BrandIndex;
