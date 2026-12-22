import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import type { FuelImporter } from '@/hooks/useFuelImporters';
import type { CompanyName } from '@/services/fuelPricesApi';
import companies from '@/data/fuel-companies.json';
import Layout from '@/components/layout/Layout';
import SEOHead from '@/components/seo/SEOHead';
import { BreadcrumbSchema, FAQSchema } from '@/components/seo/StructuredData';
import FuelCompanyPrices from './FuelCompanyPrices';
import FuelCompanyLinks from './FuelCompanyLinks';
import HorizontalScroll from './HorizontalScroll';
const FuelPriceHistory = lazy(() => import('./FuelPriceHistory'));

const COMPANY_GENITIVE: Record<string, string> = {
  socar: 'სოკარის',
  wissol: 'ვისოლის',
  rompetrol: 'რომპეტროლის',
  gulf: 'გალფის',
  lukoil: 'ლუკოილის',
  portal: 'პორტალის',
  connect: 'ქონექთის',
  neogas: 'ნეოგაზის',
};

export default function FuelCompanyLanding({
  company,
  importer,
  isLoading,
}: {
  company: (typeof companies)[number];
  importer?: FuelImporter;
  isLoading: boolean;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const genitive = COMPANY_GENITIVE[company.slug] || `${company.label}ს`;
  const title = `${genitive} (${company.name}) საწვავის ფასები დღეს`;
  const path = `/fuel-prices/company/${company.slug}`;
  const products = importer?.fuelPrices ?? [];
  const validProducts = products.filter((p) => typeof p.price === 'number' && Number.isFinite(p.price) && p.price > 0);
  const minPrice = validProducts.length ? Math.min(...validProducts.map((p) => p.price)) : null;
  const priceSnippet = validProducts
    .slice(0, 4)
    .map(
      (p) =>
        `${p.fuelType}: ${p.price.toFixed(2)}₾${
          typeof p.selfServicePrice === 'number' && p.selfServicePrice > 0
            ? ` (თვითმომს. ${p.selfServicePrice.toFixed(2)}₾)`
            : ''
        }`,
    )
    .join(' · ');

  const seoTitle = `${genitive} ფასები დღეს (${company.label} / ${company.name})${
    minPrice ? ` — ${minPrice.toFixed(2)}₾-დან` : ''
  } | FixUp`;
  const seoDescription = priceSnippet
    ? `${genitive} საწვავის ფასები დღეს (${company.name}): ${priceSnippet}. იხილეთ ${company.label}-ს ბენზინის, დიზელის, სტანდარტული და თვითმომსახურების ტარიფების ცხრილი FixUp-ზე.`
    : `${genitive} (${company.name}) საწვავის ფასები დღეს — ბენზინის, დიზელისა და გაზის ტარიფები, თვითმომსახურების ფასები და ფასების ისტორია საქართველოში.`;

  const companyFaqs = [
    {
      question: `რა ღირს საწვავი დღეს ${company.label}-ს (${company.name}) სადგურებზე?`,
      answer: priceSnippet
        ? `${genitive} მიმდინარე ფასებია: ${priceSnippet}. სრული საფასო ცხრილი მოცემულია გვერდზე.`
        : `${genitive} მიმდინარე ტარიფები ბენზინზე, დიზელსა და გაზზე ყოველდღიურად ახლდება ამ გვერდზე.`,
    },
    {
      question: `აქვს თუ არა ${company.label}-ს თვითმომსახურების (Self-Service) ტარიფი?`,
      answer: validProducts.some((p) => typeof p.selfServicePrice === 'number' && p.selfServicePrice > 0)
        ? `დიახ, ${company.label}-ს მითითებულ პროდუქტებზე მოქმედებს თვითმომსახურების შეღავათიანი ფასი, რომელიც ცხრილში ცალკე სვეტად არის ნაჩვენები.`
        : `თუ კონკრეტულ სადგურზე მოქმედებს თვითმომსახურების ან ლოიალობის ბარათის ფასდაკლება, პირობები გადაამოწმეთ უშუალოდ ფილიალში ან იხილეთ ყველა კომპანიის თვითმომსახურების გვერდი.`,
    },
  ];

  return (
    <Layout>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords={`${genitive} ფასები, ${genitive} ფასები დღეს, ${company.label} ფასი, ${company.label} ფასები, ${company.name} ფასები, საწვავის ფასები დღეს ${company.label}, ${company.slug} fasebi`}
        canonical={`https://fixup.ge${path}`}
        noindex={!isLoading && !products.length}
      />
      <BreadcrumbSchema
        items={[
          { name: 'მთავარი', url: 'https://fixup.ge/' },
          { name: 'საწვავის ფასები', url: 'https://fixup.ge/fuel-importers' },
          { name: company.label, url: `https://fixup.ge${path}` },
        ]}
      />
      <FAQSchema faqs={companyFaqs} />

      <div className="container mx-auto px-4 py-4 md:py-6 space-y-5">
        <div>
          <Link to="/fuel-importers" className="text-xs text-primary underline">
            ← ყველა კომპანიის საწვავის ფასები დღეს
          </Link>
          <HorizontalScroll aria-label="გვერდის სათაური" className="mt-3">
            <h1 className="text-xl md:text-3xl font-bold whitespace-nowrap leading-8">{title}</h1>
          </HorizontalScroll>
          <p className="text-xs text-muted-foreground mt-2">
            {company.label} ({company.name}) · {validProducts.length} პროდუქტი · სტანდარტული და თვითმომსახურების ტარიფები
          </p>
        </div>

        {isLoading && !products.length && (
          <p className="mt-4" role="status">
            ფასები იტვირთება…
          </p>
        )}
        {!isLoading && !products.length && <p className="mt-4">ფასები დროებით მიუწვდომელია.</p>}

        {/* Semantic HTML Table for Google SERP Table Rich Snippets */}
        {validProducts.length > 0 && (
          <section className="rounded-2xl border bg-card p-4 md:p-5" aria-label={`${genitive} საწვავის ფასების ცხრილი`}>
            <h2 className="text-base md:text-lg font-bold mb-3">
              {genitive} საწვავის ფასების ცხრილი დღეს (₾ / 1 ლიტრი)
            </h2>
            <HorizontalScroll aria-label={`${company.label} ფასების ცხრილი`}>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-3">საწვავის ტიპი</th>
                    <th className="py-2 px-3">ოქტანობა / სტანდარტი</th>
                    <th className="py-2 px-3 text-right">სტანდარტული (₾/ლ)</th>
                    <th className="py-2 pl-3 text-right">თვითმომსახურება (₾/ლ)</th>
                  </tr>
                </thead>
                <tbody>
                  {validProducts.map((fuel, idx) => (
                    <tr key={`${fuel.fuelType}-${idx}`} className="border-b last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-foreground">{fuel.fuelType}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{fuel.specifications || 'სტანდარტი'}</td>
                      <td className="py-2.5 px-3 text-right font-bold font-mono tabular-nums text-primary">
                        {fuel.price.toFixed(2)} ₾
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                        {typeof fuel.selfServicePrice === 'number' && fuel.selfServicePrice > 0
                          ? `${fuel.selfServicePrice.toFixed(2)} ₾`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </HorizontalScroll>
          </section>
        )}

        {importer && <FuelCompanyPrices importers={[importer]} />}

        <details
          className="border rounded-xl bg-card p-4"
          onToggle={(event) => setHistoryOpen(event.currentTarget.open)}
        >
          <summary className="cursor-pointer font-semibold text-primary">
            {company.label} — ფასების ცვლილების ისტორია · მეტის ნახვა
          </summary>
          <p className="text-xs text-muted-foreground my-3">
            ისტორია აჩვენებს ხელმისაწვდომ დაკვირვებებს. ერთი ჩანაწერით ფასის ცვლილება ვერ განისაზღვრება; ცარიელი
            დღეებისთვის ფასი არ გამოითვლება.
          </p>
          {historyOpen && (
            <Suspense fallback={<p role="status">ისტორია იტვირთება…</p>}>
              <FuelPriceHistory initialCompany={company.slug as CompanyName} companyOnly />
            </Suspense>
          )}
        </details>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-xl border bg-card p-4 space-y-3" aria-label={`${genitive} ხშირად დასმული კითხვები`}>
          <h2 className="text-base font-bold">{genitive} ფასები — ხშირად დასმული კითხვები</h2>
          {companyFaqs.map((faq) => (
            <details key={faq.question} className="rounded-lg border bg-background px-3.5 py-2.5">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
              <p className="mt-2 text-xs md:text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <Link to="/fuel-prices/petrol" className="text-primary underline">
              ბენზინის ფასების შედარება
            </Link>
            <Link to="/fuel-prices/premium" className="text-primary underline">
              პრემიუმის ფასები დღეს
            </Link>
            <Link to="/fuel-prices/diesel" className="text-primary underline">
              დიზელის ფასების შედარება
            </Link>
            <Link to="/fuel-prices/lpg" className="text-primary underline">
              თხევადი გაზის (LPG) ფასი
            </Link>
            <Link to="/map/stations" className="text-primary underline">
              ბენზინგასამართი სადგურების რუკა
            </Link>
          </div>
        </section>

        <div>
          <h2 className="text-lg font-semibold mb-2">სხვა კომპანიების საწვავის ფასები</h2>
          <FuelCompanyLinks />
        </div>
      </div>
    </Layout>
  );
}
