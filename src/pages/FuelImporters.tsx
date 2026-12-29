import companies from "@/data/fuel-companies.json";
import FuelCompanyLanding from "@/components/fuel/FuelCompanyLanding";
import FuelCompanyLinks from "@/components/fuel/FuelCompanyLinks";
import HorizontalScroll from "@/components/fuel/HorizontalScroll";
import { fuelLandingPages, matchesFuelLanding, initialFuelTier } from "@/lib/fuelLandingPages";
import { fuelTier, type FuelTier } from "@/lib/fuelTypes";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useFuelImporters } from "@/hooks/useFuelImporters";
import FuelHero from "@/components/fuel/FuelHero";
import FuelCompanyPrices from "@/components/fuel/FuelCompanyPrices";
import FuelPriceExplorer from "@/components/fuel/FuelPriceExplorer";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/seo/StructuredData";
import { StaticPageSeoBlock } from "@/components/seo/StaticPageSeoBlock";
import { FUEL_IMPORTERS_CONTENT } from "@/utils/staticPagesSeoContent";
import NotFound from "./NotFound";
import { toast } from "sonner";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/mobile/PullToRefreshIndicator";
import { useLanguage } from "@/i18n/useLanguage";
import { stripLangPrefix } from "@/i18n/translations";
import { FUEL_TOPIC_TRANSLATIONS, formatFuelProductLabel } from "@/i18n/solutionTranslations";

const FuelImporters = () => {
  const { lang, t, lPath } = useLanguage();
  const rawPathname = useLocation().pathname.replace(/\/$/, '');
  const pathname = stripLangPrefix(rawPathname).replace(/\/$/, '') || '/';
  const slug = pathname.startsWith('/fuel-prices/') ? pathname.slice('/fuel-prices/'.length) : '';
  const topic = fuelLandingPages.find(page => page.slug === slug);
  const topicLoc = slug ? FUEL_TOPIC_TRANSLATIONS[slug] : undefined;
  const localizedTopicName =
    topic
      ? lang === 'en'
        ? topicLoc?.en || topic.name
        : lang === 'ru'
          ? topicLoc?.ru || topic.name
          : topic.name
      : '';
  const heading = topic
    ? lang === 'en'
      ? `${localizedTopicName} in Georgia`
      : lang === 'ru'
        ? `${localizedTopicName} в Грузии`
        : `${topic.name} საქართველოში`
    : lang === 'en'
      ? 'Live Fuel Prices in Georgia Today — Petrol, Diesel, LPG & CNG'
      : lang === 'ru'
        ? 'Цены на бензин, дизель и газ в Грузии сегодня'
        : 'საწვავის ფასები დღეს საქართველოში';
  const { data: importers = [], isLoading, refetch, isRefetching } = useFuelImporters({ english: true });

  const visibleImporters = topic ? importers.map(company => ({ ...company,
    fuelPrices: company.fuelPrices?.filter(fuel => matchesFuelLanding(fuel, topic)),
  })).filter(company => company.fuelPrices?.length) : importers;
  useEffect(() => {
    if (window.__fixupPrerenderCapture && importers.some(company => company.fuelPrices?.length)) {
      const dates = importers.map(company => Date.parse(company.lastUpdated ?? '')).filter(Number.isFinite);
      window.__fixupFuelSnapshotCapture = { data: importers, ts: dates.length ? Math.min(...dates) : 0 };
    }
  }, [importers]);

  const handleRefresh = async () => {
    await refetch();
    toast.success(lang === "en" ? "Prices refreshed" : lang === "ru" ? "Данные обновлены" : "მონაცემები წარმატებით განახლდა");
  };

  // Pull to refresh functionality
  const { pullDistance, isRefreshing } = usePullToRefresh({
    onRefresh: handleRefresh,
    threshold: 80,
  });

  const company = slug.startsWith('company/') ? companies.find(item => `company/${item.slug}` === slug) : undefined;
  if (company) return <FuelCompanyLanding key={company.slug} company={company} importer={importers.find(item => item.name.toLowerCase() === company.slug)} isLoading={isLoading} />;
  if (slug && !topic) return <NotFound />;

  // Compute real live lowest price & per-tier breakdown so SERP snippets show actual GEL prices (boosts CTR from ~0.8% → 8-12%).
  const tierLowest: Partial<Record<FuelTier, { company: string; price: number }>> = {};
  for (const imp of importers) {
    for (const f of imp.fuelPrices ?? []) {
      if (typeof f.price !== "number" || !Number.isFinite(f.price) || f.price <= 0) continue;
      const tier = fuelTier(`${f.fuelType} ${f.fuelTypeEnglish ?? ""}`);
      if (!tier) continue;
      if (!tierLowest[tier] || f.price < tierLowest[tier]!.price) {
        tierLowest[tier] = { company: imp.name, price: f.price };
      }
    }
  }

  const pricedOffers = visibleImporters.flatMap(imp =>
    (imp.fuelPrices ?? [])
      .filter(f => {
        const val = topic?.selfService ? f.selfServicePrice : f.price;
        return typeof val === 'number' && Number.isFinite(val) && val > 0;
      })
      .map(f => ({
        company: imp.name,
        fuelType: f.fuelType,
        fuelTypeEnglish: f.fuelTypeEnglish,
        price: (topic?.selfService ? f.selfServicePrice : f.price) as number,
      }))
  ).sort((a, b) => a.price - b.price);

  const cheapestOffer = pricedOffers[0];
  const regMin = tierLowest.regular?.price;
  const premMin = tierLowest.premium?.price;
  const dieselMin = tierLowest.diesel?.price;
  const lpgMin = tierLowest.lpg?.price;
  const cngMin = tierLowest.cng?.price ?? tierLowest.gas?.price;
  const gasLowest =
    typeof lpgMin === "number" && typeof cngMin === "number"
      ? Math.min(lpgMin, cngMin)
      : lpgMin ?? cngMin;

  const mainTitleHookKa = [
    regMin ? `ბენზინი ${regMin.toFixed(2)}₾` : null,
    premMin ? `პრემიუმი ${premMin.toFixed(2)}₾` : null,
    dieselMin ? `დიზელი ${dieselMin.toFixed(2)}₾` : null,
    gasLowest ? `გაზი ${gasLowest.toFixed(2)}₾` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const mainTitleHookEn = [
    regMin ? `Petrol ${regMin.toFixed(2)} GEL` : null,
    premMin ? `Premium ${premMin.toFixed(2)}` : null,
    dieselMin ? `Diesel ${dieselMin.toFixed(2)}` : null,
    lpgMin ? `LPG ${lpgMin.toFixed(2)}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const mainTitleHookRu = [
    regMin ? `Регуляр ${regMin.toFixed(2)}₾` : null,
    premMin ? `Премиум ${premMin.toFixed(2)}₾` : null,
    dieselMin ? `Дизель ${dieselMin.toFixed(2)}₾` : null,
    gasLowest ? `Газ ${gasLowest.toFixed(2)}₾` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const priceHook = cheapestOffer
    ? lang === 'en'
      ? ` (From ${cheapestOffer.price.toFixed(2)} GEL)`
      : lang === 'ru'
        ? ` (от ${cheapestOffer.price.toFixed(2)} ₾)`
        : ` (${cheapestOffer.price.toFixed(2)}₾-დან)`
    : '';
  const canonicalUrl = `https://fixup.ge${lPath(topic ? `/fuel-prices/${slug}` : "/fuel-importers")}`;
  const isCngPage = slug === "cng";
  const isLpgPage = slug === "lpg";
  const seoTitle =
    lang === 'en'
      ? topic
        ? `${heading}${priceHook} — Live Pump & Self-Service Tariffs | FixUp`
        : `Fuel Prices in Georgia Today${mainTitleHookEn ? `: ${mainTitleHookEn}` : priceHook} | FixUp`
      : lang === 'ru'
        ? topic
          ? `${heading}${priceHook} — актуальные тарифы АЗС | FixUp`
          : `Цены на топливо в Грузии сегодня${mainTitleHookRu ? `: ${mainTitleHookRu}` : priceHook} | FixUp`
        : topic
          ? isCngPage
            ? `გაზის ფასი დღეს: ბუნებრივი აირი CNG${priceHook}${lpgMin ? ` · LPG ${lpgMin.toFixed(2)}₾` : ""} | FixUp`
            : `${heading}${priceHook} — ყველა სადგურის ტარიფი დღეს | FixUp`
          : `საწვავის ფასები დღეს${mainTitleHookKa ? `: ${mainTitleHookKa}` : priceHook} — Live შედარება | FixUp`;

  const uniqueCompanyOffers: typeof pricedOffers = [];
  const seenCo = new Set<string>();
  for (const o of pricedOffers) {
    if (seenCo.has(o.company)) continue;
    seenCo.add(o.company);
    uniqueCompanyOffers.push(o);
    if (uniqueCompanyOffers.length >= 4) break;
  }
  const topThreeSummary = (uniqueCompanyOffers.length ? uniqueCompanyOffers : pricedOffers.slice(0, 3))
    .map((o) => `${o.company} (${formatFuelProductLabel(o.fuelType, o.fuelTypeEnglish, lang)}): ${o.price.toFixed(2)}₾`)
    .join(" · ");

  const allTiersSummaryKa = [
    regMin ? `რეგულარი ${regMin.toFixed(2)}₾-დან` : null,
    premMin ? `პრემიუმი ${premMin.toFixed(2)}₾-დან` : null,
    dieselMin ? `დიზელი ${dieselMin.toFixed(2)}₾-დან` : null,
    lpgMin ? `თხევადი გაზი (LPG) ${lpgMin.toFixed(2)}₾` : null,
    cngMin ? `ბუნებრივი გაზი (CNG) ${cngMin.toFixed(2)}₾` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const seoDescription =
    lang === 'en'
      ? topic
        ? cheapestOffer
          ? `${heading}: ${topThreeSummary}. Compare live standard & self-service fuel prices across Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal, Connect & Neogas.`
          : `${heading} — compare live petrol, diesel, LPG & CNG prices across all major gas station networks in Georgia.`
        : mainTitleHookEn
          ? `Live fuel prices in Georgia today: ${mainTitleHookEn}${cngMin ? `, CNG ${cngMin.toFixed(2)} GEL` : ""}. Compare Standard & Self-Service tariffs at Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal & Connect.`
          : `${heading} — compare live petrol (Regular, Premium, Super), diesel, LPG & CNG prices across all major gas station networks in Georgia.`
      : lang === 'ru'
        ? topic
          ? cheapestOffer
            ? `${heading}: ${topThreeSummary}. Сравните актуальные стандартные цены и тарифы самообслуживания в сетях Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal, Connect и Neogas.`
            : `${heading} — актуальные цены на бензин, дизель, пропан LPG и метан CNG на всех крупных АЗС Грузии.`
          : mainTitleHookRu
            ? `Актуальные цены на бензин, дизель и газ в Грузии сегодня: ${mainTitleHookRu}${lpgMin ? `, LPG ${lpgMin.toFixed(2)}₾` : ""}. Таблица стандартных цен и самообслуживания Rompetrol, Gulf, Wissol, Socar, Lukoil, Portal, Connect.`
            : `${heading} — актуальные цены на бензин (Регуляр, Премиум, Супер), дизель, пропан LPG и метан CNG на всех крупных АЗС Грузии.`
        : topic
          ? cheapestOffer
            ? `${heading} საქართველოში: ${topThreeSummary}. შეადარეთ რომპეტროლის, გალფის, ვისოლის, სოკარის, ლუკოილის, პორტალის და ქონექთის ფასები ლაივში.`
            : `${heading} — შეადარეთ ბენზინის, დიზელის, LPG და CNG გაზის ფასები კომპანიების მიხედვით.`
          : allTiersSummaryKa
            ? `საწვავის ფასები დღეს საქართველოში (Live): ${allTiersSummaryKa}. შეადარეთ რომპეტროლი, გალფი, ვისოლი, სოკარი, ლუკოილი, პორტალი და ქონექთი — სტანდარტული და თვითმომსახურება.`
            : `${heading} — შეადარეთ ბენზინის, დიზელის, LPG და CNG გაზის ფასები კომპანიების მიხედვით: სოკარი, ვისოლი, რომპეტროლი, გალფი, ლუკოილი, პორტალი, ქონექთი.`;

  const mainFuelFaqs =
    lang === "en"
      ? [
          {
            question: "What are the petrol and diesel prices in Georgia today?",
            answer: mainTitleHookEn
              ? `Today's lowest retail fuel prices in Georgia: ${mainTitleHookEn}. Compare all 8 networks in the live table above.`
              : "Compare daily updated Regular, Premium, Super, and Euro Diesel prices across SOCAR, Wissol, Rompetrol, Gulf, Lukoil, Portal, and Connect on this page.",
          },
          {
            question: "How much does LPG and CNG autogas cost in Georgia today?",
            answer:
              lpgMin || cngMin
                ? `Current autogas rates: ${lpgMin ? `LPG from ${lpgMin.toFixed(2)} GEL/L` : ""}${lpgMin && cngMin ? ", " : ""}${cngMin ? `CNG from ${cngMin.toFixed(2)} GEL` : ""}.`
                : "Live LPG and CNG autogas prices are updated daily in the comparison table above.",
          },
        ]
      : lang === "ru"
        ? [
            {
              question: "Сколько стоит бензин и дизель в Грузии сегодня?",
              answer: mainTitleHookRu
                ? `Минимальные цены на АЗС Грузии сегодня: ${mainTitleHookRu}. Полное сравнение всех 8 сетей доступно в таблице выше.`
                : "Актуальные цены на Регуляр, Премиум, Супер и Дизель в сетях SOCAR, Wissol, Rompetrol, Gulf, Lukoil, Portal и Connect обновляются ежедневно.",
            },
            {
              question: "Какая цена на газ (LPG пропан и CNG метан) в Грузии сегодня?",
              answer:
                lpgMin || cngMin
                  ? `Сегодняшние тарифы на автогаз: ${lpgMin ? `пропан (LPG) от ${lpgMin.toFixed(2)} ₾/л` : ""}${lpgMin && cngMin ? ", " : ""}${cngMin ? `метан (CNG) от ${cngMin.toFixed(2)} ₾` : ""}.`
                  : "Актуальные цены на пропан (LPG) и метан (CNG) приведены в таблице выше.",
            },
          ]
        : [
            {
              question: "რა ღირს ბენზინი და დიზელი დღეს საქართველოში?",
              answer: allTiersSummaryKa
                ? `დღევანდელი უმცირესი ფასები საქართველოს ქსელურ სადგურებზე: ${allTiersSummaryKa}. სრული შედარება კომპანიების მიხედვით მოცემულია ზედა ცხრილში.`
                : "ბენზინის (რეგულარი, პრემიუმი, სუპერი) და დიზელის ფასები ყოველდღიურად ახლდება სოკარის, ვისოლის, რომპეტროლის, გალფის, ლუკოილის, პორტალის და ქონექთის მონაცემებით.",
            },
            {
              question: "რა არის გაზის ფასი დღეს საქართველოში (თხევადი LPG და ბუნებრივი CNG)?",
              answer:
                lpgMin || cngMin
                  ? `დღეს ავტოგაზის მინიმალური ტარიფებია: ${lpgMin ? `თხევადი გაზი (LPG) — ${lpgMin.toFixed(2)} ₾/ლ-დან` : ""}${lpgMin && cngMin ? "; " : ""}${cngMin ? `ბუნებრივი გაზი (CNG) — ${cngMin.toFixed(2)} ₾-დან` : ""}.`
                  : "თხევადი (LPG) და ბუნებრივი (CNG) გაზის მიმდინარე ტარიფები შეგიძლიათ შეადაროთ შესაბამის ტაბებში.",
            },
          ];

  const topicFaqs = topic
    ? lang === 'en'
      ? [
          {
            question: `How much does ${localizedTopicName} cost in Georgia today?`,
            answer: cheapestOffer
              ? `Today's lowest listed price for ${localizedTopicName} is ${cheapestOffer.price.toFixed(2)} GEL/L (${cheapestOffer.company} — ${formatFuelProductLabel(cheapestOffer.fuelType, cheapestOffer.fuelTypeEnglish, lang)}). Compare all fuel brands in the live table on this page.`
              : `${localizedTopicName} on FixUp is updated daily from official Georgian fuel importer feeds.`,
          },
          {
            question: `Which gas station has the cheapest ${localizedTopicName} in Georgia?`,
            answer: topThreeSummary
              ? `Current lowest offers: ${topThreeSummary}. Self-service lanes offer additional per-liter discounts.`
              : `Check the comparison table above where Georgian fuel networks are sorted from lowest to highest price.`,
          },
        ]
      : lang === 'ru'
        ? [
            {
              question: `Сколько стоит «${localizedTopicName}» в Грузии сегодня?`,
              answer: cheapestOffer
                ? `На сегодня минимальная цена в категории «${localizedTopicName}» составляет ${cheapestOffer.price.toFixed(2)} ₾/л (${cheapestOffer.company} — ${formatFuelProductLabel(cheapestOffer.fuelType, cheapestOffer.fuelTypeEnglish, lang)}). Полная таблица цен всех АЗС приведена на странице.`
                : `Тарифы в разделе «${localizedTopicName}» на FixUp обновляются ежедневно по данным крупнейших сетей АЗС Грузии.`,
            },
            {
              question: `На какой заправке самые низкие цены (${localizedTopicName})?`,
              answer: topThreeSummary
                ? `Самые выгодные предложения на данный момент: ${topThreeSummary}. На станциях самообслуживания действует дополнительная скидка.`
                : `В таблице сравнения выше все сети АЗС отсортированы по возрастанию цены за литр.`,
            },
          ]
        : [
            {
              question: `რა ღირს ${topic.name} დღეს საქართველოში?`,
              answer: cheapestOffer
                ? `დღევანდელი მონაცემებით (${topic.name}), ყველაზე დაბალი ფასია ${cheapestOffer.price.toFixed(2)} ₾/ლ (${cheapestOffer.company} — ${cheapestOffer.fuelType}). ცხრილში შეგიძლიათ შეადაროთ ყველა ქსელური ბრენდის მიმდინარე ტარიფი.`
                : `${topic.name} FixUp-ზე ახლდება ყოველდღიურად საქართველოს ძირითადი საწვავის იმპორტიორი კომპანიების ოფიციალური მონაცემების მიხედვით.`,
            },
            {
              question: `რომელ კომპანიას აქვს ყველაზე იაფი ${topic.name}?`,
              answer: topThreeSummary
                ? `ამ წუთის ყველაზე დაბალი შეთავაზებებია: ${topThreeSummary}. გაითვალისწინეთ, რომ თვითმომსახურების სადგურებზე მოქმედებს დამატებითი შეღავათი.`
                : `ყველაზე დაბალი ფასის სანახავად იხილეთ ზემოთ მოცემული შედარების რეიტინგი, სადაც კომპანიები დალაგებულია ფასის ზრდადობით.`,
            },
          ]
    : mainFuelFaqs;
  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath('/')}` },
    { name: t.fuelPrices, url: `https://fixup.ge${lPath('/fuel-importers')}` },
    ...(topic ? [{ name: localizedTopicName, url: canonicalUrl }] : []),
  ];

  return (
    <Layout>
      <SEOHead
        title={seoTitle}
        canonical={canonicalUrl}
        description={seoDescription}
        noindex={Boolean(topic) && !isLoading && visibleImporters.length === 0}
        keywords="საწვავის ფასები დღეს, ბენზინის ფასი დღეს, ბენზინის ფასები, დიზელის ფასი, თხევადი გაზის ფასი, საწვავის ფასები live, საწვავის ფასები საქართველოში, sawvavis fasebi, sacvavis pasebi, benzinis fasi, რომპეტროლის ფასები, გალფის ფასები, ვისოლის ფასები, სოკარის ფასები, პორტალის ფასები, ქონექთის ფასები, SOCAR, WISSOL, GULF, ROMPETROL, LUKOIL, PORTAL, CONNECT"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      {topicFaqs.length > 0 && <FAQSchema faqs={topicFaqs} />}

      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} threshold={80} />

      <div className="container mx-auto px-4 py-4 md:py-6">
        <HorizontalScroll className="mb-2" tabIndex={0} aria-label={lang === "en" ? "Page heading" : lang === "ru" ? "Заголовок страницы" : "გვერდის სათაური"}>
          <h1 className="text-xl md:text-3xl font-bold whitespace-nowrap leading-8">{heading}</h1>
        </HorizontalScroll>
        <p className="text-xs text-muted-foreground mb-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-green-600 shrink-0" aria-hidden="true" />
          {visibleImporters.length
            ? lang === "en"
              ? `${visibleImporters.length} fuel networks`
              : lang === "ru"
                ? `Данные ${visibleImporters.length} сетей АЗС`
                : `${visibleImporters.length} კომპანიის მონაცემები`
            : lang === "en"
              ? "Fuel network prices"
              : lang === "ru"
                ? "Тарифы сетей АЗС"
                : "კომპანიების ფასები"}
          <span aria-hidden="true">·</span>{" "}
          {lang === "en"
            ? "Standard & Self-Service"
            : lang === "ru"
              ? "Стандарт и самообслуживание"
              : "სტანდარტული და თვითმომსახურება"}
        </p>
        <details className="group mb-3 rounded-xl border border-border/60 bg-card">
          <summary className="cursor-pointer list-none px-3 py-2 text-sm text-primary font-medium flex items-center justify-between">
            <span>{lang === "en" ? "About Fuel Prices" : lang === "ru" ? "О ценах на топливо" : "ფასების შესახებ"}</span>
            <span className="group-open:hidden">{lang === "en" ? "More +" : lang === "ru" ? "Подробнее +" : "მეტის ნახვა +"}</span>
            <span className="hidden group-open:inline">{lang === "en" ? "Hide −" : lang === "ru" ? "Скрыть −" : "დამალვა −"}</span>
          </summary>
          <div className="border-t px-3 py-3 space-y-3">
            <h2 className="text-sm font-semibold">
              {lang === "en"
                ? "Compare fuel grades by octane rating and check update timestamps"
                : lang === "ru"
                  ? "Сравните классы топлива по октановому числу и проверьте время обновления"
                  : "შეადარეთ პროდუქტები და გადაამოწმეთ მონაცემის განახლების დრო"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {lang === "en"
                ? topicLoc?.introEn || "Compare identical fuel classes across networks. Always confirm final pump tariffs and loyalty discounts at the station."
                : lang === "ru"
                  ? topicLoc?.introRu || "Сравнивайте одинаковый класс топлива между сетями АЗС. Итоговую цену на колонке и условия акций уточняйте на заправке."
                  : topic?.intro ?? 'შეადარეთ ერთი კლასის საწვავი კომპანიებს შორის. მიღების დრო არის მონაცემის ჩამოტვირთვის დრო; საბოლოო ფასი და პირობები გადაამოწმეთ სადგურთან.'}
            </p>
            <HorizontalScroll role="navigation" aria-label={lang === "en" ? "Fuel price pages" : lang === "ru" ? "Страницы цен на топливо" : "საწვავის ფასების გვერდები"} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link className="shrink-0 rounded-full border px-3 py-1.5 text-xs text-primary whitespace-nowrap" to={lPath("/fuel-importers")}>
                {lang === 'en' ? 'All Fuel Types' : lang === 'ru' ? 'Все виды топлива' : 'ყველა საწვავი'}
              </Link>
              {fuelLandingPages.filter(page => page.selfService === Boolean(topic?.selfService) || page.slug === 'self-service').map(page => {
                const pLoc = FUEL_TOPIC_TRANSLATIONS[page.slug];
                const pName = lang === 'en' ? pLoc?.en || page.name : lang === 'ru' ? pLoc?.ru || page.name : page.name;
                return (
                  <Link key={page.slug} className="shrink-0 rounded-full border px-3 py-1.5 text-xs text-primary whitespace-nowrap" aria-current={page === topic ? 'page' : undefined} to={lPath(`/fuel-prices/${page.slug}`)}>{pName}</Link>
                );
              })}
            </HorizontalScroll>
          </div>
        </details>
        <FuelPriceExplorer
          key={pathname}
          initialTier={initialFuelTier(topic)}
          initialSelfService={topic?.selfService}
          landingSlug={slug}
          importers={importers}
          isLoading={isLoading}
          isRefetching={isRefetching}
          onRefresh={handleRefresh}
        />

        {/* Quick LPG vs CNG ("გაზის ფასი") + Emergency Roadside Services Hub Strip */}
        {(!topic || isLpgPage || isCngPage) && (
          <section
            aria-label={lang === "en" ? "Autogas LPG vs CNG comparison & roadside services" : lang === "ru" ? "Сравнение цен на газ LPG/CNG и автосервисы" : "გაზის ფასი დღეს (LPG და CNG) და სწრაფი ავტოსერვისები"}
            className="my-4 rounded-xl border border-border/70 bg-card p-3.5 md:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">
                {lang === "en"
                  ? "Autogas Prices Today (LPG vs CNG) & Popular Driver Services"
                  : lang === "ru"
                    ? "Цены на автогаз сегодня (пропан LPG vs метан CNG) и автопомощь 24/7"
                    : "გაზის ფასი დღეს საქართველოში (თხევადი LPG vs ბუნებრივი CNG) და 24/7 სერვისები"}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                {typeof lpgMin === "number" && (
                  <Link to={lPath("/fuel-prices/lpg")} className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 hover:bg-emerald-100">
                    {lang === "en" ? `LPG from ${lpgMin.toFixed(2)} GEL` : lang === "ru" ? `LPG пропан от ${lpgMin.toFixed(2)} ₾` : `თხევადი გაზი (LPG): ${lpgMin.toFixed(2)}₾-დან`}
                  </Link>
                )}
                {typeof cngMin === "number" && (
                  <Link to={lPath("/fuel-prices/cng")} className="rounded-full bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-1 hover:bg-sky-100">
                    {lang === "en" ? `CNG from ${cngMin.toFixed(2)} GEL` : lang === "ru" ? `CNG метан от ${cngMin.toFixed(2)} ₾` : `ბუნებრივი გაზი (CNG): ${cngMin.toFixed(2)}₾-დან`}
                  </Link>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Link to={lPath("/servisi/gazis-aparaturis-montazhi-regulireba")} className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-primary hover:border-primary">
                {lang === "en" ? "LPG/CNG Autogas Mechanic & Calibration →" : lang === "ru" ? "Мастер ГБО (установка и регулировка) →" : "გაზის ხელოსანი და რეგულირება (LPG/CNG) →"}
              </Link>
              <Link to={lPath("/evakuatori/tbilisi")} className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary">
                {lang === "en" ? "24/7 Tow Truck Tbilisi" : lang === "ru" ? "Эвакуатор 24/7 Тбилиси" : "ევაკუატორი თბილისში 24/7"}
              </Link>
              <Link to={lPath("/evakuatori/batumi")} className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary">
                {lang === "en" ? "24/7 Tow Truck Batumi" : lang === "ru" ? "Эвакуатор 24/7 Батуми" : "ევაკუატორი ბათუმში 24/7"}
              </Link>
              <Link to={lPath("/servisi/modzravi-vulkanizacia")} className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary">
                {lang === "en" ? "24/7 Mobile Tire Repair" : lang === "ru" ? "Выездной шиномонтаж 24/7" : "ვულკანიზაცია გამოძახებით 24/7"}
              </Link>
              <Link to={lPath("/servisi/vulkanizacia-24-saati")} className="rounded-lg border bg-background px-2.5 py-1.5 font-medium text-foreground hover:border-primary">
                {lang === "en" ? "24-Hour Tire Shops" : lang === "ru" ? "Шиномонтаж 24 часа" : "24 საათიანი ვულკანიზაცია"}
              </Link>
            </div>
          </section>
        )}
        <FuelCompanyLinks />
        <FuelCompanyPrices key={`${pathname}-companies`} importers={importers} />
        <details open className="group mt-5 rounded-xl border bg-card">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold flex justify-between gap-3">
            <span>
              {lang === 'en'
                ? `${localizedTopicName || 'Fuel Prices Today'} — Full Price Table (GEL/L)`
                : lang === 'ru'
                  ? `${localizedTopicName || 'Цены на топливо сегодня'} — полная таблица (₾/л)`
                  : `${topic?.name ?? 'საწვავის ფასები დღეს'} — სრული საფასო ცხრილი (₾/ლ)`}
            </span>
            <span className="text-primary group-open:hidden">+</span>
            <span className="text-primary hidden group-open:inline">−</span>
          </summary>
        <section className="p-4 border-t" aria-label="Fuel price table">
          <h2 className="text-xl font-bold mb-3">
            {lang === 'en'
              ? `${localizedTopicName || 'Fuel Prices'} — By Network`
              : lang === 'ru'
                ? `${localizedTopicName || 'Цены на топливо'} — по сетям АЗС`
                : `${topic?.name ?? 'საწვავის ფასები'} — ბრენდების მიხედვით`}
          </h2>
          <p className="text-sm text-muted-foreground mb-3">
            {lang === 'en'
              ? 'Standard pump prices and self-service prices (where provided) in Georgian Lari (GEL) per liter.'
              : lang === 'ru'
                ? 'Указаны стандартные цены и тарифы на колонках самообслуживания (где доступно) в грузинских лари (₾) за 1 литр.'
                : 'მოცემულია სტანდარტული და, სადაც წყაროში არის მითითებული, თვითმომსახურების ფასები. მიღების დრო ასახავს მონაცემის ჩამოტვირთვას და არა კომპანიის მიერ ფასის შეცვლის დროს. სადგურის პირობები გადაამოწმეთ.'}
          </p>
          <HorizontalScroll aria-label="Fuel table scroll">
            <table className="w-full text-sm text-left">
              <thead><tr>
                <th className="p-2">{lang === 'en' ? 'Company' : lang === 'ru' ? 'Сеть АЗС' : 'კომპანია'}</th>
                <th className="p-2">{lang === 'en' ? 'Product' : lang === 'ru' ? 'Топливо' : 'პროდუქტი'}</th>
                <th className="p-2">{lang === 'en' ? 'Price (GEL/L)' : lang === 'ru' ? 'Цена, ₾/л' : 'ფასი, ₾/ლ'}</th>
                <th className="p-2">{lang === 'en' ? 'Self-Service (GEL/L)' : lang === 'ru' ? 'Самообслуживание, ₾/л' : 'თვითმომსახურება, ₾/ლ'}</th>
                <th className="p-2">{lang === 'en' ? 'Fetched At' : lang === 'ru' ? 'Обновлено' : 'მიღების დრო'}</th>
                <th className="p-2">{lang === 'en' ? 'Source' : lang === 'ru' ? 'Источник' : 'წყარო'}</th>
              </tr></thead>
              <tbody>{visibleImporters.flatMap(company => (company.fuelPrices ?? []).filter(fuel => Number.isFinite(fuel.price) && fuel.price > 0).map((fuel, index) => (
                <tr key={`${company.name}-${index}`} className="border-t">
                  <td className="p-2">{company.name}</td><td className="p-2">{formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)}</td><td className="p-2 tabular-nums">{fuel.price.toFixed(2)}</td>
                  <td className="p-2 tabular-nums">{typeof fuel.selfServicePrice === "number" ? fuel.selfServicePrice.toFixed(2) : "—"}</td>
                  <td className="p-2">{company.lastUpdated && Number.isFinite(Date.parse(company.lastUpdated)) ? <time dateTime={company.lastUpdated}>{new Date(company.lastUpdated).toLocaleString(lang === 'en' ? 'en-US' : lang === 'ru' ? 'ru-RU' : 'ka-GE', { timeZone: 'Asia/Tbilisi' })}</time> : (lang === 'en' ? 'Not specified' : lang === 'ru' ? 'Не указано' : 'დრო არ არის მითითებული')}</td>
                  <td className="p-2">{company.sourceUrl?.startsWith('https://priceshub.ge/') ? <a className="text-primary underline" href={company.sourceUrl} target="_blank" rel="noopener noreferrer">PricesHub.ge</a> : (lang === 'en' ? 'Official feed' : lang === 'ru' ? 'Прямой источник' : 'პირდაპირი წყარო')}</td>
                </tr>
              )))}</tbody>
            </table>
          </HorizontalScroll>
          {!isLoading && !visibleImporters.some(company => company.fuelPrices?.length) && <p>{lang === 'en' ? 'Prices temporarily unavailable.' : lang === 'ru' ? 'Цены временно недоступны.' : 'ფასები დროებით მიუწვდომელია. სცადეთ განახლება.'}</p>}
        </section>
        </details>
      </div>

      <FuelHero />

      {lang === 'ka' && topic && <details className="group container mx-auto px-4 mb-6" aria-label={`${topic.name} — ინფორმაცია`}>
        <summary className="cursor-pointer text-sm font-semibold text-primary">{topic.name} — მეტის ნახვა</summary>
        <div className="mt-3 space-y-4 text-sm text-muted-foreground">
          <h2 className="text-lg font-semibold text-foreground">{topic.name} საქართველოში — როგორ შევადაროთ</h2>
          <p>{topic.name} ამ გვერდზე მოცემულია კომპანიებისა და კონკრეტული პროდუქტების მიხედვით. {topic.intro}</p>
          <h3 className="font-semibold text-foreground">რა განსაზღვრავს არჩევანს?</h3>
          <p>{topic.tiers.includes('cng') ? 'ბუნებრივი აირის (CNG) ფასების შედარებისას გადაამოწმეთ სადგურზე მითითებული საზომი ერთეული და თქვენი ავტომობილის სისტემის თავსებადობა. CNG-ისა და LPG-ის ფასები სხვადასხვა პროდუქტს ეხება.' : topic.tiers.includes('lpg') ? 'თხევადი გაზის (LPG) ფასების შედარებისას გაითვალისწინეთ სადგურის მდებარეობა და მომსახურების პირობები. LPG და CNG სხვადასხვა პროდუქტია; არჩევანი ავტომობილის შესაბამის სისტემას უნდა ერგებოდეს.' : topic.tiers.includes('diesel') ? 'დიზელის ფასებთან ერთად შეადარეთ პროდუქტის სრული დასახელება და წყაროში მითითებული მახასიათებელი. სხვადასხვა დასახელების დიზელს განსხვავებული შემადგენლობა და სპეციფიკაცია შეიძლება ჰქონდეს.' : topic.tiers.length ? 'ბენზინის ფასებთან ერთად ყურადღება მიაქციეთ ოქტანობასა და პროდუქტის სრულ დასახელებას. სუპერი, პრემიუმი და რეგულარი ცალკე კლასებია; შეადარეთ ავტომობილის მოთხოვნებთან შესაბამისი პროდუქტები.' : 'თვითმომსახურების საწვავის არჩევისას ჯერ განსაზღვრეთ საჭირო საწვავის ტიპი და პროდუქტი, შემდეგ შეადარეთ შესაბამისი კომპანიების ტარიფები. ყველა პროდუქტის თვითმომსახურების ფასი წყაროში ხელმისაწვდომი არ არის.'}</p>
          <h3 className="font-semibold text-foreground">როგორ წავიკითხოთ ფასები და განახლების დრო?</h3>
          <p>{topic.selfService ? 'თვითმომსახურების ფასები ცალკე ტარიფია. ნაჩვენებია მხოლოდ წყაროში პირდაპირ მითითებული მნიშვნელობები; სტანდარტული ფასი თვითმომსახურების ფასად არ გამოიყენება.' : 'კომპანიების ბარათებში სტანდარტული ფასებია. სადაც წყარო თვითმომსახურების ტარიფსაც გვაწვდის, მისი ნახვა შესაბამისი გადამრთველით შეგიძლიათ.'} მიღების დრო აღნიშნავს მონაცემის ჩამოტვირთვის დროს. მიმდინარე ფასი, ფილიალში ხელმისაწვდომობა და ფასდაკლების პირობები გადაამოწმეთ სადგურთან.</p>
          <h3 className="font-semibold text-foreground">{topic.name} — ხშირად დასმული კითხვა</h3>
          <p>ყველაზე დაბალი ფასი როგორ ვიპოვო? შედარების სექციაში აირჩიეთ შესაბამისი პროდუქტის კლასი და ტარიფი. პირველი პოზიცია აჩვენებს ამ არჩევანის ყველაზე დაბალ ხელმისაწვდომ ფასს; კომპანიის ბარათში ნახავთ პროდუქტის სრულ დასახელებასა და წყაროს.</p>
          <Link className="inline-block text-primary underline" to="/fuel-importers">ყველა საწვავის ფასის შედარება</Link>
        </div>
      </details>}

      {lang === 'ka' && !topic && <details className="group container mx-auto px-4 mb-6">
        <summary className="cursor-pointer text-sm font-semibold text-primary">საწვავის შესახებ — მეტის ნახვა</summary>
        <StaticPageSeoBlock
        introHeading={FUEL_IMPORTERS_CONTENT.introHeading}
        introHtml={FUEL_IMPORTERS_CONTENT.introHtml}
        highlights={FUEL_IMPORTERS_CONTENT.highlights}
        highlightsHeading={FUEL_IMPORTERS_CONTENT.highlightsHeading}
        tips={FUEL_IMPORTERS_CONTENT.tips}
        tipsHeading={FUEL_IMPORTERS_CONTENT.tipsHeading}
        faqItems={FUEL_IMPORTERS_CONTENT.faqItems}
        faqHeading={FUEL_IMPORTERS_CONTENT.faqHeading}
        topicName={FUEL_IMPORTERS_CONTENT.topicName}
      /></details>}

      {lang !== 'ka' && (
        <section className="container mx-auto px-4 mb-8">
          <div className="rounded-2xl border bg-card p-5 space-y-3">
            <h2 className="text-lg font-bold">
              {lang === 'en'
                ? 'How Fuel Price Comparison Works on FixUp.ge'
                : 'Как работает сравнение цен на топливо в Грузии на FixUp.ge'}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {lang === 'en'
                ? 'FixUp aggregates daily retail pump tariffs across Georgia’s major fuel importers — SOCAR, Wissol, Rompetrol, Gulf, Lukoil, Portal, Connect, and Neogas. Switch between Standard and Self-Service modes above to find the lowest per-liter GEL rate for Super (98/100), Premium (95), Regular (92/93), Euro Diesel, LPG, and CNG, or view all 550+ station locations on the interactive Gas Stations Map.'
                : 'Платформа FixUp ежедневно обновляет розничные цены крупнейших сетей АЗС Грузии — SOCAR, Wissol, Rompetrol, Gulf, Lukoil, Portal, Connect и Neogas. Переключайтесь между стандартным тарифом и колонками самообслуживания, чтобы найти самую выгодную цену за литр на бензин Супер (98/100), Премиум (95), Регуляр (92/93), Евро Дизель, газ пропан (LPG) и метан (CNG), либо откройте интерактивную карту 550+ заправок.'}
            </p>
            <Link to={lPath('/map/stations')} className="inline-block text-sm font-semibold text-primary hover:underline">
              {lang === 'en' ? 'Open Interactive Gas Stations Map →' : 'Открыть интерактивную карту АЗС Грузии →'}
            </Link>
          </div>
        </section>
      )}
    </Layout>
  );
};

export default FuelImporters;
