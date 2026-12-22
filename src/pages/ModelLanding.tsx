import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import SEOHead from '@/components/seo/SEOHead';
import { BreadcrumbSchema, CollectionPageSchema, FAQSchema } from '@/components/seo/StructuredData';
import ServiceCard from '@/components/services/ServiceCard';
import FixupConciergeCard from '@/components/services/FixupConciergeCard';
import NotFound from '@/pages/NotFound';
import { useServices } from '@/hooks/useServices';
import { getBrandBySlug, isSpecialist } from '@/utils/carBrands';
import { getDistrictBySlug } from '@/utils/districts';
import { getPublicServiceCategories } from '@/lib/serviceMetadata';
import { createCategorySlug, createServiceSlug } from '@/utils/slugUtils';
import { modelPath, modelsForBrand, modelSlug as toModelSlug } from '@/utils/serviceModels';
import {
  buildModelServiceSeoContent,
  getPopularModelSeo,
  MODEL_SERVICE_LABELS,
} from '@/data/popular-models-seo';
import { ModelLinks } from '@/components/seo/ModelLinks';
import { catalogueContainerClassName } from '@/components/services/catalogueLayout';

export default function ModelLanding() {
  const { brandSlug, modelSlug, categorySlug, district } = useParams();
  const brand = getBrandBySlug(brandSlug);
  const districtInfo = getDistrictBySlug(district);
  const { services: brandServices, loading, fetchServices } = useServices();

  const { data: categories, isLoading: categoriesLoading, isError, refetch } = useQuery({
    queryKey: ['model-page-categories'],
    queryFn: getPublicServiceCategories,
  });

  const category = categories?.find((c) => createCategorySlug(c.name) === categorySlug);
  const validModel = Boolean(modelSlug && /^[a-z0-9]{1,64}$/.test(modelSlug));
  const popularModel = getPopularModelSeo(brand?.slug, modelSlug);
  const catalogModel = brand ? modelsForBrand(brand.name).find((m) => toModelSlug(m.model) === modelSlug) : undefined;

  useEffect(() => {
    if (!brand || !validModel || (categorySlug && !category) || (district && !districtInfo)) return;
    void fetchServices(
      {
        searchTerm: '',
        selectedCategory: category?.id || 'all',
        selectedCity: null,
        selectedDistrict: districtInfo?.name || null,
        selectedBrands: [brand.name],
        onSiteOnly: false,
        minRating: null,
      },
      0,
      { all: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand?.name, modelSlug, category?.id, categorySlug, districtInfo?.slug]);

  const { exactServices, relatedBrandSpecialists } = useMemo(() => {
    const exact = brandServices.filter((s) =>
      (s.vehicle_models || []).some((m) => m.brand === brand?.name && m.slug === modelSlug),
    );
    const exactIds = new Set(exact.map((s) => s.id));
    const aliases = (catalogModel?.aliases || [modelSlug || '']).map((a) => a.toLowerCase());
    const candidates = brandServices.filter((s) => !exactIds.has(s.id));

    const aliasMatched = candidates.filter((s) => {
      const hay = `${s.name} ${s.description || ''}`.toLowerCase();
      return aliases.some((al) => al && hay.includes(al));
    });
    const specialistMatched = candidates.filter(
      (s) => !aliasMatched.some((a) => a.id === s.id) && isSpecialist(s.car_brands),
    );
    return {
      exactServices: exact,
      relatedBrandSpecialists: [...aliasMatched, ...specialistMatched].slice(0, 12),
    };
  }, [brandServices, brand?.name, catalogModel, modelSlug]);

  if (!brand || !validModel || (district && !districtInfo) || (categorySlug && !categoriesLoading && !category && !isError)) {
    return <NotFound />;
  }

  const model =
    exactServices.flatMap((s) => s.vehicle_models || []).find((m) => m.brand === brand.name && m.slug === modelSlug)?.model ||
    popularModel?.model ||
    catalogModel?.model ||
    modelSlug!;

  const modelKaLabel = popularModel?.modelKa || `${brand.nameKa} ${model}`;
  const seoContent = buildModelServiceSeoContent({
    brandName: brand.name,
    brandKa: brand.nameKa,
    model,
    popularModel,
    categorySlug,
    categoryName: category?.name,
    districtLocative: districtInfo?.nameLocative,
  });

  const path = modelPath(brand.slug, modelSlug!, categorySlug, district);
  const canonical = `https://fixup.ge${path}`;
  const metadataError = Boolean(categorySlug && isError);
  const pending = !metadataError && (loading || Boolean(categorySlug && categoriesLoading));

  const displayedServices = exactServices.length > 0 ? exactServices : relatedBrandSpecialists;
  const providers = new Set(displayedServices.map((s) => s.mechanic.id).filter(Boolean)).size;

  const isKnownModelPage = !district && Boolean(popularModel || catalogModel);
  const shouldNoindex = isError || (!pending && exactServices.length === 0 && !isKnownModelPage);

  const description = displayedServices.length > 0
    ? `${seoContent.h1}: ${displayedServices.length} შესაბამისი სერვისი FixUp-ზე. ${seoContent.leadKa.slice(0, 110)} ტელ: +995 574 04 79 94.`
    : `${seoContent.leadKa.slice(0, 135)} დაგვირეკეთ FixUp-ის ცხელ ხაზზე: +995 574 04 79 94.`;

  const breadcrumbs = [
    { name: 'მთავარი', url: 'https://fixup.ge/' },
    { name: 'მარკები', url: 'https://fixup.ge/brand' },
    { name: brand.nameKa, url: `https://fixup.ge/brand/${brand.slug}` },
    ...(category
      ? [
          { name: `${brand.name} ${model}`, url: `https://fixup.ge${modelPath(brand.slug, modelSlug!)}` },
          { name: category.name, url: canonical },
        ]
      : [{ name: `${brand.name} ${model}`, url: canonical }]),
  ];

  const serviceTabs = popularModel?.serviceSlugs || [
    'dashlilebi',
    'diagnostika',
    'dzravis-sheketeba',
    'gadatsemata-kolopi',
    'savali-natsilis-sheketeba',
    'eleqtrooba',
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={seoContent.metaTitle}
        description={description}
        canonical={canonical}
        keywords={`${modelKaLabel}, ${brand.name} ${model} ${category?.name || 'ხელოსანი'}, ${modelKaLabel} ${category?.name || 'სერვისი'}, ${modelKaLabel} დაშლილები, ${brand.name} ${model} დიაგნოსტიკა`}
        noindex={shouldNoindex}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={seoContent.faqs} />
      {displayedServices.length > 0 && (
        <CollectionPageSchema
          name={seoContent.h1}
          description={description}
          numberOfItems={displayedServices.length}
          itemList={displayedServices.slice(0, 20).map((s) => ({
            name: s.name,
            url: `https://fixup.ge/service/${createServiceSlug(s.id, s.name)}`,
            image: s.photos?.[0],
            price: s.price_from || undefined,
          }))}
        />
      )}

      <Header />

      <main className={`flex-grow ${catalogueContainerClassName} py-6 space-y-6`}>
        <nav aria-label="გვერდის მდებარეობა" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link className="hover:text-primary" to="/">მთავარი</Link>
          <span>›</span>
          <Link className="hover:text-primary" to="/brand">მარკები</Link>
          <span>›</span>
          <Link className="hover:text-primary" to={`/brand/${brand.slug}`}>{brand.nameKa}</Link>
          <span>›</span>
          {category ? (
            <>
              <Link className="hover:text-primary" to={modelPath(brand.slug, modelSlug!)}>{model}</Link>
              <span>›</span>
              <span className="font-medium text-foreground">{category.name}</span>
            </>
          ) : (
            <span className="font-medium text-foreground">{model}</span>
          )}
        </nav>

        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{seoContent.h1}</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-2">{seoContent.leadKa}</p>
        </div>

        {/* Model-specific sub-service navigation pills */}
        <div className="flex flex-wrap gap-2">
          <Link
            to={modelPath(brand.slug, modelSlug!)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              !categorySlug
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:border-primary'
            }`}
          >
            ყველა სერვისი
          </Link>
          {serviceTabs.map((slug) => (
            <Link
              key={slug}
              to={modelPath(brand.slug, modelSlug!, slug)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                categorySlug === slug
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:border-primary'
              }`}
            >
              {MODEL_SERVICE_LABELS[slug] || slug}
            </Link>
          ))}
        </div>

        {metadataError ? (
          <div role="alert" className="rounded-lg border p-6">
            <p>მონაცემები ვერ ჩაიტვირთა.</p>
            <button className="text-primary underline" onClick={() => refetch()}>
              ხელახლა ცდა
            </button>
          </div>
        ) : pending ? (
          <p role="status" className="text-sm text-muted-foreground">მომსახურებები იტვირთება…</p>
        ) : displayedServices.length > 0 ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg md:text-xl font-bold">
                {exactServices.length > 0
                  ? `${modelKaLabel} — დადასტურებული სერვისები (${exactServices.length})`
                  : `${brand.nameKaGen} სპეციალისტები${category ? ` (${category.name})` : ''} — ${displayedServices.length} სერვისი · ${providers} ხელოსანი`}
              </h2>
              {category && (
                <Link to={`/category/${categorySlug}`} className="text-xs font-semibold text-primary hover:underline">
                  ყველა {category.name} →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayedServices.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
            <FixupConciergeCard
              topic={`${modelKaLabel} — ${category?.name || 'ხელოსანი'}`}
              locationLocative={districtInfo?.nameLocative}
              carLabel={`${brand.name} ${model}`}
              variant="assist"
            />
          </div>
        ) : (
          <FixupConciergeCard
            topic={`${modelKaLabel} — ${category?.name || 'ხელოსანი'}`}
            locationLocative={districtInfo?.nameLocative}
            carLabel={`${brand.name} ${model}`}
            variant="empty"
          />
        )}

        {/* Service-Specific Checklist + Price Guide Table */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border bg-card p-5 md:p-6 space-y-3 lg:col-span-7">
            <h2 className="text-base md:text-lg font-bold">
              რას მოიცავს {modelKaLabel}-ის {category?.name || 'სერვისი და დიაგნოსტიკა'}?
            </h2>
            <ul className="space-y-2.5">
              {seoContent.checklistKa.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border bg-card p-5 md:p-6 space-y-3 lg:col-span-5">
            <h2 className="text-base md:text-lg font-bold">სავარაუდო ფასები ({brand.name} {model})</h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 pr-2">მომსახურება</th>
                  <th className="py-2 pl-2 text-right">ღირებულება</th>
                </tr>
              </thead>
              <tbody>
                {seoContent.priceRows.map((row) => (
                  <tr key={row.work} className="border-b last:border-0">
                    <td className="py-2.5 pr-2 text-foreground">{row.work}</td>
                    <td className="py-2.5 pl-2 text-right font-semibold text-primary whitespace-nowrap">{row.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Unique Service-Specific FAQs matching FAQSchema */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold">
            ხშირად დასმული კითხვები — {seoContent.h1}
          </h2>
          <div className="space-y-2.5">
            {seoContent.faqs.map((faq) => (
              <details key={faq.question} className="rounded-xl border bg-background px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <ModelLinks brand={brand} currentPath={path} />
      </main>
      <Footer />
    </div>
  );
}
