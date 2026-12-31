import { useEffect, useState } from "react";
import { fuelTier } from "@/lib/fuelTypes";
import { Link, useLocation } from "react-router-dom";
import { Megaphone, Plus } from "lucide-react";
import { useFuelImporters } from "@/hooks/useFuelImporters";
import { useLanguage } from "@/i18n/useLanguage";
import type { SiteLang } from "@/i18n/translations";

type IconProps = { className?: string };
const IPhone = ({ className = "h-3 w-3" }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);
const PulseDot = () => (
  <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-500 opacity-70" />
    <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-500" />
  </span>
);

const LANG_OPTIONS: { code: SiteLang; label: string; title: string }[] = [
  { code: "ka", label: "GE", title: "Georgian (ქართული)" },
  { code: "en", label: "EN", title: "English" },
  { code: "ru", label: "RU", title: "Русский" },
];

const TopRibbon = () => {
  const compact = /^\/(?:(?:en|ru)\/)?(?:fuel-importers\/?$|fuel-prices\/)/.test(useLocation().pathname);
  const { lang, t, lPath, switchLangPath } = useLanguage();
  const { data: importers = [] } = useFuelImporters({ english: true });
  // The prerender browser may have cached prices that a visitor lacks (or vice
  // versa). Keep the initial markup identical until hydration has committed.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const premium = importers
    .map((imp) => {
      const m = (imp.fuelPrices ?? []).filter(
        (f) => Number.isFinite(f.price) && f.price > 0 && fuelTier(`${f.fuelType} ${f.fuelTypeEnglish ?? ""}`) === "premium",
      );
      if (!m.length) return null;
      return { name: imp.name, price: m.reduce((a, b) => (b.price < a.price ? b : a)).price };
    })
    .filter(Boolean)
    .sort((a, b) => a!.price - b!.price) as { name: string; price: number }[];
  const cheapest = premium[0];
  const socar = premium.find((r) => /socar/i.test(r.name));
  const wissol = premium.find((r) => /wissol/i.test(r.name));

  return (
    <div className="bg-ink-900 text-ink-100 text-[11.5px]">
      <div className={`max-w-[1280px] mx-auto lg:px-8 h-9 flex items-center md:gap-4 overflow-x-auto scrollbar-hide ${compact ? "px-2 gap-2 sm:px-4 sm:gap-3" : "px-4 gap-3"}`}>
        <Link to="/vip" className="inline-flex items-center gap-1.5 font-semibold hover:text-white shrink-0">
          <Megaphone aria-hidden="true" className="h-3.5 w-3.5 text-accent-400" />
          <span className={compact ? "sr-only min-[400px]:not-sr-only" : undefined}>{t.advertise}</span>
        </Link>
        <span className="h-3 w-px bg-white/15 shrink-0" />
        <Link to={lPath("/evakuatori")} className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-white shrink-0">
          {t.evacuator247}
        </Link>
        <Link to={lPath("/servisi")} className="hidden sm:inline-flex items-center gap-1 font-medium hover:text-white shrink-0">
          {t.mobileMechanic}
        </Link>
        <span className="h-3 w-px bg-white/15 shrink-0" />
        {mounted && cheapest && (
          <Link to={lPath("/fuel-importers")} className="hidden lg:inline-flex items-center gap-2 font-mono tabular-nums shrink-0 hover:text-white">
            <PulseDot />
            <span className="text-ink-400">{t.todayCheapest}</span>
            <span className="text-accent-400 font-semibold">{cheapest.name}</span>
            <span className="text-white font-semibold">{cheapest.price.toFixed(2)} ₾</span>
            {socar && (
              <>
                <span className="text-ink-500">SOCAR</span>
                <span className="text-white">{socar.price.toFixed(2)} ₾</span>
              </>
            )}
            {wissol && (
              <>
                <span className="text-ink-500">Wissol</span>
                <span className="text-white">{wissol.price.toFixed(2)} ₾</span>
              </>
            )}
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3 shrink-0">
          <a href="tel:+995574047994" className="hidden md:inline-flex items-center gap-1.5 font-mono tabular-nums hover:text-white">
            <IPhone className="h-3 w-3" />+995 574 04 79 94
          </a>
          <nav aria-label="Language switcher" className="inline-flex items-center rounded-md border border-white/15 bg-white/5 p-0.5">
            {LANG_OPTIONS.map((opt) => {
              const active = lang === opt.code;
              return (
                <Link
                  key={opt.code}
                  to={switchLangPath(opt.code)}
                  title={opt.title}
                  aria-current={active ? "true" : undefined}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                    active ? "bg-amber-400 text-slate-950" : "text-ink-200 hover:text-white"
                  }`}
                >
                  {opt.label}
                </Link>
              );
            })}
          </nav>
          <Link to="/add-listing" className="lg:hidden hover:text-white font-semibold">
            {compact && <Plus className="h-5 w-5 min-[520px]:hidden" aria-hidden />}
            <span className={compact ? "sr-only min-[520px]:not-sr-only" : undefined}>{t.addService}</span>
          </Link>
          <Link to="/login" className="hidden lg:block hover:text-white font-semibold">
            {t.signIn}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TopRibbon;
