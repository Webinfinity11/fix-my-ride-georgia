import { escapeHtml as esc, safeUrl } from "@/lib/sanitize";
import { getOptimizedImageUrl } from "@/utils/imageCompression";
import { createServiceSlug } from "@/utils/slugUtils";
import { localizePath, translateCityName, translateDistrictName, type SiteLang } from "@/i18n/translations";
import type { TranslationMap } from "@/i18n/serviceTranslations";
import { getChargerColor, getChargerTypeLabel, getChargerDisplayName, type ChargerLocation } from "@/types/charger";
import { getFuelStationColor, getFuelStationLogo, getFuelTypeLabel, formatStationName, type FuelStation } from "@/types/fuelStation";
import type { LocatedService } from "@/hooks/useMapServices";
import type { Tables } from "@/integrations/supabase/types";

export interface MapPin {
  key: string;
  position: [number, number];
  label: string;
  icon: () => { size: number; html: string };
  popup: () => string;
  select: () => void;
}

type Place = Tables<"laundries"> | Tables<"drives">;
type Coordinates = { id: number | string; latitude: number | null; longitude: number | null };

function pin(row: Coordinates, key: string, label: string, icon: MapPin["icon"], popup: MapPin["popup"], select: MapPin["select"]): MapPin {
  return { key, position: [row.latitude!, row.longitude!], label, icon, popup, select };
}

function photo(url: string | undefined, label: string) {
  if (!url) return "";
  const src = getOptimizedImageUrl(url, 400, 300, 70, { cropToFit: true });
  return `<img src="${esc(safeUrl(src))}" alt="${esc(label)}" width="250" height="120" style="width:100%;height:120px;object-fit:cover;border-radius:6px">`;
}

function phone(value?: string | null) {
  return value ? `<a class="pin-action" href="tel:${value.replace(/[^0-9+]/g, "")}">📞 ${esc(value)}</a>` : "";
}

export function serviceLabel(row: LocatedService, lang: SiteLang, translations?: TranslationMap) {
  const tr = translations?.[row.id];
  return (lang === "en" ? tr?.name_en : lang === "ru" ? tr?.name_ru : "") || row.name;
}

export function servicePin(row: LocatedService, lang: SiteLang, translations: TranslationMap | undefined, select: MapPin["select"]) {
  const label = serviceLabel(row, lang, translations);
  return pin(row, "services-" + row.id, label, () => ({
    size: 28, html: '<span class="service-pin" style="--pin:#0f4c81"><img src="/icons/service-pin.png" alt=""></span>',
  }), () => {
    const tr = translations?.[row.id];
    const text = (lang === "en" ? tr?.description_en : lang === "ru" ? tr?.description_ru : "") || row.description;
    const address = (lang === "ka" && row.address) ||
      [translateCityName(row.city, lang), translateDistrictName(row.district, lang)].filter(Boolean).join(", ");
    const href = localizePath("/service/" + createServiceSlug(row.id, row.name), lang);
    return `<h3>${esc(label)}</h3>${photo(row.photos?.[0], label)}
      ${text ? `<p class="line-clamp-3">${esc(text)}</p>` : ""}
      ${address ? `<p>📍 ${esc(address)}</p>` : ""}
      <a class="pin-action" href="${esc(href)}">${lang === "en" ? "View details" : lang === "ru" ? "Подробнее" : "დეტალების ნახვა"}</a>`;
  }, select);
}

export function chargerPin(row: ChargerLocation, lang: SiteLang, select: MapPin["select"]) {
  const label = getChargerDisplayName(row, lang);
  const fast = row.type === "fast_charger" || row.status === "fast";
  return pin(row, row.id, label, () => ({
    size: fast ? 32 : 28, html: `<span style="--pin:${getChargerColor(row.type)}">⚡</span>`,
  }), () => {
    const speed = lang === "en" ? "Fast" : lang === "ru" ? "Быстрая" : "სწრაფი";
    const source = lang === "en" ? "Network" : lang === "ru" ? "Сеть" : "წყარო";
    return `<h3>${esc(label)}</h3><p>${esc(getChargerTypeLabel(row.type, lang))}${fast ? " ⚡ " + speed : ""}</p>
      <p>${source} · ${esc(row.source)}</p>${lang === "ka" ? esc(row.name_en) : ""}`;
  }, select);
}

export function stationPin(row: FuelStation, lang: SiteLang, select: MapPin["select"]) {
  const label = formatStationName(row.name, row.brand, lang);
  return pin(row, row.id, label, () => {
    const logo = getFuelStationLogo(row.brand);
    return { size: 36, html: `<span class="station-pin" style="--pin:${getFuelStationColor(row.brand)}">${logo ? `<img src="${esc(logo)}" alt="">` : "⛽"}</span>` };
  }, () => {
    const fuels = Object.entries(row.fuel_types).filter(([, available]) => available)
      .map(([type]) => getFuelTypeLabel(type, lang)).join(" · ");
    const address = [row.address?.street, translateCityName(row.address?.city, lang)].filter(Boolean).join(", ");
    return `<h3>${esc(label)}</h3><p>${esc(fuels)}</p>
      ${row.opening_hours ? `<p>🕐 ${esc(row.opening_hours)}</p>` : ""}
      ${address ? `<p>📍 ${esc(address)}</p>` : ""}${phone(row.phone)}`;
  }, select);
}

export function placePin(row: Place, mode: "drives" | "laundries") {
  const laundry = mode === "laundries";
  return pin(row, mode + "-" + row.id, row.name, () => ({
    size: 28, html: `<span style="--pin:${laundry ? "#0891b2" : "#16a34a"}">${laundry ? "🚿" : "🚗"}</span>`,
  }), () => `<h3>${esc(row.name)}</h3>${photo(row.photos?.[0], row.name)}
    <p>${esc(row.description?.slice(0, 120))}</p>${row.address ? "📍 " + esc(row.address) : ""}${phone(row.contact_number)}`, () => {});
}
