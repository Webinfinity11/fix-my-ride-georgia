import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Clock, Loader2, MapPin, PhoneCall, ShieldCheck, Truck } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/seo/StructuredData";
import { Button } from "@/components/ui/button";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { CITIES, getCityBySlug } from "@/utils/locationCatalogue";
import { SEO_SOLUTIONS } from "@/data/seo-solutions";
import { supabase } from "@/integrations/supabase/client";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";
import { useLanguage } from "@/i18n/useLanguage";
import { getLocalizedSolution } from "@/i18n/solutionTranslations";
import NotFound from "@/pages/NotFound";

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

const EVACUATOR_TARIFFS_BY_LANG = {
  ka: [
    {
      title: "სტანდარტული ევაკუატორი (სედანი / ჰეჩბეკი)",
      price: "50 ₾ – 80 ₾",
      desc: "ქალაქის ფარგლებში სტანდარტული მსუბუქი ავტომობილის უსაფრთხო გადაყვანა ჯალამბარით.",
    },
    {
      title: "ჯიპი, კროსოვერი და მიკროავტობუსი",
      price: "70 ₾ – 120 ₾",
      desc: "მძიმეწონიანი SUV-ების, პიკაპებისა და კომერციული მიკროავტობუსების ტრანსპორტირება.",
    },
    {
      title: "ამწე-მანიპულატორი („ობობა“ ევაკუატორი)",
      price: "100 ₾ – 160 ₾",
      desc: "ბლოკირებული საჭის, გაჭედილი კოლოფის, ჩავარდნილი ან ავარიული ავტომობილის ამოყვანა-გადაყვანა.",
    },
    {
      title: "საქალაქთაშორისო გადაყვანა მთელ საქართველოში",
      price: "1.5 ₾ – 2.2 ₾ / კმ",
      desc: "თბილისი, ბათუმი, ქუთაისი, რუსთავი, ფოთი, გორი, ზუგდიდი, კახეთი და ცენტრალური ავტობანი 24/7.",
    },
  ],
  en: [
    {
      title: "Standard Flatbed Tow Truck (Sedan / Hatchback)",
      price: "50 – 80 GEL",
      desc: "Safe winch-loaded flatbed towing within city limits for passenger cars and hybrids.",
    },
    {
      title: "SUV, Crossover, EV & Minivan Towing",
      price: "70 – 120 GEL",
      desc: "Heavy-duty flatbed recovery for full-size SUVs, electric vehicles, pickups, and commercial vans.",
    },
    {
      title: "Crane Manipulator ('Spider' Tow Truck)",
      price: "100 – 160 GEL",
      desc: "Overhead crane loading for locked steering/gearboxes, AWD/EV wheels, ditches, or collision recovery.",
    },
    {
      title: "Long-Distance Intercity Towing Across Georgia",
      price: "1.5 – 2.2 GEL / km",
      desc: "24/7 transport between Tbilisi, Batumi, Kutaisi, Rustavi, Poti, Gori, Gudauri, Kakheti & highways.",
    },
  ],
  ru: [
    {
      title: "Стандартный эвакуатор (седан / хэтчбек)",
      price: "50 – 80 ₾",
      desc: "Бережная погрузка лебёдкой на платформу в черте города для легковых автомобилей и гибридов.",
    },
    {
      title: "Внедорожник, кроссовер, электромобиль и минивэн",
      price: "70 – 120 ₾",
      desc: "Эвакуация тяжёлых SUV, пикапов, электромобилей и коммерческих микроавтобусов.",
    },
    {
      title: "Кран-манипулятор (эвакуатор «паук»)",
      price: "100 – 160 ₾",
      desc: "Погрузка авто с заблокированным рулём или АКПП, зажатых на парковке, из кювета или после ДТП.",
    },
    {
      title: "Междугородняя эвакуация по всей Грузии",
      price: "1.5 – 2.2 ₾ / км",
      desc: "Перевозка авто 24/7: Тбилиси, Батуми, Кутаиси, Рустави, Поти, Гори, Гудаури, Кахетия и автобан.",
    },
  ],
} as const;

export default function EvacuatorLanding() {
  const { citySlug } = useParams<{ citySlug?: string }>();
  const city = citySlug ? getCityBySlug(citySlug) : null;
  const { lang, t, lPath, translateCity, translateCityLocative } = useLanguage();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [state, setState] = useState<{ sending: boolean; error: string; done: boolean }>({
    sending: false,
    error: "",
    done: false,
  });

  if (citySlug && !city) return <NotFound />;

  const cityDisplay = city ? translateCity(city.slug) : "";
  const locative = city
    ? translateCityLocative(city.slug)
    : lang === "en"
      ? "in Tbilisi & across Georgia"
      : lang === "ru"
        ? "в Тбилиси и по всей Грузии"
        : "თბილისში და მთელ საქართველოში";

  const basePath = `/evakuatori${city ? `/${city.slug}` : ""}`;
  const canonical = `https://fixup.ge${lPath(basePath)}`;

  const h1 =
    lang === "en"
      ? city
        ? `24/7 Tow Truck ${locative} — Fast Flatbed & Crane Recovery`
        : "24/7 Tow Truck in Tbilisi & Georgia — Fast Emergency Roadside Towing"
      : lang === "ru"
        ? city
          ? `Эвакуатор 24/7 ${locative} — быстрая подача от 50 ₾`
          : "Эвакуатор 24/7 в Тбилиси и по всей Грузии — подача за 20–35 минут"
        : city
          ? `ევაკუატორი ${city.locative} 24/7 — სწრაფი გამოძახება იაფად`
          : "ევაკუატორი 24/7 თბილისში და საქართველოში — სწრაფი გამოძახება";

  const metaTitle =
    lang === "en"
      ? city
        ? `24/7 Tow Truck ${locative} (From 50 GEL) — Arrival in 20–30 Min | FixUp`
        : "24/7 Tow Truck in Tbilisi & Georgia — Flatbed & Crane Towing From 50 GEL | FixUp"
      : lang === "ru"
        ? city
          ? `Эвакуатор ${locative} 24/7 недорого (от 50 ₾) — подача 20–30 мин | FixUp`
          : "Эвакуатор 24/7 в Тбилиси и Грузии — дёшево, платформа и манипулятор | FixUp"
        : city
          ? `ევაკუატორი ${city.locative} 24/7 (50₾-დან) — გამოძახება 20-30 წუთში | FixUp`
          : "ევაკუატორი 24/7 თბილისში და საქართველოში (50₾-დან) — ობობა, პლატფორმა | FixUp";

  const metaDescription =
    lang === "en"
      ? `Order a 24/7 emergency tow truck ${locative}. Standard flatbed & crane manipulator towing from 50 GEL, 20–35 min arrival + direct delivery to a verified repair shop. Call: ${OFFICIAL_PHONE_DISPLAY}.`
      : lang === "ru"
        ? `Срочный вызов эвакуатора ${locative} 24/7. Эвакуатор-платформа и кран-манипулятор («паук») от 50 ₾, подача за 20–35 минут и подбор профильного СТО. Звоните: ${OFFICIAL_PHONE_DISPLAY}.`
        : `სასწრაფო ევაკუატორის გამოძახება (evakuatori 24/7) ${locative}. სტანდარტული და ობობა ევაკუატორი 50₾-დან, 20–30 წთ-ში მისვლა და სახელოსნოს უფასო შერჩევა. ტელ: ${OFFICIAL_PHONE_DISPLAY}.`;

  const keywords =
    lang === "en"
      ? `tow truck ${cityDisplay || "tbilisi"}, 24/7 towing georgia, flatbed tow truck ${cityDisplay || "tbilisi"}, roadside assistance georgia`
      : lang === "ru"
        ? `эвакуатор ${cityDisplay || "тбилиси"}, эвакуатор 24/7 грузия, вызвать эвакуатор ${locative}, манипулятор паук тбилиси`
        : `ევაკუატორი ${city ? city.name : "თბილისი"}, evakuatori 24/7, evakuatori gamodzaxebit, ევაკუატორი 24/7, ევაკუატორი იაფად, ობობა ევაკუატორი, ევაკუატორის გამოძახება ${city ? city.locative : "საქართველოში"}`;

  const breadcrumbs = [
    { name: t.home, url: `https://fixup.ge${lPath("/")}` },
    { name: t.emergency247, url: `https://fixup.ge${lPath("/servisi")}` },
    ...(city
      ? [
          { name: t.evacuator247, url: `https://fixup.ge${lPath("/evakuatori")}` },
          { name: cityDisplay, url: canonical },
        ]
      : [{ name: t.evacuator247, url: canonical }]),
  ];

  const faqs =
    lang === "en"
      ? [
          {
            question: `How fast can a tow truck arrive ${city ? locative : "in Tbilisi"}?`,
            answer: `Average tow truck arrival time ${city ? locative : "in Tbilisi and major Georgian cities"} is 20–35 minutes. Call ${OFFICIAL_PHONE_DISPLAY} directly and our operator will dispatch the nearest flatbed unit.`,
          },
          {
            question: "How much does a tow truck cost in Georgia?",
            answer:
              "Standard city flatbed towing starts at 50–80 GEL for sedans, 70–120 GEL for SUVs/EVs/vans, 100–160 GEL for crane-manipulator ('spider') recovery, and 1.5–2.2 GEL/km for intercity transport.",
          },
          {
            question: "Can you also recommend a verified repair shop to deliver my car to?",
            answer:
              "Yes! Unlike standalone towing operators, FixUp matches your car problem with a verified specialist workshop first so the tow truck delivers your car directly to the right mechanic.",
          },
          {
            question: "Can you tow an automatic, hybrid, or EV with locked wheels or gearbox?",
            answer:
              "Yes — we use wheel dollies or an overhead crane-manipulator ('spider') tow truck so locked transmissions, AWD drivetrains, and electric vehicles are loaded with zero damage.",
          },
        ]
      : lang === "ru"
        ? [
            {
              question: `За сколько минут приезжает эвакуатор ${city ? locative : "в Тбилиси"}?`,
              answer: `Среднее время подачи эвакуатора ${city ? locative : "в Тбилиси и крупных городах Грузии"} составляет 20–35 минут. Позвоните на ${OFFICIAL_PHONE_DISPLAY}, и диспетчер отправит ближайший свободный экипаж.`,
            },
            {
              question: "Сколько стоит вызов эвакуатора?",
              answer:
                "Перевозка легкового автомобиля по городу стоит от 50–80 ₾, кроссовера, внедорожника или микроавтобуса — 70–120 ₾, эвакуатора с краном-манипулятором («паук») — 100–160 ₾, межгород — 1.5–2.2 ₾/км.",
            },
            {
              question: "Поможете сразу подобрать автосервис, куда отвезти машину?",
              answer:
                "Да! Главное преимущество FixUp в том, что мы не просто перевозим машину, но и бесплатно подбираем проверенный профильный автосервис, где ваш автомобиль сразу примут в работу.",
            },
            {
              question: "Перевозите ли вы машины с заблокированными колёсами, АКПП или электромобили?",
              answer:
                "Да, в таких случаях используются подкатные тележки или эвакуатор-манипулятор («паук»), который грузит автомобиль вертикально без вреда для трансмиссии и редукторов.",
            },
          ]
        : [
            {
              question: `რამდენ ხანში მოდის ევაკუატორი ${city ? city.locative : "თბილისში"}?`,
              answer: `${city ? city.locative : "თბილისსა და დიდ ქალაქებში"} ევაკუატორის მისვლის საშუალო დრო 20–35 წუთია. დაგვირეკეთ პირდაპირ ${OFFICIAL_PHONE_DISPLAY}-ზე და ოპერატორი უახლოეს ეკიპაჟს გამოგიგზავნით.`,
            },
            {
              question: "რა ღირს ევაკუატორის მომსახურება?",
              answer:
                "ქალაქის შიგნით სედანის გადაყვანა საშუალოდ 50–80 ლარიდან იწყება, ჯიპისა და მიკროავტობუსის — 70–120 ლარიდან, ხოლო ამწე-მანიპულატორის („ობობას“) გამოძახება — 100–160 ლარიდან.",
            },
            {
              question: "ევაკუატორთან ერთად ხელოსნის შერჩევაშიც მეხმარებით?",
              answer:
                "დიახ! FixUp-ის უპირატესობა სწორედ ისაა, რომ მანქანას არა მხოლოდ გადავიყვანთ, არამედ წინასწარ შეგირჩევთ შესაბამისი პროფილის გადამოწმებულ ავტოსერვისს, სადაც თქვენს ავტომობილს მიიღებენ.",
            },
            {
              question: "ბლოკირებული ბორბლებით ან ავტომატიკის ჩაკეტილი კოლოფით გადაიყვანთ მანქანას?",
              answer:
                "დიახ, ასეთ დროს გამოიყენება სპეციალური გორგოლაჭები ან ობობა (ამწე-მანიპულატორი) ევაკუატორი, რომელიც მანქანას ტრანსმისიის დაუზიანებლად ტვირთავს.",
            },
          ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({
        sending: false,
        done: false,
        error:
          lang === "en"
            ? "Please enter a valid 9-digit Georgian mobile number (5XX XX XX XX)."
            : lang === "ru"
              ? "Введите корректный мобильный номер Грузии (5XX XX XX XX)."
              : "ჩაწერეთ მობილურის სწორი ნომერი (5XX XX XX XX).",
      });
      return;
    }
    setState({ sending: true, error: "", done: false });
    const langPrefix = lang === "ka" ? "" : `[${lang.toUpperCase()}] `;
    const cleanName = fullName.trim() || "მძღოლი (ევაკუატორი)";
    const desc = `${langPrefix}[${city ? city.name : "საქართველო"}] ${locationNote.trim() || "სასწრაფო ევაკუატორის გამოძახება"}`;
    const { error } = await supabase.from("evacuation_requests").insert([
      {
        full_name: cleanName.slice(0, 100),
        phone: `+995${nationalDigits(phone)}`,
        description: desc.slice(0, 500),
      },
    ]);
    if (error) {
      setState({
        sending: false,
        done: false,
        error:
          lang === "en"
            ? "Could not submit. Please call directly: +995 574 04 79 94."
            : lang === "ru"
              ? "Не удалось отправить. Позвоните напрямую: +995 574 04 79 94."
              : "ვერ გაიგზავნა. გთხოვთ დაგვირეკოთ პირდაპირ: 574 04 79 94.",
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  const emergencySiblings = SEO_SOLUTIONS.filter((s) => s.group === "emergency").slice(0, 6);
  const tariffs = EVACUATOR_TARIFFS_BY_LANG[lang];

  return (
    <Layout>
      <SEOHead
        title={metaTitle}
        description={metaDescription}
        canonical={canonical}
        url={canonical}
        keywords={keywords}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema faqs={faqs} />

      <div className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        {/* Compact Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to={lPath("/")} className="hover:text-primary">
            {t.home}
          </Link>
          <span>›</span>
          <Link to={lPath("/servisi")} className="hover:text-primary">
            {t.emergency247}
          </Link>
          <span>›</span>
          {city ? (
            <>
              <Link to={lPath("/evakuatori")} className="hover:text-primary">
                {t.evacuator247}
              </Link>
              <span>›</span>
              <span className="font-medium text-foreground">{cityDisplay}</span>
            </>
          ) : (
            <span className="font-medium text-foreground">{t.evacuator247}</span>
          )}
        </nav>

        {/* Hero + Direct Call & Instant Order Form */}
        <section className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.07] via-card to-amber-500/[0.07] p-5 shadow-sm md:p-8">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                  <Truck className="h-3.5 w-3.5" />
                  {lang === "en"
                    ? "24/7 Emergency Tow Truck"
                    : lang === "ru"
                      ? "Срочный эвакуатор 24/7"
                      : "24/7 სასწრაფო ევაკუატორი"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  {lang === "en"
                    ? "Arrival in 20–35 min"
                    : lang === "ru"
                      ? "Подача 20–35 минут"
                      : "მისვლა 20–35 წუთში"}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold leading-tight text-foreground md:text-4xl">{h1}</h1>

              <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                {lang === "en" ? (
                  <>
                    Car broke down or involved in an accident? Call FixUp&apos;s 24/7 dispatch hotline{" "}
                    <strong>{OFFICIAL_PHONE_DISPLAY}</strong> — we send the nearest flatbed or crane tow truck{" "}
                    {locative} and can coordinate direct delivery to a verified repair workshop.
                  </>
                ) : lang === "ru" ? (
                  <>
                    Заглох автомобиль или попали в ДТП? Звоните на круглосуточную горячую линию FixUp{" "}
                    <strong>{OFFICIAL_PHONE_DISPLAY}</strong> — мы отправим ближайший стандартный эвакуатор или
                    манипулятор «паук» {locative} и при необходимости сразу подберём профильный автосервис.
                  </>
                ) : (
                  <>
                    გაგიჩერდათ ავტომობილი ან მოხვდით ავტოსაგზაო შემთხვევაში? დარეკეთ FixUp-ის ცხელ ხაზზე{" "}
                    <strong>{OFFICIAL_PHONE_DISPLAY}</strong> — გამოგიგზავნით უახლოეს სტანდარტულ ან „ობობა“ ევაკუატორს{" "}
                    {locative} და სურვილის შემთხვევაში პირდაპირ შეგირჩევთ შესაბამის სახელოსნოს.
                  </>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={OFFICIAL_PHONE_HREF}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>
                    {t.call}: {OFFICIAL_PHONE_DISPLAY}
                  </span>
                </a>
                <Link
                  to={lPath("/servisi/khelosani-gamodzakhebit")}
                  className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  {t.mobileMechanic}
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {lang === "en"
                    ? "Fixed & transparent GEL price agreed upfront"
                    : lang === "ru"
                      ? "Фиксированный и прозрачный тариф заранее"
                      : "ფიქსირებული და გამჭვირვალე ტარიფი წინასწარ"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {lang === "en"
                    ? "Low-angle flatbeds, winches & crane manipulators"
                    : lang === "ru"
                      ? "Низкорамные платформы, лебёдки и манипуляторы «паук»"
                      : "დაბალპლატფორმიანი, ჯალამბარიანი და ობობა ევაკუატორები"}
                </span>
              </div>
            </div>

            {/* Direct Evacuation Request Form */}
            <div className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
              {state.done ? (
                <div role="status" className="py-6 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="text-lg font-bold">
                    {lang === "en"
                      ? "Tow Truck Request Received!"
                      : lang === "ru"
                        ? "Заявка на эвакуатор принята!"
                        : "ევაკუატორის მოთხოვნა მიღებულია!"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {lang === "en"
                      ? `Our dispatcher is calling you now at +995 ${formatNational(phone)}.`
                      : lang === "ru"
                        ? `Диспетчер уже связывается с вами по номеру +995 ${formatNational(phone)}.`
                        : `ოპერატორი დაუყოვნებლივ გადმოგირეკავთ ნომერზე +995 ${formatNational(phone)}.`}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      {lang === "en"
                        ? "Instant Tow Truck Dispatch"
                        : lang === "ru"
                          ? "Быстрый вызов эвакуатора"
                          : "ევაკუატორის სწრაფი გამოძახება"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {lang === "en"
                        ? "Leave your number — nearest crew calls back within 2 minutes"
                        : lang === "ru"
                          ? "Оставьте номер — ближайший экипаж свяжется с вами за 2 минуты"
                          : "დატოვეთ ნომერი და 2 წუთში დაგიკავშირდებათ უახლოესი ეკიპაჟი"}
                    </p>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    {lang === "en"
                      ? "Your Mobile Number *"
                      : lang === "ru"
                        ? "Ваш мобильный номер *"
                        : "თქვენი მობილურის ნომერი *"}
                    <span className="mt-1 flex h-11 overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                      <span className="flex items-center border-r bg-muted px-2.5 text-sm font-semibold text-muted-foreground">
                        +995
                      </span>
                      <input
                        required
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="5XX XX XX XX"
                        value={formatNational(phone)}
                        onChange={(e) => setPhone(nationalDigits(e.target.value))}
                        className="min-w-0 flex-1 bg-transparent px-3 text-base text-foreground outline-none"
                      />
                    </span>
                  </label>

                  <label className="block text-xs font-medium text-muted-foreground">
                    {lang === "en"
                      ? "Your Name (optional)"
                      : lang === "ru"
                        ? "Имя (необязательно)"
                        : "სახელი (სურვილისამებრ)"}
                    <input
                      type="text"
                      maxLength={80}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={lang === "en" ? "Your name" : lang === "ru" ? "Ваше имя" : "თქვენი სახელი"}
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <label className="block text-xs font-medium text-muted-foreground">
                    {lang === "en"
                      ? "Location & Car Model"
                      : lang === "ru"
                        ? "Где стоит машина и какая модель?"
                        : "სად დგას მანქანა და რა მოდელია?"}
                    <input
                      type="text"
                      maxLength={200}
                      value={locationNote}
                      onChange={(e) => setLocationNote(e.target.value)}
                      placeholder={
                        lang === "en"
                          ? `e.g. ${cityDisplay || "Saburtalo"}, Toyota Prius — damaged wheel`
                          : lang === "ru"
                            ? `напр. ${cityDisplay || "Сабуртало"}, Toyota Prius — повреждено колесо`
                            : `მაგ. ${city ? city.name : "საბურთალო"}, Toyota Prius — ბორბალი დაზიანდა`
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  {state.error && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {state.error}
                    </p>
                  )}

                  <Button type="submit" className="h-11 w-full font-bold" disabled={state.sending}>
                    {state.sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {lang === "en"
                      ? "Request Tow Truck Now"
                      : lang === "ru"
                        ? "Вызвать эвакуатор"
                        : "ევაკუატორის გამოძახება"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Tariffs & Types */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl">
            {lang === "en"
              ? `Tow Truck Types & Estimated Rates ${locative}`
              : lang === "ru"
                ? `Типы эвакуаторов и ориентировочные цены ${locative}`
                : `ევაკუატორის ტიპები და სავარაუდო ფასები ${locative}`}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tariffs.map((item) => (
              <div key={item.title} className="rounded-xl border bg-card p-5 space-y-2">
                <span className="inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary">
                  {item.price}
                </span>
                <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* City Navigation Links */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            {lang === "en"
              ? "24/7 Tow Truck Across Georgian Cities"
              : lang === "ru"
                ? "Эвакуатор 24/7 по городам Грузии"
                : "ევაკუატორი საქართველოს ქალაქებში 24/7"}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              to={lPath("/evakuatori")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                !city ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary"
              }`}
            >
              {lang === "en" ? "All Georgia" : lang === "ru" ? "Вся Грузия" : "მთელი საქართველო"}
            </Link>
            {CITIES.map((c) => (
              <Link
                key={c.slug}
                to={lPath(`/evakuatori/${c.slug}`)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  city?.slug === c.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:border-primary"
                }`}
              >
                {lang === "en"
                  ? `Tow Truck ${translateCity(c.slug)}`
                  : lang === "ru"
                    ? `Эвакуатор ${translateCityLocative(c.slug)}`
                    : `ევაკუატორი ${c.locative}`}
              </Link>
            ))}
          </div>
        </section>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold">
            {lang === "en"
              ? "Frequently Asked Questions About 24/7 Towing"
              : lang === "ru"
                ? "Частые вопросы о вызове эвакуатора"
                : "ხშირად დასმული კითხვები ევაკუატორის გამოძახებაზე"}
          </h2>
          <div className="space-y-2.5">
            {faqs.map((faq) => (
              <details key={faq.question} className="rounded-xl border bg-background px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Related On-Demand Emergency Services */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">
            {lang === "en"
              ? "Maybe you don't need a tow truck? On-site mobile repair services:"
              : lang === "ru"
                ? "Возможно, эвакуатор не понадобится? Услуги с выездом на место:"
                : "იქნებ ევაკუატორი სულაც არ გჭირდებათ? სერვისები ადგილზე მისვლით:"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {emergencySiblings.map((item) => {
              const loc = getLocalizedSolution(item, lang);
              return (
                <Link
                  key={item.slug}
                  to={lPath(`/servisi/${item.slug}`)}
                  className="rounded-xl border bg-card p-4 transition hover:border-primary hover:shadow-xs"
                >
                  <span className="text-xs font-semibold text-primary">
                    {loc.badge} • {loc.priceHint}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-foreground">{loc.shortTitle}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{loc.intro}</p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </Layout>
  );
}
