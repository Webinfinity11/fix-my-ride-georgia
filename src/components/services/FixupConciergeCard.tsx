import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Headphones, Loader2, PhoneCall, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { growthDb } from "@/lib/growthDb";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";

export interface FixupConciergeCardProps {
  /** Context topic shown in copy & pre-filled in callback lead, e.g. "ევაკუატორი 24/7" or "Tesla Model 3 დიაგნოსტიკა" */
  topic: string;
  /** Optional locative location label, e.g. "ბათუმში", "გლდანში", "თბილისში" */
  locationLocative?: string;
  /** Optional nominative city name for lead RPC, defaults to "თბილისი" */
  cityName?: string;
  /** Optional car brand/model prefill for lead RPC, e.g. "Tesla Model 3" */
  carLabel?: string;
  /** "empty" when 0 listings exist on the page; "assist" when shown alongside listings or on emergency hubs */
  variant?: "empty" | "assist";
}

const OFFICIAL_PHONE_HREF = "tel:+995574047994";
const OFFICIAL_PHONE_DISPLAY = "+995 574 04 79 94";

export function FixupConciergeCard({
  topic,
  locationLocative,
  cityName = "თბილისი",
  carLabel,
  variant = "empty",
}: FixupConciergeCardProps) {
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<{ sending: boolean; error: string; done: boolean }>({
    sending: false,
    error: "",
    done: false,
  });

  const locSuffix = locationLocative ? ` ${locationLocative}` : "";
  const defaultProblem = `${topic}${locSuffix}${note.trim() ? ` — ${note.trim()}` : ""}`;

  const handleCallbackSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: "ჩაწერეთ სწორი მობილურის ნომერი (5XX XX XX XX)." });
      return;
    }
    const problemText = defaultProblem.length >= 5 ? defaultProblem : `${defaultProblem} — ხელოსნის მოძიება`;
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
        error: tooMany
          ? "დღეს უკვე რამდენჯერმე გაგზავნეთ განაცხადი. დაგვირეკეთ პირდაპირ: 574 04 79 94."
          : "ვერ გაიგზავნა. დაგვირეკეთ პირდაპირ: 574 04 79 94.",
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  return (
    <section
      aria-label="FixUp-ის ხელოსნის შერჩევის სერვისი"
      data-concierge-card={variant}
      className="rounded-2xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.06] via-card to-amber-500/[0.06] p-5 shadow-sm md:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left: Company value prop + direct call CTA */}
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Headphones className="h-3.5 w-3.5" />
              FixUp კონსიერჟი • უფასო დახმარება
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border bg-background/80 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Clock className="h-3 w-3 text-emerald-600" />
              სწრაფი რეაგირება
            </span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-foreground md:text-2xl">
            {variant === "empty"
              ? `გჭირდებათ ${topic}${locSuffix}? დაგვირეკეთ და ჩვენ გიპოვით სანდო ხელოსანს!`
              : `${topic}${locSuffix} — დაგვირეკეთ და შეგირჩევთ გამოცდილ სპეციალისტს`}
          </h2>

          <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
            {variant === "empty"
              ? `ამ განყოფილებაში ონლაინ განცხადებები ემატება, თუმცა FixUp-ის პარტნიორ ხელოსანთა ბაზაში გვყავს გადამოწმებული სპეციალისტები${locSuffix}. დაგვირეკეთ ცხელ ხაზზე ან დატოვეთ ნომერი და რამდენიმე წუთში დაგაკავშირებთ შესაბამის ხელოსანთან.`
              : `არ დაკარგოთ დრო ძებნაში — დაგვირეკეთ FixUp-ის ცხელ ხაზზე ან დატოვეთ ნომერი. ჩვენი ოპერატორი დააზუსტებს პრობლემას და პირდაპირ დაგაკავშირებთ თავისუფალ ხელოსანთან${locSuffix}.`}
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
              to="/request"
              className="inline-flex items-center justify-center rounded-xl border bg-background px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              დეტალური განაცხადის დატოვება
            </Link>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              გადამოწმებული ხელოსნები და ავტოსერვისები
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              მძღოლისთვის სრულიად უფასო შერჩევა
            </span>
          </div>
        </div>

        {/* Right: Quick 1-step callback widget */}
        <div className="rounded-xl border bg-card p-4 shadow-xs md:p-5 lg:col-span-5">
          {state.done ? (
            <div role="status" className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <h3 className="mt-2 text-base font-bold">მოთხოვნა მიღებულია!</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                ჩვენი გუნდი ან შესაბამისი ხელოსანი მალე დაგიკავშირდებათ ნომერზე +995 {formatNational(phone)}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleCallbackSubmit} className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">დატოვეთ ნომერი — ჩვენ დაგირეკავთ</h3>
                <p className="text-xs text-muted-foreground">
                  მოთხოვნა: <span className="font-medium text-foreground">{topic}{locSuffix}</span>
                  {carLabel ? ` (${carLabel})` : ""}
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
                დამატებითი დეტალი (სურვილისამებრ)
                <input
                  type="text"
                  maxLength={160}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={carLabel ? "მაგ. წელი, სიმპტომი ან მისამართი" : "მაგ. მანქანის მოდელი ან მისამართი"}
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
                ხელოსნის მოძიება
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default FixupConciergeCard;
