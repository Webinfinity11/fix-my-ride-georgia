import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { Calculator, ChartNoAxesCombined, Check, ChevronRight, Fuel, Flame, Droplet } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";
import { fuelLandingPath, fuelLandingPages } from "@/lib/fuelLandingPages";
import { networkMinimums, type FuelOffer } from "@/lib/fuelComparison";
import type { FuelTier } from "@/lib/fuelTypes";
import type { CompanyName } from "@/services/fuelPricesApi";
import { cn } from "@/lib/utils";
import FuelCalculator from "./FuelCalculator";
import FuelCompanyLogo from "./FuelCompanyLogo";

const FuelPriceHistory = lazy(() => import("./FuelPriceHistory"));
const grades = [
  {
    key: "regular",
    ka: "რეგულარი",
    en: "Regular",
    ru: "Регуляр",
    icon: Fuel,
    tone: "text-emerald-700 bg-emerald-50",
  },
  { key: "premium", ka: "პრემიუმი", en: "Premium", ru: "Премиум", icon: Fuel, tone: "text-blue-700 bg-blue-50" },
  { key: "super", ka: "სუპერი", en: "Super", ru: "Супер", icon: Fuel, tone: "text-violet-700 bg-violet-50" },
  { key: "diesel", ka: "დიზელი", en: "Diesel", ru: "Дизель", icon: Droplet, tone: "text-amber-700 bg-amber-50" },
  {
    key: "lpg",
    ka: "თხევადი გაზი",
    en: "Autogas",
    ru: "Сжиженный газ",
    icon: Flame,
    tone: "text-orange-700 bg-orange-50",
  },
  {
    key: "cng",
    ka: "ბუნებრივი აირი",
    en: "Natural gas",
    ru: "Природный газ",
    icon: Flame,
    tone: "text-cyan-700 bg-cyan-50",
  },
] as const;

interface Props {
  offers: FuelOffer[];
  isLoading: boolean;
  initialTier?: FuelTier;
  selfService?: boolean;
  landingSlug: string;
}

export default function FuelPriceExplorer({
  offers,
  isLoading,
  initialTier = "regular",
  selfService = false,
  landingSlug,
}: Props) {
  const { lang, t, lPath } = useLanguage();
  const tr = (ka: string, en: string, ru: string) => ({ ka, en, ru })[lang];
  const [history, setHistory] = useState(false);
  const gasFilter = selfService && (initialTier === "cng" || initialTier === "lpg");
  const selectedType = gasFilter ? initialTier : landingSlug.replace(/^self-service\/?/, "");
  // Gas can have a self-service quote without a dedicated indexable landing page.
  const gradeUrl = (key: string, self: boolean) =>
    self && (key === "lpg" || key === "cng")
      ? "/fuel-prices/self-service?grade=" + key
      : fuelLandingPath(key, self);
  const available = grades
    .filter(
      (g) =>
        !selfService ||
        !["lpg", "cng"].includes(g.key) ||
        g.key === initialTier ||
        offers.some((o) => o.tier === g.key),
    )
    .map((grade) => ({ ...grade, rows: networkMinimums(offers, grade.key) }));
  const exact = gasFilter || fuelLandingPages.find((p) => p.slug === landingSlug)?.tiers.length === 1;
  const current =
    available.find((g) => g.key === initialTier && (exact || g.rows.length)) ??
    available.find((g) => g.rows.length) ??
    available[0];
  const rows = current.rows;
  const best = rows[0];
  const highest = rows[rows.length - 1];
  const unit = current.key === "cng" ? tr("მ³", "m³", "м³") : tr("ლ", "L", "л");
  const stats =
    best && highest
      ? ([
          [tr("საშუალო", "Average", "Средняя"), rows.reduce((a, b) => a + b.price, 0) / rows.length],
          [tr("მაქსიმუმი", "Highest", "Максимум"), highest.price],
          [tr("სხვაობა", "Spread", "Разница"), highest.price - best.price],
        ] as const)
      : [];
  return (
    <section aria-busy={isLoading}>
      <div className="mb-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-bold md:text-lg">
          {tr("ყველაზე დაბალი ფასები", "Lowest prices by fuel type", "Минимальные цены")}
        </h2>
        <nav
          aria-label={tr("ფასის ტიპი", "Price tier", "Тип тарифа")}
          className="grid grid-cols-2 rounded-xl border bg-muted/60 p-1"
        >
          {[false, true].map((value) => (
            <Link
              key={String(value)}
              to={lPath(gradeUrl(selectedType, value))}
              aria-current={selfService === value ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center justify-center rounded-lg px-1 text-center text-xs font-semibold transition-colors sm:px-4 sm:text-sm",
                selfService === value
                  ? "bg-primary text-primary-foreground"
                  : "text-slate-600 dark:text-slate-300 hover:text-foreground",
              )}
            >
              {value
                ? tr("თვითმომსახურება", "Self-service", "Самообслуживание")
                : tr("სტანდარტული", "Standard", "Стандарт")}
            </Link>
          ))}
        </nav>
      </div>
      <div role="region" aria-label={tr("ფასების შეჯამება", "Price summary", "Сводка цен")}>
        <nav
          aria-label={tr("საწვავის ტიპი", "Fuel grade", "Вид топлива")}
          className={cn(
            "grid gap-2 md:gap-3",
            available.length === 4
              ? "grid-cols-2 sm:grid-cols-4"
              : available.length === 5
                ? "grid-cols-6 lg:grid-cols-5"
                : "grid-cols-3 lg:grid-cols-6",
          )}
        >
          {available.map((grade, i) => {
            const offer = grade.rows[0];
            const active = current.key === grade.key;
            const gas = grade.key === "cng" || grade.key === "lpg";
            const ties = grade.rows.filter((r) => r.price === offer?.price).length - 1;
            return (
              <Link
                key={grade.key}
                to={lPath(gradeUrl(grade.key, selfService))}
                aria-current={active ? (exact ? "page" : "true") : undefined}
                className={cn(
                  "relative flex min-w-0 flex-col gap-1 rounded-xl border bg-card px-1 py-2.5 text-center transition-colors sm:gap-2 sm:rounded-2xl sm:p-4 sm:text-left",
                  available.length === 5 && (i < 3 ? "col-span-2 lg:col-span-1" : "col-span-3 lg:col-span-1"),
                  active ? "border-primary bg-primary/[.055] ring-1 ring-primary" : "hover:border-primary/60",
                )}
              >
                <span className="flex items-center justify-center gap-1 sm:gap-2 text-[11px] font-semibold min-[380px]:text-xs sm:justify-start sm:text-sm">
                  <span className={cn("hidden rounded-lg min-[380px]:block sm:p-1.5", grade.tone)}>
                    <grade.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                  </span>
                  <span className={gas ? "sr-only" : ""}>{grade[lang]}</span>
                  {gas && grade.key.toUpperCase()}
                </span>
                <span
                  className={cn(
                    "text-xl font-bold tabular-nums sm:text-2xl xl:text-[28px]",
                    active && "text-primary",
                  )}
                >
                  {offer ? (
                    <>
                      {offer.price.toFixed(2)} <span className="text-sm font-medium">₾</span>
                    </>
                  ) : isLoading ? (
                    "…"
                  ) : (
                    "—"
                  )}
                </span>
                <span className="flex min-h-5 items-center justify-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 sm:justify-start sm:text-xs">
                  {offer && (
                    <>
                      <FuelCompanyLogo name={offer.name} className="h-4 w-4 sm:h-5 sm:w-5" />
                      {offer.name}
                      {ties > 0 && " +" + ties}
                    </>
                  )}
                </span>
                {active && (
                  <Check aria-hidden className="absolute right-2 top-2 hidden h-4 w-4 text-primary sm:block" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
      {isLoading ? (
        <div className="mt-4 min-h-96 animate-pulse rounded-2xl bg-muted p-5" role="status">
          {t.loading}
        </div>
      ) : !best ? (
        <p role="status" className="my-5 rounded-xl border bg-card p-5">
          {tr(
            "ამ ტარიფზე ფასი ჯერ არ გვაქვს. სცადეთ განახლება ან აირჩიეთ სხვა საწვავი.",
            "No prices for this tariff. Refresh or select another grade.",
            "Цен по этому тарифу пока нет. Обновите или выберите другое топливо.",
          )}
        </p>
      ) : (
        <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 self-start overflow-hidden rounded-2xl border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-5">
              <div>
                <h2 className="text-base font-bold sm:text-lg">
                  {current[lang]}
                  {(current.key === "cng" || current.key === "lpg") && " · " + current.key.toUpperCase()}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {rows.length} {tr("კომპანია", "networks", "сетей АЗС")} · ₾/{unit}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2 text-xs font-semibold text-primary hover:bg-muted sm:px-3 sm:text-sm"
                  aria-pressed={history}
                  onClick={() => setHistory(!history)}
                >
                  <ChartNoAxesCombined aria-hidden className="h-4 w-4" />
                  {history ? tr("შედარება", "Compare", "Сравнение") : tr("ისტორია", "History", "История")}
                </button>
                <a
                  className="grid h-10 w-10 place-items-center rounded-lg border text-primary lg:hidden"
                  href="#fuel-calculator"
                  aria-label={tr("კალკულატორი", "Calculator", "Калькулятор")}
                >
                  <Calculator aria-hidden className="h-4 w-4" />
                </a>
              </div>
            </div>
            {history ? (
              <Suspense
                fallback={
                  <div role="status" className="min-h-80 p-4">
                    {t.loading}
                  </div>
                }
              >
                <FuelPriceHistory
                  selfService={selfService}
                  initialCompany={best.name.toLowerCase() as CompanyName}
                  initialProduct={best.product.fuelType}
                />
              </Suspense>
            ) : (
              <>
                <div
                  role="list"
                  aria-label={tr(
                    "კომპანიების ფასების შედარება",
                    "Network price comparison",
                    "Сравнение цен сетей",
                  )}
                >
                  {rows.map(({ name, product, price }) => {
                    const lowest = price === best.price;
                    return (
                      <div
                        role="listitem"
                        key={name}
                        className={cn("border-t", lowest && "bg-emerald-50/75 dark:bg-emerald-950/40")}
                      >
                        <Link
                          to={lPath("/fuel-prices/company/" + name.toLowerCase())}
                          className="flex items-center gap-2 px-3 py-2.5 hover:bg-primary/5 focus-visible:outline-offset-[-3px] sm:gap-4 sm:px-5"
                        >
                          <FuelCompanyLogo
                            name={name}
                            className="h-9 w-9 border border-border/50 p-0.5 sm:h-10 sm:w-10"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">{name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {formatFuelProductLabel(product.fuelType, product.fuelTypeEnglish, lang)}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col-reverse items-end sm:flex-row sm:items-center sm:gap-6">
                            <span
                              className={cn(
                                "text-[11px] font-medium tabular-nums sm:text-xs",
                                lowest ? "text-emerald-800 dark:text-emerald-300" : "text-muted-foreground",
                              )}
                            >
                              {lowest
                                ? tr("ყველაზე იაფი", "Lowest", "Минимум")
                                : "+" + (price - best.price).toFixed(2) + " ₾"}
                            </span>
                            <span
                              className={cn(
                                "text-right text-lg font-bold tabular-nums sm:w-20",
                                lowest && "text-emerald-800 dark:text-emerald-300",
                              )}
                            >
                              {price.toFixed(2)} <span className="text-sm">₾</span>
                            </span>
                          </span>
                          <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
                <dl className="grid grid-cols-3 divide-x border-t bg-muted/40 py-3 text-center">
                  {stats.map(([label, price]) => (
                    <div key={label}>
                      <dt className="text-[11px] text-muted-foreground sm:text-xs">{label}</dt>
                      <dd className="mt-1 text-sm font-bold tabular-nums">{price.toFixed(2)} ₾</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
          <FuelCalculator offers={offers} initial={best} />
        </div>
      )}
    </section>
  );
}
