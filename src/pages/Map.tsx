import { useQuery } from "@tanstack/react-query";
import { getPublicServiceCategories, publicServiceCitiesOptions } from "@/lib/serviceMetadata";
import mapLayerCounts from "virtual:map-layer-counts";
import { useState, useEffect, useMemo, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { filterMapServices, useMapServices } from "@/hooks/useMapServices";
import { chargerPin, placePin, servicePin, stationPin, serviceLabel } from "@/components/map/mapPins";
import { useLeafletMap } from "@/components/map/useLeafletMap";
import { useLaundries } from "@/hooks/useLaundries";
import { useDrives } from "@/hooks/useDrives";
import { useChargers } from "@/hooks/useChargers";
import { useFuelStations } from "@/hooks/useFuelStations";
import ServiceCard from "@/components/services/ServiceCard";
import LaundryCard from "@/components/laundry/LaundryCard";
import { DriveCard } from "@/components/drive/DriveCard";
import { ChargerCard } from "@/components/charger/ChargerCard";
import { FuelStationCard } from "@/components/fuel/FuelStationCard";
import { MapBottomSheet } from "@/components/map/MapBottomSheet";
import { MapPreviewCard } from "@/components/map/MapPreviewCard";
import MapStationsBanner from "@/components/banners/MapStationsBanner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Sparkles, X, MapPin, Wrench, Fuel, BatteryCharging, Navigation, LayoutGrid, Check, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema } from "@/components/seo/StructuredData";
import { StaticPageSeoBlock } from "@/components/seo/StaticPageSeoBlock";
import { MAP_TABS_CONTENT } from "@/utils/staticPagesSeoContent";
import { Link, useParams } from "react-router-dom";
import NotFound from "./NotFound";
import { createServiceSlug } from "@/utils/slugUtils";
import type { FuelBrand } from "@/types/fuelStation";
import { localizePath, translateCityName } from "@/i18n/translations";
import { useLanguage } from "@/i18n/useLanguage";
import { useServiceTranslationsMap } from "@/i18n/serviceTranslations";


// Valid tab types for URL routing
const validTabs = ['services', 'laundries', 'drives', 'chargers', 'stations'] as const;
type TabType = typeof validTabs[number];

// Popular categories (same as the homepage picker)
const POPULAR_CATS = [
  "ძრავის შეკეთება", "ზეთის შეცვლა", "დიაგნოსტიკა", "ვულკანიზაცია",
  "ელექტროობა", "სამღებრო სამუშაოები", "სავალი ნაწილის შეკეთება", "კონდინციონერი (ფრეონი)",
];

// City centres — selecting a city flies the map there. Covers every city in the
// data plus common ones; unknown cities fall back to fitting the city's pins.
const CITY_CENTERS: Record<string, [number, number]> = {
  "თბილისი": [41.7151, 44.8271],
  "რუსთავი": [41.5495, 44.9930],
  "ქუთაისი": [42.2679, 42.7180],
  "მცხეთა": [41.8458, 44.7178],
  "ბათუმი": [41.6459, 41.6386],
  "ჩოხატაური": [41.8281, 42.2311],
  "ზუგდიდი": [42.5088, 41.8709],
  "გორი": [41.9847, 44.1086],
  "ფოთი": [42.1461, 41.6710],
  "თელავი": [41.9192, 45.4731],
  "ზესტაფონი": [42.1099, 43.0510],
  "სამტრედია": [42.1592, 42.3350],
  "ოზურგეთი": [41.9247, 42.0060],
  "ხაშური": [41.9950, 43.5960],
  "ქობულეთი": [41.8203, 41.7797],
};

// SEO data per tab
const seoData: Record<TabType, { title: string; description: string; keywords: string }> = {
  services: {
    title: "ავტოსერვისების და ხელოსნების რუკა — იპოვე უახლოესი ხელოსანი | FixUp",
    description: "იპოვეთ უახლოესი ავტოხელოსანი და ავტოსერვისი რუკაზე თბილისში, ბათუმში, ქუთაისსა და მთელ საქართველოში. ფილტრი კატეგორიის, ქალაქისა და რეიტინგის მიხედვით.",
    keywords: "ავტოსერვისების რუკა, უახლოესი ხელოსანი, mechanic near me, ავტოხელოსანი რუკაზე, თბილისი, ბათუმი, ქუთაისი"
  },
  laundries: {
    title: "ავტოსამრეცხაოების რუკა — თვითრეცხვა და 24/7 სამრეცხაოები | FixUp",
    description: "იპოვეთ უახლოესი ავტოსამრეცხაო და თვითმომსახურების სამრეცხაო (თვითრეცხვა) რუკაზე თბილისსა და საქართველოში.",
    keywords: "ავტოსამრეცხაო, თვითრეცხვა, სამრეცხაო თბილისში, 24 საათიანი სამრეცხაო, სამრეცხაოების რუკა"
  },
  drives: {
    title: "დრაივები და სატესტო მოედნები რუკაზე | FixUp",
    description: "იპოვეთ დრაივები და მართვის მოწმობის სატესტო მოედნები რუკაზე საქართველოში.",
    keywords: "დრაივები რუკაზე, სატესტო მოედნები"
  },
  chargers: {
    title: "ელექტრო დამტენების რუკა საქართველოში — უფასო, სწრაფი და მერიის EV სადგურები | FixUp",
    description: "ელექტრო მანქანის დამტენების რუკა თბილისში, ბათუმში, ქუთაისსა და ტრასებზე. 100+ EV დამტენი სადგური: სწრაფი (DC Fast), უფასო და თბილისის მერიის დამტენები, ფასები და ლოკაციები.",
    keywords: "ელექტრო დამტენების რუკა, ელექტრო მანქანის დამტენი, უფასო ელექტრო დამტენების რუკა, სწრაფი დამტენების რუკა, თბილისის მერიის უფასო დამტენები, ელექტრომობილის დამტენი სადგურები, EV დამტენი"
  },
  stations: {
    title: "ბენზინგასამართი სადგურების რუკა — 559+ უახლოესი სადგური (SOCAR, Wissol, Rompetrol, Gulf) | FixUp",
    description: "იპოვეთ უახლოესი ბენზინგასამართი სადგური რუკაზე თბილისსა და მთელ საქართველოში. 559+ ლოკაცია: სოკარი (SOCAR), ვისოლი (Wissol), რომპეტროლი (Rompetrol), გალფი (Gulf), პორტალი (Portal) — ბენზინი, დიზელი, CNG, LPG.",
    keywords: "ბენზინგასამართი სადგურები, უახლოესი ბენზინგასამართი სადგური, სადგურების რუკა, სოკარის სადგურები, რომპეტროლის სადგურები, ვისოლის სადგურები, გალფის სადგურები, პორტალის სადგურები"
  }
};

const firstPage = 12;
const defaultCenter: [number, number] = [41.7151, 44.8271];

function selectedFirst<T extends { id: string | number }>(rows: T[], id?: string | number) {
  const index = rows.findIndex(item => item.id === id);
  return index > 0 ? [rows[index], ...rows.slice(0, index), ...rows.slice(index + 1)] : rows;
}

const MapView = () => {
  const { lang, t: ui, lPath, translateCategory, translateCity } = useLanguage();
  const { tab } = useParams<{ tab?: string }>();
  const viewMode = validTabs.find(value => value === tab) ?? "services";
  const mobile = useIsMobile();
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [chargerFilter, setChargerFilter] = useState<"all" | "fast" | "level2">("all");
  const [stationBrandFilter, setStationBrandFilter] = useState<FuelBrand | "all">("all");
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [catFilter, setCatFilter] = useState("");
  const [limit, setLimit] = useState(firstPage);
  const sidebar = useRef<HTMLDivElement>(null);
  const serviceTranslationsMap = useServiceTranslationsMap(viewMode === "services" ? lang : "ka");

  useEffect(() => { setSearchQuery(""); }, [viewMode]);

  useEffect(() => {
    setLimit(firstPage);
    setSelected(null);
    if (sidebar.current) sidebar.current.scrollTop = 0;
  }, [viewMode, selectedCategory, selectedCity, searchQuery, chargerFilter, stationBrandFilter]);

  const serviceQuery = useMapServices(viewMode === "services");
  const laundryQuery = useLaundries(viewMode === "laundries");
  const driveQuery = useDrives(viewMode === "drives");
  const chargerQuery = useChargers(viewMode === "chargers");
  const stationQuery = useFuelStations(viewMode === "stations");
  const layer = { services: serviceQuery, laundries: laundryQuery, drives: driveQuery,
    chargers: chargerQuery, stations: stationQuery }[viewMode];
  const layerLoading = layer.isLoading;
  const canClear = (viewMode === "services" && selectedCategory !== "all") || selectedCity;
  const {chargers, hasData: chargersReady} = chargerQuery;
  const {stations: fuelStations, hasData: stationsReady} = stationQuery;

  const { data: categories = [] } = useQuery({
    queryKey: ["map-categories"], queryFn: getPublicServiceCategories,
    enabled: viewMode === "services", staleTime: 60_000,
  });
  const { data: cities = [] } = useQuery({ ...publicServiceCitiesOptions, enabled: cityOpen });
  const selectedCategoryName = categories.find(c => c.id === selectedCategory)?.name;
  const popularExisting = POPULAR_CATS.filter(p => categories.some(c => c.name === p));
  const pickCategoryByName = (name: string) => {
    const c = categories.find(x => x.name === name);
    if (c) setSelectedCategory(c.id);
  };
  const term = searchQuery.trim().toLowerCase();
  const laundries = useMemo(() => (laundryQuery.data ?? []).filter(item =>
    !term || [item.name, item.address].some(value => value?.toLowerCase().includes(term))), [laundryQuery.data, term]);
  const drives = useMemo(() => (driveQuery.data ?? []).filter(item =>
    !term || [item.name, item.address].some(value => value?.toLowerCase().includes(term))), [driveQuery.data, term]);
  const filteredStations = useMemo(() => fuelStations.filter(station =>
    (stationBrandFilter === "all" || station.brand === stationBrandFilter) &&
    (!term || [station.name, station.brand, station.address?.street, station.address?.city]
      .some(value => value?.toLowerCase().includes(term)))), [fuelStations, stationBrandFilter, term]);

  const stationBrandCounts = useMemo(() => {
    const counts = {all: fuelStations.length, SOCAR: 0, WISSOL: 0, ROMPETROL: 0, GULF: 0, PORTAL: 0};
    for (const row of fuelStations) counts[row.brand]++;
    return counts;
  }, [fuelStations]);

  const filteredChargers = useMemo(() => chargers.filter(row => {
    const fast = row.type === "fast_charger" || row.status === "fast";
    return (chargerFilter === "all" || fast === (chargerFilter === "fast")) &&
      (!term || [row.name_ka, row.name_en, row.source].some(value => value.toLowerCase().includes(term)));
  }), [chargers, chargerFilter, term]);
  const fastChargersCount = chargers.filter(c => c.type === "fast_charger" || c.status === "fast").length;
  const filteredServices = useMemo(() => filterMapServices(serviceQuery.data ?? [], selectedCity, selectedCategory,
    term, lang, serviceTranslationsMap), [serviceQuery.data, selectedCity, selectedCategory, term, lang, serviceTranslationsMap]);
  const selectedService = viewMode === "services" ? filteredServices.find(row => "services-" + row.id === selected) : undefined;
  const selectedStation = viewMode === "stations" ? filteredStations.find(row => row.id === selected) : undefined;
  const selectedCharger = viewMode === "chargers" ? filteredChargers.find(row => row.id === selected) : undefined;
  const sortedFilteredServices = selectedFirst(filteredServices, selectedService?.id);
  const serviceTabCount = !serviceQuery.data ? "—" : filteredServices.length;
  const chargerTabCount = chargersReady ? filteredChargers.length
    : term || chargerFilter !== "all" ? "—" : mapLayerCounts.chargers;
  const stationTabCount = stationsReady ? filteredStations.length
    : term || stationBrandFilter !== "all" ? "—" : mapLayerCounts.stations;
  const resultCount = { services: filteredServices, chargers: filteredChargers, stations: filteredStations, laundries, drives }[viewMode].length;

  const pins = useMemo(() => {
    const select = (key: string) => () => {
      setSelected(key);
      if (sidebar.current) sidebar.current.scrollTop = 0;
    };
    if (viewMode === "services") return filteredServices.map(row =>
      servicePin(row, lang, serviceTranslationsMap, select("services-" + row.id)));
    if (viewMode === "chargers") return filteredChargers.map(row => chargerPin(row, lang, select(row.id)));
    if (viewMode === "stations") return filteredStations.map(row => stationPin(row, lang, select(row.id)));
    return (viewMode === "laundries" ? laundries : drives)
      .filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
      .map(row => placePin(row, viewMode));
  }, [filteredServices, filteredChargers, filteredStations, laundries, drives, lang, viewMode, serviceTranslationsMap]);

  const {map, mapRef, focus, failed, retry} = useLeafletMap(pins, selected, lang);
  const selectLocation = (item: { id: number | string; latitude: number | null; longitude: number | null }) => {
    if (item.latitude == null || item.longitude == null) return;
    const key = typeof item.id === "string" ? item.id : viewMode + "-" + item.id;
    setSelected(key);
    focus(key, item.latitude, item.longitude);
  };
  const detectMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => { if (mapRef.current) map?.setView([pos.coords.latitude, pos.coords.longitude], 13); },
      () => {}, { timeout: 8000 },
    );
  };
  const cityCenter = useMemo(() => {
    if (!selectedCity) return defaultCenter;
    const row = serviceQuery.data?.find(item => item.city === selectedCity);
    return CITY_CENTERS[selectedCity] ?? (row && [row.latitude, row.longitude] as [number, number]);
  }, [serviceQuery.data, selectedCity]);
  useEffect(() => {
    if (map && cityCenter) map.setView(cityCenter, selectedCity ? 12 : 11, { animate: false });
  }, [map, cityCenter, selectedCity]);
  const serviceLinks = useMemo(() => viewMode === "services" && filteredServices.map(row => (
    <a key={row.id} href={localizePath("/service/" + createServiceSlug(row.id, row.name), lang)}>
      {serviceLabel(row, lang, serviceTranslationsMap)} · {translateCityName(row.city, lang)}
    </a>
  )), [filteredServices, viewMode, lang, serviceTranslationsMap]);
  const tabSeo = MAP_TABS_CONTENT[viewMode];
  const mapBasePath = viewMode === "services" ? "/map" : `/map/${viewMode}`;
  const mapCanonical = `https://fixup.ge${lPath(mapBasePath)}`;
  const localizedMapSeo: Record<TabType, { title: string; description: string; keywords: string; h1: string; crumb: string }> =
    lang === "en"
      ? {
          services: {
            title: "Auto Repair Shops & Mechanics Map in Georgia — Find Nearby Workshops | FixUp",
            description: "Interactive map of verified car mechanics and auto repair shops in Tbilisi, Batumi, Kutaisi & across Georgia.",
            keywords: "auto repair map georgia, mechanic near me tbilisi, car workshops map batumi",
            h1: "Auto Repair Shops & Car Mechanics Map in Georgia",
            crumb: "Auto Services Map",
          },
          laundries: {
            title: "Car Wash & Self-Service Wash Map in Tbilisi & Georgia | FixUp",
            description: "Find nearby 24/7 self-service and full-service car washes on the map across Georgia.",
            keywords: "car wash map tbilisi, self service car wash georgia",
            h1: "Car Wash Locations Map in Georgia",
            crumb: "Car Washes",
          },
          drives: {
            title: "Driving Practice Grounds Map in Georgia | FixUp",
            description: "Find driving license practice grounds on the map in Georgia.",
            keywords: "driving practice map georgia",
            h1: "Driving Practice Grounds Map",
            crumb: "Driving Grounds",
          },
          chargers: {
            title: "EV Charging Stations Map in Georgia — DC Fast & Free Chargers | FixUp",
            description: "Interactive EV chargers map in Tbilisi, Batumi, Kutaisi & Georgian highways: 100+ DC Fast (CCS2, CHAdeMO, GB/T) and free municipal Type 2 stations.",
            keywords: "ev chargers map georgia, electric car charging tbilisi, fast chargers georgia, free ev chargers tbilisi",
            h1: "EV Charging Stations Map in Georgia (DC Fast & Free Municipal Chargers)",
            crumb: "EV Chargers Map",
          },
          stations: {
            title: "Gas Stations Map in Georgia — 559+ SOCAR, Wissol, Rompetrol, Gulf & Portal Locations | FixUp",
            description: "Find the nearest petrol, diesel, LPG, and CNG gas station on the map across Tbilisi, Batumi, Kutaisi & Georgian highways.",
            keywords: "gas stations map georgia, petrol station near me tbilisi, lpg stations georgia, cng stations georgia",
            h1: "Gas Stations Map Across Georgia (Petrol, Diesel, LPG & CNG)",
            crumb: "Gas Stations Map",
          },
        }
      : lang === "ru"
        ? {
            services: {
              title: "Карта автосервисов и СТО Грузии — найдите ближайшего мастера | FixUp",
              description: "Интерактивная карта проверенных автосервисов и автомехаников в Тбилиси, Батуми, Кутаиси и по всей Грузии.",
              keywords: "карта автосервисов тбилиси, сто рядом со мной грузия, автомеханики на карте батуми",
              h1: "Карта автосервисов и автомехаников в Грузии",
              crumb: "Карта автосервисов",
            },
            laundries: {
              title: "Карта автомоек и моек самообслуживания 24/7 в Тбилиси и Грузии | FixUp",
              description: "Найдите ближайшую автомойку или мойку самообслуживания на карте Грузии.",
              keywords: "автомойки на карте тбилиси, мойка самообслуживания грузия",
              h1: "Карта автомоек в Грузии",
              crumb: "Автомойки",
            },
            drives: {
              title: "Автодромы и площадки для вождения на карте Грузии | FixUp",
              description: "Площадки для практики вождения на карте Грузии.",
              keywords: "автодромы тбилиси карта",
              h1: "Автодромы на карте Грузии",
              crumb: "Автодромы",
            },
            chargers: {
              title: "Карта зарядок электромобилей в Грузии — быстрые DC и бесплатные станции | FixUp",
              description: "Интерактивная карта электрозарядок в Тбилиси, Батуми, Кутаиси и на трассах Грузии: 100+ быстрых DC (CCS2, CHAdeMO, GB/T) и бесплатных городских зарядок.",
              keywords: "карта зарядок электромобилей грузия, электрозаправки тбилиси, бесплатные зарядки мэрии тбилиси, ev зарядки батуми",
              h1: "Карта зарядок электромобилей в Грузии (быстрые DC и бесплатные станции)",
              crumb: "Карта электрозарядок",
            },
            stations: {
              title: "Карта АЗС Грузии — 559+ заправок SOCAR, Wissol, Rompetrol, Gulf и Portal | FixUp",
              description: "Найдите ближайшую автозаправку (бензин, дизель, газ пропан LPG и метан CNG) на интерактивной карте Тбилиси, Батуми и трасс Грузии.",
              keywords: "карта азс грузии, заправки тбилиси на карте, газовые заправки lpg грузия, cng заправки грузия",
              h1: "Карта АЗС и газовых заправок по всей Грузии",
              crumb: "Карта АЗС",
            },
          }
        : {
            services: { ...seoData.services, h1: `${tabSeo?.h1 || "ავტოსერვისების რუკა"}`, crumb: tabSeo?.topicName || "სერვისები" },
            laundries: { ...seoData.laundries, h1: `${tabSeo?.h1 || "ავტოსამრეცხაოების რუკა"}`, crumb: tabSeo?.topicName || "სამრეცხაოები" },
            drives: { ...seoData.drives, h1: `${tabSeo?.h1 || "დრაივების რუკა"}`, crumb: tabSeo?.topicName || "დრაივები" },
            chargers: { ...seoData.chargers, h1: `${tabSeo?.h1 || "ელექტრო დამტენების რუკა"}`, crumb: tabSeo?.topicName || "EV დამტენები" },
            stations: { ...seoData.stations, h1: `${tabSeo?.h1 || "ბენზინგასამართი სადგურების რუკა"}`, crumb: tabSeo?.topicName || "სადგურები" },
          };
  const activeSeo = localizedMapSeo[viewMode];
  const mapBreadcrumbs = [
    { name: ui.home, url: `https://fixup.ge${lPath("/")}` },
    { name: ui.map, url: `https://fixup.ge${lPath("/map")}` },
    ...(viewMode !== "services" ? [{ name: activeSeo.crumb, url: mapCanonical }] : []),
  ];

  return (
    <Layout>
      <SEOHead
        title={activeSeo.title}
        description={activeSeo.description}
        keywords={activeSeo.keywords}
        url={mapCanonical}
        canonical={mapCanonical}
        noindex={tab === "services"}
      />
      <BreadcrumbSchema items={mapBreadcrumbs} />

      <h1 className="sr-only">
        {lang === "ka" && tabSeo?.h1
          ? `${tabSeo.h1}${tabSeo.h1Subtitle ? ` — ${tabSeo.h1Subtitle}` : ""}`
          : activeSeo.h1}
      </h1>

      {/* ═════ Hero (Planflow "map" design) — title + segmented tabs + filters ═════ */}
      <section className="bg-white border-b border-border/70">
        <div className="w-full px-4 lg:px-6 py-2.5">
          {/* segmented kind tabs (left) + filters (right on desktop / own line on mobile) */}
          <div className="flex items-center gap-2 md:gap-3 flex-wrap">
            <div className="grid grid-cols-3 w-full md:w-auto md:inline-flex min-w-0 max-w-full items-center gap-1 p-1 bg-muted rounded-lg overflow-x-auto scrollbar-hide">
              {([
                { k: "services" as const, l: ui.services, Icon: Wrench, n: serviceTabCount, to: lPath("/map") },
                { k: "chargers" as const, l: lang === "en" ? "EV Chargers" : lang === "ru" ? "EV Зарядки" : "EV დამტენები", Icon: BatteryCharging, n: chargerTabCount, to: lPath("/map/chargers") },
                { k: "stations" as const, l: lang === "en" ? "Gas Stations" : lang === "ru" ? "АЗС" : "საწვავები", Icon: Fuel, n: stationTabCount, to: lPath("/map/stations") },
              ]).map((t) => {
                const active = viewMode === t.k;
                return (
                  <Link key={t.k} to={t.to} aria-current={active ? "page" : undefined}
                    className={`h-11 md:h-9 px-0.5 md:px-3.5 rounded-md text-[11px] md:text-[12.5px] font-semibold inline-flex justify-center items-center flex-col md:flex-row gap-0.5 md:gap-1.5 transition whitespace-nowrap ${active ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                    <span className="flex items-center gap-1"><t.Icon className="hidden sm:block h-3.5 w-3.5" />{t.l}</span>
                    <span className={`ml-0.5 inline-grid place-items-center h-4 min-w-[26px] px-1 rounded-full text-[10px] font-bold tabular-nums ${active ? "bg-primary text-primary-foreground" : "bg-white text-muted-foreground"}`}>{t.n}</span>
                  </Link>
                );
              })}
            </div>

            {/* filters — pushed to the right on desktop, full-width new line on mobile */}
            <div className="flex min-w-0 gap-1.5 w-full md:w-auto md:ml-auto">
              {viewMode === "services" && (
                <button data-map-category type="button" onClick={() => setCatOpen(true)}
                  className={`min-w-0 flex-1 md:flex-none md:max-w-[230px] h-10 px-2 md:px-3.5 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 border transition ${selectedCategoryName ? "bg-brand-50 border-brand-200 text-brand-800" : "bg-white border-border hover:border-foreground text-foreground"}`}>
                  <LayoutGrid className="h-4 w-4 shrink-0" /> <span className="truncate">{selectedCategoryName ? translateCategory(selectedCategoryName) : (lang === "en" ? "Category" : lang === "ru" ? "Категория" : "კატეგორია")}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-auto md:ml-0 shrink-0" />
                </button>
              )}
              <button data-map-city type="button" onClick={() => setCityOpen(true)}
                className={`min-w-0 flex-1 md:flex-none md:max-w-[230px] h-10 px-2 md:px-3.5 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 border transition ${selectedCity ? "bg-brand-50 border-brand-200 text-brand-800" : "bg-white border-border hover:border-foreground text-foreground"}`}>
                <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{selectedCity ? translateCity(selectedCity) : (lang === "en" ? "City" : lang === "ru" ? "Город" : "ქალაქი")}</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-auto md:ml-0 shrink-0" />
              </button>
              {viewMode === "chargers" && (
                <div className="shrink-0 inline-flex items-center gap-1 h-10 p-1 rounded-lg border border-border bg-white">
                  {([
                    { k: "all", l: lang === "en" ? "All" : lang === "ru" ? "Все" : "ყველა" },
                    { k: "fast", l: lang === "en" ? "Fast" : lang === "ru" ? "Быстрые" : "სწრაფი" },
                    { k: "level2", l: "AC" },
                  ] as const).map((t) => (
                    <button key={t.k} type="button" onClick={() => setChargerFilter(t.k)} className={`h-8 px-2.5 rounded-md text-[11.5px] font-semibold ${chargerFilter === t.k ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"}`}>{t.l}</button>
                  ))}
                </div>
              )}
              {canClear && (
                <button type="button" onClick={() => { setSelectedCategory("all"); setSelectedCity(null); }}
                  aria-label={lang === "en" ? "Clear" : lang === "ru" ? "Сбросить" : "გასუფთავება"}
                  className="inline-flex items-center justify-center shrink-0 h-10 w-9 md:w-auto text-xs text-muted-foreground hover:text-foreground font-semibold">
                  <X className="h-4 w-4 md:hidden" />
                  <span className="hidden md:inline">{lang === "en" ? "Clear" : lang === "ru" ? "Сбросить" : "გასუფთავება"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="flex h-[calc(100dvh-292px)] md:h-[calc(100dvh-164px)] min-h-[370px] flex-col md:flex-row">
        {/* Left Sidebar - Services/Laundries List (20% width on desktop, hidden on mobile) */}
        <div className="hidden md:flex md:w-[30%] lg:w-1/4 xl:w-1/5 bg-white border-r border-gray-200 overflow-hidden flex-col h-full">
          <div className="p-2 md:p-4 border-b border-gray-200 space-y-2 md:space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                type="text"
                placeholder={
                  lang === "en"
                    ? viewMode === "services"
                      ? "Search services..."
                      : viewMode === "laundries"
                        ? "Search car washes..."
                        : viewMode === "chargers"
                          ? "Search EV chargers..."
                          : viewMode === "stations"
                            ? "Search gas stations..."
                            : "Search grounds..."
                    : lang === "ru"
                      ? viewMode === "services"
                        ? "Поиск сервисов..."
                        : viewMode === "laundries"
                          ? "Поиск автомоек..."
                          : viewMode === "chargers"
                            ? "Поиск зарядок..."
                            : viewMode === "stations"
                              ? "Поиск АЗС..."
                              : "Поиск автодромов..."
                      : viewMode === "services"
                        ? "სერვისების ძიება..."
                        : viewMode === "laundries"
                          ? "სამრეცხაოების ძიება..."
                          : viewMode === "chargers"
                            ? "დამტენების ძიება..."
                            : viewMode === "stations"
                              ? "სადგურების ძიება..."
                              : "დრაივების ძიება..."
                }
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div ref={sidebar} className="flex-1 overflow-y-auto sidebar-scroll-container">
            {/* Results Header */}
            {!layerLoading && !layer.error && <div className="px-4 py-2 border-b border-border bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  {lang === "en" ? (
                    <>
                      <strong>
                        {resultCount}
                      </strong>{' '}
                      {viewMode === 'services' ? 'services found' : viewMode === 'laundries' ? 'car washes found' : viewMode === 'chargers' ? 'chargers found' : viewMode === 'stations' ? 'stations found' : 'grounds found'}
                    </>
                  ) : lang === "ru" ? (
                    <>
                      Найдено:{' '}
                      <strong>
                        {resultCount}
                      </strong>{' '}
                      {viewMode === 'services' ? 'сервисов' : viewMode === 'laundries' ? 'автомоек' : viewMode === 'chargers' ? 'зарядок' : viewMode === 'stations' ? 'АЗС' : 'площадок'}
                    </>
                  ) : (
                    <>
                      <strong>
                        {resultCount}
                      </strong>{' '}
                      {viewMode === 'services' ? 'სერვისი' : viewMode === 'laundries' ? 'სამრეცხაო' : viewMode === 'chargers' ? 'დამტენი' : viewMode === 'stations' ? 'სადგური' : 'დრაივი'} ნაპოვნია
                    </>
                  )}
                </p>
              </div>}

            {!mobile && !layer.error && <div key={viewMode} className="p-2 md:p-4">
              {layerLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">
                    {lang === "en"
                      ? "Loading locations..."
                      : lang === "ru"
                        ? "Загрузка объектов..."
                        : `${viewMode === 'services' ? 'სერვისები' : viewMode === 'laundries' ? 'სამრეცხაოები' : viewMode === 'chargers' ? 'დამტენები' : viewMode === 'stations' ? 'სადგურები' : 'დრაივები'} იტვირთება...`}
                  </p>
                </div>
              ) : viewMode === 'laundries' ? (
                // Laundries View
                laundries?.length === 0 ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">{lang === "en" ? "No car washes found" : lang === "ru" ? "Автомойки не найдены" : "სამრეცხაოები ვერ მოიძებნა"}</p>
                  </div>
                ) : (
                  <div className="space-y-2 md:space-y-4">
                    {laundries.slice(0, limit).map(laundry => (
                      <div key={laundry.id}>
                        <LaundryCard laundry={laundry} onViewDetails={() => {
                          setSelected(null);
                          if (map && laundry.latitude && laundry.longitude) {
                            map.setView([laundry.latitude, laundry.longitude], 15);
                          }
                        }} />
                      </div>
                    ))}
                  </div>
                )
              ) : viewMode === 'drives' ? (
                // Drives View
                drives?.length === 0 ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">{lang === "en" ? "No practice grounds found" : lang === "ru" ? "Автодромы не найдены" : "დრაივები ვერ მოიძებნა"}</p>
                  </div>
                ) : (
                  <div className="space-y-2 md:space-y-4">
                    {drives.slice(0, limit).map(drive => (
                      <div key={drive.id}>
                        <DriveCard drive={drive} onClick={() => {
                          setSelected(null);
                          if (map && drive.latitude && drive.longitude) {
                            map.setView([drive.latitude, drive.longitude], 15);
                          }
                        }} />
                      </div>
                    ))}
                  </div>
                )
              ) : viewMode === 'chargers' ? (
                // Chargers View
                filteredChargers.length === 0 ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">{lang === "en" ? "No EV chargers found" : lang === "ru" ? "Зарядки не найдены" : "დამტენები ვერ მოიძებნა"}</p>
                  </div>
                ) : (
                  <div className="space-y-2 md:space-y-4">
                    {selectedFirst(filteredChargers, selectedCharger?.id).slice(0, limit).map(charger => (
                      <div key={charger.id}>
                        <ChargerCard 
                          charger={charger} 
                          isSelected={selectedCharger?.id === charger.id}
                          onClick={() => selectLocation(charger)}
                        />
                      </div>
                    ))}
                  </div>
                )
              ) : viewMode === 'stations' ? (
                // Fuel Stations View
                filteredStations.length === 0 ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">{lang === "en" ? "No gas stations found" : lang === "ru" ? "АЗС не найдены" : "სადგურები ვერ მოიძებნა"}</p>
                  </div>
                ) : (
                  <div className="space-y-2 md:space-y-4">
                    {selectedFirst(filteredStations, selectedStation?.id).slice(0, limit).map(station => (
                      <div key={station.id}>
                        <FuelStationCard 
                          station={station} 
                          isSelected={selectedStation?.id === station.id}
                          onClick={() => selectLocation(station)}
                        />
                      </div>
                    ))}
                  </div>
                )
              ) : viewMode === 'services' ? (
                // Services View
                sortedFilteredServices.length === 0 ? (
                  <div className="text-center py-8">
                    <Search className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">{lang === "en" ? "No services found" : lang === "ru" ? "Сервисы не найдены" : "სერვისები ვერ მოიძებნა"}</p>
                  </div>
                ) : (
                  <div className="space-y-2 md:space-y-4">
                    {sortedFilteredServices.slice(0, limit).map(service => (
                      <div key={service.id} className={selectedService?.id === service.id ? "ring-2 ring-primary rounded-lg" : ""}>
                        <ServiceCard service={service} onMapFocus={() => selectLocation(service)} />
                      </div>
                    ))}
                  </div>
                )
              ) : null}
              {!layerLoading && resultCount > limit && (
                <Button data-more-pins variant="outline" className="mt-4 w-full" onClick={() => setLimit(n => n + firstPage)}>
                  {lang === "en" ? "Load more" : lang === "ru" ? "Показать ещё" : "მეტის ნახვა"}
                </Button>
              )}
            </div>}
          </div>
        </div>

        {/* Right Side - Map (80% width on desktop, full height on mobile) */}
        <div className="w-full min-w-0 md:flex-1 h-full flex flex-col">

          {/* Category & city filters now live in the hero filter strip above. */}

          {/* Top Filters Bar - Brand Filter (only for stations) */}
          {viewMode === 'stations' && (
            <div className="bg-background border-b flex-shrink-0 relative z-[50]">
              <div className="p-2 md:p-3 overflow-x-auto scrollbar-hide">
                <div className="flex gap-2 items-center" style={{ minWidth: "fit-content" }}>
                  {/* All Stations */}
                  <Button
                    variant={stationBrandFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('all')}
                    className="h-8 px-3 text-xs md:text-sm whitespace-nowrap"
                  >
                    <Fuel className="w-3.5 h-3.5 mr-1.5" />
                    {lang === "en" ? "All" : lang === "ru" ? "Все" : "ყველა"}
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationBrandCounts.all}
                    </Badge>
                  </Button>

                  {/* SOCAR */}
                  <Button
                    variant={stationBrandFilter === 'SOCAR' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('SOCAR')}
                    className={`h-8 px-3 text-xs md:text-sm whitespace-nowrap ${stationBrandFilter === 'SOCAR' ? 'bg-green-600 hover:bg-green-700' : ''}`}
                  >
                    <img src="/fuel-company-logos/socar-logo.svg" alt="SOCAR" className="w-4 h-4 mr-1.5" />
                    SOCAR
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationsReady ? stationBrandCounts.SOCAR : "…"}
                    </Badge>
                  </Button>

                  {/* WISSOL */}
                  <Button
                    variant={stationBrandFilter === 'WISSOL' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('WISSOL')}
                    className={`h-8 px-3 text-xs md:text-sm whitespace-nowrap ${stationBrandFilter === 'WISSOL' ? 'bg-red-600 hover:bg-red-700' : ''}`}
                  >
                    <img src="/fuel-company-logos/wissol-logo.png" alt="WISSOL" className="w-4 h-4 mr-1.5" />
                    WISSOL
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationsReady ? stationBrandCounts.WISSOL : "…"}
                    </Badge>
                  </Button>

                  {/* ROMPETROL */}
                  <Button
                    variant={stationBrandFilter === 'ROMPETROL' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('ROMPETROL')}
                    className={`h-8 px-3 text-xs md:text-sm whitespace-nowrap ${stationBrandFilter === 'ROMPETROL' ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
                  >
                    <img src="/fuel-company-logos/rompetrol-logo.png" alt="ROMPETROL" className="w-4 h-4 mr-1.5" />
                    ROMPETROL
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationsReady ? stationBrandCounts.ROMPETROL : "…"}
                    </Badge>
                  </Button>

                  {/* GULF */}
                  <Button
                    variant={stationBrandFilter === 'GULF' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('GULF')}
                    className={`h-8 px-3 text-xs md:text-sm whitespace-nowrap ${stationBrandFilter === 'GULF' ? 'bg-orange-600 hover:bg-orange-700' : ''}`}
                  >
                    <img src="/fuel-company-logos/gulf-logo.png" alt="GULF" className="w-4 h-4 mr-1.5" />
                    GULF
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationsReady ? stationBrandCounts.GULF : "…"}
                    </Badge>
                  </Button>

                  {/* PORTAL */}
                  <Button
                    variant={stationBrandFilter === 'PORTAL' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStationBrandFilter('PORTAL')}
                    className={`h-8 px-3 text-xs md:text-sm whitespace-nowrap ${stationBrandFilter === 'PORTAL' ? 'bg-purple-600 hover:bg-purple-700' : ''}`}
                  >
                    <img src="/fuel-company-logos/portal-logo.svg" alt="PORTAL" className="w-4 h-4 mr-1.5" />
                    PORTAL
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5 py-0">
                      {stationsReady ? stationBrandCounts.PORTAL : "…"}
                    </Badge>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Map Container */}
          <div className="min-h-0 flex-1 relative z-0">
            <div ref={mapRef} className="fixup-map h-full w-full z-0 bg-muted" data-map-ready={!layerLoading && !layer.error} data-map-count={resultCount} />
            {(failed || layer.error) ? (
              <div role="alert" data-map-error className="absolute inset-x-3 top-5 z-[510] mx-auto max-w-sm rounded-xl bg-background p-4 text-center text-sm shadow-md">
                <p>{lang === "en" ? "Could not load the map." : lang === "ru" ? "Не удалось загрузить карту." : "რუკის ჩატვირთვა ვერ მოხერხდა."}</p>
                <Button className="mt-2" onClick={() => failed ? retry() : void layer.refetch()}>
                  {lang === "en" ? "Try again" : lang === "ru" ? "Повторить" : "ხელახლა ცდა"}
                </Button>
              </div>
            ) : (layerLoading || !map || !resultCount) && (
              <div role="status" className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] rounded-xl bg-white px-4 py-2 text-center text-sm shadow">
                {layerLoading || !map ? ui.loading : lang === "en" ? "No results" : lang === "ru" ? "Ничего не найдено" : "შედეგი ვერ მოიძებნა"}
              </div>
            )}

            {/* My-location FAB (Google-Maps style, icon only, bottom-right) */}
            <button
              type="button"
              onClick={detectMyLocation}
              title={lang === "en" ? "Near me" : lang === "ru" ? "Рядом со мной" : "ჩემთან ახლოს"}
              aria-label={lang === "en" ? "Near me" : lang === "ru" ? "Рядом со мной" : "ჩემთან ახლოს"}
              className="absolute right-4 bottom-10 md:right-6 md:bottom-28 z-[500] h-11 w-11 rounded-full bg-white shadow-lg border border-border grid place-items-center text-foreground hover:text-primary hover:border-primary transition">
              <Navigation className="h-5 w-5" />
            </button>

            {/* Legend (design) */}
            <div className="hidden md:block absolute bottom-4 left-4 z-[500] bg-white/95 backdrop-blur rounded-xl border border-border shadow-lg px-3.5 py-3">
              <div className="text-[9.5px] uppercase tracking-[0.16em] font-bold text-muted-foreground mb-2">
                {lang === "en" ? "Layers" : lang === "ru" ? "Категории" : "კატეგორიები"}
              </div>
              <div className="space-y-1.5">
                {[
                  { l: lang === "en" ? "Auto Services" : lang === "ru" ? "Автосервисы" : "სერვისები", n: serviceTabCount, c: "bg-primary" },
                  { l: lang === "en" ? "EV Chargers" : lang === "ru" ? "EV Зарядки" : "EV დამტენები", n: chargerTabCount, c: "bg-[#8B5CF6]" },
                  { l: lang === "en" ? "Gas Stations" : lang === "ru" ? "АЗС" : "საწვავები", n: stationTabCount, c: "bg-secondary" },
                ].map((r) => (
                  <div key={r.l} className="flex items-center gap-2.5 text-[12px]">
                    <span className={`h-2.5 w-2.5 rounded-full ${r.c}`} />
                    <span className="text-foreground font-medium flex-1">{r.l}</span>
                    <span className="font-mono tabular-nums font-semibold text-muted-foreground">{r.n}</span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Map Info Overlay - adjusted for mobile bottom sheet */}
            <div className="hidden md:block absolute bottom-6 right-4 bg-background p-2 rounded-lg shadow-lg">
              <div className="text-xs text-muted-foreground">
                <strong>
                  {layerLoading || layer.error ? "…" : resultCount}
                </strong>{' '}
                {lang === "en"
                  ? viewMode === 'services' ? 'services' : viewMode === 'laundries' ? 'car washes' : viewMode === 'chargers' ? 'chargers' : viewMode === 'stations' ? 'stations' : 'grounds'
                  : lang === "ru"
                    ? viewMode === 'services' ? 'сервисов' : viewMode === 'laundries' ? 'автомоек' : viewMode === 'chargers' ? 'зарядок' : viewMode === 'stations' ? 'АЗС' : 'площадок'
                    : viewMode === 'services' ? 'სერვისი' : viewMode === 'laundries' ? 'სამრეცხაო' : viewMode === 'chargers' ? 'დამტენი' : viewMode === 'stations' ? 'სადგური' : 'დრაივი'}
              </div>
            </div>

            {/* Stations Ad Banner - Desktop only */}
            {viewMode === 'stations' && <MapStationsBanner />}

            {/* Mobile Preview Card for Chargers and Stations */}
            <div className="md:hidden">
              <MapPreviewCard
                charger={selectedCharger}
                station={selectedStation}
                onClose={() => { setSelected(null); map?.closePopup(); }}
              />
            </div>
          </div>

          {mobile && !layerLoading && !layer.error && <MapBottomSheet
              key={viewMode}
              viewMode={viewMode}
              services={sortedFilteredServices}
              laundries={laundries}
              drives={drives}
              chargers={filteredChargers}
              stations={filteredStations}
              selectedId={selectedCharger?.id || selectedStation?.id}
              onItemClick={selectLocation}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              chargerFilter={chargerFilter}
              onChargerFilterChange={setChargerFilter}
              fastChargersCount={fastChargersCount}
              stationBrandFilter={stationBrandFilter}
              onStationBrandFilterChange={setStationBrandFilter}
              stationBrandCounts={stationBrandCounts}
            />}
        </div>
      </div>

      {viewMode === "services" && filteredServices.length > 0 && (
        <details className="mx-auto max-w-6xl px-4 py-3 text-sm break-words">
          <summary className="cursor-pointer font-medium">{ui.services} ({filteredServices.length})</summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-map-links>
            {serviceLinks}
          </div>
        </details>
      )}

      {/* High-authority internal link bar from popular map pages to 24/7 emergency & fuel hubs */}
      <section className="border-t bg-card py-4">
        <div className="mx-auto max-w-6xl px-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-foreground mr-1">
            {lang === "en" ? "24/7 Roadside & Popular Hubs:" : lang === "ru" ? "Автопомощь 24/7 и популярное:" : "24/7 სწრაფი დახმარება და ჰაბები:"}
          </span>
          {[
            [lPath("/evakuatori"), lang === "en" ? "24/7 Tow Truck Georgia" : lang === "ru" ? "Эвакуатор 24/7 Грузия" : "ევაკუატორი 24/7"],
            [lPath("/evakuatori/tbilisi"), lang === "en" ? "Tow Truck Tbilisi" : lang === "ru" ? "Эвакуатор Тбилиси" : "ევაკუატორი თბილისში"],
            [lPath("/evakuatori/batumi"), lang === "en" ? "Tow Truck Batumi" : lang === "ru" ? "Эвакуатор Батуми" : "ევაკუატორი ბათუმში"],
            [lPath("/servisi/modzravi-vulkanizacia"), lang === "en" ? "Mobile Tire Repair 24/7" : lang === "ru" ? "Выездной шиномонтаж 24/7" : "ვულკანიზაცია გამოძახებით 24/7"],
            [lPath("/servisi/vulkanizacia-24-saati"), lang === "en" ? "24-Hour Tire Shop" : lang === "ru" ? "Шиномонтаж 24 часа" : "24 საათიანი ვულკანიზაცია"],
            [lPath("/servisi/elektromobilis-servisi-diagnostika"), lang === "en" ? "EV & Tesla Service" : lang === "ru" ? "Ремонт электромобилей и Tesla" : "ელექტრომობილების სერვისი"],
            [lPath("/fuel-importers"), lang === "en" ? "Live Fuel Prices" : lang === "ru" ? "Цены на топливо сегодня" : "საწვავის ფასები დღეს"],
            [lPath("/fuel-prices/lpg"), lang === "en" ? "LPG Gas Price" : lang === "ru" ? "Цена на газ LPG" : "თხევადი გაზის ფასი"],
          ].map(([href, label]) => (
            <Link key={href} to={href} className="rounded-full border bg-background px-3 py-1.5 font-medium text-foreground hover:border-primary hover:text-primary transition">
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* Per-tab SEO content block — scrolls into view below the full
          viewport map. Distinct copy per /map/{tab} URL so Google doesn't
          dedupe the 5 sub-routes as the same page. */}
      {lang === "ka" && tabSeo && (
        <StaticPageSeoBlock
          introHeading={tabSeo.introHeading}
          introHtml={tabSeo.introHtml}
          highlights={tabSeo.highlights}
          highlightsHeading={tabSeo.highlightsHeading}
          tips={tabSeo.tips}
          tipsHeading={tabSeo.tipsHeading}
          faqItems={tabSeo.faqItems}
          faqHeading={tabSeo.faqHeading}
          topicName={tabSeo.topicName}
        />
      )}
      {lang !== "ka" && (
        <section className="border-t bg-muted/20 py-10">
          <div className="mx-auto max-w-5xl px-4 space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {activeSeo.h1}
            </h2>
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
              {activeSeo.description}{" "}
              {lang === "en"
                ? "Click any pin on the interactive map to view address details, connector or fuel types, pricing, and direct Google Maps turn-by-turn navigation. Need 24/7 roadside help or a tow truck anywhere in Georgia? Call FixUp's hotline at +995 574 04 79 94."
                : "Нажмите на любую метку на интерактивной карте, чтобы посмотреть адрес, доступные разъёмы или виды топлива и построить маршрут в Google Maps. Нужна срочная автопомощь или эвакуатор 24/7 в любой точке Грузии? Звоните на горячую линию FixUp: +995 574 04 79 94."}
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs font-semibold">
              <Link to={lPath("/services")} className="rounded-lg border bg-background px-3 py-2 hover:border-primary">
                {lang === "en" ? "Browse All 550+ Auto Services" : "Все 550+ автосервисов Грузии"}
              </Link>
              <Link to={lPath("/fuel-importers")} className="rounded-lg border bg-background px-3 py-2 hover:border-primary">
                {lang === "en" ? "Live Fuel Prices Today" : "Цены на бензин и дизель сегодня"}
              </Link>
              <Link to={lPath("/evakuatori")} className="rounded-lg border bg-background px-3 py-2 hover:border-primary">
                {lang === "en" ? "24/7 Tow Truck Hotline" : "Эвакуатор 24/7 по Грузии"}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Category picker (homepage-style) */}
      {catOpen && createPortal(
        <div className="fixed inset-0 z-[100000] flex items-end md:items-center justify-center p-0 md:p-4" onClick={() => { setCatOpen(false); setCatFilter(""); }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div onClick={(e) => e.stopPropagation()} className="relative w-full md:w-[70vw] md:max-w-[1100px] max-h-[80vh] md:max-h-[680px] rounded-t-2xl md:rounded-2xl bg-white shadow-float border border-ink-200 flex flex-col">
            <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0"><span className="h-1.5 w-10 rounded-full bg-ink-200" /></div>
            <div className="px-5 pt-3 pb-3 border-b border-ink-100 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-ink-400">
                  {lang === "en" ? "Choose" : lang === "ru" ? "Выберите" : "აირჩიე"}
                </div>
                <h3 className="text-[18px] font-bold text-ink-900">
                  {lang === "en" ? "Category" : lang === "ru" ? "Категория" : "კატეგორია"}
                </h3>
              </div>
              <button type="button" onClick={() => { setCatOpen(false); setCatFilter(""); }} className="h-9 w-9 rounded-full grid place-items-center hover:bg-ink-100 text-ink-500"><X className="h-4.5 w-4.5" /></button>
            </div>
            <div className="px-5 pt-3 shrink-0">
              <div className="relative"><Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input autoFocus value={catFilter} onChange={(e) => setCatFilter(e.target.value)} placeholder={lang === "en" ? "Filter..." : lang === "ru" ? "Фильтр..." : "ფილტრი..."} className="w-full h-11 pl-10 pr-9 rounded-xl bg-ink-50 border border-ink-200 text-[13.5px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/20" /></div>
              <button type="button" onClick={() => { setSelectedCategory("all"); setCatOpen(false); setCatFilter(""); }} className={`mt-2 w-full flex items-center gap-3 px-3 h-12 rounded-xl border text-left transition ${selectedCategory === "all" ? "bg-brand-50 border-brand-200" : "bg-white border-ink-200 hover:border-ink-300"}`}>
                <span className={`h-5 w-5 rounded-md grid place-items-center ${selectedCategory === "all" ? "bg-brand-500 text-white" : "border border-ink-300"}`}>{selectedCategory === "all" && <Check className="h-3 w-3" />}</span>
                <LayoutGrid className="h-4 w-4 text-ink-500" /><span className="text-[13.5px] font-semibold text-ink-900 flex-1">{lang === "en" ? "All Categories" : lang === "ru" ? "Все категории" : "ყველა კატეგორია"}</span><span className="text-[11px] text-ink-400 font-mono">{categories.length}</span>
              </button>
            </div>
            <div className="px-5 py-3 overflow-y-auto">
              {!catFilter.trim() && popularExisting.length > 0 && (
                <div className="mb-4">
                  <div className="flex items-center gap-1.5 mb-2 text-[11px] uppercase tracking-[0.14em] font-bold text-ink-400"><Sparkles className="h-3.5 w-3.5 text-accent-500" />{lang === "en" ? "Popular" : lang === "ru" ? "Популярные" : "პოპულარული"}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {popularExisting.map((p) => (
                      <button key={p} type="button" onClick={() => { pickCategoryByName(p); setCatOpen(false); setCatFilter(""); }}
                        className="h-8 px-3 rounded-pill border border-ink-200 bg-white text-[11.5px] font-semibold text-ink-700 hover:border-brand-400 hover:text-brand-700 transition">{translateCategory(p)}</button>
                    ))}
                  </div>
                </div>
              )}
              {!catFilter.trim() && (
                <div className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-400 mb-2">{lang === "en" ? "All Categories" : lang === "ru" ? "Все категории" : "ყველა კატეგორია"} <span className="text-ink-300 font-mono">{categories.length}</span></div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {categories.filter((c) => {
                  const q = catFilter.trim().toLowerCase();
                  if (!q) return true;
                  return c.name.toLowerCase().includes(q) || translateCategory(c.name).toLowerCase().includes(q);
                }).map((c) => {
                  const active = selectedCategory === c.id;
                  return (
                    <button key={c.id} type="button" onClick={() => { setSelectedCategory(c.id); setCatOpen(false); setCatFilter(""); }} className={`w-full flex items-center gap-3 px-3.5 h-11 rounded-xl border text-left transition ${active ? "bg-brand-50 border-brand-200 text-brand-700" : "bg-white border-ink-200 hover:bg-ink-50"}`}>
                      <span className="text-[13px] font-medium truncate">{translateCategory(c.name)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>, document.body)}

      {/* City picker (homepage-style) */}
      {cityOpen && createPortal(
        <div className="fixed inset-0 z-[100000] flex items-end md:items-center justify-center p-0 md:p-4" onClick={() => setCityOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div onClick={(e) => e.stopPropagation()} className="relative w-full md:w-[70vw] md:max-w-[720px] rounded-t-2xl md:rounded-2xl bg-white shadow-float border border-ink-200">
            <div className="md:hidden flex justify-center pt-2.5 pb-1"><span className="h-1.5 w-10 rounded-full bg-ink-200" /></div>
            <div className="px-5 pt-3 pb-3 border-b border-ink-100 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.16em] font-bold text-ink-400">
                  {lang === "en" ? "Choose" : lang === "ru" ? "Выберите" : "აირჩიე"}
                </div>
                <h3 className="text-[18px] font-bold text-ink-900">
                  {lang === "en" ? "City" : lang === "ru" ? "Город" : "ქალაქი"}
                </h3>
              </div>
              <button type="button" onClick={() => setCityOpen(false)} className="h-9 w-9 rounded-full grid place-items-center hover:bg-ink-100 text-ink-500"><X className="h-4.5 w-4.5" /></button>
            </div>
            <div className="p-5">
              <button type="button" onClick={() => { setSelectedCity(null); setCityOpen(false); }} className={`w-full flex items-center gap-3 px-3 h-12 rounded-xl border text-left mb-2 ${!selectedCity ? "bg-brand-50 border-brand-200" : "bg-white border-ink-200 hover:border-ink-300"}`}>
                <MapPin className="h-4 w-4 text-ink-500" /><span className="text-[13.5px] font-semibold text-ink-900">{lang === "en" ? "All Cities" : lang === "ru" ? "Все города" : "ყველა ქალაქი"}</span>
              </button>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 max-h-[50vh] overflow-y-auto">
                {cities.map((c: string) => {
                  const active = selectedCity === c;
                  return (
                    <button key={c} type="button" onClick={() => { setSelectedCity(c); setCityOpen(false); }} className={`w-full flex items-center gap-2.5 px-3 h-11 rounded-xl border text-left transition ${active ? "bg-brand-50 border-brand-200 text-brand-700" : "bg-white border-ink-200 hover:bg-ink-50"}`}>
                      <span className="text-[13px] font-medium truncate">{translateCity(c)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>, document.body)}
    </Layout>
  );
};

// An unknown tab used to redirect to /map, which made every /map/<anything> URL
// resolve to an indexable page. The check lives in a wrapper so MapView's hooks
// never run conditionally.
const Map = () => {
  const { tab } = useParams<{ tab?: string }>();
  return tab && !validTabs.some(value => value === tab) ? <NotFound /> : <MapView />;
};

export default Map;