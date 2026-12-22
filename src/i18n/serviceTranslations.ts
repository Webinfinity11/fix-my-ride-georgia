import { useQuery } from "@tanstack/react-query";
import staticTranslations from "@/data/service-translations.json";
import { supabase } from "@/integrations/supabase/client";
import type { SiteLang } from "./translations";

export interface ServiceTranslationEntry {
  name_en?: string | null;
  name_ru?: string | null;
  description_en?: string | null;
  description_ru?: string | null;
}

const staticMap = staticTranslations as Record<string, ServiceTranslationEntry>;

export function useServiceTranslation(serviceId: number, lang: SiteLang): ServiceTranslationEntry | undefined {
  const { data: liveMap } = useQuery({
    queryKey: ["service-translations-live"],
    enabled: lang !== "ka",
    staleTime: 1000 * 60 * 30,
    retry: false,
    queryFn: async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("service_translations")
          .select("service_id, name_en, name_ru, description_en, description_ru")
          .limit(2000);
        if (error || !Array.isArray(data)) return {} as Record<string, ServiceTranslationEntry>;
        const out: Record<string, ServiceTranslationEntry> = {};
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
        return {} as Record<string, ServiceTranslationEntry>;
      }
    },
  });

  if (lang === "ka") return undefined;
  const key = String(serviceId);
  return liveMap?.[key] || staticMap[key];
}
