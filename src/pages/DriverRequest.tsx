import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import cities from "@/data/cities.json";
import { growthDb } from "@/lib/growthDb";
import { formatNational, isMobile, nationalDigits } from "@/lib/vipPhone";
import { useLanguage } from "@/i18n/useLanguage";

const field = "mt-1 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";

const DriverRequest = () => {
  const { lang, t, lPath, translateCity } = useLanguage();
  const [problem, setProblem] = useState("");
  const [car, setCar] = useState("");
  const [city, setCity] = useState("თბილისი");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState({ sending: false, error: "", done: false });

  const errors: Record<string, string> =
    lang === "en"
      ? {
          invalid_phone: "Please enter a valid Georgian mobile number.",
          invalid_problem: "Please describe the car issue (at least 5 characters).",
          too_many_requests: "You have already submitted several requests today. Please try again tomorrow.",
        }
      : lang === "ru"
        ? {
            invalid_phone: "Введите корректный мобильный номер.",
            invalid_problem: "Опишите проблему с автомобилем (минимум 5 символов).",
            too_many_requests: "Сегодня вы уже отправили несколько заявок. Попробуйте завтра.",
          }
        : {
            invalid_phone: "ჩაწერეთ მობილურის ნომერი.",
            invalid_problem: "აღწერეთ პრობლემა (მინიმუმ 5 სიმბოლო).",
            too_many_requests: "დღეს უკვე რამდენჯერმე გაგზავნეთ. სცადეთ ხვალ.",
          };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.sending) return;
    if (!isMobile(phone)) {
      setState({ sending: false, done: false, error: errors.invalid_phone });
      return;
    }
    if (problem.trim().length < 5) {
      setState({ sending: false, done: false, error: errors.invalid_problem });
      return;
    }
    setState({ sending: true, error: "", done: false });
    const prefix = lang === "ka" ? "" : `[${lang.toUpperCase()}] `;
    const { error } = await growthDb.rpc("submit_driver_request", {
      p_phone: phone,
      p_city: city,
      p_problem: `${prefix}${problem}`.slice(0, 500),
      p_car: car || null,
    });
    if (error) {
      const known = Object.keys(errors).find((key) => error.message.includes(key));
      setState({
        sending: false,
        done: false,
        error: known
          ? errors[known]
          : lang === "en"
            ? "Could not submit. Please call us at +995 574 04 79 94."
            : lang === "ru"
              ? "Не удалось отправить. Позвоните нам: +995 574 04 79 94."
              : "ვერ გაიგზავნა. სცადეთ თავიდან ან დაგვირეკეთ: 574 04 79 94.",
      });
      return;
    }
    setState({ sending: false, error: "", done: true });
  };

  const canonical = `https://fixup.ge${lPath("/request")}`;

  return (
    <Layout>
      <SEOHead
        title={
          lang === "en"
            ? "Request a Car Mechanic Callback in Georgia | FixUp.ge"
            : lang === "ru"
              ? "Оставить заявку на подбор автомеханика в Грузии | FixUp.ge"
              : "დატოვე განაცხადი — იპოვე ხელოსანი | Fixup.ge"
        }
        description={
          lang === "en"
            ? "Describe your car problem and leave your Georgian mobile number — a verified mechanic or FixUp concierge will contact you."
            : lang === "ru"
              ? "Опишите поломку автомобиля и оставьте номер телефона — проверенный мастер или оператор FixUp свяжется с вами."
              : "აღწერეთ ავტომობილის პრობლემა და დატოვეთ ნომერი — ხელოსანი დაგიკავშირდებათ."
        }
        canonical={canonical}
        url={canonical}
      />
      <div className="container mx-auto max-w-xl px-4 py-8">
        <h1 className="text-center text-3xl font-extrabold">
          {lang === "en"
            ? "Request a Mechanic"
            : lang === "ru"
              ? "Заявка на подбор мастера"
              : "დატოვე განაცხადი"}
        </h1>
        {state.done ? (
          <div role="status" className="mt-6 rounded-xl border bg-card p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
            <h2 className="mt-3 text-xl font-semibold">
              {lang === "en" ? "Request Received" : lang === "ru" ? "Заявка принята" : "განაცხადი მიღებულია"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {lang === "en"
                ? `A specialist will contact you at +995 ${formatNational(phone)}.`
                : lang === "ru"
                  ? `Мастер или оператор свяжется с вами по номеру +995 ${formatNational(phone)}.`
                  : `ხელოსანი დაგიკავშირდებათ ნომერზე +995 ${formatNational(phone)}.`}
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to={lPath("/")}>{t.home}</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              {lang === "en" ? "What is the car issue? *" : lang === "ru" ? "Опишите проблему *" : "რა პრობლემაა? *"}
              <textarea
                required
                rows={4}
                maxLength={500}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "e.g. Brakes squeaking, Check Engine light"
                    : lang === "ru"
                      ? "напр. Скрипят тормоза, горит Check Engine"
                      : "მაგ. მუხრუჭი ჭრიალებს"
                }
                className={`${field} py-2`}
              />
            </label>
            <label className="block text-sm font-medium">
              {lang === "en" ? "Car Make & Model" : lang === "ru" ? "Автомобиль" : "მანქანა"}
              <Input
                maxLength={80}
                value={car}
                onChange={(e) => setCar(e.target.value)}
                placeholder="Toyota Prius 2016"
                className="mt-1 h-11 text-base"
              />
            </label>
            <label className="block text-sm font-medium">
              {lang === "en" ? "City" : lang === "ru" ? "Город" : "ქალაქი"}
              <select value={city} onChange={(e) => setCity(e.target.value)} className={`${field} h-11`}>
                {cities.map((item) => (
                  <option key={item.slug} value={item.name}>
                    {translateCity(item.slug)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              {lang === "en" ? "Mobile Number *" : lang === "ru" ? "Мобильный номер *" : "მობილურის ნომერი *"}
              <span className="mt-1 flex h-12 overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                <span className="flex items-center border-r bg-muted px-3 text-base font-semibold text-muted-foreground">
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
                  className="min-w-0 flex-1 bg-transparent px-3 text-lg outline-none"
                />
              </span>
            </label>
            {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={state.sending}>
              {state.sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {lang === "en" ? "Submit Request" : lang === "ru" ? "Отправить заявку" : "გაგზავნა"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {lang === "en"
                ? "Your phone number and issue description will be shared only with matched mechanics."
                : lang === "ru"
                  ? "Ваш номер и описание поломки передаются только подобранным профильным мастерам."
                  : "ნომერი და აღწერა გადაეცემა შერჩეულ ხელოსნებს."}
            </p>
          </form>
        )}
      </div>
    </Layout>
  );
};

export default DriverRequest;
