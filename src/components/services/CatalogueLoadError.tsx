import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/useLanguage";

const messages = {
  ka: ["სერვისები ვერ ჩაიტვირთა. შეამოწმეთ ინტერნეტი და სცადეთ ხელახლა.", "ხელახლა ცდა"],
  en: ["Could not load services. Check your connection and try again.", "Try again"],
  ru: ["Не удалось загрузить услуги. Проверьте подключение и попробуйте снова.", "Повторить"],
};

export default function CatalogueLoadError({ retry }: { retry: () => void }) {
  const { lang } = useLanguage();
  const [message, label] = messages[lang];
  return (
    <div role="alert" data-catalogue-error className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm">
      <p>{message}</p>
      <Button variant="outline" className="min-h-11" onClick={retry}>{label}</Button>
    </div>
  );
}
