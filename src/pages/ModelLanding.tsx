import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
import { getPopularModelSeo, MODEL_SERVICE_LABELS } from '@/data/popular-models-seo';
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
  const serviceName = category?.name || 'ხელოსანი, სერვისი და ნაწილები';
  const heading = `${modelKaLabel} (${brand.name} ${model}) — ${serviceName}${districtInfo ? ` ${districtInfo.nameLocative}` : ''}`;
  const path = modelPath(brand.slug, modelSlug!, categorySlug, district);
  const canonical = `https://fixup.ge${path}`;
  const metadataError = Boolean(categorySlug && isError);
  const pending = !metadataError && (loading || Boolean(categorySlug && categoriesLoading));

  const displayedServices = exactServices.length > 0 ? exactServices : relatedBrandSpecialists;
  const providers = new Set(displayedServices.map((s) => s.mechanic.id).filter(Boolean)).size;

  // Recognized popular/catalog model hubs and model+service pages are indexable
  // even when exact vehicle_models tags are 0, because they serve brand specialists,
  // model-specific technical guidance, FAQs, and FixUp's concierge hotline.
  const isKnownModelPage = !district && Boolean(popularModel || catalogModel);
  const shouldNoindex = isError || (!pending && exactServices.length === 0 && !isKnownModelPage);

  const description = displayedServices.length > 0
    ? `${heading}. ${displayedServices.length} შესაბამისი ავტოსერვისი და სპეციალისტი FixUp-ზე. ფასები, შეფასებები და უფასო კონსულტაცია: +995 574 04 79 94.`
    : `${heading} თბილისსა და საქართველოში. დაუკავშირდით FixUp-ის ცხელ ხაზს (+995 574 04 79 94) ან დატოვეთ ნომერი და შეგირჩევთ ${modelKaLabel}-ის გამოცდილ ხელოსანს.`;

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

  const faqItems = [
    {
      question: `სად ვიპოვო ${modelKaLabel}-ის (${brand.name} ${model}) ${category ? category.name : 'სანდო ხელოსანი'}?`,
      answer: `FixUp.ge-ზე შეგიძლიათ იხილოთ ${brand.nameKaGen} სპეციალისტების განცხადებები ფასებითა და მისამართებით, ან დაგვირეკოთ ცხელ ხაზზე (+995 574 04 79 94) და ჩვენი გუნდი უფასოდ დაგაკავშირებთ ${modelKaLabel}-ის შესაბამის ხელოსანთან.`,
    },
    {
      question: `რა ძირითადი სერვისები სჭირდება ${brand.name} ${model}-ს ყველაზე ხშირად?`,
      answer:
        popularModel?.commonIssuesKa ||
        `${brand.name} ${model}-ზე ყველაზე მოთხოვნადია კომპიუტერული დიაგნოსტიკა, სავალი ნაწილისა და გადაცემათა კოლოფის შემოწმება, ძრავის სერვისი და მეორადი/ახალი ნაწილების (დაშლილების) მოძიება.`,
    },
    {
      question: `როგორ გავიგო ${modelKaLabel}-ის შეკეთების ზუსტი ფასი?`,
      answer: `ღირებულება დამოკიდებულია გამოშვების წელზე (${popularModel?.generations || 'კონკრეტულ მოდიფიკაციაზე'}), ძრავის ტიპსა და საჭირო დეტალებზე. დატოვეთ ტელეფონის ნომერი გვერდზე ან დარეკეთ პირდაპირ ხელოსანთან ზუსტი ხარჯთაღრიცხვის მისაღებად.`,
    },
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
        title={`${heading} | FixUp`}
        description={description}
        canonical={canonical}
        keywords={`${modelKaLabel}, ${brand.name} ${model} ხელოსანი, ${brand.name} ${model} ${category?.name || 'სერვისი'}, ${modelKaLabel} დაშლილები, ${brand.name} ${model} დიაგნოსტიკა`}
        noindex={shouldNoindex}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema items={faqItems} />
      {displayedServices.length > 0 && (
        <CollectionPageSchema
          name={heading}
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
          <h1 className="text-2xl md:text-3xl font-bold">{heading}</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-2">
            {popularModel
              ? `${popularModel.generations} • ${popularModel.commonIssuesKa}`
              : `${brand.nameKa} ${model}-ის დიაგნოსტიკა, შეკეთება, ნაწილები და სპეციალისტების კონტაქტები საქართველოში.`}
          </p>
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

        {/* Model technical guide & visible FAQs (matches FAQSchema) */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-5">
          <div>
            <h2 className="text-lg md:text-xl font-bold">
              {modelKaLabel} — სერვისის გზამკვლევი და ხშირად დასმული კითხვები
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {popularModel
                ? `${modelKaLabel} (${popularModel.generations}) საქართველოში ერთ-ერთი ყველაზე გავრცელებული მოდელია. ყველაზე ხშირი სამუშაოები მოიცავს: ${popularModel.commonIssuesKa}`
                : `${heading}: დარეკვისას დააზუსტეთ ავტომობილის გამოშვების წელი, ძრავის მოცულობა და გადაცემათა კოლოფის ტიპი, რათა ხელოსანმა წინასწარ გითხრათ ზუსტი ფასი და საჭირო ნაწილები.`}
            </p>
          </div>

          <div className="space-y-2.5">
            {faqItems.map((faq) => (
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
