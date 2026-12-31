import type { FuelImporter } from "@/hooks/useFuelImporters";
import { fuelTier, type FuelTier } from "./fuelTypes";

// Use the same product and tariff in the summary, ranking and calculator.
// A missing self-service quote must never fall back to the standard rate.
export function fuelOffers(importers: FuelImporter[], selfService: boolean) {
  return importers
    .flatMap(({ name, fuelPrices }) =>
      (fuelPrices ?? []).flatMap((product) => {
        const price = selfService ? product.selfServicePrice : product.price;
        if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return [];
        return [
          { name, price, product, tier: fuelTier(product.fuelType + " " + (product.fuelTypeEnglish ?? "")) },
        ];
      }),
    )
    .sort((a, b) => a.price - b.price);
}

export type FuelOffer = ReturnType<typeof fuelOffers>[number];

export function networkMinimums(offers: FuelOffer[], tier: FuelTier) {
  const seen = new Set<string>();
  return offers.filter((offer) => {
    if (offer.tier !== tier || seen.has(offer.name)) return false;
    seen.add(offer.name);
    return true;
  });
}

export function fuelTotal(input: string, price: number, byBudget: boolean) {
  const value = Number(input.trim().replace(",", "."));
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(price) || price <= 0) return null;
  const result = byBudget ? value / price : value * price;
  return Number.isFinite(result) ? result.toFixed(2) : null;
}

// Numeric dates avoid falling back to US month/day order on devices without Georgian ICU data.
const tbilisi = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
export function fuelTimestamp(value: string | Date) {
  return tbilisi.format(new Date(value)).replace(/\//g, ".");
}
