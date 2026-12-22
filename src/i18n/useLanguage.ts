import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  detectLangFromPathname,
  localizePath,
  SiteLang,
  translateCategoryName,
  translateCityLocative,
  translateCityName,
  translateDistrictName,
  UI_STRINGS,
} from "./translations";

export function useLanguage() {
  const { pathname, search } = useLocation();
  const lang: SiteLang = detectLangFromPathname(pathname);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const lPath = (path: string) => localizePath(path, lang);
  const switchLangPath = (target: SiteLang) => localizePath(`${pathname}${search}`, target);

  return {
    lang,
    t: UI_STRINGS[lang],
    lPath,
    switchLangPath,
    translateCategory: (kaOrSlug?: string | null) => translateCategoryName(kaOrSlug, lang),
    translateCity: (slugOrKa?: string | null) => translateCityName(slugOrKa, lang),
    translateCityLocative: (slugOrKa?: string | null) => translateCityLocative(slugOrKa, lang),
    translateDistrict: (ka?: string | null) => translateDistrictName(ka, lang),
  };
}
