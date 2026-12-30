import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { serviceCards, type ServiceType } from "@/hooks/useServices";
import { rotateServiceIds, serviceRotationSeed } from "@/utils/serviceRotation";
import { phoneDigits, phonePattern } from "@/lib/phoneSearch";
import { translateCategoryName, translateCityName, translateDistrictName, type SiteLang } from "@/i18n/translations";
import type { TranslationMap } from "@/i18n/serviceTranslations";

// Both the popup and sidebar use only the cover photo. Keep the rest of the
// gallery and the vehicle model inventory on the detail and catalogue pages.
type MapRow = Omit<Parameters<typeof serviceCards>[0][number], "photos" | "vehicle_models"> & { photo: string | null };
const mapFields: string = `
  id,name,slug,description,city,district,address,latitude,longitude,photo:photos->>0,
  price_from,price_to,estimated_hours,car_brands,on_site_service,accepts_card_payment,
  accepts_cash_payment,rating,review_count,mechanic_id,vip_status,vip_until,is_vip_active,
  service_categories(id,name),
  mechanic:profiles!fk_mechanic_services_profiles(
    id,first_name,last_name,phone,mechanic_profiles(display_id,rating)
  )
`;

export type LocatedService = ServiceType & { latitude: number; longitude: number };

async function readMapServices({ signal }: { signal: AbortSignal }) {
  const rows: Parameters<typeof serviceCards>[0] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("mechanic_services")
      .select(mapFields).eq("is_active", true)
      .not("latitude", "is", null).not("longitude", "is", null)
      .order("id").range(from, from + 999).abortSignal(signal).returns<MapRow[]>();
    if (error) throw error;
    rows.push(...data.map(row => ({ ...row, photos: row.photo ? [row.photo] : [] })));
    if (data.length < 1000) break;
  }
  return serviceCards(rows).filter((row): row is LocatedService =>
    Number.isFinite(row.latitude) && Math.abs(row.latitude) <= 90 &&
    Number.isFinite(row.longitude) && Math.abs(row.longitude) <= 180);
}

export function useMapServices(enabled: boolean) {
  return useQuery({
    queryKey: ["map-services"], queryFn: readMapServices, enabled,
    staleTime: 60_000, retry: false,
  });
}

export function filterMapServices(
  services: LocatedService[], city: string | null, category: number | "all",
  search: string, lang: SiteLang, translations?: TranslationMap,
) {
  const term = search.trim().replace(/\s+/g, " ").toLowerCase();
  const digits = phoneDigits(term);
  const phone = digits && new RegExp(phonePattern(digits));
  const link = term.match(/^(?:https?:\/\/)?(?:www\.)?fixup\.ge\/service\/([\w-]+)\/?(?:[?#].*)?$/)?.[1];
  const id = link?.match(/^(\d+)(?:-|$)/)?.[1] ?? term.match(/^(?:[#№]\s*)?(\d+)$/)?.[1];
  const matches = services.filter(row => {
    if (city && city !== row.city?.trim()) return false;
    if (category !== "all" && row.category?.id !== category) return false;
    if (!term) return true;
    if (phone) return [row.mechanic.phone, row.name, row.description].some(text => text && phone.test(text));
    if (link || id) return row.id === Number(id) || Boolean(link && row.slug === link);
    const translated = translations?.[row.id];
    return [
      row.name, row.description, row.city, row.district, row.address, row.category?.name,
      row.mechanic.first_name + " " + row.mechanic.last_name,
      translateCityName(row.city, lang), translateDistrictName(row.district, lang),
      translateCategoryName(row.category?.name, lang),
      lang === "en" ? translated?.name_en : translated?.name_ru,
      lang === "en" ? translated?.description_en : translated?.description_ru,
    ].some(value => value?.toLowerCase().includes(term));
  });
  const byId = new Map(matches.map(service => [service.id, service]));
  return rotateServiceIds(matches.map(row => ({ ...row, mechanic_id: row.mechanic.id })), serviceRotationSeed())
    .map(key => byId.get(key)!);
}
