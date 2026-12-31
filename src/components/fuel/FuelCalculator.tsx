import { useState } from "react";
import { Calculator, ArrowLeftRight } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";
import { fuelTotal, type FuelOffer } from "@/lib/fuelComparison";
import { cn } from "@/lib/utils";

export default function FuelCalculator({ offers, initial }: { offers: FuelOffer[]; initial: FuelOffer }) {
  const { lang } = useLanguage();
  const tr = (ka: string, en: string, ru: string) => ({ ka, en, ru })[lang];
  const [amount, setAmount] = useState("40");
  const [byBudget, setByBudget] = useState(false);
  const [selection, setSelection] = useState<{ name: string; product: string }>();
  const selected =
    offers.find((o) => o.name === selection?.name && o.product.fuelType === selection.product) ?? initial;
  const products = offers.filter((o) => o.name === selected.name);
  const unit = selected.tier === "cng" ? tr("მ³", "m³", "м³") : tr("ლ", "L", "л");
  const total = fuelTotal(amount, selected.price, byBudget);
  const field =
    "mt-1.5 block h-11 w-full rounded-lg border bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-primary";
  const label = "block min-w-0 text-xs font-medium text-muted-foreground";
  return (
    <section id="fuel-calculator" className="scroll-mt-32 self-start rounded-2xl border bg-card p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
        <Calculator aria-hidden className="h-5 w-5 text-primary" />
        {tr("საწვავის კალკულატორი", "Fuel calculator", "Калькулятор топлива")}
      </h2>
      <div className="space-y-3">
        <label className={label}>
          {tr("კომპანია", "Network", "Сеть АЗС")}
          <select
            id="importer"
            className={field}
            value={selected.name}
            onChange={(e) => {
              const network = offers.filter((o) => o.name === e.target.value);
              const offer = network.find((o) => o.tier === selected.tier) ?? network[0];
              setSelection({ name: offer.name, product: offer.product.fuelType });
            }}
          >
            {[...new Set(offers.map((o) => o.name))].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          {tr("საწვავი", "Product", "Топливо")}
          <select
            id="fuel-type"
            className={field}
            value={selected.product.fuelType}
            onChange={(e) => setSelection({ name: selected.name, product: e.target.value })}
          >
            {products.map(({ product, price }) => (
              <option key={product.fuelType} value={product.fuelType}>
                {formatFuelProductLabel(product.fuelType, product.fuelTypeEnglish, lang)} · {price.toFixed(2)} ₾
              </option>
            ))}
          </select>
        </label>
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className={label} htmlFor="amount">
              {byBudget ? tr("თანხა", "Budget", "Бюджет") : tr("რაოდენობა", "Volume", "Объём")}
            </label>
            <button
              type="button"
              className="flex min-h-8 items-center gap-1 text-xs font-semibold text-primary"
              onClick={() => setByBudget(!byBudget)}
            >
              <ArrowLeftRight aria-hidden className="h-3.5 w-3.5" />
              {byBudget ? tr("რაოდენობით", "By volume", "По объёму") : tr("თანხით", "By budget", "По сумме")}
            </button>
          </div>
          <div className="relative">
            <input
              id="amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="any"
              className={cn(field, "mt-0 pr-12 tabular-nums")}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={amount !== "" && !total}
            />
            <span className="absolute right-3 top-3 text-sm text-muted-foreground">{byBudget ? "₾" : unit}</span>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {(byBudget ? [20, 50, 100, 200] : [10, 20, 40, 50]).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={Number(amount) === n}
              onClick={() => setAmount(String(n))}
              className="min-h-10 rounded-lg border text-sm font-medium hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-primary"
            >
              {n} {byBudget ? "₾" : unit}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl bg-primary/5 px-4 py-3 text-primary">
          <span className="text-sm font-semibold">
            {byBudget ? tr("მიიღებთ", "Volume", "Объём") : tr("ჯამი", "Total", "Итого")}
          </span>
          <output htmlFor="amount importer fuel-type" className="break-all text-2xl font-bold tabular-nums">
            {total ? total + " " + (byBudget ? unit : "₾") : "—"}
          </output>
        </div>
      </div>
    </section>
  );
}
