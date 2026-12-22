import { useState, useEffect } from "react";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

type Stats = {
  mechanics: number;
  services: number;
  customers: number;
  completedBookings: number;
};

const BASELINE: Stats = {
  mechanics: 200,
  customers: 3000,
  services: 550,
  completedBookings: 1500,
};

const MONTHLY_GROWTH = 20;
const formatStat = (n: number) => `${n.toLocaleString("en-US")}+`;

const About = () => {
  const { lang, lPath } = useLanguage();
  const [stats, setStats] = useState<Stats>(BASELINE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [m, c, s, b] = await Promise.all([
          supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "mechanic"),
          supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "customer"),
          supabase.from("mechanic_services").select("*", { count: "exact", head: true }),
          supabase.from("bookings").select("*", { count: "exact", head: true }).eq("status", "completed"),
        ]);
        setStats({
          mechanics: Math.max(m.count || 0, BASELINE.mechanics),
          customers: Math.max(c.count || 0, BASELINE.customers),
          services: Math.max(s.count || 0, BASELINE.services),
          completedBookings: Math.max(b.count || 0, BASELINE.completedBookings),
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const canonical = `https://fixup.ge${lPath("/about")}`;

  return (
    <Layout>
      <SEOHead
        title={
          lang === "en"
            ? "About FixUp.ge — Georgia's #1 Automotive Service Marketplace"
            : lang === "ru"
              ? "О платформе FixUp.ge — сервис поиска автомехаников в Грузии"
              : "ჩვენ შესახებ"
        }
        description={
          lang === "en"
            ? "FixUp.ge connects car owners across Georgia with verified mechanics, 24/7 tow trucks, live fuel prices, and EV chargers."
            : lang === "ru"
              ? "FixUp.ge объединяет автовладельцев и проверенных автомехаников по всей Грузии: ремонт авто, эвакуатор 24/7, цены на топливо и электрозарядки."
              : "ავტოხელოსანი არის პლატფორმა, რომელიც აკავშირებს ავტომფლობელებს კვალიფიციურ ავტომექანიკოსებთან საქართველოში."
        }
        keywords="fixup.ge, auto repair georgia, car mechanic tbilisi, ავტოხელოსანი, ავტოსერვისი"
        url={canonical}
        canonical={canonical}
      />
      <div className="bg-muted py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto bg-card p-8 rounded-lg shadow-sm">
            <h1 className="text-3xl font-bold mb-6">
              {lang === "en"
                ? "About Us — FixUp.ge"
                : lang === "ru"
                  ? "О платформе — FixUp.ge"
                  : "ჩვენ შესახებ — ავტოხელოსანი (Fixup.ge)"}
            </h1>

            {lang === "en" ? (
              <>
                <p className="mb-4">
                  FixUp.ge is Georgia&apos;s leading automotive marketplace connecting car owners with qualified,
                  verified auto mechanics and workshops across Tbilisi, Batumi, Kutaisi, Rustavi, and nationwide. Our
                  mission is to make car maintenance and roadside emergencies simple, transparent, and accessible in
                  Georgian, English, and Russian.
                </p>
                <p className="mb-4">With FixUp, drivers can:</p>
                <ul className="list-disc pl-6 mb-6">
                  <li className="mb-2">Search verified mechanics by category, car brand, and city</li>
                  <li className="mb-2">Order 24/7 flatbed tow trucks and mobile on-site technicians</li>
                  <li className="mb-2">Compare live daily fuel prices and find EV charging stations on the map</li>
                  <li className="mb-2">Read verified customer reviews and request free concierge mechanic matching</li>
                </ul>
              </>
            ) : lang === "ru" ? (
              <>
                <p className="mb-4">
                  FixUp.ge — крупнейшая автомобильная онлайн-платформа Грузии, связывающая автовладельцев с
                  квалифицированными автомеханиками и проверенными СТО в Тбилиси, Батуми, Кутаиси, Рустави и других
                  городах. Наша цель — сделать ремонт и обслуживание автомобиля прозрачным, удобным и понятным на
                  грузинском, английском и русском языках.
                </p>
                <p className="mb-4">Возможности платформы для водителей:</p>
                <ul className="list-disc pl-6 mb-6">
                  <li className="mb-2">Поиск профильных мастеров по 40 категориям, маркам авто и городам</li>
                  <li className="mb-2">Вызов эвакуатора 24/7 и мобильных мастеров с выездом на место</li>
                  <li className="mb-2">Ежедневное сравнение цен на топливо и интерактивная карта EV зарядок и АЗС</li>
                  <li className="mb-2">Реальные отзывы клиентов и бесплатный подбор мастера по горячей линии</li>
                </ul>
              </>
            ) : (
              <>
                <p className="mb-4">
                  ავტოხელოსანი (Fixup.ge) არის ქართული ონლაინ პლატფორმა, რომელიც ავტომფლობელებს აკავშირებს
                  კვალიფიციურ და გამოცდილ ავტომექანიკოსებთან მთელი საქართველოს მასშტაბით. ჩვენი მისიაა
                  მაქსიმალურად გავამარტივოთ და გავამჭვირვალოთ ავტომობილის მოვლისა და შეკეთების პროცესი.
                </p>
                <p className="mb-4">ჩვენი პლატფორმა საშუალებას აძლევს მომხმარებლებს:</p>
                <ul className="list-disc pl-6 mb-6">
                  <li className="mb-2">მოძებნონ კვალიფიციური ხელოსნები</li>
                  <li className="mb-2">მიიღონ დეტალური ინფორმაცია მათი გამოცდილებისა და სპეციალობების შესახებ</li>
                  <li className="mb-2">დაჯავშნონ მომსახურება ონლაინ</li>
                  <li className="mb-2">დატოვონ და წაიკითხონ შეფასებები</li>
                </ul>
              </>
            )}

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="bg-muted p-4 rounded-lg text-center">
                    <Skeleton className="h-10 w-16 mx-auto mb-2" />
                    <Skeleton className="h-4 w-24 mx-auto" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 mb-6 bg-primary/5 p-6 rounded-lg">
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">{formatStat(stats.mechanics)}</p>
                  <p className="text-sm text-muted-foreground">
                    {lang === "en" ? "Mechanics" : lang === "ru" ? "Мастеров" : "ხელოსანი"}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">{formatStat(stats.customers)}</p>
                  <p className="text-sm text-muted-foreground">
                    {lang === "en" ? "Drivers" : lang === "ru" ? "Водителей" : "მომხმარებელი"}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">{formatStat(stats.services)}</p>
                  <p className="text-sm text-muted-foreground">
                    {lang === "en" ? "Services" : lang === "ru" ? "Услуг" : "სერვისი"}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">{formatStat(stats.completedBookings)}</p>
                  <p className="text-sm text-muted-foreground">
                    {lang === "en" ? "Completed Jobs" : lang === "ru" ? "Выполненных заказов" : "დასრულებული ჯავშანი"}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 mb-8 bg-green-50 border border-green-200 p-4 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600 flex-shrink-0" />
              <p className="text-sm md:text-base text-green-800 text-center">
                {lang === "en" ? (
                  <>
                    Growing every month — <span className="font-bold">+{MONTHLY_GROWTH}%</span> monthly growth
                  </>
                ) : lang === "ru" ? (
                  <>
                    Постоянный рост платформы — <span className="font-bold">+{MONTHLY_GROWTH}%</span> ежемесячно
                  </>
                ) : (
                  <>
                    ჩვენ მუდმივად ვიზრდებით — ყოველთვიური ზრდა <span className="font-bold">+{MONTHLY_GROWTH}%</span>
                  </>
                )}
              </p>
            </div>

            <h2 className="text-xl font-semibold mb-3">
              {lang === "en" ? "Our Story" : lang === "ru" ? "Наша история" : "ჩვენი ისტორია"}
            </h2>
            <p>
              {lang === "en"
                ? "Launched in 2025 in Tbilisi, FixUp bridges modern digital convenience with Georgia's automotive repair industry — adding new verified workshops, 24/7 roadside coverage, and satisfied drivers nationwide every day."
                : lang === "ru"
                  ? "Платформа была запущена в 2025 году в Тбилиси в ответ на растущий спрос на прозрачный и надёжный автосервис. Мы объединяем технологии и автоиндустрию, ежедневно подключая новых мастеров и помогая тысячам водителей по всей Грузии."
                  : "პლატფორმა 2025 წელს შეიქმნა, როგორც პასუხი მზარდ მოთხოვნაზე გამჭვირვალე და სანდო ავტოსერვისზე. ჩვენ ვაერთიანებთ თანამედროვე ტექნოლოგიასა და ავტოშეკეთების ინდუსტრიას, რათა მომხმარებელს უკეთესი გამოცდილება შევუქმნათ. დღითი დღე ვიზრდებით — ემატება ახალი ხელოსნები, სერვისები და კმაყოფილი მომხმარებლები მთელი ქვეყნის მასშტაბით."}
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default About;
