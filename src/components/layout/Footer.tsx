import FooterLinkSection from "@/components/layout/FooterLinkSection";
import { Link } from "react-router-dom";
import { Facebook, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { FooterTopCategories, FooterTopBrands, footerScrollListClass } from "@/components/seo/InternalLinkWidgets";
import { catalogueContainerClassName } from "@/components/services/catalogueLayout";
import { useLanguage } from "@/i18n/useLanguage";

export default function Footer() {
  const { lang, t, lPath, translateCityLocative } = useLanguage();

  const quickLinks: [string, string][] = [
    [lPath("/services"), t.allServices],
    [lPath("/evakuatori"), t.evacuator247],
    [
      lPath("/evakuatori/tbilisi"),
      lang === "en" ? "24/7 Tow Truck Tbilisi" : lang === "ru" ? "Эвакуатор Тбилиси 24/7" : "ევაკუატორი თბილისში 24/7",
    ],
    [
      lPath("/evakuatori/batumi"),
      lang === "en" ? "24/7 Tow Truck Batumi" : lang === "ru" ? "Эвакуатор Батуми 24/7" : "ევაკუატორი ბათუმში 24/7",
    ],
    [lPath("/servisi"), t.emergency247],
    [lPath("/servisi/khelosani-gamodzakhebit"), t.mobileMechanic],
    [
      lPath("/servisi/vulkanizacia-24-saati"),
      lang === "en" ? "24-Hour Tire Shop (24/7)" : lang === "ru" ? "Шиномонтаж 24 часа" : "24 საათიანი ვულკანიზაცია",
    ],
    [
      lPath("/servisi/modzravi-vulkanizacia"),
      lang === "en" ? "Mobile Tire Repair 24/7" : lang === "ru" ? "Выездной шиномонтаж 24/7" : "მოძრავი ვულკანიზაცია გამოძახებით",
    ],
    [
      lPath("/servisi/gazis-aparaturis-montazhi-regulireba"),
      lang === "en" ? "LPG & CNG Autogas Mechanic" : lang === "ru" ? "Мастер ГБО (газ LPG/CNG)" : "გაზის ხელოსანი (LPG/CNG)",
    ],
    ["/mechanic", t.findMechanics],
    [lPath("/category"), t.categories],
    [lPath("/brand"), t.brands],
    [lPath("/fuel-importers"), t.fuelPrices],
    [
      lPath("/fuel-prices/lpg"),
      lang === "en" ? "LPG Autogas Prices Today" : lang === "ru" ? "Цены на газ LPG сегодня" : "თხევადი გაზის (LPG) ფასი",
    ],
    [
      lPath("/fuel-prices/cng"),
      lang === "en" ? "CNG Natural Gas Prices" : lang === "ru" ? "Цены на метан CNG" : "ბუნებრივი გაზის (CNG) ფასი",
    ],
    [lPath("/map/chargers"), t.evChargersMap],
    [lPath("/map/stations"), t.gasStationsMap],
    ["/order-parts", t.orderParts],
    ["/vacancies", t.vacancies],
    ["/blog", t.blog],
    [
      lPath("/city/tbilisi"),
      lang === "en" ? "Auto Services in Tbilisi" : lang === "ru" ? "Автосервисы в Тбилиси" : `ავტოსერვისები ${translateCityLocative("tbilisi")}`,
    ],
    [
      lPath("/city/batumi"),
      lang === "en" ? "Auto Services in Batumi" : lang === "ru" ? "Автосервисы в Батуми" : `ავტოსერვისები ${translateCityLocative("batumi")}`,
    ],
    [
      lPath("/city/kutaisi"),
      lang === "en" ? "Auto Services in Kutaisi" : lang === "ru" ? "Автосервисы в Кутаиси" : `ავტოსერვისები ${translateCityLocative("kutaisi")}`,
    ],
    [
      lPath("/city/rustavi"),
      lang === "en" ? "Auto Services in Rustavi" : lang === "ru" ? "Автосервисы в Рустави" : `ავტოსერვისები ${translateCityLocative("rustavi")}`,
    ],
    ["/", "ქართული (GE)"],
    ["/en", "English (EN)"],
    ["/ru", "Русский (RU)"],
    [lPath("/about"), t.aboutUs],
    [lPath("/contact"), t.contact],
  ];

  const accountLinks: [string, string][] = [
    ["/register?type=mechanic", t.mechanicReg],
    ["/register?type=customer", t.customerReg],
    ["/login", t.signIn],
    ["/dashboard", t.dashboard],
  ];

  return (
    <footer className="relative z-[45] border-t border-white/10 bg-[#0c2943] text-white">
      <div className={catalogueContainerClassName}>
        <div className="grid gap-7 border-b border-white/10 py-8 md:grid-cols-[1.2fr_1fr] md:items-center md:gap-12 md:py-10">
          <div>
            <Link
              to={lPath("/")}
              className="inline-flex items-center rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <img
                src="/assets/fixup-logo-6c6398d629fe8a15.webp"
                alt="FixUp Auto Service"
                width={163}
                height={80}
                className="h-12 w-auto object-contain"
                loading="lazy"
              />
            </Link>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-300">{t.footerTagline}</p>
          </div>
          <address className="grid gap-3 text-sm not-italic md:justify-self-end">
            <a
              href="tel:+995574047994"
              className="inline-flex items-center gap-3 rounded-lg text-lg font-semibold transition-colors hover:text-amber-300"
            >
              <Phone className="h-4 w-4 text-amber-400" />
              +995 574 04 79 94
            </a>
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-slate-300">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" />
                {t.tbilisiGeorgia}
              </span>
            </div>
          </address>
        </div>

        <nav
          aria-label="Footer navigation"
          className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-0 py-3 md:grid-cols-4 md:gap-8 md:py-10"
        >
          <FooterLinkSection title={t.quickLinks}>
            <ul className={footerScrollListClass}>
              {quickLinks.map(([to, text]) => (
                <li key={to}>
                  <Link to={to}>{text}</Link>
                </li>
              ))}
            </ul>
          </FooterLinkSection>
          <FooterTopCategories limit={10} />
          <FooterTopBrands />
          <FooterLinkSection title={t.usersSection}>
            <ul className={footerScrollListClass}>
              {accountLinks.map(([to, text]) => (
                <li key={to}>
                  <Link to={to}>{text}</Link>
                </li>
              ))}
            </ul>
            <Link
              to="/register?type=mechanic"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2.5 text-xs font-medium transition-colors hover:border-amber-300 hover:text-amber-300"
            >
              {t.joinFixup}
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </Link>
          </FooterLinkSection>
        </nav>

        <div className="flex flex-col gap-5 border-t border-white/10 py-6 pb-24 text-xs text-slate-400 md:flex-row md:items-center md:justify-between md:pb-6">
          <p>
            © {new Date().getFullYear()} FixUp. {t.rightsReserved}
          </p>
          <div className="flex items-center gap-2">
            <a
              href="https://www.facebook.com/FixupGeorgia"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-white/5 p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Facebook"
            >
              <Facebook className="h-4 w-4" />
            </a>
          </div>
          <a
            href="https://infinity.ge/services/saitis-damzadeba/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            title={
              lang === "en"
                ? "Web Development — INFINITY"
                : lang === "ru"
                  ? "Разработка сайта — INFINITY"
                  : "საიტის დამზადება — INFINITY"
            }
          >
            <span className="text-xs text-slate-300">
              {lang === "en" ? "Website by" : lang === "ru" ? "Разработка сайта" : "საიტის დამზადება"}
            </span>
            <img
              src="/images/partners/infinity-card.png"
              alt="INFINITY solutions"
              width={1136}
              height={548}
              className="h-auto w-40 shrink-0 rounded-xl"
              loading="lazy"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
