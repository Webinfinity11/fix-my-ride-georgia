import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/useLanguage";
import { createCategorySlug } from "@/utils/slugUtils";
import { BRAND_PAGES } from "@/utils/carBrands";
import FooterLinkSection from "./FooterLinkSection";

// All footer destinations remain visible and crawlable at every viewport size.
export const footerScrollListClass =
  "space-y-2.5 text-xs leading-6 text-slate-300 md:text-sm [&_a]:inline-flex [&_a]:max-w-full [&_a]:items-start [&_a]:transition-colors [&_a:hover]:text-amber-300 [&_a]:rounded-sm [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_svg]:hidden [&_span]:line-clamp-none [&_span]:whitespace-normal";

export function FooterTopCategories({ limit = 10 }: { limit?: number }) {
  const { t, lPath, translateCategory } = useLanguage();
  const { data: categories, isLoading } = useQuery({
    queryKey: ['footer-top-categories', limit],
    queryFn: async () => {
      // Use the count from joined services to rank categories by activity.
      const { data, error } = await supabase
        .from('service_categories')
        .select('id, name, mechanic_services!inner(id)')
        .eq('mechanic_services.is_active', true);
      if (error) throw error;
      // PostgREST embeds the children in one array per category.
      return (data ?? [])
        .map(({ id, name, mechanic_services }) => ({ id, name, count: mechanic_services.length }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    },
    staleTime: 1000 * 60 * 30,
  });

  if (isLoading || !categories || categories.length === 0) {
    return null;
  }

  return (
    <FooterLinkSection title={t.topCategories}>
      <ul className={footerScrollListClass}>
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              to={lPath(`/category/${createCategorySlug(c.name)}`)}
              className="hover:text-amber-300"
            >
              <ArrowRight className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="line-clamp-1">{translateCategory(c.name)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </FooterLinkSection>
  );
}

/**
 * Footer column linking the car-brand landing pages. Static list (the qualifying
 * brands from src/utils/carBrands.ts) so it needs no query — pure internal-link
 * equity toward the /brand cluster on every page that renders the footer.
 */
export function FooterTopBrands() {
  const { lang, t, lPath } = useLanguage();
  return (
    <FooterLinkSection title={t.topBrands}>
      <ul className={footerScrollListClass}>
        <li>
          <Link to={lPath("/brand")} className="font-medium hover:text-amber-300">
            <ArrowRight className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="line-clamp-1">{lang === "en" ? "All Car Brands" : lang === "ru" ? "Все марки авто" : "ყველა მარკა"}</span>
          </Link>
        </li>
        {BRAND_PAGES.slice(0, 9).map((b) => (
          <li key={b.slug}>
            <Link
              to={lPath(`/brand/${b.slug}`)}
              className="hover:text-amber-300"
            >
              <ArrowRight className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="line-clamp-1">{lang === "ka" ? b.nameKa : b.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </FooterLinkSection>
  );
}
