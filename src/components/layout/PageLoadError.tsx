import { Helmet } from "react-helmet-async";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/useLanguage";

const messages = {
  ka: ["გვერდი ვერ ჩაიტვირთა", "შეამოწმეთ ინტერნეტი და სცადეთ ხელახლა.", "ხელახლა ცდა"],
  en: ["The page could not be loaded", "Check your connection and try again.", "Try again"],
  ru: ["Не удалось загрузить страницу", "Проверьте подключение и попробуйте снова.", "Повторить"],
};

// A failed request is not a missing page: no 404 wording and no redirect, only a
// retry. It is kept out of the index because it carries no content of its own.
export default function PageLoadError({ retry = () => window.location.reload() }: { retry?: () => void }) {
  const { lang } = useLanguage();
  const [heading, text, label] = messages[lang];
  return (
    <>
      <Helmet>
        <title>{`${heading} | FixUp.ge`}</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <Header />
      <main className="min-h-[70vh] flex items-center justify-center bg-muted px-4">
        <div role="alert" data-page-load-error className="bg-white p-8 rounded-lg shadow-sm text-center max-w-md">
          <p className="text-2xl font-bold mb-2">{heading}</p>
          <p className="mb-6 text-muted-foreground">{text}</p>
          <Button className="min-h-11" onClick={retry}>{label}</Button>
        </div>
      </main>
    </>
  );
}
