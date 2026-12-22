import { useLanguage } from "@/i18n/useLanguage";

export default function ServiceCatalogueHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { lang } = useLanguage();
  const resolvedSubtitle =
    subtitle ??
    (lang === "en"
      ? "Find verified car mechanics in Tbilisi, Batumi & Kutaisi — compare reviews and GEL prices"
      : lang === "ru"
        ? "Найдите проверенного автомеханика в Тбилиси, Батуми и Кутаиси — реальные отзывы и цены"
        : "იპოვე ხელოსანი თბილისში, ბათუმში, ქუთაისში — შეფასებებითა და ფასებით");
  return (
    <div className="text-center mb-3 md:mb-8">
      <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-1">{title}</h1>
      <p className="text-sm md:text-lg text-muted-foreground">{resolvedSubtitle}</p>
    </div>
  );
}
