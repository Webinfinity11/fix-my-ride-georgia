import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Headphones, Loader2, PhoneCall, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { growthDb } from "@/lib/growthDb";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";
import { useLanguage } from "@/i18n/useLanguage";

export interface FixupConciergeCardProps {
  topic: string;
  locationLocative?: string;
  cityName?: string;
  carLabel?: string;
  variant?: "empty" | "assist";
}

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

const CONCIERGE_COPY = {
  ka: {
    aria: "FixUp-ის ხელოსნის შერჩევის სერვისი",
    badge: "FixUp კონსიერჟი • უფასო დახმარება",
    fast: "სწრაფი რეაგირება",
    headingEmpty: (topic: string, loc: string) =>
      `გჭირდებათ ${topic}${loc}? დაგვირეკეთ და ჩვენ გიპოვით სანდო ხელოსანს!`,
    headingAssist: (topic: string, loc: string) =>
      `${topic}${loc} — დაგვირეკეთ და შეგირჩევთ გამოცდილ სპეციალისტს`,
    bodyEmpty: (loc: string) =>
      `ამ განყოფილებაში ონლაინ განცხადებები ემატება, თუმცა FixUp-ის პარტნიორ ხელოსანთა ბაზაში გვყავს გადამოწმებული სპეციალისტები${loc}. დაგვირეკეთ ცხელ ხაზზე ან დატოვეთ ნომერი და რამდენიმე წუთში დაგაკავშირებთ შესაბამის ხელოსანთან.`,
    bodyAssist: (loc: string) =>
      `არ დაკარგოთ დრო ძებნაში — დაგვირეკეთ FixUp-ის ცხელ ხაზზე ან დატოვეთ ნომერი. ჩვენი ოპერატორი დააზუსტებს პრობლემას და პირდაპირ დაგაკავშირებთ თავისუფალ ხელოსანთან${loc}.`,
    fullRequest: "დეტალური განაცხადის დატოვება",
    trust1: "გადამოწმებული ხელოსნები და ავტოსერვისები",
    trust2: "მძღოლისთვის სრულიად უფასო შერჩევა",
    doneTitle: "მოთხოვნა მიღებულია!",
    doneDesc: (ph: string) =>
      `ჩვენი გუნდი ან შესაბამისი ხელოსანი მალე დაგიკავშირდებათ ნომერზე +995 ${ph}.`,
    formTitle: "დატოვეთ ნომერი — ჩვენ დაგირეკავთ",
    requestLabel: "მოთხოვნა:",
    phoneLabel: "თქვენი მობილურის ნომერი *",
    noteLabel: "დამატებითი დეტალი (სურვილისამებრ)",
    notePhCar: "მაგ. წელი, სიმპტომი ან მისამართი",
    notePhGen: "მაგ. მანქანის მოდელი ან მისამართი",
    submitBtn: "ხელოსნის მოძიება",
    errPhone: "ჩაწერეთ სწორი მობილურის ნომერი (5XX XX XX XX).",
    errMany: "დღეს უკვე რამდენჯერმე გაგზავნეთ განაცხადი. დაგვირეკეთ პირდაპირ: 574 04 79 94.",
    errSend: "ვერ გაიგზავნა. დაგვირეკეთ პირდაპირ: 574 04 79 94.",
  },
  en: {
    aria: "FixUp Free Mechanic Concierge Service",
    badge: "FixUp Concierge • Free Matching",
    fast: "Fast Callback",
    headingEmpty: (topic: string, loc: string) =>
      `Need ${topic}${loc}? Call us and we'll match you with a verified mechanic!`,
    headingAssist: (topic: string, loc: string) =>
      `${topic}${loc} — Call FixUp & we'll connect you with a trusted specialist`,
    bodyEmpty: (loc: string) =>
      `Online listings in this section are expanding, and FixUp's partner network includes verified specialists${loc}. Call our hotline or leave your Georgian mobile number for a quick callback.`,
    bodyAssist: (loc: string) =>
      `Save time — call FixUp's concierge desk or leave your number. Our English-friendly team will clarify your car issue and connect you directly with an available specialist${loc}.`,
    fullRequest: "Leave Detailed Request",
    trust1: "Verified auto repair shops & mobile technicians",
    trust2: "100% free matching for drivers",
    doneTitle: "Request Received!",
    doneDesc: (ph: string) => `Our team or a matched specialist will call you shortly at +995 ${ph}.`,
    formTitle: "Leave your number — we'll call you back",
    requestLabel: "Topic:",
    phoneLabel: "Georgian Mobile Number *",
    noteLabel: "Car model or location (optional)",
    notePhCar: "e.g. year, symptom, or street",
    notePhGen: "e.g. Toyota Prius 2018, Saburtalo",
    submitBtn: "Find Me a Mechanic",
    errPhone: "Please enter a valid 9-digit Georgian mobile number (5XX XX XX XX).",
    errMany: "Daily request limit reached. Please call us directly: +995 574 04 79 94.",
    errSend: "Could not send request. Please call directly: +995 574 04 79 94.",
  },
  ru: {
    aria: "Служба подбора автомеханика FixUp",
    badge: "Консьерж FixUp • Бесплатный подбор",
    fast: "Быстрый отклик",
    headingEmpty: (topic: string, loc: string) =>
      `Нужен сервис «${topic}»${loc}? Позвоните нам — подберём проверенного мастера!`,
    headingAssist: (topic: string, loc: string) =>
      `${topic}${loc} — бесплатный подбор проверенного специалиста по телефону`,
    bodyEmpty: (loc: string) =>
      `Онлайн-объявления в этом разделе пополняются, но в партнёрской базе FixUp уже есть проверенные мастера${loc}. Позвоните на горячую линию или оставьте номер — свяжем со специалистом за несколько минут.`,
    bodyAssist: (loc: string) =>
      `Не тратьте время на обзвон — позвоните на горячую линию FixUp или оставьте телефон. Наш оператор уточнит поломку и напрямую свяжет вас со свободным мастером${loc}.`,
    fullRequest: "Оставить подробную заявку",
    trust1: "Проверенные автосервисы и выездные мастера",
    trust2: "Подбор для водителя абсолютно бесплатный",
    doneTitle: "Заявка принята!",
    doneDesc: (ph: string) => `Наш оператор или профильный мастер скоро свяжется с вами по номеру +995 ${ph}.`,
    formTitle: "Оставьте номер — мы перезвоним",
    requestLabel: "Запрос:",
    phoneLabel: "Грузинский мобильный номер *",
    noteLabel: "Марка авто или адрес (необязательно)",
    notePhCar: "напр. год выпуска, симптом или район",
    notePhGen: "напр. Toyota Prius, Батуми / Сабуртало",
    submitBtn: "Подобрать мастера",
    errPhone: "Введите корректный грузинский мобильный номер (5XX XX XX XX).",
    errMany: "Превышен дневной лимит заявок. Позвоните нам напрямую: +995 574 04 79 94.",
    errSend: "Не удалось отправить. Позвоните напрямую: +995 574 04 79 94.",
  },
} as const;

export function FixupConciergeCard({
  topic,
  locationLocative,
  cityName = "თბილისი",
  carLabel,
  variant = "empty",
}: FixupConciergeCardProps) {
  const { lang, lPath } = useLanguage();
  const c = CONCIERGE_COPY[lang];
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<{ sending: boolean; error: string; done: boolean }>({
    sending: false,
    error: "",
    done: false,
  });

  const locSuffix = locationLocative ? ` ${locationLocative}` : "";
  const langTag = lang === "ka" ? "" : `[${lang.toUpperCase()}] `;
  const defaultProblem = `${langTag}${topic}${locSuffix}${note.trim() ? ` — ${note.trim()}` : ""}`;

  const handleCallbackSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: c.errPhone });
      return;
    }
    const problemText = defaultProblem.length >= 5 ? defaultProblem : `${defaultProblem} — mechanic request`;
    setState({ sending: true, error: "", done: false });
    const { error } = await growthDb.rpc("submit_driver_request", {
      p_phone: phone,
      p_city: cityName || "თბილისი",
      p_problem: problemText.slice(0, 500),
      p_car: carLabel ? carLabel.slice(0, 80) : null,
    });
    if (error) {
      const tooMany = error.message?.includes("too_many_requests");
      setState({
        sending: false,
        done: false,
        error: tooMany ? c.errMany : c.errSend,
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  return (
    <section
      aria-label={c.aria}
      data-concierge-card={variant}
      className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.06] via-card to-amber-500/[0.06] p-5 shadow-sm md:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Headphones className="h-3.5 w-3.5" />
              {c.badge}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Clock className="h-3 w-3 text-emerald-600" />
              {c.fast}
            </span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-foreground md:text-2xl">
            {variant === "empty" ? c.headingEmpty(topic, locSuffix) : c.headingAssist(topic, locSuffix)}
          </h2>

          <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
            {variant === "empty" ? c.bodyEmpty(locSuffix) : c.bodyAssist(locSuffix)}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={OFFICIAL_PHONE_HREF}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-5 py-3 text-base font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PhoneCall className="h-5 w-5 shrink-0" />
              <span>{OFFICIAL_PHONE_DISPLAY}</span>
            </a>
            <Link
              to={lPath("/request")}
              className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              {c.fullRequest}
            </Link>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              {c.trust1}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              {c.trust2}
            </span>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-xs md:p-5 lg:col-span-5">
          {state.done ? (
            <div role="status" className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold">{c.doneTitle}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{c.doneDesc(formatNational(phone))}</p>
            </div>
          ) : (
            <form onSubmit={handleCallbackSubmit} className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">{c.formTitle}</h3>
                <p className="text-xs text-muted-foreground">
                  {c.requestLabel}{" "}
                  <span className="font-medium text-foreground">
                    {topic}
                    {locSuffix}
                  </span>
                  {carLabel ? ` (${carLabel})` : ""}
                </p>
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
                    autoComplete="tel-national"
                    placeholder="5XX XX XX XX"
                    value={formatNational(phone)}
                    onChange={(e) => setPhone(nationalDigits(e.target.value))}
                    className="min-w-0 flex-1 bg-transparent px-3 text-base text-foreground outline-none"
                  />
                </span>
              </label>

              <label className="block text-xs font-medium text-muted-foreground">
                {c.noteLabel}
                <input
                  type="text"
                  maxLength={160}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={carLabel ? c.notePhCar : c.notePhGen}
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>

              {state.error && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {state.error}
                </p>
              )}

              <Button type="submit" className="h-11 w-full font-semibold" disabled={state.sending}>
                {state.sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {c.submitBtn}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default FixupConciergeCard;
