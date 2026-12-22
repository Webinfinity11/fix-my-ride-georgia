import { Link } from 'react-router-dom';
import companies from '@/data/fuel-companies.json';
import FuelCompanyLogo from './FuelCompanyLogo';
import { useLanguage } from '@/i18n/useLanguage';

export default function FuelCompanyLinks() {
  const { lang, lPath } = useLanguage();
  const suffix = lang === 'en' ? 'Prices' : lang === 'ru' ? 'цены' : 'ფასები';
  return (
    <nav aria-label={lang === 'en' ? 'Fuel prices by company' : lang === 'ru' ? 'Цены по сетям АЗС' : 'კომპანიების საწვავის ფასები'} className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4">
      {companies.map(company => (
        <Link key={company.slug} to={lPath(`/fuel-prices/company/${company.slug}`)} className="flex items-center gap-2 min-w-0 rounded-xl border bg-card p-3 text-sm text-primary hover:bg-muted">
          <FuelCompanyLogo name={company.name} className="w-7 h-7" />
          <span>{lang === 'ka' ? company.label : company.name} — {suffix}</span>
        </Link>
      ))}
    </nav>
  );
}
