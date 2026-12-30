import Layout from "@/components/layout/Layout";
import { SavedServicesList } from "@/components/services/SavedServicesList";
import SEOHead from "@/components/seo/SEOHead";

const Saved = () => {
  return (
    <>
      <SEOHead
        title="შენახული სერვისები"
        description="შენ მიერ შენახული ავტოსერვისები ერთ ადგილას."
        url="https://fixup.ge/saved"
        canonical="https://fixup.ge/saved"
        noindex
      />
      <Layout>
        <div className="container mx-auto px-4 py-6 md:py-8">
          <div className="max-w-7xl mx-auto">
            <SavedServicesList />
          </div>
        </div>
      </Layout>
    </>
  );
};

export default Saved;
