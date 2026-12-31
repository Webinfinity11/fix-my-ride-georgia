import brands from "@/data/brand-pages.json";
import models from "@/data/car-models.json";
import { specialistMaxBrands } from "@/data/brand-indexing.json";
import { CATEGORY_TRANSLATIONS_BY_SLUG, CITY_TRANSLATIONS, DISTRICT_TRANSLATIONS } from "@/i18n/translations";
import { categoryNavigationSnapshot } from "@/lib/categoryNavigation";
import { phoneDigits, phonePattern } from "@/lib/phoneSearch";
import { modelSlug } from "@/utils/serviceModels";

type Category = { id: number; name: string };
type Word = {
  text: string;
  localized?: string;
  categories: number[];
  brand?: string;
  location?: string;
  model?: string;
};
export type ServiceSearch = {
  text: string;
  words: Word[];
  listingId?: number;
  slug?: string;
  phone?: string;
};

const brandAliases: Record<string, string> = {
  ბმვ: "BMW",
  ბეემვე: "BMW",
  "bmw-ს": "BMW",
  მერსედესი: "Mercedes-Benz",
  მერსედესის: "Mercedes-Benz",
  mercedes: "Mercedes-Benz",
  vw: "Volkswagen",
  ვოლკსვაგენი: "Volkswagen",
};
const categoryAliases: Record<string, string> = {
  კონდიციონერი: "კონდინციონერი (ფრეონი)",
  კონდიცონერი: "კონდინციონერი (ფრეონი)",
  რაზვალი: "თვლების შეყრა",
  კარობკა: "გადაცემათა კოლოფი",
  ელექტრიკი: "ელექტროობა",
  მატორისტი: "ძრავის შეკეთება",
  დიაგნოსტიკის: "დიაგნოსტიკა",
  დიაგნოსტიკას: "დიაგნოსტიკა",
};
const normal = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
const locations = new Map<string, string>();
for (const place of [...Object.values(CITY_TRANSLATIONS), ...Object.values(DISTRICT_TRANSLATIONS)]) {
  for (const name of [place.ka, place.en, place.ru, "locKa" in place ? place.locKa : ""]) {
    if (typeof name === "string" && name) locations.set(normal(name), place.ka);
  }
}
const brandNames = new Map<string, string>(Object.entries(brandAliases));
for (const b of brands) {
  for (const name of [b.name, b.nameKa, b.nameKaGen, b.slug]) brandNames.set(normal(name), b.name);
}
const translated = Object.entries(CATEGORY_TRANSLATIONS_BY_SLUG);
const modelNames = new Map<string, string>();
for (const { model, aliases } of models) {
  for (const name of [model, ...aliases]) modelNames.set(normal(name), modelSlug(model));
}

function word(text: string, categories: readonly Category[]): Word {
  let localized: string | undefined;
  const names = new Set<string>();
  const alias = Object.prototype.hasOwnProperty.call(categoryAliases, text)
    ? categoryAliases[text]
    : undefined;
  if (alias) names.add(alias);
  if (text.length >= 3 && !brandNames.has(text) && !modelNames.has(text) && !locations.has(text)) {
    for (const [slug, entry] of translated) {
      if ([slug, normal(entry.en), normal(entry.ru)].includes(text)) localized = entry.ka;
      if (
        slug === text ||
        [entry.en, entry.ru].some((name) =>
          normal(name)
            .split(/[^\p{L}\p{N}]+/u)
            .some((token) => token.startsWith(text)),
        )
      )
        names.add(entry.ka);
    }
  }
  const ids = categories
    .filter((c) => normal(c.name).includes(text) || names.has(c.name.trim()))
    .map((c) => c.id)
    .sort((a, b) => a - b);
  return {
    text,
    categories: ids,
    localized,
    brand: brandNames.get(text),
    location: locations.get(text),
    model: modelNames.get(text),
  };
}

export function serviceSearch(raw: string, categories: readonly Category[] = []): ServiceSearch {
  const text = normal(raw);
  const base = { text, words: [] };
  if (!text) return base;
  const phone = phoneDigits(text);
  if (phone) return { ...base, phone };
  const slug = text.match(
    /^(?:(?:https?:\/\/)?(?:www\.)?fixup\.ge)?\/(?:(?:en|ru)\/)?service\/([\w-]+)\/?(?:[?#].*)?$/,
  )?.[1];
  const number = slug ? slug.match(/^(\d+)(?:-|$)/)?.[1] : text.match(/^(?:[#№]\s*)?(\d+)$/)?.[1];
  if (number) {
    const id = Number(number);
    return { ...base, listingId: id > 0 && id <= 2147483647 ? id : 0 };
  }
  if (slug) return { ...base, slug };
  // Keep a multi-word make or place together. Bound expansion for long input.
  const tokens = text.split(" ");
  const parts: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const pair = tokens.slice(i, i + 2).join(" ");
    if (i + 1 < tokens.length && (brandNames.has(pair) || locations.has(pair))) {
      parts.push(pair);
      i++;
    } else parts.push(tokens[i]);
  }
  const terms = parts.length <= 4 ? [...new Set(parts)] : [text];
  const source = categories.length ? categories : categoryNavigationSnapshot;
  return { text, words: terms.map((t) => word(t, source)) };
}

// Quote values for PostgREST's logic grammar. Only fixed columns and local
// dictionaries can produce operators, array filters or relation names.
export const searchPattern = (value: string) => JSON.stringify(`%${value.replace(/[\\%_*]/g, "\\$&")}%`);
const profileAlias = (i: number) => (i === 0 ? "search_mechanic" : "search_mechanic_" + i);
export function searchRelation(search: ServiceSearch) {
  // Each word can independently match a service field or its provider.
  // An empty PostgREST embed can require SELECT on the whole profile.
  // Request only the public key for each match, never private columns.
  return Array.from(
    { length: search.phone ? 1 : search.words.length },
    (_, i) => "," + profileAlias(i) + ":profiles!fk_mechanic_services_profiles(id)",
  ).join("");
}

type Query = {
  eq: (column: "id" | "slug", value: string | number) => void;
  or: (expr: string, options?: { referencedTable: string }) => void;
};

// Supabase filters mutate the builder. Reuse exactly the same predicates for
// the inventory, page of cards, explicit sorts and advanced service search.
export function applyServiceSearch(query: Query, search: ServiceSearch) {
  if (search.listingId !== undefined) return void query.eq("id", search.listingId);
  if (search.slug) return void query.eq("slug", search.slug);
  if (search.phone) {
    const pattern = JSON.stringify(phonePattern(search.phone));
    query.or(`phone.match.${pattern}`, { referencedTable: profileAlias(0) });
    query.or(`search_mechanic.not.is.null,name.match.${pattern},description.match.${pattern}`);
    return;
  }
  for (const [i, w] of search.words.entries()) {
    const pattern = searchPattern(w.text);
    query.or(["first_name", "last_name", "full_name"].map((k) => k + ".ilike." + pattern).join(","), {
      referencedTable: profileAlias(i),
    });
    const matches = ["name", "description", "city", "district", "address"].map(
      (k) => k + ".ilike." + pattern,
    );
    matches.push(profileAlias(i) + ".not.is.null");
    if (w.categories.length) matches.push(`category_id.in.(${w.categories.join(",")})`);
    if (w.localized && w.localized !== w.text) {
      const translated = searchPattern(w.localized);
      matches.push("name.ilike." + translated, "description.ilike." + translated);
    }
    if (w.location && w.text !== normal(w.location)) {
      matches.push("city.eq." + JSON.stringify(w.location), "district.eq." + JSON.stringify(w.location));
    }
    if (w.brand) matches.push("car_brands.cs.{" + JSON.stringify(w.brand) + "}");
    if (w.model) matches.push("vehicle_models.cs." + JSON.stringify(JSON.stringify([{ slug: w.model }])));
    query.or(matches.join(","));
  }
}

export function searchColumns(search: ServiceSearch) {
  if (!search.words.length) return "";
  return (
    ",name,category_id" +
    (search.words.some((w) => w.location) ? ",city,district" : "") +
    (search.words.some((w) => w.brand) ? ",broad:car_brands->" + specialistMaxBrands : "")
  );
}

type Candidate = {
  id: number;
  name?: string;
  category_id?: number;
  city?: string;
  district?: string;
  broad?: unknown;
  vip_status?: string;
  is_vip_active?: boolean;
  vip_until?: string;
};
// Preserve paid tiers and the provider rotation as the stable tie breaker.
export function rankSearch(ids: number[], rows: Candidate[], search: ServiceSearch, now = Date.now()) {
  if (!search.words.length) return ids;
  const scores = new Map<number, number>();
  for (const row of rows) {
    const title = normal(row.name || "");
    const vip = row.is_vip_active && (!row.vip_until || Date.parse(row.vip_until) > now);
    let score = vip ? (row.vip_status === "super_vip" ? 200 : 100) : 0;
    if (title === search.text) score += 40;
    for (const w of search.words) {
      if (
        title.includes(w.text) ||
        (w.localized && title.includes(normal(w.localized))) ||
        (w.brand && title.includes(normal(w.brand)))
      )
        score += 5;
      if (w.location && (row.city === w.location || row.district === w.location)) score += 4;
      if (w.categories.includes(row.category_id)) score += 2;
      if (w.brand && row.broad == null) score += 1;
    }
    scores.set(row.id, score);
  }
  return ids.sort((a, b) => scores.get(b)! - scores.get(a)!);
}
