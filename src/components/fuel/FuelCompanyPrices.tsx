import { Link } from "react-router-dom";
import { memo, startTransition, useState } from "react";
import type { FuelImporter } from "@/hooks/useFuelImporters";
import FuelCompanyLogo from "./FuelCompanyLogo";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";

const CompanyCard = memo(function CompanyCard({
  company,
  initialSelfService,
}: {
  company: FuelImporter;
  initialSelfService: boolean;
}) {
  const { lang, lPath } = useLanguage();
  const [selfService, setSelfService] = useState(initialSelfService);
  const products = (company.fuelPrices ?? []).filter((fuel) => Number.isFinite(fuel.price) && fuel.price > 0);
  const hasSelfService = products.some(
    (fuel) => typeof fuel.selfServicePrice === "number" && fuel.selfServicePrice > 0,
  );
  const shown = selfService
    ? products.filter((fuel) => typeof fuel.selfServicePrice === "number" && fuel.selfServicePrice > 0)
    : products;

  const dateLocale = lang === "en" ? "en-US" : lang === "ru" ? "ru-RU" : "ka-GE";

  return (
    <article
      className="rounded-2xl border bg-card min-w-0 w-full overflow-hidden"
      aria-label={`${company.name} — ${lang === "en" ? "fuel prices" : lang === "ru" ? "цены на топливо" : "პროდუქტების ფასები"}`}
    >
      <div className="flex items-center gap-3 px-4 py-4 border-b">
        <FuelCompanyLogo name={company.name} />
        <h3 className="font-semibold text-primary flex-1">
          <Link to={lPath(`/fuel-prices/company/${company.name.toLowerCase()}`)}>{company.name}</Link>
        </h3>
        {company.sourceUrl?.startsWith("https://priceshub.ge/") && (
          <a
            href={company.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground underline"
          >
            {lang === "en" ? "Source" : lang === "ru" ? "Источник" : "წყარო"}
          </a>
        )}
      </div>
      {hasSelfService && (
        <div
          className="flex gap-1 p-2 bg-muted/40"
          role="group"
          aria-label={`${company.name} — ${lang === "en" ? "rate type" : lang === "ru" ? "тариф" : "ტარიფი"}`}
        >
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={selfService === value}
              onClick={() => startTransition(() => setSelfService(value))}
              className={`flex-1 inline-flex items-center justify-center gap-1 rounded-full border px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                selfService === value
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-muted-foreground border-transparent hover:border-border"
              }`}
            >
              {selfService === value && <span aria-hidden="true">✓</span>}
              {value
                ? lang === "en"
                  ? "Self-Service"
                  : lang === "ru"
                    ? "Самообслуживание"
                    : "თვითმომსახურება"
                : lang === "en"
                  ? "Standard"
                  : lang === "ru"
                    ? "Стандарт"
                    : "სტანდარტული"}
            </button>
          ))}
        </div>
      )}
      <div className="px-3 py-3">
        <div className="grid grid-cols-[1fr_68px_64px] gap-2 px-2 pb-2 text-[10px] text-muted-foreground">
          <span>{lang === "en" ? "Fuel" : lang === "ru" ? "Топливо" : "საწვავი"}</span>
          <span className="text-center">{lang === "en" ? "Spec" : lang === "ru" ? "Октан" : "მახასიათებელი"}</span>
          <span className="text-right">{lang === "en" ? "Price, GEL" : lang === "ru" ? "Цена, ₾" : "ფასი, ₾"}</span>
        </div>
        <ul>
          {shown.map((fuel, index) => (
            <li
              key={`${fuel.fuelType}-${index}`}
              className="grid grid-cols-[1fr_68px_64px] gap-2 items-center px-2 py-3 odd:bg-muted/40 rounded-xl text-sm"
            >
              <span className="font-medium">
                {formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)}
              </span>
              <span className="text-center text-xs text-muted-foreground">{fuel.specifications || "—"}</span>
              <span className="text-right text-primary font-bold tabular-nums">
                {(selfService ? fuel.selfServicePrice! : fuel.price).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
        {company.lastUpdated && Number.isFinite(Date.parse(company.lastUpdated)) && (
          <p className="text-[10px] text-muted-foreground mt-3">
            {lang === "en" ? "Updated: " : lang === "ru" ? "Обновлено: " : "მიღებულია: "}
            <time dateTime={company.lastUpdated}>
              {new Date(company.lastUpdated).toLocaleString(dateLocale, { timeZone: "Asia/Tbilisi" })}
            </time>
          </p>
        )}
      </div>
    </article>
  );
});

export default function FuelCompanyPrices({
  importers,
  initialSelfService = false,
}: {
  importers: FuelImporter[];
  initialSelfService?: boolean;
}) {
  const { lang } = useLanguage();
  if (!importers.some((company) => company.fuelPrices?.length)) return null;
  return (
    <section
      className="mt-6"
      aria-label={lang === "en" ? "Prices by fuel network" : lang === "ru" ? "Цены по сетям АЗС" : "კომპანიების ფასები"}
    >
      <h2 className="text-lg font-bold mb-1">
        {lang === "en"
          ? "Prices by Fuel Network"
          : lang === "ru"
            ? "Цены по сетям АЗС"
            : "ფასები კომპანიების მიხედვით"}
      </h2>
      <p className="text-xs text-muted-foreground mb-3">
        {lang === "en"
          ? "All fuel grades sold by each network in a single card."
          : lang === "ru"
            ? "Все виды топлива каждой сети заправок в одной карточке."
            : "თითოეული კომპანიის ყველა პროდუქტი ერთ ბარათში."}
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {importers
          .filter((company) => company.fuelPrices?.length)
          .map((company) => (
            <CompanyCard key={company.name} company={company} initialSelfService={initialSelfService} />
          ))}
      </div>
    </section>
  );
}
