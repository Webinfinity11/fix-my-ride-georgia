import FuelCompanyLogo from "./FuelCompanyLogo";
import HorizontalScroll from "./HorizontalScroll";
import { Link } from "react-router-dom";
import { fuelLandingPath, fuelLandingPages } from "@/lib/fuelLandingPages";
import { fuelTier } from "@/lib/fuelTypes";
import { lazy, Suspense, startTransition, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { FuelImporter } from "@/hooks/useFuelImporters";
const FuelPriceHistory = lazy(() => import("@/components/fuel/FuelPriceHistory"));
import FuelCalculator from "@/components/fuel/FuelCalculator";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";
import type { SiteLang } from "@/i18n/translations";
import {
  Fuel,
  BarChart3,
  Clock,
  Calculator,
  RefreshCw,
  Sparkles,
  ArrowDown,
  ArrowUp,
} from "lucide-react";

type TierKey = "super" | "premium" | "regular" | "diesel" | "gas" | "cng" | "lpg";

const TIERS: {
  key: TierKey;
  label: Record<SiteLang, string>;
  sub: Record<SiteLang, string>;
}[] = [
  { key: "super", label: { ka: "სუპერი", en: "Super", ru: "Супер" }, sub: { ka: "98–100 ოქტ.", en: "98–100 RON", ru: "АИ 98–100" } },
  { key: "premium", label: { ka: "პრემიუმი", en: "Premium", ru: "Премиум" }, sub: { ka: "95–96 ოქტ.", en: "95–96 RON", ru: "АИ 95–96" } },
  { key: "regular", label: { ka: "რეგულარი", en: "Regular", ru: "Регуляр" }, sub: { ka: "92–93 ოქტ.", en: "92–93 RON", ru: "АИ 92–93" } },
  { key: "diesel", label: { ka: "დიზელი", en: "Diesel", ru: "Дизель" }, sub: { ka: "Euro 5", en: "Euro 5", ru: "Евро 5" } },
  { key: "cng", label: { ka: "ბუნებრივი აირი", en: "Natural Gas", ru: "Природный газ" }, sub: { ka: "CNG", en: "CNG", ru: "Метан CNG" } },
  { key: "lpg", label: { ka: "თხევადი გაზი", en: "Autogas", ru: "Сжиженный газ" }, sub: { ka: "LPG", en: "LPG", ru: "Пропан LPG" } },
  { key: "gas", label: { ka: "ავტოგაზი", en: "Autogas", ru: "Автогаз" }, sub: { ka: "LPG / CNG", en: "LPG / CNG", ru: "LPG / CNG" } },
];

type SubTab = "compare" | "prices" | "history" | "calc";

const SUB_TABS: { key: SubTab; label: Record<SiteLang, string>; Icon: typeof Fuel }[] = [
  { key: "compare", label: { ka: "შედარება", en: "Compare", ru: "Сравнение" }, Icon: BarChart3 },
  { key: "prices", label: { ka: "ფასები", en: "Ranking", ru: "Таблица цен" }, Icon: Fuel },
  { key: "history", label: { ka: "ისტორია", en: "History", ru: "История" }, Icon: Clock },
  { key: "calc", label: { ka: "კალკულატორი", en: "Calculator", ru: "Калькулятор" }, Icon: Calculator },
];

interface TierRow {
  name: string;
  price: number;
  product: string;
}

function buildTierRows(importers: FuelImporter[], tier: TierKey, selfService = false, lang: SiteLang = "ka"): TierRow[] {
  const rows: TierRow[] = [];
  for (const imp of importers) {
    const matches = (imp.fuelPrices ?? []).filter(
      (f) =>
        Number.isFinite(selfService ? f.selfServicePrice : f.price) &&
        (selfService ? f.selfServicePrice! : f.price) > 0 &&
        fuelTier(`${f.fuelType} ${f.fuelTypeEnglish ?? ""}`) === tier,
    );
    if (matches.length === 0) continue;
    const value = (fuel: (typeof matches)[number]) => (selfService ? fuel.selfServicePrice! : fuel.price);
    const cheapest = matches.reduce((a, b) => (value(b) < value(a) ? b : a));
    rows.push({
      name: imp.name,
      price: value(cheapest),
      product: formatFuelProductLabel(cheapest.fuelType, cheapest.fuelTypeEnglish, lang),
    });
  }
  return rows.sort((a, b) => a.price - b.price);
}

const Money = ({ v, className }: { v: number; className?: string }) => (
  <span className={cn("font-mono tabular-nums", className)}>{v.toFixed(2)}</span>
);

interface Props {
  importers: FuelImporter[];
  isLoading?: boolean;
  isRefetching?: boolean;
  onRefresh?: () => void;
  initialTier?: TierKey;
  initialSelfService?: boolean;
  landingSlug?: string;
}

const FuelPriceExplorer = ({
  importers,
  isLoading,
  isRefetching,
  onRefresh,
  initialTier = "super",
  initialSelfService = false,
  landingSlug = "",
}: Props) => {
  const { lang, t: ui, lPath } = useLanguage();
  const tier = initialTier;
  const selfService = initialSelfService;
  const [subTab, setSubTab] = useState<SubTab>("compare");

  const tierRowsAll = useMemo(() => {
    const map = {} as Record<TierKey, TierRow[]>;
    for (const item of TIERS) map[item.key] = buildTierRows(importers, item.key, selfService, lang);
    return map;
  }, [importers, selfService, lang]);

  const availableTiers = TIERS.filter(
    (item) =>
      tierRowsAll[item.key].length > 0 &&
      fuelLandingPages.some((page) => page.slug === `${selfService ? "self-service/" : ""}${item.key}`),
  );
  const exactTierPage = fuelLandingPages.find((page) => page.slug === landingSlug)?.tiers.length === 1;
  const activeTier =
    exactTierPage || availableTiers.some((item) => item.key === tier) ? tier : availableTiers[0]?.key ?? "super";
  const rows = tierRowsAll[activeTier] ?? [];
  const tierMeta = TIERS.find((item) => item.key === activeTier)!;

  const cheapest = rows[0];
  const mostExp = rows[rows.length - 1];
  const avg = rows.length ? rows.reduce((a, r) => a + r.price, 0) / rows.length : 0;
  const spread = cheapest && mostExp ? mostExp.price - cheapest.price : 0;

  const showData = !isLoading && rows.length > 0;
  const companiesCountLabel =
    lang === "en" ? `${rows.length} networks` : lang === "ru" ? `${rows.length} сетей АЗС` : `${rows.length} კომპანია`;

  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-2 gap-2"
        aria-label={lang === "en" ? "Price tier" : lang === "ru" ? "Тип тарифа" : "ფასის ტიპი"}
      >
        {[false, true].map((value) => {
          const className = cn(
            "inline-flex items-center justify-center gap-1 min-w-0 whitespace-nowrap border rounded-lg px-1.5 sm:px-3 py-2 text-xs sm:text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            selfService === value
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-background text-muted-foreground hover:border-primary/40",
          );
          const label = value
            ? lang === "en"
              ? "Self-Service"
              : lang === "ru"
                ? "Самообслуживание"
                : "თვითმომსახურება"
            : lang === "en"
              ? "Standard"
              : lang === "ru"
                ? "Стандарт"
                : "სტანდარტული";
          const selectedType = landingSlug.replace(/^self-service\/?/, "");
          return (
            <Link
              key={String(value)}
              className={className}
              aria-current={selfService === value ? "page" : undefined}
              to={lPath(fuelLandingPath(selectedType || undefined, value))}
            >
              {selfService === value && <span aria-hidden="true">✓</span>}
              {label}
            </Link>
          );
        })}
      </div>
      {selfService && (
        <p className="text-xs text-muted-foreground">
          {lang === "en"
            ? "Showing only explicitly reported self-service pump prices"
            : lang === "ru"
              ? "Показаны только официально опубликованные тарифы колонок самообслуживания"
              : "მხოლოდ წყაროში მითითებული თვითმომსახურების ტარიფები"}
        </p>
      )}

      {isLoading && (
        <div className="h-[210px] md:h-[100px] rounded-xl bg-muted animate-pulse" role="status">
          {ui.loading}
        </div>
      )}
      {!isLoading && !rows.length && (
        <p>
          {lang === "en"
            ? "No prices listed for this fuel grade."
            : lang === "ru"
              ? "По выбранному тарифу данные не указаны."
              : "არჩეულ ტარიფზე ფასები არ არის მითითებული."}
        </p>
      )}
      {showData && (
        <HorizontalScroll
          role="region"
          aria-label={lang === "en" ? "Price summary" : lang === "ru" ? "Сводка цен" : "ფასების შეჯამება"}
          className="flex gap-2 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-4 md:gap-3"
        >
          {[
            {
              l: lang === "en" ? "Cheapest" : lang === "ru" ? "Самая низкая" : "ყველაზე იაფი",
              v: cheapest.price.toFixed(2),
              s: cheapest.name,
              tone: "accent",
              unit: true,
            },
            {
              l: lang === "en" ? "Average" : lang === "ru" ? "Средняя цена" : "საშუალო",
              v: avg.toFixed(2),
              s: companiesCountLabel,
              tone: "ink",
              unit: true,
            },
            {
              l: lang === "en" ? "Highest" : lang === "ru" ? "Максимальная" : "ყველაზე ძვირი",
              v: mostExp.price.toFixed(2),
              s: mostExp.name,
              tone: "ink",
              unit: true,
            },
            {
              l: lang === "en" ? "Spread" : lang === "ru" ? "Разница" : "სხვაობა",
              v: spread.toFixed(2),
              s:
                lang === "en"
                  ? "Lowest vs highest"
                  : lang === "ru"
                    ? "Между мин. и макс."
                    : "იაფსა და ძვირს შორის",
              tone: "brand",
              unit: true,
            },
          ].map((k, i) => (
            <div key={i} className="min-w-[145px] md:min-w-0 snap-start rounded-xl bg-card border border-border/60 p-3">
              <div className="text-[9.5px] uppercase tracking-[0.16em] font-bold text-muted-foreground mb-1.5">{k.l}</div>
              <div className="flex items-baseline gap-1.5">
                <span
                  className={cn(
                    "text-[24px] md:text-[26px] font-bold tracking-tight font-mono tabular-nums leading-none",
                    k.tone === "accent" ? "text-orange-600" : k.tone === "brand" ? "text-primary" : "text-foreground",
                  )}
                >
                  {k.v}
                </span>
                {k.unit && <span className="text-[13px] text-muted-foreground">₾</span>}
              </div>
              <div className="mt-1 text-[10.5px] text-muted-foreground truncate">{k.s}</div>
            </div>
          ))}
        </HorizontalScroll>
      )}

      {/* ── Tier pills + sub-tabs ── */}
      <div className="rounded-2xl bg-card border border-border/60 p-2.5 flex flex-col gap-2.5 sticky top-2 z-20">
        <HorizontalScroll
          role="navigation"
          aria-label={lang === "en" ? "Fuel grade" : lang === "ru" ? "Вид топлива" : "საწვავის ტიპი"}
          className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {availableTiers.map((item) => {
            const active = item.key === activeTier;
            return (
              <Link
                key={item.key}
                to={lPath(fuelLandingPath(item.key, selfService))}
                aria-current={landingSlug === `${selfService ? "self-service/" : ""}${item.key}` ? "page" : undefined}
                className={cn(
                  "shrink-0 h-11 px-3.5 rounded-xl text-left transition border",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/50 text-foreground border-transparent hover:bg-muted",
                )}
              >
                <div className="text-[13px] font-bold leading-tight whitespace-nowrap">{item.label[lang]}</div>
                <div
                  className={cn(
                    "text-[10px] font-medium",
                    active ? "text-primary-foreground/70" : "text-muted-foreground",
                  )}
                >
                  {item.sub[lang]}
                </div>
              </Link>
            );
          })}
        </HorizontalScroll>

        <div className="h-px bg-border/60" />

        <HorizontalScroll
          aria-label={lang === "en" ? "Price views" : lang === "ru" ? "Режимы просмотра" : "ფასების ხედები"}
          className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SUB_TABS.map((tabItem) => {
            const active = subTab === tabItem.key;
            return (
              <button
                key={tabItem.key}
                type="button"
                onClick={() => startTransition(() => setSubTab(tabItem.key))}
                className={cn(
                  "shrink-0 h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/70",
                )}
              >
                <tabItem.Icon className="h-3.5 w-3.5" />
                {tabItem.label[lang]}
              </button>
            );
          })}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefetching}
              className="ml-auto shrink-0 h-8 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 border border-border hover:border-foreground text-foreground transition disabled:opacity-60"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isRefetching && "animate-spin")} />
              <span className="hidden sm:inline">
                {lang === "en" ? "Refresh" : lang === "ru" ? "Обновить" : "განახლება"}
              </span>
            </button>
          )}
        </HorizontalScroll>
      </div>

      {isLoading && (
        <div className="rounded-2xl bg-card border border-border/60 p-12 text-center text-muted-foreground">
          {ui.loading}
        </div>
      )}
      {!isLoading && rows.length === 0 && subTab !== "history" && subTab !== "calc" && (
        <div className="rounded-2xl bg-card border border-border/60 p-12 text-center">
          <Fuel className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">
            {lang === "en"
              ? "No prices available for this grade yet"
              : lang === "ru"
                ? "По этому классу топлива цен пока нет"
                : "ამ კლასზე ფასები ჯერ არ არის"}
          </p>
        </div>
      )}

      {/* ── COMPARE (default) ── */}
      {showData && subTab === "compare" && (
        <div className="rounded-2xl bg-card border border-border/60 p-5 md:p-6">
          <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-muted-foreground">
            {lang === "en" ? "Brand Comparison" : lang === "ru" ? "Сравнение сетей АЗС" : "ბრენდების შედარება"}
          </div>
          <h2 className="mt-1 text-[19px] md:text-[20px] font-bold tracking-tight text-foreground mb-5">
            {tierMeta.label[lang]} · {companiesCountLabel}
          </h2>

          <div
            className="space-y-2"
            aria-label={
              lang === "en"
                ? "Company price comparison"
                : lang === "ru"
                  ? "Сравнение цен компаний"
                  : "კომპანიების ფასების შედარება"
            }
          >
            {rows.map((r, i) => {
              const pct = spread > 0 ? ((r.price - cheapest.price) / spread) * 100 : 0;
              const isCheapest = i === 0;
              return (
                <div
                  key={r.name}
                  className={cn(
                    "grid grid-cols-12 items-center gap-2.5 md:gap-3 rounded-xl border px-3 py-2",
                    isCheapest
                      ? "border-orange-200 bg-orange-50/60 dark:border-orange-800 dark:bg-orange-950/25"
                      : "border-border/60",
                  )}
                >
                  <div className="col-span-8 md:col-span-3 flex items-center gap-2 min-w-0">
                    <FuelCompanyLogo name={r.name} className="h-8 w-8" />
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-foreground">{r.name}</span>
                      <div className="text-[10px] text-muted-foreground truncate" title={r.product}>
                        {r.product}
                      </div>
                    </div>
                  </div>
                  <div className="hidden md:block md:col-span-7 relative h-8 rounded-lg bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "absolute inset-y-0 left-0 rounded-lg transition-all",
                        isCheapest ? "bg-orange-500" : "bg-primary",
                      )}
                      style={{ width: `${Math.max(pct, 6)}%` }}
                    />
                  </div>
                  <div className="col-span-4 md:col-span-2 text-right">
                    <Money
                      v={r.price}
                      className={cn("text-[14px] font-bold", isCheapest ? "text-orange-600" : "text-foreground")}
                    />
                    <span className="text-[11px] text-muted-foreground ml-1">₾</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PRICES table ── */}
      {showData && subTab === "prices" && (
        <div className="rounded-2xl bg-card border border-border/60 overflow-hidden">
          <div className="px-5 md:px-6 pt-5 pb-3 border-b border-border/60 flex items-end justify-between gap-3 flex-wrap">
            <div>
              <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-muted-foreground">
                {lang === "en"
                  ? "Sorted Lowest to Highest"
                  : lang === "ru"
                    ? "По возрастанию цены"
                    : "დალაგებული ფასის მიხედვით"}
              </div>
              <h2 className="mt-1 text-[18px] md:text-[20px] font-bold tracking-tight text-foreground">
                {tierMeta.label[lang]} · {companiesCountLabel}
              </h2>
            </div>
            <div className="text-[11.5px] text-muted-foreground font-mono tabular-nums">
              {lang === "en" ? "GEL/L" : "₾/ლ"}
            </div>
          </div>

          <div className="hidden md:grid grid-cols-12 gap-3 px-6 py-2.5 bg-muted/40 border-b border-border/60 text-[10px] uppercase tracking-[0.14em] font-bold text-muted-foreground">
            <div className="col-span-1">#</div>
            <div className="col-span-5">{lang === "en" ? "Company" : lang === "ru" ? "Сеть АЗС" : "კომპანია"}</div>
            <div className="col-span-3 text-right">{lang === "en" ? "Price" : lang === "ru" ? "Цена" : "ფასი"}</div>
            <div className="col-span-3 text-right">
              {lang === "en" ? "Vs Cheapest" : lang === "ru" ? "Разница" : "იაფზე მეტი"}
            </div>
          </div>

          <ul className="divide-y divide-border/60">
            {rows.map((r, i) => {
              const isCheapest = i === 0;
              const diff = r.price - cheapest.price;
              return (
                <li
                  key={r.name}
                  className={cn("px-5 md:px-6 py-3.5 transition", isCheapest ? "bg-orange-50/40" : "hover:bg-muted/30")}
                >
                  <div className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-2 md:col-span-1 flex items-center gap-2">
                      <span
                        className={cn(
                          "font-mono tabular-nums text-[13px] font-bold w-6",
                          isCheapest ? "text-orange-600" : "text-muted-foreground",
                        )}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="col-span-6 md:col-span-5 flex items-center gap-3 min-w-0">
                      <FuelCompanyLogo name={r.name} />
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-foreground truncate flex items-center gap-1.5">
                          {r.name}
                          {isCheapest && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-bold uppercase tracking-[0.12em]">
                              <Sparkles className="h-2.5 w-2.5" />
                              {lang === "en" ? "Lowest" : lang === "ru" ? "Выгодно" : "იაფი"}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">{r.product}</div>
                      </div>
                    </div>
                    <div className="col-span-4 md:col-span-3 text-right flex items-baseline justify-end gap-1">
                      <Money
                        v={r.price}
                        className={cn(
                          "text-[20px] font-bold tracking-tight leading-none",
                          isCheapest ? "text-orange-600" : "text-foreground",
                        )}
                      />
                      <span
                        className={cn(
                          "text-[11.5px] font-semibold",
                          isCheapest ? "text-orange-600" : "text-muted-foreground",
                        )}
                      >
                        ₾
                      </span>
                    </div>
                    <div className="hidden md:flex col-span-3 justify-end">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-bold font-mono tabular-nums",
                          diff === 0 ? "bg-orange-100 text-orange-700" : "bg-red-50 text-red-700",
                        )}
                      >
                        {diff === 0 ? (
                          <>
                            <ArrowDown className="h-2.5 w-2.5" />
                            {lang === "en" ? "Best" : lang === "ru" ? "Лучшая" : "საუკეთესო"}
                          </>
                        ) : (
                          <>
                            <ArrowUp className="h-2.5 w-2.5" />+{diff.toFixed(2)}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {subTab === "history" && (
        <div className="rounded-2xl bg-card border border-border/60 p-1">
          <Suspense
            fallback={
              <div className="min-h-[320px] animate-pulse bg-muted rounded-xl" role="status">
                {ui.loading}
              </div>
            }
          >
            <FuelPriceHistory selfService={selfService} />
          </Suspense>
        </div>
      )}
      {subTab === "calc" && (
        <div className="rounded-2xl bg-card border border-border/60 p-1">
          <FuelCalculator />
        </div>
      )}
    </div>
  );
};

export default FuelPriceExplorer;
