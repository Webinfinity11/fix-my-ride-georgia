import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { catalogueContainerClassName } from '@/components/services/catalogueLayout';
import { useLanguage } from '@/i18n/useLanguage';
import { SEO_SOLUTIONS } from '@/data/seo-solutions';
import { getLocalizedSolution } from '@/i18n/solutionTranslations';

export default function LocalizedServiceGuides() {
  const { lang, lPath } = useLanguage();
  if (lang === 'ka') return null;
  const guides = SEO_SOLUTIONS.slice(0, 6);
  return (
    <section className={`${catalogueContainerClassName} my-10 md:my-12`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-xl md:text-2xl font-bold">
          {lang === 'en' ? 'Popular 24/7 & Specialized Service Guides' : 'Популярные спецсервисы и автопомощь 24/7'}
        </h2>
        <Link to={lPath('/servisi')} className="text-sm text-primary hover:underline flex items-center gap-1">
          {lang === 'en' ? 'All 50+ services' : 'Все 50+ спецсервисов'} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {guides.map((g) => {
          const loc = getLocalizedSolution(g, lang);
          return (
            <Link
              key={g.slug}
              to={lPath(`/servisi/${g.slug}`)}
              className="rounded-xl border bg-card p-4 transition hover:border-primary hover:shadow-xs"
            >
              <span className="text-xs font-semibold text-primary">
                {loc.badge} • {loc.priceHint}
              </span>
              <h3 className="mt-1 text-sm font-bold text-foreground">{loc.shortTitle}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{loc.intro}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
