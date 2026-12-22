import { useLanguage } from "@/i18n/useLanguage";

export function SkipToContent() {
  const { lang } = useLanguage();
  const label =
    lang === "en"
      ? "Skip to main content"
      : lang === "ru"
        ? "Перейти к основному содержимому"
        : "გადასვლა ძირითად კონტენტზე";
  return (
    <a
      href="#main-content"
      className="skip-link focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {label}
    </a>
  );
}
