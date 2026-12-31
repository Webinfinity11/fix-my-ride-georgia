import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/i18n/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { readServiceSnapshot } from "@/lib/serviceSnapshot";
import type { ServiceType } from "@/types/service";
import { performRedirect } from "@/utils/redirectUtils";
import { normalizeModels } from "@/utils/serviceModels";
import { createServiceSlug, createSlug } from "@/utils/slugUtils";

const fields = `
  id, name, description, price_from, price_to, estimated_hours,
  city, district, address, latitude, longitude, car_brands, vehicle_models,
  on_site_service, accepts_card_payment, accepts_cash_payment,
  rating, review_count, photos, videos, category_id, mechanic_id,
  service_categories(id, name),
  mechanic_profiles(display_id, rating, profiles(id, first_name, last_name, phone))
`;

export function listingKey(path: string) {
  return path.match(/^(\d+)(?:-|$)/)?.[1] ?? path;
}

// A legacy path may use the generated name rather than the stored slug.
// Resolve just the identity. Never pull every gallery, description and profile.
async function resolveLegacy(path: string, signal: AbortSignal) {
  const size = 1000;
  for (let offset = 0; !signal.aborted; offset += size) {
    const { data, error } = await supabase
      .from("mechanic_services")
      .select("id,name,slug")
      .eq("is_active", true)
      .order("id")
      .range(offset, offset + size - 1)
      .abortSignal(signal);
    if (error) throw error;
    const match = data?.find((row) => row.slug === path || createSlug(row.name) === path);
    if (match || !data || data.length < size) return match;
  }
}

async function readListing(id: number, signal: AbortSignal): Promise<ServiceType | null> {
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) return null;
  const { data, error } = await supabase
    .from("mechanic_services")
    .select(fields)
    .eq("id", id)
    .eq("is_active", true)
    .abortSignal(signal)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const category = Array.isArray(data.service_categories)
    ? data.service_categories[0]
    : data.service_categories;
  const mechanic = Array.isArray(data.mechanic_profiles) ? data.mechanic_profiles[0] : data.mechanic_profiles;
  const profile = Array.isArray(mechanic?.profiles) ? mechanic.profiles[0] : mechanic?.profiles;
  return {
    id: data.id,
    name: data.name || "უცნობი სერვისი",
    description: data.description,
    price_from: data.price_from,
    price_to: data.price_to,
    estimated_hours: data.estimated_hours,
    city: data.city,
    district: data.district,
    address: data.address,
    latitude: data.latitude,
    longitude: data.longitude,
    vehicle_models: normalizeModels(data.vehicle_models),
    car_brands: data.car_brands,
    on_site_service: data.on_site_service ?? false,
    accepts_card_payment: data.accepts_card_payment ?? false,
    accepts_cash_payment: data.accepts_cash_payment ?? true,
    rating: data.rating,
    review_count: data.review_count,
    photos: data.photos ?? [],
    videos: data.videos ?? [],
    category: category ? { id: category.id, name: category.name } : null,
    mechanic: {
      id: profile?.id || data.mechanic_id || "",
      first_name: profile?.first_name || "უცნობი",
      last_name: profile?.last_name || "ხელოსანი",
      rating: mechanic?.rating ?? null,
      phone: profile?.phone || null,
      display_id: mechanic?.display_id || undefined,
    },
  };
}

// The page is keyed by listingKey. A corrected slug for the same ID reuses
// the response, while a different listing starts with fresh UI and data.
export function useServiceListing(path: string) {
  const lookup = listingKey(path);
  const navigate = useNavigate();
  const { lPath } = useLanguage();
  const [service, setService] = useState(readServiceSnapshot);
  const [loading, setLoading] = useState(!service);
  const [loadFailed, setLoadFailed] = useState(false);
  const [canonical, setCanonical] = useState<string>();
  const active = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    try {
      if (!/^\d+$/.test(lookup)) {
        const match = await resolveLegacy(lookup, signal);
        if (signal.aborted) return;
        if (match) {
          setCanonical(createServiceSlug(match.id, match.name));
          return;
        }
        setService(null);
      } else {
        const listing = await readListing(Number(lookup), signal);
        if (signal.aborted) return;
        if (listing) {
          setCanonical(createServiceSlug(listing.id, listing.name));
          if (window.__fixupPrerenderCapture) {
            window.__fixupServiceSnapshotCapture = { path: window.location.pathname, service: listing };
          }
        }
        setService(listing);
      }
      setLoadFailed(false);
      setLoading(false);
    } catch {
      if (signal.aborted) return;
      // A failed refresh is not evidence of removal. Keep an existing snapshot.
      setLoadFailed(true);
      setLoading(false);
    }
  }, [lookup]);

  useEffect(() => {
    void refresh();
    return () => active.current?.abort();
  }, [refresh]);
  useEffect(() => {
    if (canonical && canonical !== path) {
      performRedirect(navigate, lPath("/service/" + canonical), { preserveQuery: true });
    }
  }, [canonical, path, lPath, navigate]);
  return { service, loading, loadFailed, refresh };
}
