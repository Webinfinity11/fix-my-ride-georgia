
import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import Header from "@/components/layout/Header";
import { Home, ArrowLeft, Search } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

const NotFound = () => {
  const location = useLocation();
  const { lang, lPath } = useLanguage();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  const title =
    lang === "en"
      ? "404 - Page Not Found | FixUp.ge"
      : lang === "ru"
        ? "404 - Страница не найдена | FixUp.ge"
        : "404 - გვერდი ვერ მოიძებნა | ავტოხელოსანი";
  const heading =
    lang === "en" ? "Page Not Found" : lang === "ru" ? "Страница не найдена" : "გვერდი ვერ მოიძებნა";
  const desc =
    lang === "en"
      ? `The requested page "${location.pathname}" does not exist or has moved.`
      : lang === "ru"
        ? `Запрошенная страница «${location.pathname}» не существует или была перемещена.`
        : `მოთხოვნილი გვერდი „${location.pathname}" არ არსებობს ან მოძველებულია.`;

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta httpEquiv="status" content="404" />
      </Helmet>
      <Header />
      <div className="min-h-[70vh] flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md px-4">
          <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
          <p className="text-2xl font-medium text-gray-800 mb-2">{heading}</p>
          <p className="text-gray-600 mb-6">{desc}</p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="default" asChild>
              <Link to={lPath("/")} className="flex items-center gap-2">
                <Home size={18} />
                {lang === "en" ? "Back to Home" : lang === "ru" ? "На главную" : "მთავარ გვერდზე დაბრუნება"}
              </Link>
            </Button>

            <Button variant="outline" asChild>
              <Link to={lPath("/services")} className="flex items-center gap-2">
                <Search size={18} />
                {lang === "en" ? "Browse Services" : lang === "ru" ? "Поиск сервисов" : "სერვისების ძიება"}
              </Link>
            </Button>

            <Button variant="outline" onClick={() => window.history.back()} className="flex items-center gap-2">
              <ArrowLeft size={18} />
              {lang === "en" ? "Go Back" : lang === "ru" ? "Назад" : "უკან დაბრუნება"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default NotFound;
