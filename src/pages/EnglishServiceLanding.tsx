import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BatteryCharging,
  Car,
  CheckCircle2,
  Clock,
  Fuel,
  Headphones,
  Loader2,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/seo/StructuredData";
import { Button } from "@/components/ui/button";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { growthDb } from "@/lib/growthDb";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";
import { useLanguage } from "@/i18n/useLanguage";
import { CATEGORY_TRANSLATIONS_BY_SLUG, CITY_TRANSLATIONS } from "@/i18n/translations";

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

const FEATURED_CATEGORY_SLUGS = [
  "diagnostika",
  "dzravis-sheketeba",
  "gadatsemata-kolopi",
  "savali-natsilis-sheketeba",
  "vulkanizatsia",
  "eleqtrooba",
  "hibriduli-sistema",
  "kondintsioneri-preoni",
  "zetis-shetsvla",
  "tvlebis-sheqra",
  "samghebro-samushaoebi",
  "dashlilebi",
] as const;

const FEATURED_CITIES = [
  "tbilisi",
  "batumi",
  "kutaisi",
  "rustavi",
  "gori",
  "zugdidi",
  "poti",
  "telavi",
  "mtskheta",
  "kobuleti",
] as const;

const COPY = {
  en: {
    metaTitle: "Car Mechanic & Auto Repair in Georgia (Tbilisi, Batumi, Kutaisi) — 24/7 Tow Truck | FixUp",
    metaDesc:
      "Georgia's #1 automotive marketplace: 550+ verified car mechanics, 24/7 tow truck, mobile mechanic, live fuel prices & EV chargers map. English concierge: +995 574 04 79 94.",
    keywords:
      "car repair tbilisi, mechanic near me georgia, auto service batumi, tow truck tbilisi 24/7, mobile mechanic tbilisi, fuel prices georgia, ev chargers georgia",
    crumbName: "Auto Services in Georgia (English)",
    badge1: "English Support • Free Mechanic Matching",
    badge2: "24/7 Roadside Help",
    h1: "Find a Trusted Car Mechanic & 24/7 Roadside Help Anywhere in Georgia",
    lead: "FixUp.ge connects drivers with 550+ verified auto repair workshops across Tbilisi, Batumi, Kutaisi, and Rustavi — plus 24/7 tow trucks, live fuel prices, and Georgia's EV chargers map. Don't speak Georgian? Call our hotline or request a callback and we will coordinate the right specialist with fair local GEL pricing.",
    searchPlaceholder: "Search service, car brand, or issue (e.g. Prius, brakes, diagnostics)...",
    searchBtn: "Search",
    callNow: "Call Hotline",
    browseAll: "Browse All 550+ Services",
    trust1: "No language-barrier overcharging — transparent GEL prices",
    trust2: "Tbilisi, Batumi, Kutaisi, Rustavi, Gudauri & highways",
    formTitle: "Request an English Callback",
    formSub: "Leave your Georgian mobile number and we'll arrange a vetted mechanic or tow truck",
    phoneLabel: "Georgian Mobile Number *",
    cityLabel: "City",
    carLabel: "Car Make / Model",
    carPlaceholder: "e.g. Toyota Prius 2018",
    problemLabel: "What do you need help with?",
    problemPlaceholder: "e.g. Flat tire, Check Engine, tow truck, brake pads",
    submitBtn: "Find Me a Mechanic",
    doneTitle: "Request Received!",
    doneDesc: (p: string) => `Our concierge will call you shortly at +995 ${p}.`,
    errPhone: "Please enter a valid 9-digit Georgian mobile number (5XX XX XX XX).",
    errSend: "Could not submit request. Please call us directly at +995 574 04 79 94.",
    toolsHeading: "24/7 Emergency Roadside Help & Driver Tools",
    catsHeading: "Popular Auto Repair Categories",
    allCatsLink: "View all 40 categories →",
    citiesHeading: "Auto Repair & 24/7 Tow Truck by City",
    brandsHeading: "Specialized Mechanics by Car Brand",
    allBrandsLink: "All 52 car brands →",
    faqHeading: "Frequently Asked Questions — Auto Repair in Georgia",
    cityRepairLabel: (city: string) => `Auto Repair in ${city}`,
    cityTowLabel: (city: string) => `24/7 Tow Truck ${city}`,
    tools: [
      {
        title: "24/7 Tow Truck & Flatbed Recovery",
        price: "From 50 GEL",
        desc: "Fast flatbed and crane ('spider') towing across Tbilisi, Batumi, Kutaisi, Rustavi, Gudauri & highways.",
        to: "/evakuatori",
      },
      {
        title: "24/7 Mobile Mechanic On-Site",
        price: "From 40 GEL",
        desc: "On-site diagnostics, no-start troubleshooting, and roadside mechanical repair without towing.",
        to: "/servisi/khelosani-gamodzakhebit",
      },
      {
        title: "24/7 Mobile Tire Repair (Vulcanization)",
        price: "From 40 GEL",
        desc: "Flat tire patching, wheel swap, locking lug removal, and mobile balancing at your location.",
        to: "/servisi/modzravi-vulkanizacia",
      },
      {
        title: "Battery Jump Start & Delivery 24/7",
        price: "From 30 GEL",
        desc: "Safe 12V booster jump-start for petrol, diesel, hybrid & EV cars, plus new battery installation.",
        to: "/servisi/manqanis-daqoqva-akumulatori",
      },
      {
        title: "Live Fuel Prices in Georgia Today",
        price: "Updated Daily",
        desc: "Compare Regular, Premium, Super, Euro Diesel, LPG & CNG prices across Socar, Wissol, Rompetrol & Gulf.",
        to: "/fuel-importers",
      },
      {
        title: "EV Chargers & Gas Stations Map",
        price: "Interactive Map",
        desc: "100+ DC Fast & free municipal EV chargers plus 550+ gas stations and workshops on an interactive map.",
        to: "/map/chargers",
      },
    ],
    faqs: [
      {
        question: "How do I find a reliable English-speaking car mechanic in Tbilisi or Batumi?",
        answer:
          "Browse verified workshops by category on FixUp or call our English-friendly concierge desk at +995 574 04 79 94. We translate your car problem, match you with a specialized mechanic near you, and confirm fair local GEL pricing upfront.",
      },
      {
        question: "How fast does a 24/7 tow truck or mobile mechanic arrive?",
        answer:
          "Average arrival time in Tbilisi, Batumi, Kutaisi, and Rustavi is 20 to 40 minutes depending on traffic. Emergency towing, mobile tire repair, battery jump-start, and car lockout services operate 24/7.",
      },
      {
        question: "What are typical car repair and towing prices in Georgia?",
        answer:
          "In-shop computer diagnostics typically costs 30–50 GEL (mobile on-site diagnostics 40–80 GEL), battery jump-start 30–60 GEL, standard city flatbed towing 50–80 GEL, oil change labor 15–35 GEL, and 3D wheel alignment 30–60 GEL.",
      },
    ],
  },
  ru: {
    metaTitle: "Автосервисы и автомеханики в Грузии (Тбилиси, Батуми, Кутаиси) — Эвакуатор 24/7 | FixUp",
    metaDesc:
      "Крупнейшая платформа автосервисов Грузии: 550+ проверенных мастеров и СТО, эвакуатор 24/7, выездной автомеханик, цены на бензин и карта электрозарядок. Тел.: +995 574 04 79 94.",
    keywords:
      "автосервис тбилиси, автомеханик грузия, сто батуми, эвакуатор тбилиси 24/7, выездной шиномонтаж тбилиси, цены на бензин в грузии, зарядки электромобилей грузия",
    crumbName: "Автосервисы Грузии (Русский)",
    badge1: "Поддержка без языкового барьера • Бесплатный подбор СТО",
    badge2: "Автопомощь на дороге 24/7",
    h1: "Проверенные автосервисы, мастера и срочная автопомощь 24/7 в Тбилиси и по всей Грузии",
    lead: "FixUp.ge объединяет более 550 проверенных автосервисов и частных мастеров в Тбилиси, Батуми, Кутаиси и Рустави, а также эвакуатор 24/7, актуальные цены на топливо и карту зарядок электромобилей. Позвоните на горячую линию или оставьте номер — мы бесплатно подберём профильного мастера с честными местными ценами в лари.",
    searchPlaceholder: "Поиск услуги, марки или поломки (напр. Prius, ходовая, диагностика)...",
    searchBtn: "Найти",
    callNow: "Позвонить",
    browseAll: "Все 550+ автосервисов",
    trust1: "Честные местные цены в лари (₾) без наценок для иностранцев",
    trust2: "Тбилиси, Батуми, Кутаиси, Рустави, Гудаури и трассы Грузии",
    formTitle: "Бесплатный подбор автомеханика",
    formSub: "Оставьте грузинский номер — оператор перезвонит и запишет к проверенному мастеру или вызовет эвакуатор",
    phoneLabel: "Мобильный номер Грузии *",
    cityLabel: "Город",
    carLabel: "Марка и модель авто",
    carPlaceholder: "напр. Toyota Prius 2018",
    problemLabel: "Что случилось с автомобилем?",
    problemPlaceholder: "напр. Пробил колесо, Check Engine, нужен эвакуатор, замена колодок",
    submitBtn: "Подобрать мастера",
    doneTitle: "Заявка принята!",
    doneDesc: (p: string) => `Оператор FixUp свяжется с вами в ближайшее время по номеру +995 ${p}.`,
    errPhone: "Введите корректный 9-значный мобильный номер Грузии (5XX XX XX XX).",
    errSend: "Не удалось отправить заявку. Позвоните нам напрямую: +995 574 04 79 94.",
    toolsHeading: "Срочная помощь на дороге 24/7 и сервисы для водителей",
    catsHeading: "Популярные категории ремонта авто",
    allCatsLink: "Все 40 категорий →",
    citiesHeading: "Автосервисы и эвакуатор 24/7 по городам Грузии",
    brandsHeading: "Профильные мастера по маркам автомобилей",
    allBrandsLink: "Все 52 марки авто →",
    faqHeading: "Частые вопросы об автосервисах и ремонте авто в Грузии",
    cityRepairLabel: (city: string) => `Автосервисы: ${city}`,
    cityTowLabel: (city: string) => `Эвакуатор ${city}`,
    tools: [
      {
        title: "Эвакуатор 24/7 по Тбилиси и всей Грузии",
        price: "От 50 ₾",
        desc: "Быстрая подача эвакуатора-платформы или крана-манипулятора («паук») за 20–35 минут + подбор СТО.",
        to: "/evakuatori",
      },
      {
        title: "Автомеханик и автоэлектрик с выездом 24/7",
        price: "От 40 ₾",
        desc: "Компьютерная диагностика, запуск двигателя и ремонт на месте поломки без эвакуатора.",
        to: "/servisi/khelosani-gamodzakhebit",
      },
      {
        title: "Выездной шиномонтаж 24/7",
        price: "От 40 ₾",
        desc: "Ремонт проколов, замена колеса, снятие секреток и компьютерная балансировка прямо на месте.",
        to: "/servisi/modzravi-vulkanizacia",
      },
      {
        title: "Прикурить авто 24/7 и доставка аккумуляторов",
        price: "От 30 ₾",
        desc: "Безопасный запуск бустером бензиновых авто, дизелей, гибридов и электромобилей, замена АКБ.",
        to: "/servisi/manqanis-daqoqva-akumulatori",
      },
      {
        title: "Цены на бензин, дизель и газ в Грузии сегодня",
        price: "Обновление ежедневно",
        desc: "Сравнение тарифов Регуляр, Премиум, Супер, Дизель, LPG и CNG в сетях Socar, Wissol, Rompetrol и Gulf.",
        to: "/fuel-importers",
      },
      {
        title: "Карта электрозарядок (EV) и АЗС Грузии",
        price: "Интерактивная карта",
        desc: "100+ быстрых DC и бесплатных городских зарядок электромобилей, 550+ АЗС и автосервисов на карте.",
        to: "/map/chargers",
      },
    ],
    faqs: [
      {
        question: "Как найти надёжный автосервис в Тбилиси или Батуми без знания грузинского языка?",
        answer:
          "Выберите нужную категорию на сайте или позвоните на горячую линию FixUp +995 574 04 79 94 (или оставьте заявку на обратный звонок). Наш оператор уточнит поломку, подберёт проверенного профильного мастера рядом с вами и заранее согласует честную цену.",
      },
      {
        question: "Как быстро приезжает эвакуатор или выездной мастер?",
        answer:
          "Среднее время подачи эвакуатора, мобильного шиномонтажа или мастера по запуску аккумулятора в Тбилиси, Батуми, Кутаиси и Рустави составляет 20–40 минут. Экстренные службы работают круглосуточно 24/7.",
      },
      {
        question: "Сколько стоит диагностика, эвакуатор и базовый ремонт авто в Грузии?",
        answer:
          "Компьютерная диагностика в боксе стоит в среднем 30–50 ₾ (с выездом 40–80 ₾), прикурить аккумулятор — 30–60 ₾, эвакуатор по городу — от 50–80 ₾, работа по замене масла — 15–35 ₾, 3D развал-схождение — 30–60 ₾.",
      },
    ],
  },
} as const;

const TOP_BRANDS = [
  ["toyota", "Toyota"],
  ["mercedes-benz", "Mercedes-Benz"],
  ["bmw", "BMW"],
  ["ford", "Ford"],
  ["honda", "Honda"],
  ["hyundai", "Hyundai"],
  ["lexus", "Lexus"],
  ["subaru", "Subaru"],
  ["volkswagen", "Volkswagen"],
  ["nissan", "Nissan"],
  ["chevrolet", "Chevrolet"],
  ["tesla", "Tesla"],
  ["kia", "Kia"],
  ["audi", "Audi"],
  ["mazda", "Mazda"],
  ["porsche", "Porsche"],
] as const;

export default function EnglishServiceLanding() {
  const { lang, lPath } = useLanguage();
  const navigate = useNavigate();
  const activeLang = lang === "ru" ? "ru" : "en";
  const c = COPY[activeLang];

  const [query, setQuery] = useState("");
  const [phone, setPhone] = useState("");
  const [car, setCar] = useState("");
  const [city, setCity] = useState("თბილისი");
  const [problem, setProblem] = useState("");
  const [state, setState] = useState({ sending: false, error: "", done: false });

  const canonical = `https://fixup.ge/${activeLang}`;

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `${lPath("/services")}?q=${encodeURIComponent(q)}` : lPath("/services"));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: c.errPhone });
      return;
    }
    const tag = activeLang.toUpperCase();
    const cleanProblem = `[${tag}] ${problem.trim() || "Need mechanic / roadside assistance"}`;
    setState({ sending: true, error: "", done: false });
    const { error } = await growthDb.rpc("submit_driver_request", {
      p_phone: phone,
      p_city: city,
      p_problem: cleanProblem.slice(0, 500),
      p_car: car.trim() ? car.trim().slice(0, 80) : null,
    });
    if (error) {
      setState({ sending: false, done: false, error: c.errSend });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  return (
    <Layout>
      <SEOHead
        title={c.metaTitle}
        description={c.metaDesc}
        canonical={canonical}
        url={canonical}
        keywords={c.keywords}
      />
      <BreadcrumbSchema
        items={[
          { name: "FixUp.ge", url: "https://fixup.ge/" },
          { name: c.crumbName, url: canonical },
        ]}
      />
      <FAQSchema faqs={[...c.faqs]} />

      <div lang={activeLang} className={`${catalogueContainerClassName} py-6 md:py-10 space-y-9`}>
        {/* Hero + Search + Callback Form */}
        <section className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.07] via-card to-amber-500/[0.07] p-5 shadow-sm md:p-8">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                  <Headphones className="h-3.5 w-3.5" />
                  {c.badge1}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  {c.badge2}
                </span>
              </div>

              <h1 className="text-2xl font-extrabold leading-tight text-foreground md:text-4xl">{c.h1}</h1>

              <p className="text-sm leading-relaxed text-muted-foreground md:text-base">{c.lead}</p>

              {/* Quick Catalogue Search */}
              <form onSubmit={handleSearch} role="search" className="flex gap-2 pt-1">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={c.searchPlaceholder}
                    className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <Button type="submit" className="h-11 rounded-xl px-5 font-bold">
                  {c.searchBtn}
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={OFFICIAL_PHONE_HREF}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>
                    {c.callNow}: {OFFICIAL_PHONE_DISPLAY}
                  </span>
                </a>
                <Link
                  to={lPath("/services")}
                  className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  {c.browseAll}
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {c.trust1}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {c.trust2}
                </span>
              </div>
            </div>

            {/* Callback Form */}
            <div className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
              {state.done ? (
                <div role="status" className="py-6 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="text-lg font-bold">{c.doneTitle}</h2>
                  <p className="text-sm text-muted-foreground">{c.doneDesc(formatNational(phone))}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{c.formTitle}</h2>
                    <p className="text-xs text-muted-foreground">{c.formSub}</p>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    {c.phoneLabel}
                    <span className="mt-1 flex h-11 overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                      <span className="flex items-center border-r bg-muted px-2.5 text-sm font-semibold text-muted-foreground">
                        +995
                      </span>
                      <input
                        required
                        type="tel"
                        inputMode="numeric"
                        placeholder="5XX XX XX XX"
                        value={formatNational(phone)}
                        onChange={(e) => setPhone(nationalDigits(e.target.value))}
                        className="min-w-0 flex-1 bg-transparent px-3 text-base text-foreground outline-none"
                      />
                    </span>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block text-xs font-medium text-muted-foreground">
                      {c.cityLabel}
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none"
                      >
                        {FEATURED_CITIES.map((slug) => (
                          <option key={slug} value={CITY_TRANSLATIONS[slug].ka}>
                            {CITY_TRANSLATIONS[slug][activeLang]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-muted-foreground">
                      {c.carLabel}
                      <input
                        type="text"
                        maxLength={60}
                        value={car}
                        onChange={(e) => setCar(e.target.value)}
                        placeholder={c.carPlaceholder}
                        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    {c.problemLabel}
                    <input
                      type="text"
                      maxLength={200}
                      value={problem}
                      onChange={(e) => setProblem(e.target.value)}
                      placeholder={c.problemPlaceholder}
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none"
                    />
                  </label>

                  {state.error && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {state.error}
                    </p>
                  )}

                  <Button type="submit" className="h-11 w-full font-bold" disabled={state.sending}>
                    {state.sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {c.submitBtn}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* 24/7 Emergency & Driver Tools */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              {c.toolsHeading}
            </h2>
            <Link to={lPath("/servisi")} className="text-sm font-semibold text-primary hover:underline">
              {activeLang === "ru" ? "Все 50+ спецсервисов →" : "All 50+ specialized services →"}
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.tools.map((item) => (
              <Link
                key={item.to}
                to={lPath(item.to)}
                className="rounded-2xl border bg-card p-5 transition hover:border-primary hover:shadow-sm"
              >
                <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {item.price}
                </span>
                <h3 className="mt-2 text-base font-bold text-foreground">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Top Auto Repair Categories */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" />
              {c.catsHeading}
            </h2>
            <Link to={lPath("/category")} className="text-sm font-semibold text-primary hover:underline">
              {c.allCatsLink}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {FEATURED_CATEGORY_SLUGS.map((slug) => {
              const entry = CATEGORY_TRANSLATIONS_BY_SLUG[slug];
              return (
                <Link
                  key={slug}
                  to={lPath(`/category/${slug}`)}
                  className="rounded-xl border bg-card p-4 transition hover:border-primary hover:shadow-xs"
                >
                  <h3 className="text-sm font-bold text-foreground">{entry[activeLang]}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {activeLang === "ru" ? entry.descRu : entry.descEn}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Cities + Tow Truck by City */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            {c.citiesHeading}
          </h2>
          <div className="flex flex-wrap gap-2">
            {FEATURED_CITIES.map((slug) => (
              <Link
                key={`city-${slug}`}
                to={lPath(`/city/${slug}`)}
                className="rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold transition hover:border-primary hover:text-primary"
              >
                {c.cityRepairLabel(CITY_TRANSLATIONS[slug][activeLang])}
              </Link>
            ))}
            {["tbilisi", "batumi", "kutaisi", "rustavi", "gori", "zugdidi"].map((slug) => (
              <Link
                key={`tow-${slug}`}
                to={lPath(`/evakuatori/${slug}`)}
                className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
              >
                {c.cityTowLabel(CITY_TRANSLATIONS[slug][activeLang])}
              </Link>
            ))}
          </div>
        </section>

        {/* Popular Car Brands */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
              <Car className="h-5 w-5 text-primary" />
              {c.brandsHeading}
            </h2>
            <Link to={lPath("/brand")} className="text-sm font-semibold text-primary hover:underline">
              {c.allBrandsLink}
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {TOP_BRANDS.map(([slug, label]) => (
              <Link
                key={slug}
                to={lPath(`/brand/${slug}`)}
                className="rounded-lg border bg-background px-3.5 py-2 text-xs font-semibold transition hover:border-primary hover:text-primary"
              >
                {label}
              </Link>
            ))}
          </div>
        </section>

        {/* Quick Links to Fuel & Maps */}
        <section className="grid gap-4 md:grid-cols-2">
          <Link
            to={lPath("/fuel-importers")}
            className="flex items-start gap-4 rounded-2xl border bg-card p-5 transition hover:border-primary"
          >
            <Fuel className="h-8 w-8 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-base font-bold">
                {activeLang === "ru"
                  ? "Цены на топливо в Грузии сегодня (Бензин, Дизель, LPG, CNG)"
                  : "Live Fuel Prices in Georgia Today (Petrol, Diesel, LPG, CNG)"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {activeLang === "ru"
                  ? "Актуальные таблицы цен Socar, Wissol, Rompetrol, Gulf, Lukoil, Portal, Connect и Neogas — стандарт и самообслуживание."
                  : "Daily updated GEL/liter price tables across Socar, Wissol, Rompetrol, Gulf, Lukoil, Portal, Connect & Neogas."}
              </p>
            </div>
          </Link>
          <Link
            to={lPath("/map/chargers")}
            className="flex items-start gap-4 rounded-2xl border bg-card p-5 transition hover:border-primary"
          >
            <BatteryCharging className="h-8 w-8 shrink-0 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold">
                {activeLang === "ru"
                  ? "Карта электрозарядок (DC Fast и бесплатные) и АЗС Грузии"
                  : "Interactive Map of EV Chargers & Gas Stations in Georgia"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {activeLang === "ru"
                  ? "Найдите ближайшую быструю зарядку электромобиля, бесплатную муниципальную станцию в Тбилиси, АЗС или СТО на карте."
                  : "Locate fast DC chargers, free Tbilisi City Hall Type 2 chargers, 550+ gas stations, and nearby auto repair shops."}
              </p>
            </div>
          </Link>
        </section>

        {/* FAQs */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold">{c.faqHeading}</h2>
          <div className="space-y-2.5">
            {c.faqs.map((faq) => (
              <details key={faq.question} className="rounded-xl border bg-background px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-foreground">{faq.question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
