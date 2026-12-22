import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Headphones, Loader2, MapPin, PhoneCall, ShieldCheck, Truck, Wrench } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema, FAQSchema } from "@/components/seo/StructuredData";
import { Button } from "@/components/ui/button";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { growthDb } from "@/lib/growthDb";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

const ENGLISH_SERVICES = [
  {
    title: "24/7 Tow Truck & Roadside Recovery",
    price: "From 50 GEL",
    desc: "Fast flatbed and wheel-lift towing anywhere in Tbilisi, Batumi, Kutaisi, Rustavi, Gudauri, and Georgian highways.",
    to: "/evakuatori",
  },
  {
    title: "Mobile Mechanic & Computer Diagnostics",
    price: "From 40 GEL",
    desc: "Check Engine light, no-start issue, or pre-purchase car inspection at your location.",
    to: "/servisi/khelosani-gamodzakhebit",
  },
  {
    title: "24/7 Mobile Tire Repair (Vulcanization)",
    price: "From 40 GEL",
    desc: "Flat tire repair, spare wheel swap, and mobile balancing on the spot.",
    to: "/servisi/modzravi-vulkanizacia",
  },
  {
    title: "Battery Jump Start & Replacement",
    price: "From 30 GEL",
    desc: "Safe 12V booster jump-start for petrol, diesel, hybrid, and EV vehicles, plus new battery delivery.",
    to: "/servisi/manqanis-daqoqva-akumulatori",
  },
  {
    title: "EV Chargers Map in Georgia",
    price: "Free Map",
    desc: "Interactive map of DC fast chargers (CCS2, CHAdeMO, GB/T) and AC Type 2 municipal chargers across Georgia.",
    to: "/map/chargers",
  },
  {
    title: "Live Fuel Prices in Georgia Today",
    price: "Updated Daily",
    desc: "Compare Regular, Premium, Super, Euro Diesel, and LPG prices across Rompetrol, Wissol, Gulf, Socar, and Lukoil.",
    to: "/fuel-importers",
  },
];

const EN_FAQS = [
  {
    question: "How do I find a reliable English-speaking car mechanic near me in Tbilisi or Batumi?",
    answer:
      "Call FixUp's English-friendly concierge desk at +995 574 04 79 94 or submit your Georgian mobile number on this page. Our team will translate your car issue, match you with a verified specialist or mobile mechanic near you, and confirm transparent pricing upfront.",
  },
  {
    question: "How fast can a tow truck or mobile mechanic arrive in Tbilisi?",
    answer:
      "Average arrival time in Tbilisi, Batumi, Kutaisi, and Rustavi is 20 to 40 minutes depending on traffic. Emergency towing and jump-start services operate 24/7.",
  },
  {
    question: "How much does car diagnostics or towing cost in Georgia?",
    answer:
      "In-shop computer diagnostics typically costs 30–50 GEL (on-site mobile diagnostics 50–80 GEL), battery jump-start 30–60 GEL, and standard city flatbed towing 50–80 GEL.",
  },
];

export default function EnglishServiceLanding() {
  const [phone, setPhone] = useState("");
  const [car, setCar] = useState("");
  const [city, setCity] = useState("თბილისი");
  const [problem, setProblem] = useState("");
  const [state, setState] = useState({ sending: false, error: "", done: false });

  const canonical = "https://fixup.ge/en";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: "Please enter a valid 9-digit Georgian mobile number (5XX XX XX XX)." });
      return;
    }
    const cleanProblem = `[EN] ${problem.trim() || "Need mechanic / roadside assistance"}`;
    setState({ sending: true, error: "", done: false });
    const { error } = await growthDb.rpc("submit_driver_request", {
      p_phone: phone,
      p_city: city,
      p_problem: cleanProblem.slice(0, 500),
      p_car: car.trim() ? car.trim().slice(0, 80) : null,
    });
    if (error) {
      setState({
        sending: false,
        done: false,
        error: "Could not submit request. Please call us directly at +995 574 04 79 94.",
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  return (
    <Layout>
      <SEOHead
        title="Car Mechanic Near Me in Tbilisi & Georgia — 24/7 Auto Repair & Tow Truck | FixUp"
        description="Need a trusted car mechanic near you in Tbilisi, Batumi, Kutaisi or anywhere in Georgia? 550+ verified auto repair shops, 24/7 tow truck, mobile mechanic & English concierge: +995 574 04 79 94."
        canonical={canonical}
        url={canonical}
        keywords="mechanic near me, car repair tbilisi, auto mechanic georgia, tow truck tbilisi, mobile mechanic tbilisi, car service batumi, ev chargers georgia, fuel prices georgia"
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: "https://fixup.ge/" },
          { name: "Car Repair in Georgia (English)", url: canonical },
        ]}
      />
      <FAQSchema faqs={EN_FAQS} />

      <div lang="en" className={`${catalogueContainerClassName} py-6 md:py-10 space-y-8`}>
        <section className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.07] via-card to-amber-500/[0.07] p-5 shadow-sm md:p-8">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                  <Headphones className="h-3.5 w-3.5" />
                  English Support • Free Mechanic Matching
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  24/7 Roadside Help
                </span>
              </div>

              <h1 className="text-2xl font-extrabold leading-tight text-foreground md:text-4xl">
                Find a Trusted Car Mechanic Near You in Tbilisi &amp; Across Georgia
              </h1>

              <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                FixUp.ge is Georgia&apos;s largest automotive marketplace with <strong>550+ verified auto services</strong>. Don&apos;t speak Georgian? No problem — call our concierge hotline or request a callback, and we will match you with the right mechanic, mobile technician, or 24/7 tow truck with fair local pricing.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={OFFICIAL_PHONE_HREF}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>Call Now: {OFFICIAL_PHONE_DISPLAY}</span>
                </a>
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  Browse All 550+ Listings
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  No language-barrier overcharging — transparent local GEL prices
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Tbilisi, Batumi, Kutaisi, Rustavi, Gudauri &amp; highways
                </span>
              </div>
            </div>

            {/* English Callback Form */}
            <div className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
              {state.done ? (
                <div role="status" className="py-6 text-center space-y-2">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h2 className="text-lg font-bold">Request Received!</h2>
                  <p className="text-sm text-muted-foreground">
                    Our concierge will call you shortly at +995 {formatNational(phone)}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground">Request an English Callback</h2>
                    <p className="text-xs text-muted-foreground">
                      Tell us what happened and we&apos;ll arrange the right mechanic for you
                    </p>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    Georgian Mobile Number *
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
                      City
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none"
                      >
                        <option value="თბილისი">Tbilisi</option>
                        <option value="ბათუმი">Batumi</option>
                        <option value="ქუთაისი">Kutaisi</option>
                        <option value="რუსთავი">Rustavi</option>
                        <option value="მცხეთა">Mtskheta</option>
                        <option value="გორი">Gori</option>
                        <option value="თელავი">Telavi</option>
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-muted-foreground">
                      Car Make / Model
                      <input
                        type="text"
                        maxLength={60}
                        value={car}
                        onChange={(e) => setCar(e.target.value)}
                        placeholder="e.g. Toyota Prius 2018"
                        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-medium text-muted-foreground">
                    What do you need help with?
                    <input
                      type="text"
                      maxLength={200}
                      value={problem}
                      onChange={(e) => setProblem(e.target.value)}
                      placeholder="e.g. Flat tire, Check Engine, tow truck, brake pads"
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
                    Find Me a Mechanic
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Popular Services in English */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold md:text-2xl flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" />
            Most Requested Automotive Services &amp; Tools in Georgia
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ENGLISH_SERVICES.map((item) => (
              <Link
                key={item.to}
                to={item.to}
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

        {/* Cities */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Browse Auto Repair Shops by City
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              ["/city/tbilisi", "Auto Repair in Tbilisi"],
              ["/city/batumi", "Auto Repair in Batumi"],
              ["/city/kutaisi", "Auto Repair in Kutaisi"],
              ["/city/rustavi", "Auto Repair in Rustavi"],
              ["/city/gori", "Auto Repair in Gori"],
              ["/city/zugdidi", "Auto Repair in Zugdidi"],
              ["/city/telavi", "Auto Repair in Telavi"],
              ["/evakuatori/tbilisi", "Tow Truck Tbilisi"],
              ["/evakuatori/batumi", "Tow Truck Batumi"],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
              >
                {label}
              </Link>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            Frequently Asked Questions — Auto Repair in Georgia
          </h2>
          <div className="space-y-2.5">
            {EN_FAQS.map((faq) => (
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
