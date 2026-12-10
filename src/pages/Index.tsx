import Header from "@/components/layout/Header";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import SEOHead from "@/components/seo/SEOHead";
import { WebSiteSchema, BreadcrumbSchema } from "@/components/seo/StructuredData";
import { generateSEOTitle, generateSEODescription, generateCanonicalURL } from "@/utils/seoUtils";
import LandingHero from "@/components/home/LandingHero";

const Index = () => {
  const canonicalUrl = generateCanonicalURL("home", {});

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-ink-50 pb-[70px] md:pb-0 lg:overflow-hidden">
      <SEOHead
        title={generateSEOTitle("home", {})}
        description={generateSEODescription("home", {})}
        keywords="ავტოხელოსანი, ავტოსერვისი, მექანიკოსი, მანქანის ხელოსანი, საწვავის ფასები დღეს, ელექტრო დამტენების რუკა, დაშლილები, თბილისი, ბათუმი, ქუთაისი, fixup"
        url={canonicalUrl}
        canonical={canonicalUrl}
        type="website"
      />
      <WebSiteSchema />
      <BreadcrumbSchema items={[{ name: "მთავარი", url: "https://fixup.ge/" }]} />

      <Header />

      <main className="flex-grow flex flex-col lg:min-h-0">
        {/* The entire homepage is the Planflow "landing" bento hero. */}
        <LandingHero />
      </main>

      <MobileBottomNav />
    </div>
  );
};

export default Index;
