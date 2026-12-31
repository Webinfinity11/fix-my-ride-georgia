import { useStripImages } from "@/hooks/useStripImages";
import { cataloguePath } from "@/utils/catalogueNavigation";
import { locationCatalogueOptions } from "@/lib/locationCatalogue";
import { getCityByName, getCityBySlug } from "@/utils/locationCatalogue";
import { useParams } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { getPublicServiceCategories, publicCategoriesKey } from "@/lib/serviceMetadata";
import { categoryNavigationSnapshot, sortCategoriesByDemand } from "@/lib/categoryNavigation";
import { createCategorySlug } from "@/utils/slugUtils";
import { getCategoryImage } from "@/utils/categoryImages";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/useLanguage";

export default function CategoryNavigation({ selectedCategory = "all", selectedCity, selectedBrands = [], twoRows = false, search }: { selectedCategory?: number | "all"; selectedCity?: string | null; selectedBrands?: string[]; /** Phones show two rows of cards, so more categories are visible at once. */ twoRows?: boolean; /** A search field shown above the cards. */ search?: ReactNode }) {
  const { lang, t, lPath, translateCategory } = useLanguage();
  const { citySlug: routeCitySlug } = useParams();
  const citySlug = routeCitySlug || getCityByName(selectedCity)?.slug;
  const { data } = useQuery({ queryKey: [...publicCategoriesKey, "navigation"], queryFn: getPublicServiceCategories, staleTime: 60_000 });
  const { data: locationInventory } = useQuery({ ...locationCatalogueOptions, enabled: Boolean(citySlug) });
  const cityName = getCityBySlug(citySlug)?.name;
  const availableIds = new Set(locationInventory?.filter(row => row.city?.trim() === cityName).map(row => row.category_id));
  const categories = sortCategoriesByDemand(data?.length ? data : categoryNavigationSnapshot).filter(category => !citySlug || !locationInventory || availableIds.has(category.id));
  const track = useRef<HTMLDivElement>(null);
  useStripImages(track, twoRows ? categories.map(category => category.id).join(",") : "");
  const active = useRef<HTMLAnchorElement>(null);
  const [canPrevious, setCanPrevious] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      setCanPrevious(element.scrollLeft > 2);
      setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
    };
    const revealActive = () => { if (active.current) element.scrollLeft = Math.max(0, active.current.offsetLeft - 4); };
    revealActive();
    update();
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width !== element.clientWidth) { width = element.clientWidth; revealActive(); }
      update();
    });
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [selectedCategory, categories.length]);

  const scroll = (direction: number) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.75, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  const cardClass = (selected: boolean) => `group flex w-24 shrink-0 flex-col overflow-hidden rounded-xl border bg-card text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:w-28 ${selected ? "border-primary ring-1 ring-primary text-primary" : "border-border hover:border-primary/50"}${twoRows ? " max-sm:w-auto" : ""}`;

  const arrowClass = `absolute ${twoRows ? "top-1/3" : "top-[34%]"} z-10 h-9 w-9 -translate-y-1/2 rounded-full border-border bg-background/95 shadow-md hover:bg-background`;

  return (
    <section aria-label={t.categories} className="min-w-0">
      {search && <div className="mb-3">{search}</div>}
      <nav aria-label={t.categories} className="relative">
        {canPrevious && <Button type="button" variant="outline" size="icon" className={`${arrowClass} left-1`} aria-label={lang === "en" ? "Previous categories" : lang === "ru" ? "Предыдущие категории" : "წინა კატეგორიები"} onClick={() => scroll(-1)}><ChevronLeft className="h-4 w-4" /></Button>}
        {canNext && <Button type="button" variant="outline" size="icon" className={`${arrowClass} right-1`} aria-label={lang === "en" ? "Next categories" : lang === "ru" ? "Следующие категории" : "შემდეგი კატეგორიები"} onClick={() => scroll(1)}><ChevronRight className="h-4 w-4" /></Button>}
        <div ref={track} className={`relative flex gap-2 overflow-x-auto overscroll-x-contain px-1 pb-2 pt-1 sm:gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden${twoRows ? " max-sm:grid max-sm:grid-flow-col max-sm:grid-rows-2 max-sm:auto-cols-[31%]" : ""}`}>
          <a href={lPath(cataloguePath({ citySlug, brands: selectedBrands }))} rel={citySlug && selectedBrands.length ? "nofollow" : undefined} ref={selectedCategory === "all" ? active : undefined} aria-current={selectedCategory === "all" ? "page" : undefined} className={cardClass(selectedCategory === "all")}>
            <span className="flex aspect-[4/3] items-center justify-center bg-primary/5"><LayoutGrid aria-hidden="true" className="h-8 w-8 text-primary" /></span>
            <span className="flex min-h-12 items-center justify-center px-1.5 py-2 text-[11px] font-semibold leading-tight">{lang === "ka" ? "ყველა სერვისი" : t.allServices}</span>
          </a>
          {categories.map((category, index) => (
            <a key={category.id} href={lPath(cataloguePath({ citySlug, categorySlug: createCategorySlug(category.name), brands: selectedBrands }))} rel={selectedBrands.length ? "nofollow" : undefined} ref={selectedCategory === category.id ? active : undefined} aria-current={selectedCategory === category.id ? "page" : undefined} className={cardClass(selectedCategory === category.id)}>
              <img {...(twoRows && index >= 8 ? { "data-strip-src": getCategoryImage(category.id) } : { src: getCategoryImage(category.id) })} alt="" width={112} height={84} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
              <span className="flex min-h-12 items-center justify-center px-1.5 py-2 text-[11px] font-semibold leading-tight line-clamp-2">{translateCategory(category.name.trim())}</span>
            </a>
          ))}
        </div>
      </nav>
    </section>
  );
}
