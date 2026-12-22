import { useQuery } from "@tanstack/react-query";
import { publicServiceCityCountsOptions } from "@/lib/serviceMetadata";
import HorizontalFilterChoices from "@/components/services/HorizontalFilterChoices";
import { useLanguage } from "@/i18n/useLanguage";

export default function CityFilter({ cities, selectedCity, onChange, getHref, availableCities }: { cities: string[]; selectedCity: string | null; onChange: (city: string | null) => void; getHref?: (city: string) => string | undefined; availableCities?: string[] }) {
  const { lang, translateCity } = useLanguage();
  const { data } = useQuery(publicServiceCityCountsOptions);
  const ranked = [...new Set([...(data || []).map(row => row.city), ...cities, ...(selectedCity ? [selectedCity] : [])])].filter(city => !availableCities || availableCities.includes(city) || city === selectedCity);
  const label = lang === "en" ? "Select city" : lang === "ru" ? "Выбор города" : "ქალაქის არჩევა";
  const prev = lang === "en" ? "Previous cities" : lang === "ru" ? "Предыдущие города" : "წინა ქალაქები";
  const next = lang === "en" ? "Next cities" : lang === "ru" ? "Следующие города" : "შემდეგი ქალაქები";
  return <HorizontalFilterChoices getHref={getHref} formatLabel={lang === "ka" ? undefined : translateCity} items={ranked} selected={selectedCity ? [selectedCity] : []} onToggle={city => onChange(selectedCity === city ? null : city)} label={label} previousLabel={prev} nextLabel={next} />;
}
