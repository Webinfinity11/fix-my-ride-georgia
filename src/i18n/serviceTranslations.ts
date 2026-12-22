import { useQuery } from "@tanstack/react-query";
import type { SiteLang } from "./translations";

export interface ServiceTranslationEntry {
  name_en?: string | null;
  name_ru?: string | null;
  description_en?: string | null;
  description_ru?: string | null;
}

export type TranslationMap = Record<string, ServiceTranslationEntry>;

let cachedStaticMapPromise: Promise<TranslationMap> | null = null;

export function loadStaticTranslations(): Promise<TranslationMap> {
  if (!cachedStaticMapPromise) {
    cachedStaticMapPromise = import("@/data/service-translations.json")
      .then((mod) => (mod.default || mod) as TranslationMap)
      .catch(() => ({} as TranslationMap));
  }
  return cachedStaticMapPromise;
}

export function useServiceTranslationsMap(lang: SiteLang): TranslationMap | undefined {
  const { data } = useQuery({
    queryKey: ["service-translations-static"],
    enabled: lang !== "ka",
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: loadStaticTranslations,
  });
  return lang === "ka" ? undefined : data;
}

export function useServiceTranslation(serviceId: number, lang: SiteLang): ServiceTranslationEntry | undefined {
  const map = useServiceTranslationsMap(lang);
  if (lang === "ka" || !serviceId) return undefined;
  return map?.[String(serviceId)];
}
