import { translateCategoryName, translateCityName, translateDistrictName, transliterateGeorgianName, type SiteLang } from "@/i18n/translations";
import type { ServiceTranslationEntry } from "@/i18n/serviceTranslations";
import variantIds from "@/data/service-variants.json";

type Listing = {
  id: number;
  name: string;
  city?: string | null;
  district?: string | null;
  description?: string | null;
  category?: { name: string } | null;
  mechanic?: { first_name?: string | null; last_name?: string | null } | null;
};
type Override = { meta_title?: string | null; meta_description?: string | null };

function clean(value?: string | null) {
  return value?.trim().replace(/\s+/g, " ") || "";
}

function excerpt(text: string, limit: number) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).trimEnd() + "…";
}

export function listingSeo(service: Listing, lang: SiteLang, translation?: ServiceTranslationEntry, override?: Override | null) {
  const category = translateCategoryName(service.category?.name, lang);
  const name = clean(lang === "en" ? translation?.name_en : lang === "ru" ? translation?.name_ru : service.name)
    || category || clean(service.name);
  const body = (lang === "en" ? translation?.description_en : lang === "ru" ? translation?.description_ru : service.description)?.trim() || "";
  const place = [translateCityName(service.city, lang), translateDistrictName(service.district, lang)]
    .filter(Boolean).map(value => transliterateGeorgianName(value, lang)).join(", ");
  const first = clean(service.mechanic?.first_name);
  const last = clean(service.mechanic?.last_name);
  const repeatsLast = (" " + first.toLowerCase()).endsWith(" " + last.toLowerCase());
  const provider = transliterateGeorgianName(
    [first !== "უცნობი" && first, !repeatsLast && last !== "ხელოსანი" && last].filter(Boolean).join(" "), lang);
  const label = [place, provider].filter(value => value && value.toLowerCase() !== name.toLowerCase()).join(" · ");
  const reference = (variantIds as number[]).includes(service.id) || (!label && !category)
    ? (lang === "en" ? " #" : " №") + service.id : "";
  const subject = [name, label].filter(Boolean).join(" — ") + reference;
  const fallback = lang === "en" ? "Contact the mechanic on FixUp to confirm prices and availability."
    : lang === "ru" ? "Свяжитесь с мастером на FixUp, чтобы уточнить цену и время работы."
    : "ფასისა და სამუშაო საათების დასაზუსტებლად დაუკავშირდით ხელოსანს FixUp-ზე.";
  const summary = clean(body);
  const details = summary && summary !== name ? summary : fallback;
  return {
    name, body, category, label,
    title: (lang === "ka" && clean(override?.meta_title)) || subject + " | FixUp",
    description: (lang === "ka" && clean(override?.meta_description)) || excerpt(subject + (/[.!?…]$/.test(subject) ? " " : ". ") + details, 165),
  };
}

export function vacancySeo(
  vacancy: { title: string; description: string | null },
  provider: { first_name: string | null; last_name: string | null; city: string | null; district: string | null },
) {
  const name = [provider.first_name, provider.last_name].filter(Boolean).join(" ").trim();
  const location = [provider.city, provider.district].filter(Boolean).join(", ");
  const label = [name, location].filter(Boolean).join(" · ");
  const subject = [clean(vacancy.title), label].filter(Boolean).join(" — ");
  return {
    title: subject + " | ვაკანსია | FixUp",
    description: excerpt(subject + ". " + (clean(vacancy.description) || "სამუშაო პირობების გასარკვევად დაუკავშირდით დამსაქმებელს."), 165),
    label,
  };
}
