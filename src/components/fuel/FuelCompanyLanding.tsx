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
import { useLanguage } from '@/i18n/useLanguage';
import { formatFuelProductLabel } from '@/i18n/solutionTranslations';
import { fuelTier, type FuelTier } from '@/lib/fuelTypes';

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
  const { lang, t, lPath } = useLanguage();
  const [historyOpen, setHistoryOpen] = useState(false);
  const genitive = COMPANY_GENITIVE[company.slug] || `${company.label}ს`;
  const title =
    lang === 'en'
      ? `${company.name} Fuel Prices Today in Georgia`
      : lang === 'ru'
        ? `Цены на топливо ${company.name} сегодня в Грузии`
        : `${genitive} (${company.name}) საწვავის ფასები დღეს`;

  const path = lPath(`/fuel-prices/company/${company.slug}`);
  const canonicalUrl = `https://fixup.ge${path}`;
  const products = importer?.fuelPrices ?? [];
  const validProducts = products.filter((p) => typeof p.price === 'number' && Number.isFinite(p.price) && p.price > 0);
  const minPrice = validProducts.length ? Math.min(...validProducts.map((p) => p.price)) : null;

  // Pick representative tier prices (Regular, Premium, Diesel, LPG/CNG) so the SERP <title> shows real GEL numbers upfront.
  const coTierPrice: Partial<Record<FuelTier, number>> = {};
  for (const p of validProducts) {
    const tier = fuelTier(`${p.fuelType} ${p.fuelTypeEnglish ?? ''}`);
    if (!tier) continue;
    if (coTierPrice[tier] === undefined || p.price < coTierPrice[tier]!) {
      coTierPrice[tier] = p.price;
    }
  }
  const compactGradesKa = [
    coTierPrice.regular ? `რეგულარი ${coTierPrice.regular.toFixed(2)}₾` : null,
    coTierPrice.premium ? `პრემიუმი ${coTierPrice.premium.toFixed(2)}₾` : null,
    coTierPrice.diesel ? `დიზელი ${coTierPrice.diesel.toFixed(2)}₾` : null,
    !coTierPrice.regular && coTierPrice.lpg ? `LPG ${coTierPrice.lpg.toFixed(2)}₾` : null,
    !coTierPrice.regular && coTierPrice.cng ? `CNG ${coTierPrice.cng.toFixed(2)}₾` : null,
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const compactGradesEn = [
    coTierPrice.regular ? `Regular ${coTierPrice.regular.toFixed(2)} GEL` : null,
    coTierPrice.premium ? `Premium ${coTierPrice.premium.toFixed(2)}` : null,
    coTierPrice.diesel ? `Diesel ${coTierPrice.diesel.toFixed(2)}` : null,
    !coTierPrice.regular && coTierPrice.lpg ? `LPG ${coTierPrice.lpg.toFixed(2)}` : null,
    !coTierPrice.regular && coTierPrice.cng ? `CNG ${coTierPrice.cng.toFixed(2)}` : null,
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const compactGradesRu = [
    coTierPrice.regular ? `Регуляр ${coTierPrice.regular.toFixed(2)}₾` : null,
    coTierPrice.premium ? `Премиум ${coTierPrice.premium.toFixed(2)}₾` : null,
    coTierPrice.diesel ? `Дизель ${coTierPrice.diesel.toFixed(2)}₾` : null,
    !coTierPrice.regular && coTierPrice.lpg ? `LPG ${coTierPrice.lpg.toFixed(2)}₾` : null,
    !coTierPrice.regular && coTierPrice.cng ? `CNG ${coTierPrice.cng.toFixed(2)}₾` : null,
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');

  const priceSnippet = validProducts
    .slice(0, 4)
    .map(
      (p) =>
        `${formatFuelProductLabel(p.fuelType, p.fuelTypeEnglish, lang)}: ${p.price.toFixed(2)}₾${
          typeof p.selfServicePrice === 'number' && p.selfServicePrice > 0
            ? ` (${lang === 'en' ? 'Self-serv.' : lang === 'ru' ? 'самообсл.' : 'თვითმომს.'} ${p.selfServicePrice.toFixed(2)}₾)`
            : ''
        }`,
    )
    .join(' · ');

  const seoTitle =
    lang === 'en'
      ? `${company.name} Fuel Prices Today${compactGradesEn ? `: ${compactGradesEn}` : minPrice ? ` — From ${minPrice.toFixed(2)} GEL/L` : ''} | FixUp`
      : lang === 'ru'
        ? `Цены ${company.name} сегодня в Грузии${compactGradesRu ? `: ${compactGradesRu}` : minPrice ? ` — от ${minPrice.toFixed(2)} ₾/л` : ''} | FixUp`
        : `${genitive} ფასები დღეს${compactGradesKa ? `: ${compactGradesKa}` : minPrice ? ` — ${minPrice.toFixed(2)}₾-დან` : ''} (${company.label}) | FixUp`;

  const seoDescription =
    lang === 'en'
      ? priceSnippet
        ? `${company.name} live fuel prices in Georgia today: ${priceSnippet}. Compare ${company.name} petrol, diesel, gas, standard & self-service rates on FixUp.`
        : `${company.name} fuel prices today in Georgia — live petrol, diesel, gas, self-service tariffs, and historical price chart.`
      : lang === 'ru'
        ? priceSnippet
          ? `Актуальные цены на топливо ${company.name} в Грузии сегодня: ${priceSnippet}. Полная таблица тарифов (стандарт и самообслуживание) на FixUp.`
          : `Цены на топливо на АЗС ${company.name} в Грузии сегодня — бензин, дизель, газ, колонки самообслуживания и история цен.`
        : priceSnippet
          ? `${company.label} საწვავი და ${genitive} ფასები დღეს (${company.name}): ${priceSnippet}. შეადარეთ ${company.label} სტანდარტული და თვითმომსახურების ტარიფები ლაივში.`
          : `${company.label} საწვავი — ${genitive} (${company.name}) საწვავის ფასები დღეს: ბენზინის, დიზელისა და გაზის ტარიფები, თვითმომსახურების ფასები და ისტორია.`;

  const companyFaqs =
    lang === 'en'
      ? [
          {
            question: `What are today's fuel prices at ${company.name} stations in Georgia?`,
            answer: priceSnippet
              ? `Current ${company.name} prices per liter: ${priceSnippet}. See the full price table on this page.`
              : `${company.name} petrol, diesel, and gas tariffs are updated daily on this page.`,
          },
          {
            question: `Does ${company.name} offer discounted Self-Service fuel prices?`,
            answer: validProducts.some((p) => typeof p.selfServicePrice === 'number' && p.selfServicePrice > 0)
              ? `Yes, ${company.name} offers discounted self-service pump prices on eligible fuels, shown in the dedicated column of the table above.`
              : `Check individual ${company.name} stations for loyalty card or self-service lane discounts, or compare all self-service networks on FixUp.`,
          },
        ]
      : lang === 'ru'
        ? [
            {
              question: `Сколько стоит топливо на заправках ${company.name} сегодня?`,
              answer: priceSnippet
                ? `Текущие тарифы ${company.name}: ${priceSnippet}. Полный прайс-лист представлен в таблице на странице.`
                : `Актуальные цены ${company.name} на бензин, дизель и газ обновляются на этой странице ежедневно.`,
            },
            {
              question: `Есть ли у ${company.name} скидка на самообслуживании (Self-Service)?`,
              answer: validProducts.some((p) => typeof p.selfServicePrice === 'number' && p.selfServicePrice > 0)
                ? `Да, на станциях самообслуживания ${company.name} действует сниженный тариф — он указан в отдельном столбце таблицы.`
                : `Наличие колонок самообслуживания и скидок по картам лояльности уточняйте на конкретной АЗС ${company.name}.`,
            },
          ]
        : [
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
        keywords={
          lang === 'en'
            ? `${company.name.toLowerCase()} fuel prices georgia, ${company.name.toLowerCase()} petrol price tbilisi, fuel prices georgia`
            : lang === 'ru'
              ? `цены ${company.name.toLowerCase()} грузия, заправки ${company.name.toLowerCase()} тбилиси, цены на бензин грузия`
              : `${genitive} ფასები, ${genitive} ფასები დღეს, ${company.label} ფასი, ${company.label} ფასები, ${company.name} ფასები, საწვავის ფასები დღეს ${company.label}, ${company.slug} fasebi`
        }
        canonical={canonicalUrl}
        url={canonicalUrl}
        noindex={!isLoading && !products.length}
      />
      <BreadcrumbSchema
        items={[
          { name: t.home, url: `https://fixup.ge${lPath('/')}` },
          { name: t.fuelPrices, url: `https://fixup.ge${lPath('/fuel-importers')}` },
          { name: lang === 'ka' ? company.label : company.name, url: canonicalUrl },
        ]}
      />
      <FAQSchema faqs={companyFaqs} />

      <div className="container mx-auto px-4 py-4 md:py-6 space-y-5">
        <div>
          <Link to={lPath("/fuel-importers")} className="text-xs text-primary underline">
            {lang === 'en'
              ? '← Compare All Fuel Importers Today'
              : lang === 'ru'
                ? '← Сравнить цены всех сетей АЗС'
                : '← ყველა კომპანიის საწვავის ფასები დღეს'}
          </Link>
          <HorizontalScroll aria-label="Heading" className="mt-3">
            <h1 className="text-xl md:text-3xl font-bold whitespace-nowrap leading-8">{title}</h1>
          </HorizontalScroll>
          <p className="text-xs text-muted-foreground mt-2">
            {lang === 'en'
              ? `${company.name} · ${validProducts.length} fuel grades · Standard & Self-Service rates`
              : lang === 'ru'
                ? `${company.name} · ${validProducts.length} видов топлива · Стандарт и самообслуживание`
                : `${company.label} (${company.name}) · ${validProducts.length} პროდუქტი · სტანდარტული და თვითმომსახურების ტარიფები`}
          </p>
        </div>

        {isLoading && !products.length && (
          <p className="mt-4" role="status">
            {t.loading}
          </p>
        )}
        {!isLoading && !products.length && (
          <p className="mt-4">
            {lang === 'en'
              ? 'Prices are temporarily unavailable.'
              : lang === 'ru'
                ? 'Данные о ценах временно недоступны.'
                : 'ფასები დროებით მიუწვდომელია.'}
          </p>
        )}

        {/* Semantic HTML Table for Google SERP Table Rich Snippets */}
        {validProducts.length > 0 && (
          <section className="rounded-2xl border bg-card p-4 md:p-5" aria-label={`${company.name} fuel price table`}>
            <h2 className="text-base md:text-lg font-bold mb-3">
              {lang === 'en'
                ? `${company.name} Price Table Today (GEL / 1 Liter)`
                : lang === 'ru'
                  ? `Таблица цен ${company.name} на сегодня (₾ / 1 литр)`
                  : `${genitive} საწვავის ფასების ცხრილი დღეს (₾ / 1 ლიტრი)`}
            </h2>
            <HorizontalScroll aria-label={`${company.name} price table`}>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-3">{lang === 'en' ? 'Fuel Type' : lang === 'ru' ? 'Вид топлива' : 'საწვავის ტიპი'}</th>
                    <th className="py-2 px-3">{lang === 'en' ? 'Octane / Spec' : lang === 'ru' ? 'Октан / стандарт' : 'ოქტანობა / სტანდარტი'}</th>
                    <th className="py-2 px-3 text-right">{lang === 'en' ? 'Standard (GEL/L)' : lang === 'ru' ? 'Стандарт (₾/л)' : 'სტანდარტული (₾/ლ)'}</th>
                    <th className="py-2 pl-3 text-right">{lang === 'en' ? 'Self-Service (GEL/L)' : lang === 'ru' ? 'Самообслуж. (₾/л)' : 'თვითმომსახურება (₾/ლ)'}</th>
                  </tr>
                </thead>
                <tbody>
                  {validProducts.map((fuel, idx) => (
                    <tr key={`${fuel.fuelType}-${idx}`} className="border-b last:border-0">
                      <td className="py-2.5 pr-3 font-semibold text-foreground">{formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{fuel.specifications || (lang === 'en' ? 'Standard' : lang === 'ru' ? 'Стандарт' : 'სტანდარტი')}</td>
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
            {lang === 'en'
              ? `${company.name} — Price Change History`
              : lang === 'ru'
                ? `${company.name} — история изменения цен`
                : `${company.label} — ფასების ცვლილების ისტორია · მეტის ნახვა`}
          </summary>
          <p className="text-xs text-muted-foreground my-3">
            {lang === 'en'
              ? 'Historical chart reflects recorded daily observations.'
              : lang === 'ru'
                ? 'График показывает зафиксированные ежедневные наблюдения цен.'
                : 'ისტორია აჩვენებს ხელმისაწვდომ დაკვირვებებს. ერთი ჩანაწერით ფასის ცვლილება ვერ განისაზღვრება; ცარიელი დღეებისთვის ფასი არ გამოითვლება.'}
          </p>
          {historyOpen && (
            <Suspense fallback={<p role="status">{t.loading}</p>}>
              <FuelPriceHistory initialCompany={company.slug as CompanyName} companyOnly />
            </Suspense>
          )}
        </details>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-xl border bg-card p-4 space-y-3" aria-label={`${company.name} FAQ`}>
          <h2 className="text-base font-bold">
            {lang === 'en'
              ? `${company.name} Fuel Prices — FAQ`
              : lang === 'ru'
                ? `Цены ${company.name} — частые вопросы`
                : `${genitive} ფასები — ხშირად დასმული კითხვები`}
          </h2>
          {companyFaqs.map((faq) => (
            <details key={faq.question} className="rounded-lg border bg-background px-3.5 py-2.5">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
              <p className="mt-2 text-xs md:text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <Link to={lPath("/fuel-prices/petrol")} className="text-primary underline">
              {lang === 'en' ? 'Petrol Prices' : lang === 'ru' ? 'Цены на бензин' : 'ბენზინის ფასების შედარება'}
            </Link>
            <Link to={lPath("/fuel-prices/premium")} className="text-primary underline">
              {lang === 'en' ? 'Premium 95 Prices' : lang === 'ru' ? 'Цены на Премиум 95' : 'პრემიუმის ფასები დღეს'}
            </Link>
            <Link to={lPath("/fuel-prices/diesel")} className="text-primary underline">
              {lang === 'en' ? 'Diesel Prices' : lang === 'ru' ? 'Цены на дизель' : 'დიზელის ფასების შედარება'}
            </Link>
            <Link to={lPath("/fuel-prices/lpg")} className="text-primary underline">
              {lang === 'en' ? 'LPG Autogas Prices' : lang === 'ru' ? 'Цены на газ (LPG)' : 'თხევადი გაზის (LPG) ფასი'}
            </Link>
            <Link to={lPath("/map/stations")} className="text-primary underline">
              {t.gasStationsMap}
            </Link>
          </div>
        </section>

        <div>
          <h2 className="text-lg font-semibold mb-2">
            {lang === 'en'
              ? 'Other Georgian Fuel Networks'
              : lang === 'ru'
                ? 'Цены других сетей АЗС Грузии'
                : 'სხვა კომპანიების საწვავის ფასები'}
          </h2>
          <FuelCompanyLinks />
        </div>
      </div>
    </Layout>
  );
}
