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
import NotFound from "@/pages/NotFound";

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

const EVACUATOR_TARIFFS = [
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
];

export default function EvacuatorLanding() {
  const { citySlug } = useParams<{ citySlug?: string }>();
  const city = citySlug ? getCityBySlug(citySlug) : null;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [state, setState] = useState<{ sending: boolean; error: string; done: boolean }>({
    sending: false,
    error: "",
    done: false,
  });

  if (citySlug && !city) return <NotFound />;

  const locative = city ? city.locative : "თბილისში და მთელ საქართველოში";
  const canonical = `https://fixup.ge/evakuatori${city ? `/${city.slug}` : ""}`;
  const h1 = city
    ? `ევაკუატორი ${city.locative} 24/7 — სწრაფი გამოძახება იაფად`
    : "ევაკუატორი 24/7 თბილისში და საქართველოში — სწრაფი გამოძახება";
  const metaTitle = city
    ? `ევაკუატორი ${city.locative} 24/7 იაფად — გამოძახება 20-30 წუთში | FixUp`
    : "ევაკუატორი 24/7 თბილისში და საქართველოში — იაფად, ობობა, პლატფორმა | FixUp";
  const metaDescription = `სასწრაფო ევაკუატორის გამოძახება ${locative} 24/7 რეჟიმში. სტანდარტული და ობობა ევაკუატორი 50₾-დან, სწრაფი მისვლა და პირდაპირ სახელოსნოში მიყვანა. დარეკეთ: ${OFFICIAL_PHONE_DISPLAY}.`;

  const breadcrumbs = [
    { name: "მთავარი", url: "https://fixup.ge/" },
    { name: "24/7 სერვისები", url: "https://fixup.ge/servisi" },
    ...(city
      ? [
          { name: "ევაკუატორი 24/7", url: "https://fixup.ge/evakuatori" },
          { name: city.name, url: canonical },
        ]
      : [{ name: "ევაკუატორი 24/7", url: canonical }]),
  ];

  const faqs = [
    {
      question: `რამდენ ხანში მოდის ევაკუატორი ${city ? city.locative : "თბილისში"}?`,
      answer: `${city ? city.locative : "თბილისსა და დიდ ქალაქებში"} ევაკუატორის მისვლის საშუალო დრო 20–35 წუთია. დაგვირეკეთ პირდაპირ ${OFFICIAL_PHONE_DISPLAY}-ზე და ოპერატორი უახლოეს ეკიპაჟს გამოგიგზავნით.`,
    },
    {
      question: "რა ღირს ევაკუატორის მომსახურება?",
      answer: "ქალაქის შიგნით სედანის გადაყვანა საშუალოდ 50–80 ლარიდან იწყება, ჯიპისა და მიკროავტობუსის — 70–120 ლარიდან, ხოლო ამწე-მანიპულატორის („ობობას“) გამოძახება — 100–160 ლარიდან.",
    },
    {
      question: "ევაკუატორთან ერთად ხელოსნის შერჩევაშიც მეხმარებით?",
      answer: "დიახ! FixUp-ის უპირატესობა სწორედ ისაა, რომ მანქანას არა მხოლოდ გადავიყვანთ, არამედ წინასწარ შეგირჩევთ შესაბამისი პროფილის გადამოწმებულ ავტოსერვისს, სადაც თქვენს ავტომობილს მიიღებენ.",
    },
    {
      question: "ბლოკირებული ბორბლებით ან ავტომატიკის ჩაკეტილი კოლოფით გადაიყვანთ მანქანას?",
      answer: "დიახ, ასეთ დროს გამოიყენება სპეციალური გორგოლაჭები ან ობობა (ამწე-მანიპულატორი) ევაკუატორი, რომელიც მანქანას ტრანსმისიის დაუზიანებლად ტვირთავს.",
    },
  ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: "ჩაწერეთ მობილურის სწორი ნომერი (5XX XX XX XX)." });
      return;
    }
    setState({ sending: true, error: "", done: false });
    const cleanName = fullName.trim() || "მძღოლი (ევაკუატორი)";
    const desc = `[${city ? city.name : "საქართველო"}] ${locationNote.trim() || "სასწრაფო ევაკუატორის გამოძახება"}`;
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
        error: "ვერ გაიგზავნა. გთხოვთ დაგვირეკოთ პირდაპირ: 574 04 79 94.",
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  const emergencySiblings = SEO_SOLUTIONS.filter((s) => s.group === "emergency").slice(0, 6);

  return (
    <Layout>
      <SEOHead
        title={metaTitle}
        description={metaDescription}
        canonical={canonical}
        url={canonical}
        keywords={`ევაკუატორი ${city ? city.name : "თბილისი"}, ევაკუატორი 24/7, ევაკუატორი იაფად, ობობა ევაკუატორი, ევაკუატორის გამოძახება ${city ? city.locative : "საქართველოში"}`}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <FAQSchema items={faqs} />

      <div className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        {/* Compact Breadcrumbs */}
        <nav aria-label="გვერდის მდებარეობა" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary">მთავარი</Link>
          <span>›</span>
          <Link to="/servisi" className="hover:text-primary">24/7 სერვისები</Link>
          <span>›</span>
          {city ? (
            <>
              <Link to="/evakuatori" className="hover:text-primary">ევაკუატორი 24/7</Link>
              <span>›</span>
              <span className="font-medium text-foreground">{city.name}</span>
            </>
          ) : (
            <span className="font-medium text-foreground">ევაკუატორი 24/7</span>
          )}
        </nav>

        {/* Hero + Direct Call & Instant Order Form */}
        <section className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.07] via-card to-amber-500/[0.07] p-5 shadow-sm md:p-8">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                  <Truck className="h-3.5 w-3.5" />
                  24/7 სასწრაფო ევაკუატორი
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  მისვლა 20–35 წუთში
                </span>
              </div>

              <h1 className="text-2xl font-extrabold leading-tight text-foreground md:text-4xl">{h1}</h1>

              <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                გაგიჩერდათ ავტომობილი ან მოხვდით ავტოსაგზაო შემთხვევაში? დარეკეთ FixUp-ის ცხელ ხაზზე{" "}
                <strong>{OFFICIAL_PHONE_DISPLAY}</strong> — გამოგიგზავნით უახლოეს სტანდარტულ ან „ობობა“ ევაკუატორს{" "}
                {locative} და სურვილის შემთხვევაში პირდაპირ შეგირჩევთ შესაბამის სახელოსნოს.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={OFFICIAL_PHONE_HREF}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>დარეკვა: {OFFICIAL_PHONE_DISPLAY}</span>
                </a>
                <Link
                  to="/servisi/khelosani-gamodzakhebit"
                  className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  ხელოსანი გამოძახებით
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  ფიქსირებული და გამჭვირვალე ტარიფი წინასწარ
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  დაბალპლატფორმიანი, ჯალამბარიანი და ობობა ევაკუატორები
                </span>
              </div>
            </div>

            {/* Direct Evacuation Request Form */}
            <div className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
              {state.done ? (
                <div role="status" className="py-6 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="text-lg font-bold">ევაკუატორის მოთხოვნა მიღებულია!</h2>
                  <p className="text-sm text-muted-foreground">
                    ოპერატორი დაუყოვნებლივ გადმოგირეკავთ ნომერზე +995 {formatNational(phone)}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">ევაკუატორის სწრაფი გამოძახება</h2>
                    <p className="text-xs text-muted-foreground">
                      დატოვეთ ნომერი და 2 წუთში დაგიკავშირდებათ უახლოესი ეკიპაჟი
                    </p>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    თქვენი მობილურის ნომერი *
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
                    სახელი (სურვილისამებრ)
                    <input
                      type="text"
                      maxLength={80}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="თქვენი სახელი"
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <label className="block text-xs font-medium text-muted-foreground">
                    სად დგას მანქანა და რა მოდელია?
                    <input
                      type="text"
                      maxLength={200}
                      value={locationNote}
                      onChange={(e) => setLocationNote(e.target.value)}
                      placeholder={`მაგ. ${city ? city.name : "საბურთალო"}, Toyota Prius — ბორბალი დაზიანდა`}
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
                    ევაკუატორის გამოძახება
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Tariffs & Types */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl">ევაკუატორის ტიპები და სავარაუდო ფასები {locative}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EVACUATOR_TARIFFS.map((item) => (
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
            ევაკუატორი საქართველოს ქალაქებში 24/7
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/evakuatori"
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                !city ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary"
              }`}
            >
              მთელი საქართველო
            </Link>
            {CITIES.map((c) => (
              <Link
                key={c.slug}
                to={`/evakuatori/${c.slug}`}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  city?.slug === c.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:border-primary"
                }`}
              >
                ევაკუატორი {c.locative}
              </Link>
            ))}
          </div>
        </section>

        {/* Visible FAQs matching FAQSchema */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold">ხშირად დასმული კითხვები ევაკუატორის გამოძახებაზე</h2>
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
          <h2 className="text-lg font-bold">იქნებ ევაკუატორი სულაც არ გჭირდებათ? სერვისები ადგილზე მისვლით:</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {emergencySiblings.map((item) => (
              <Link
                key={item.slug}
                to={`/servisi/${item.slug}`}
                className="rounded-xl border bg-card p-4 transition hover:border-primary hover:shadow-xs"
              >
                <span className="text-xs font-semibold text-primary">{item.badge} • {item.priceHint}</span>
                <h3 className="mt-1 text-sm font-bold text-foreground">{item.shortTitle}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.introKa}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
