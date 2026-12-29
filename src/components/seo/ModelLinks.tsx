import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getPublicServiceCategories } from '@/lib/serviceMetadata';
import { createCategorySlug } from '@/utils/slugUtils';
import { DISTRICTS } from '@/utils/districts';
import { normalizeModels, modelPath } from '@/utils/serviceModels';
import { getPopularModelsByBrandSlug, getModelServiceLabel } from '@/data/popular-models-seo';
import type { BrandInfo } from '@/utils/carBrands';
import { useLanguage } from '@/i18n/useLanguage';

export function ModelLinks({ brand, currentPath }: { brand: BrandInfo; currentPath?: string }) {
  const { lang, lPath, translateCategory } = useLanguage();
  const popularModels = getPopularModelsByBrandSlug(brand.slug);

  const { data: dbLinks } = useQuery({
    queryKey: ['brand-model-links', brand.name, lang],
    queryFn: async () => {
      const [{ data, error }, categories] = await Promise.all([
        supabase
          .from('mechanic_services')
          .select('vehicle_models,category_id,district')
          .eq('is_active', true)
          .overlaps('car_brands', [brand.name])
          .range(0, 4999),
        getPublicServiceCategories(),
      ]);
      if (error) throw error;
      const paths = new Map<string, string>();
      for (const service of data || []) {
        for (const model of normalizeModels(service.vehicle_models)) {
          if (model.brand !== brand.name) continue;
          const category = categories.find((c) => c.id === service.category_id);
          const district = DISTRICTS.find((d) => d.name === service.district);
          paths.set(
            modelPath(brand.slug, model.slug),
            lang === 'ka' ? `${brand.nameKa} ${model.model}` : `${brand.name} ${model.model}`,
          );
          if (category) {
            const slug = createCategorySlug(category.name);
            paths.set(
              modelPath(brand.slug, model.slug, slug),
              `${model.model} — ${lang === 'ka' ? category.name : translateCategory(category.name)}`,
            );
            if (district && lang === 'ka') {
              paths.set(
                modelPath(brand.slug, model.slug, slug, district.slug),
                `${model.model} — ${category.name} ${district.nameLocative}`,
              );
            }
          }
        }
      }
      return [...paths].map(([path, label]) => ({ path, label }));
    },
    staleTime: 1000 * 60 * 5,
  });

  const merged = new Map<string, string>();
  for (const pm of popularModels) {
    merged.set(
      modelPath(brand.slug, pm.slug),
      lang === 'ka' ? `${pm.modelKa} (${brand.name} ${pm.model})` : `${brand.name} ${pm.model}`,
    );
    for (const catSlug of pm.serviceSlugs) {
      const catLabel = getModelServiceLabel(catSlug, lang);
      merged.set(modelPath(brand.slug, pm.slug, catSlug), `${pm.model} — ${catLabel}`);
    }
  }
  for (const item of dbLinks || []) {
    if (!merged.has(item.path)) {
      merged.set(item.path, item.label);
    }
  }

  const visible = [...merged.entries()]
    .filter(([path]) => path !== currentPath)
    .map(([path, label]) => ({ path, label }));

  if (!visible.length) return null;

  return (
    <section className="space-y-3 py-4">
      <h2 className="text-xl font-bold">
        {lang === 'en'
          ? `${brand.name} Models & Popular Services`
          : lang === 'ru'
            ? `Модели ${brand.name} и популярные услуги`
            : `${brand.nameKaGen} მოდელები და პოპულარული სერვისები`}
      </h2>
      <div className="flex flex-wrap gap-2">
        {visible.map((l) => (
          <Link
            key={l.path}
            className="rounded-lg border bg-background px-3 py-1.5 text-sm text-primary transition hover:border-primary hover:bg-muted"
            to={lPath(l.path)}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
