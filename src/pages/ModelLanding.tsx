import { useEffect, useMemo, useState } from 'react';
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
  buildLocalizedModelServiceSeoContent,
  getPopularModelSeo,
  getModelServiceLabel,
} from '@/data/popular-models-seo';
import { ModelLinks } from '@/components/seo/ModelLinks';
import { catalogueContainerClassName } from '@/components/services/catalogueLayout';
import { useLanguage } from '@/i18n/useLanguage';

export default function ModelLanding() {
  const { lang, t, lPath, translateCategory } = useLanguage();
  const { brandSlug, modelSlug, categorySlug, district } = useParams();
  const brand = getBrandBySlug(brandSlug);
  const districtInfo = getDistrictBySlug(district);
  const { services: brandServices, loading, loadFailed, fetchServices } = useServices();
  const [settledFor, setSettledFor] = useState<string | null>(null);

  const { data: categories, isLoading: categoriesLoading, isError, refetch } = useQuery({
    queryKey: ['model-page-categories'],
    queryFn: getPublicServiceCategories,
  });

  const category = categories?.find((c) => createCategorySlug(c.name) === categorySlug);
  const validModel = Boolean(modelSlug && /^[a-z0-9]{1,64}$/.test(modelSlug));
  const popularModel = getPopularModelSeo(brand?.slug, modelSlug);
  const catalogModel = brand ? modelsForBrand(brand.name).find((m) => toModelSlug(m.model) === modelSlug) : undefined;

  const requestKey = `${brand?.name}|${modelSlug}|${category?.id}|${categorySlug}|${districtInfo?.slug}`;

  useEffect(() => {
    if (!brand || !validModel || (categorySlug && !category) || (district && !districtInfo)) return;
    void Promise.resolve(fetchServices(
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
    )).finally(() => setSettledFor(requestKey));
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

  // A model is real when it is in the static lists or some service is tagged with it.
  // The slug itself only passes a format check, so without this every
  // /brand/<brand>/model/<anything> URL rendered a full generic page.
  const knownModel = Boolean(popularModel || catalogModel);
  // Only the plain model route loads every service of the brand, so only there
  // "no tagged service" proves the model does not exist. A failed load proves nothing.
  // A response at the API row cap may be cut short, so it proves nothing either.
  const modelMissing = !knownModel && !categorySlug && !district && settledFor === requestKey &&
    !loading && !loadFailed && exactServices.length === 0 && brandServices.length < 1000;

  if (!brand || !validModel || modelMissing || (district && !districtInfo) || (categorySlug && !categoriesLoading && !category && !isError)) {
    return <NotFound />;
  }

  const model =
    exactServices.flatMap((s) => s.vehicle_models || []).find((m) => m.brand === brand.name && m.slug === modelSlug)?.model ||
    popularModel?.model ||
    catalogModel?.model ||
    modelSlug!;

  const modelKaLabel = popularModel?.modelKa || `${brand.nameKa} ${model}`;
  const modelDisplayLabel = lang === 'ka' ? modelKaLabel : `${brand.name} ${model}`;
  const localizedCatName = category ? translateCategory(category.name) : categorySlug ? getModelServiceLabel(categorySlug, lang) : '';
  const seoContent = buildLocalizedModelServiceSeoContent(
    {
      brandName: brand.name,
      brandKa: brand.nameKa,
      model,
      popularModel,
      categorySlug,
      categoryName: category?.name,
      districtLocative: districtInfo?.nameLocative,
    },
    lang,
  );

  const basePath = modelPath(brand.slug, modelSlug!, categorySlug, district);
  const path = lPath(basePath);
  const canonical = `https://fixup.ge${path}`;
  const metadataError = Boolean(categorySlug && isError);
  const pending = !metadataError && (loading || Boolean(categorySlug && categoriesLoading));

  const displayedServices = exactServices.length > 0 ? exactServices : relatedBrandSpecialists;
  const providers = new Set(displayedServices.map((s) => s.mechanic.id).filter(Boolean)).size;

  const isKnownModelPage = !district && Boolean(popularModel || catalogModel);
  // An unverified model stays out of the index while loading and after a failed load.
  const shouldNoindex = isError || (!knownModel && (loadFailed || exactServices.length === 0 || Boolean(categorySlug && !category))) ||
    (!pending && exactServices.length === 0 && !isKnownModelPage);

  const description =
    lang === 'en'
      ? displayedServices.length > 0
        ? `${seoContent.h1}: ${displayedServices.length} verified services on FixUp.ge. ${seoContent.leadKa.slice(0, 110)} Hotline: +995 574 04 79 94.`
        : `${seoContent.leadKa.slice(0, 135)} Call FixUp's concierge: +995 574 04 79 94.`
      : lang === 'ru'
        ? displayedServices.length > 0
          ? `${seoContent.h1}: ${displayedServices.length} проверенных сервисов на FixUp.ge. ${seoContent.leadKa.slice(0, 110)} Тел.: +995 574 04 79 94.`
          : `${seoContent.leadKa.slice(0, 135)} Горячая линия FixUp: +995 574 04 79 94.`
        : displayedServices.length > 0
          ? `${seoContent.h1}: ${displayedServices.length} შესაბამისი სერვისი FixUp-ზე. ${seoContent.leadKa.slice(0, 110)} ტელ: +995 574 04 79 94.`
          : `${seoContent.leadKa.slice(0, 135)} დაგვირეკეთ FixUp-ის ცხელ ხაზზე: +995 574 04 79 94.`;

  const brandDisplayName = lang === 'ka' ? brand.nameKa : brand.name;
  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath('/')}` },
    { name: t.brands, url: `https://fixup.ge${lPath('/brand')}` },
    { name: brandDisplayName, url: `https://fixup.ge${lPath(`/brand/${brand.slug}`)}` },
    ...(category || categorySlug
      ? [
          { name: `${brand.name} ${model}`, url: `https://fixup.ge${lPath(modelPath(brand.slug, modelSlug!))}` },
          { name: localizedCatName, url: canonical },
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
        url={canonical}
        keywords={
          lang === 'en'
            ? `${brand.name} ${model} repair georgia, ${brand.name} ${model} mechanic tbilisi, ${brand.name} ${model} ${localizedCatName || 'parts'}`
            : lang === 'ru'
              ? `ремонт ${brand.name} ${model} тбилиси, разборка ${brand.name} ${model} грузия, сервис ${brand.name} ${model}`
              : `${modelKaLabel}, ${brand.name} ${model} ${category?.name || 'ხელოსანი'}, ${modelKaLabel} ${category?.name || 'სერვისი'}, ${modelKaLabel} დაშლილები, ${brand.name} ${model} დიაგნოსტიკა`
        }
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
            url: `https://fixup.ge${lPath(`/service/${createServiceSlug(s.id, s.name)}`)}`,
            image: s.photos?.[0],
            price: s.price_from || undefined,
          }))}
        />
      )}

      <Header />

      <main className={`flex-grow ${catalogueContainerClassName} py-6 space-y-6`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link className="hover:text-primary" to={lPath('/')}>{t.home}</Link>
          <span>›</span>
          <Link className="hover:text-primary" to={lPath('/brand')}>{t.brands}</Link>
          <span>›</span>
          <Link className="hover:text-primary" to={lPath(`/brand/${brand.slug}`)}>{brandDisplayName}</Link>
          <span>›</span>
          {category || categorySlug ? (
            <>
              <Link className="hover:text-primary" to={lPath(modelPath(brand.slug, modelSlug!))}>{model}</Link>
              <span>›</span>
              <span className="font-medium text-foreground">{localizedCatName}</span>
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
            to={lPath(modelPath(brand.slug, modelSlug!))}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              !categorySlug
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:border-primary'
            }`}
          >
            {t.allServices}
          </Link>
          {serviceTabs.map((slug) => (
            <Link
              key={slug}
              to={lPath(modelPath(brand.slug, modelSlug!, slug))}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                categorySlug === slug
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:border-primary'
              }`}
            >
              {getModelServiceLabel(slug, lang)}
            </Link>
          ))}
        </div>

        {metadataError ? (
          <div role="alert" className="rounded-lg border p-6">
            <p>{lang === 'en' ? 'Failed to load data.' : lang === 'ru' ? 'Не удалось загрузить данные.' : 'მონაცემები ვერ ჩაიტვირთა.'}</p>
            <button className="text-primary underline" onClick={() => refetch()}>
              {lang === 'en' ? 'Try again' : lang === 'ru' ? 'Повторить' : 'ხელახლა ცდა'}
            </button>
          </div>
        ) : pending ? (
          <p role="status" className="text-sm text-muted-foreground">{t.loading}</p>
        ) : displayedServices.length > 0 ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg md:text-xl font-bold">
                {lang === 'en'
                  ? exactServices.length > 0
                    ? `${modelDisplayLabel} — Verified Services (${exactServices.length})`
                    : `${brand.name} Specialists${localizedCatName ? ` (${localizedCatName})` : ''} — ${displayedServices.length} Services · ${providers} Mechanics`
                  : lang === 'ru'
                    ? exactServices.length > 0
                      ? `${modelDisplayLabel} — проверенные сервисы (${exactServices.length})`
                      : `Специалисты по ${brand.name}${localizedCatName ? ` (${localizedCatName})` : ''} — ${displayedServices.length} услуг · ${providers} мастеров`
                    : exactServices.length > 0
                      ? `${modelKaLabel} — დადასტურებული სერვისები (${exactServices.length})`
                      : `${brand.nameKaGen} სპეციალისტები${category ? ` (${category.name})` : ''} — ${displayedServices.length} სერვისი · ${providers} ხელოსანი`}
              </h2>
              {(category || categorySlug) && (
                <Link to={lPath(`/category/${categorySlug}`)} className="text-xs font-semibold text-primary hover:underline">
                  {lang === 'en' ? `All ${localizedCatName} →` : lang === 'ru' ? `Все: ${localizedCatName} →` : `ყველა ${category?.name || localizedCatName} →`}
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayedServices.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
            <FixupConciergeCard
              topic={`${modelDisplayLabel} — ${localizedCatName || (lang === 'en' ? 'Mechanic' : lang === 'ru' ? 'Автомеханик' : 'ხელოსანი')}`}
              locationLocative={lang === 'ka' ? districtInfo?.nameLocative : undefined}
              carLabel={`${brand.name} ${model}`}
              variant="assist"
            />
          </div>
        ) : (
          <FixupConciergeCard
            topic={`${modelDisplayLabel} — ${localizedCatName || (lang === 'en' ? 'Mechanic' : lang === 'ru' ? 'Автомеханик' : 'ხელოსანი')}`}
            locationLocative={lang === 'ka' ? districtInfo?.nameLocative : undefined}
            carLabel={`${brand.name} ${model}`}
            variant="empty"
          />
        )}

        {/* Service-Specific Checklist + Price Guide Table */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border bg-card p-5 md:p-6 space-y-3 lg:col-span-7">
            <h2 className="text-base md:text-lg font-bold">
              {lang === 'en'
                ? `What Does ${modelDisplayLabel} ${localizedCatName || 'Service & Diagnostics'} Include?`
                : lang === 'ru'
                  ? `Что включает ${localizedCatName ? localizedCatName.toLowerCase() : 'сервис и диагностика'} ${modelDisplayLabel}?`
                  : `რას მოიცავს ${modelKaLabel}-ის ${category?.name || 'სერვისი და დიაგნოსტიკა'}?`}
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
            <h2 className="text-base md:text-lg font-bold">
              {lang === 'en'
                ? `Estimated Prices (${brand.name} ${model})`
                : lang === 'ru'
                  ? `Ориентировочные цены (${brand.name} ${model})`
                  : `სავარაუდო ფასები (${brand.name} ${model})`}
            </h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 pr-2">{lang === 'en' ? 'Service' : lang === 'ru' ? 'Услуга' : 'მომსახურება'}</th>
                  <th className="py-2 pl-2 text-right">{lang === 'en' ? 'Price' : lang === 'ru' ? 'Стоимость' : 'ღირებულება'}</th>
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
            {lang === 'en'
              ? `Frequently Asked Questions — ${seoContent.h1}`
              : lang === 'ru'
                ? `Частые вопросы — ${seoContent.h1}`
                : `ხშირად დასმული კითხვები — ${seoContent.h1}`}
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

        <ModelLinks brand={brand} currentPath={basePath} />
      </main>
      <Footer />
    </div>
  );
}
