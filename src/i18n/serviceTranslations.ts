import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SiteLang } from "./translations";

export interface ServiceTranslationEntry {
  name_en?: string | null;
  name_ru?: string | null;
  description_en?: string | null;
  description_ru?: string | null;
}

type TranslationMap = Record<string, ServiceTranslationEntry>;

let cachedStaticMapPromise: Promise<TranslationMap> | null = null;

function loadStaticTranslations(): Promise<TranslationMap> {
  if (!cachedStaticMapPromise) {
    cachedStaticMapPromise = import("@/data/service-translations.json")
      .then((mod) => (mod.default || mod) as TranslationMap)
      .catch(() => ({} as TranslationMap));
  }
  return cachedStaticMapPromise;
}

export function useServiceTranslation(serviceId: number, lang: SiteLang): ServiceTranslationEntry | undefined {
  const { data: mergedMap } = useQuery({
    queryKey: ["service-translations-merged"],
    enabled: lang !== "ka" && serviceId > 0,
    staleTime: 1000 * 60 * 30,
    retry: false,
    queryFn: async () => {
      const base = await loadStaticTranslations();
      try {
        const { data, error } = await (supabase as any)
          .from("service_translations")
          .select("service_id, name_en, name_ru, description_en, description_ru")
          .limit(2000);
        if (error || !Array.isArray(data) || data.length === 0) return base;
        const out: TranslationMap = { ...base };
        for (const row of data) {
          out[String(row.service_id)] = {
            name_en: row.name_en,
            name_ru: row.name_ru,
            description_en: row.description_en,
            description_ru: row.description_ru,
          };
        }
        return out;
      } catch {
        return base;
      }
    },
  });

  if (lang === "ka" || !serviceId) return undefined;
  return mergedMap?.[String(serviceId)];
}
