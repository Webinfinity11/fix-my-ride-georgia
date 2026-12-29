import { getOptimizedImageUrl } from "@/utils/imageCompression";
import { useQuery } from "@tanstack/react-query";
import { publicServiceCitiesOptions } from "@/lib/serviceMetadata";
import mapLayerCounts from "virtual:map-layer-counts";
import { useState, useEffect, useRef } from "react";
import { useServices } from "@/hooks/useServices";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, X, Star, Car, CreditCard, MapPin, Wrench, Fuel, Zap, Settings, Paintbrush, Shield, Droplet, BatteryCharging, Phone, Plus, Navigation, LayoutGrid, Sparkles, Check, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/seo/SEOHead";
import { BreadcrumbSchema } from "@/components/seo/StructuredData";
import { StaticPageSeoBlock } from "@/components/seo/StaticPageSeoBlock";
import { MAP_TABS_CONTENT } from "@/utils/staticPagesSeoContent";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createServiceSlug } from "@/utils/slugUtils";
import { escapeHtml as esc, safeUrl } from "@/lib/sanitize";
import { getChargerColor, getChargerTypeLabel, getChargerDisplayName, ChargerLocation } from "@/types/charger";
import { FuelStation, FuelBrand, getFuelStationColor, getFuelStationLogo, getFuelTypeLabel, formatStationName } from "@/types/fuelStation";
import { useLanguage } from "@/i18n/useLanguage";
import { useServiceTranslationsMap } from "@/i18n/serviceTranslations";
import "leaflet/dist/leaflet.css";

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

// Add custom styles for markers
const customMarkerStyles = `
  .custom-div-icon {
    background: none !important;
    border: none !important;
    box-shadow: none !important;
  }
  
  .leaflet-div-icon .leaflet-div-icon {
    background: none;
    border: none;
  }

  .custom-div-icon img {
    max-width: 12px !important;
    max-height: 12px !important;
    width: 12px !important;
    height: 12px !important;
  }

  /* Ensure Leaflet doesn't override z-index */
  .leaflet-container,
  .leaflet-pane,
  .leaflet-tile-pane,
  .leaflet-shadow-pane,
  .leaflet-marker-pane,
  .leaflet-popup-pane {
    z-index: 1 !important;
  }
`;

// Function to get icon based on service category
const getServiceIcon = (categoryName: string | null) => {
  if (!categoryName) return Wrench;
  const category = categoryName.toLowerCase();
  if (category.includes('ზღვარი') || category.includes('მოვლა')) return Settings;
  if (category.includes('ცვლილება') || category.includes('შეკეთება')) return Wrench;
  if (category.includes('საწვავი') || category.includes('ბენზი')) return Fuel;
  if (category.includes('ელექტრო') || category.includes('ბატარეა')) return Zap;
  if (category.includes('ღებავა') || category.includes('ფერი')) return Paintbrush;
  if (category.includes('დაცვა') || category.includes('უსაფრთხოება')) return Shield;
  if (category.includes('სერვისი') || category.includes('მობილური')) return Car;
  return Wrench; // Default icon
};

// Function to get color based on automotive service category
const getServiceColor = (categoryName: string | null) => {
  if (!categoryName) return '#0F4C81';
  const category = categoryName.toLowerCase();

  // Engine/Oil service - Green (eco-friendly)
  if (category.includes('ზეთი') || category.includes('ძრავა') || category.includes('ზღვარი')) return '#10B981';

  // Tire service - Dark blue (rubber/road)
  if (category.includes('ღუშა') || category.includes('ბორბალი') || category.includes('ტაშა')) return '#1E40AF';

  // Brake service - Red (safety/warning)
  if (category.includes('მუხრუჭი') || category.includes('ბრეკი')) return '#DC2626';

  // General repair - Blue (trust/professional)
  if (category.includes('შეკეთება') || category.includes('რემონტი') || category.includes('სერვისი')) return '#2563EB';

  // Gas/Fuel - Orange (energy/fuel)
  if (category.includes('ბენზი') || category.includes('საწვავი') || category.includes('გაზი')) return '#EA580C';

  // Electrical/Battery - Purple (electrical)
  if (category.includes('ბატარეა') || category.includes('ელექტრო') || category.includes('გენერატორი')) return '#7C3AED';

  // Body work/Painting - Pink (creativity/aesthetics)
  if (category.includes('ღებავა') || category.includes('კაროსერია') || category.includes('ფერი')) return '#DB2777';

  // Air conditioning - Cyan (cool/air)
  if (category.includes('კონდიციონერი') || category.includes('კლიმატი')) return '#0891B2';

  // Mobile service - Teal (mobility/movement)
  if (category.includes('მობილური') || category.includes('ადგილზე')) return '#0D9488';
  return '#0F4C81'; // Default automotive blue
};

// Function to create uniform marker HTML like popup
const createCustomMarkerHTML = (service: any, isSelected: boolean = false) => {
  const size = isSelected ? 32 : 28;
  const iconSize = isSelected ? 14 : 12;
  const borderWidth = isSelected ? 4 : 3;
  const backgroundColor = isSelected ? '#DC2626' : '#0F4C81'; // Red when selected, blue otherwise

  return `
    <div style="
      width: ${size}px;
      height: ${size}px;
      background-color: ${backgroundColor};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: ${borderWidth}px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      cursor: pointer;
      transition: all 0.2s ease;
    ">
      <img src="/icons/service-pin.png" 
           alt="ავტოსერვისის ლოკაცია"
           width="${iconSize}" 
           height="${iconSize}" 
           style="filter: brightness(0) invert(1);" />
    </div>
  `;
};

// Function to get SVG path for automotive service icons
const getIconSVG = (categoryName: string | null) => {
  if (!categoryName) return '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91-6.91a6 6 0 0 1 7.94-7.94l3.77 3.77z"/>';
  const category = categoryName.toLowerCase();

  // Oil change / Engine service (ზეთის შეცვლა / ძრავის სერვისი)
  if (category.includes('ზეთი') || category.includes('ძრავა') || category.includes('ზღვარი')) {
    return '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M12 6V2m0 4v4m-4-2h8"/>';
  }

  // Tire service (ბორბლები / ღუშები)
  if (category.includes('ღუშა') || category.includes('ბორბალი') || category.includes('ტაშა')) {
    return '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4m-10-10h4m12 0h4m-16.24-7.76l2.83 2.83m11.31 0l2.83-2.83m0 11.31l-2.83-2.83m-11.31 0l-2.83 2.83"/>';
  }

  // Brake service (მუხრუჭები)
  if (category.includes('მუხრუჭი') || category.includes('ბრეკი')) {
    return '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v2m0 14v2m-9-9h2m14 0h2M7.5 7.5l1.4 1.4m7.1 0l1.4-1.4m0 9.9l-1.4-1.4m-7.1 0l-1.4 1.4"/><rect x="10" y="10" width="4" height="4" rx="1"/>';
  }

  // Car repair / Mechanic service (შეკეთება)
  if (category.includes('შეკეთება') || category.includes('რემონტი') || category.includes('სერვისი')) {
    return '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91-6.91a6 6 0 0 1 7.94-7.94l3.77 3.77z"/><path d="M6 6L2 2m0 4l4-4m4 8l8-8m-8 8v6a2 2 0 0 0 2 2h4"/>';
  }

  // Gas station (ბენზინი / საწვავი)
  if (category.includes('ბენზი') || category.includes('საწვავი') || category.includes('გაზი')) {
    return '<rect x="2" y="6" width="6" height="14" rx="1"/><path d="M8 11h2v2H8z"/><path d="M10 6L12 4l2 2v14a2 2 0 0 0 2 2h2"/><path d="M18 8h2a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><circle cx="15" cy="4" r="1"/>';
  }

  // Battery / Electrical (ბატარეა / ელექტრო)
  if (category.includes('ბატარეა') || category.includes('ელექტრო') || category.includes('გენერატორი')) {
    return '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h12M9 9v6m6-6v6"/><rect x="22" y="10" width="2" height="4"/><path d="M6 9V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>';
  }

  // Body work / Painting (ღებავა / კაროსერია)
  if (category.includes('ღებავა') || category.includes('კაროსერია') || category.includes('ფერი')) {
    return '<path d="M12 2L8 8h8l-4-6z"/><path d="M8 8v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8"/><circle cx="12" cy="14" r="2"/><path d="M9 18h6"/>';
  }

  // Air conditioning (კონდიციონერი)
  if (category.includes('კონდიციონერი') || category.includes('კლიმატი')) {
    return '<path d="M12 2v20M2 12h20M6.34 6.34l11.32 11.32M6.34 17.66L17.66 6.34"/><circle cx="12" cy="12" r="3"/>';
  }

  // Mobile service (მობილური სერვისი)
  if (category.includes('მობილური') || category.includes('ადგილზე')) {
    return '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18.4 9.6a2 2 0 0 0-1.6-1.4C16.3 8.2 14.1 8 12 8s-4.3.2-4.8.2c-.6.1-1.2.6-1.6 1.4L3.5 11.2C2.7 11.5 2 12.3 2 13.2V16c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M12 6V2m4 8l4-4m-8 4L8 6"/>';
  }

  // Default automotive wrench icon
  return '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91-6.91a6 6 0 0 1 7.94-7.94l3.77 3.77z"/>';
};
const Map = () => {
  const { lang, t: ui, lPath, translateCategory, translateCity, translateDistrict } = useLanguage();
  const serviceTranslationsMap = useServiceTranslationsMap(lang);
  const navigate = useNavigate();
  const { tab } = useParams<{ tab?: string }>();
  
  // Initialize viewMode from URL or default to 'services'
  const initialTab = (tab && validTabs.includes(tab as TabType)) 
    ? tab as TabType 
    : 'services';
  
  const [viewMode, setViewMode] = useState<TabType>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedService, setSelectedService] = useState<any>(null);
  const [map, setMap] = useState<any>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any[]>([]);
  const [selectedCharger, setSelectedCharger] = useState<ChargerLocation | null>(null);
  const [chargerFilter, setChargerFilter] = useState<'all' | 'fast' | 'level2'>('all');
  const [selectedStation, setSelectedStation] = useState<FuelStation | null>(null);
  const [stationBrandFilter, setStationBrandFilter] = useState<FuelBrand | 'all'>('all');

  // Handle tab change and update URL
  const handleTabChange = (newTab: string) => {
    const validTab = newTab as TabType;
    setViewMode(validTab);
    navigate(lPath(`/map/${validTab}`), { replace: true });
  };

  const detectMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => { if (map) map.setView([pos.coords.latitude, pos.coords.longitude], 13); },
      () => {},
      { timeout: 8000 },
    );
  };

  // Sync state when URL changes (browser back/forward navigation)
  useEffect(() => {
    if (tab && validTabs.includes(tab as TabType)) {
      setViewMode(tab as TabType);
    } else if (!tab) {
      setViewMode('services');
    }
  }, [tab]);

  // Redirect invalid tabs to default
  useEffect(() => {
    if (tab && !validTabs.includes(tab as TabType)) {
      navigate(lPath('/map/services'), { replace: true });
    }
  }, [tab, navigate, lPath]);

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [catFilter, setCatFilter] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mapBounds, setMapBounds] = useState<any>(null);
  const {
    services,
    categories,
    loading,
    fetchInitialData,
    fetchServices
  } = useServices();

  // City camera navigation is available on every layer; share its small metadata query.
  const { data: cities = [] } = useQuery(publicServiceCitiesOptions);

  // Category / city picker (homepage-style modals)
  const selectedCategoryName = selectedCategory === "all" ? null : categories.find((c) => c.id === selectedCategory)?.name ?? null;
  const popularExisting = POPULAR_CATS.filter((p) => categories.some((c) => c.name === p));
  const pickCategoryByName = (name: string) => {
    const c = categories.find((x) => x.name === name);
    if (c) setSelectedCategory(c.id);
  };

  const {
    data: laundries = [],
    isLoading: laundriesLoading
  } = useLaundries(viewMode === "laundries");
  const {
    data: drives = [],
    isLoading: drivesLoading
  } = useDrives(viewMode === "drives");
  const {
    chargers,
    isLoading: chargersLoading,
    hasData: chargersReady
  } = useChargers(viewMode === "chargers");
  const {
    stations: fuelStations,
    isLoading: stationsLoading,
    hasData: stationsReady
  } = useFuelStations(viewMode === "stations");

  const layerLoading = viewMode === "services" ? loading
    : viewMode === "laundries" ? laundriesLoading
    : viewMode === "drives" ? drivesLoading
    : viewMode === "chargers" ? chargersLoading : stationsLoading;

  // Filter fuel stations by search and brand filter
  const filteredStations = fuelStations.filter(station => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = station.name.toLowerCase().includes(query) || 
             station.brand.toLowerCase().includes(query) ||
             station.address?.street?.toLowerCase().includes(query) ||
             station.address?.city?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    // Brand filter
    if (stationBrandFilter !== 'all') {
      return station.brand === stationBrandFilter;
    }
    return true;
  });

  // Count stations by brand for filter buttons
  const stationBrandCounts: Record<FuelBrand | 'all', number> = {
    'all': fuelStations.length,
    'SOCAR': fuelStations.filter(s => s.brand === 'SOCAR').length,
    'WISSOL': fuelStations.filter(s => s.brand === 'WISSOL').length,
    'ROMPETROL': fuelStations.filter(s => s.brand === 'ROMPETROL').length,
    'GULF': fuelStations.filter(s => s.brand === 'GULF').length,
    'PORTAL': fuelStations.filter(s => s.brand === 'PORTAL').length,
  };

  // Filter chargers by search and type filter
  const filteredChargers = chargers.filter(charger => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = charger.name_ka.toLowerCase().includes(query) || 
             charger.name_en.toLowerCase().includes(query) ||
             charger.source.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    
    // Type filter
    if (chargerFilter === 'fast') {
      return charger.type === 'fast_charger' || charger.status === 'fast';
    }
    if (chargerFilter === 'level2') {
      return charger.type !== 'fast_charger' && charger.status !== 'fast';
    }
    return true;
  });

  // Count fast chargers for filter button
  const fastChargersCount = chargers.filter(c => c.type === 'fast_charger' || c.status === 'fast').length;

  // Apply search filters only
  const baseFilteredServices = services.filter(service => {
    // Search query filter
    const matchesSearch = searchQuery === "" || service.name.toLowerCase().includes(searchQuery.toLowerCase()) || service.description?.toLowerCase().includes(searchQuery.toLowerCase()) || service.city?.toLowerCase().includes(searchQuery.toLowerCase()) || service.mechanic?.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) || service.mechanic?.last_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Apply viewport filter only to sidebar services (and only show services with coordinates)
  const filteredServices = baseFilteredServices.filter(service => {
    // Only show services that have coordinates (that have pins on map)
    return service.latitude && service.longitude;
  });

  // Sort services to show selected service first
  const sortedFilteredServices = [...filteredServices].sort((a, b) => {
    if (selectedService?.id === a.id) return -1;
    if (selectedService?.id === b.id) return 1;
    return 0;
  });

  // Clear filters function
  const clearFilters = () => {
    setSelectedCategory("all");
    setSelectedCity(null);
    setSearchQuery("");
  };

  const serviceTabCount = loading ? "—" : filteredServices.length;
  const chargerTabCount = chargersReady ? filteredChargers.length
    : searchQuery || chargerFilter !== "all" ? "—" : mapLayerCounts.chargers;
  const stationTabCount = stationsReady ? filteredStations.length
    : searchQuery || stationBrandFilter !== "all" ? "—" : mapLayerCounts.stations;

  // Count active filters
  const activeFiltersCount = [selectedCategory !== "all", selectedCity !== null, searchQuery !== ""].filter(Boolean).length;

  // Filter services that have location data for map (use base filtered for map markers)
  const servicesWithLocation = baseFilteredServices.filter(service => service.latitude && service.longitude);

  // Default map center (Tbilisi, Georgia)
  // Tbilisi coordinates for initial map view
  const defaultCenter: [number, number] = [41.7151, 44.8271];
  const handleMapFocus = (service: any) => {
    setSelectedService(service);
    if (map && service.latitude && service.longitude) {
      map.setView([service.latitude, service.longitude], 15);

      // Find and open the popup for this service
      setTimeout(() => {
        map.eachLayer((layer: any) => {
          if (layer.options && layer.options.pane === 'markerPane') {
            // Check if this marker belongs to the selected service
            if (layer.getLatLng && layer.getLatLng().lat === service.latitude && layer.getLatLng().lng === service.longitude) {
              layer.openPopup();
            }
          }
        });
      }, 100);
    }
  };

  // Function to apply filters and fetch services
  const applyFilters = async () => {
    await fetchServices(
      {
        searchTerm: searchQuery,
        selectedCategory,
        selectedCity,
        selectedDistrict: null,
        selectedBrands: [],
        onSiteOnly: false,
        minRating: null,
      },
      0,
      { all: true, withCoordinates: true }, // map needs every geolocated service, not a 24-row page
    );
  };

  // Filter metadata is needed only for the services layer.
  useEffect(() => {
    if (viewMode === "services") void fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const previousSearch = useRef(searchQuery);
  // The active services layer loads independently of filter metadata.
  useEffect(() => {
    const delay = previousSearch.current === searchQuery ? 0 : 500;
    previousSearch.current = searchQuery;
    if (viewMode !== "services") return;
    const timer = setTimeout(() => { void applyFilters(); }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, selectedCategory, selectedCity, searchQuery]);

  // Selecting a city flies the map to it (known centre, else fit its pins).
  useEffect(() => {
    if (!map || !selectedCity) return;
    const center = CITY_CENTERS[selectedCity];
    if (center) {
      map.flyTo(center, 12, { duration: 0.9 });
      return;
    }
    const pts = servicesWithLocation
      .filter((s) => s.latitude && s.longitude)
      .map((s) => [s.latitude, s.longitude] as [number, number]);
    if (pts.length) {
      try { map.flyToBounds(pts, { padding: [50, 50], maxZoom: 13, duration: 0.9 }); } catch { /* noop */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity, map]);

  useEffect(() => {
    if (!mapRef.current || map) return;

    // Inject custom styles
    const styleElement = document.createElement('style');
    styleElement.innerHTML = customMarkerStyles;
    document.head.appendChild(styleElement);

    // Dynamically import Leaflet to avoid SSR issues
    const initMap = async () => {
      const L = await import('leaflet');
      const leafletMap = L.map(mapRef.current!, {
        markerZoomAnimation: true,
        fadeAnimation: false
      }).setView(defaultCenter, 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(leafletMap);
      setMap(leafletMap);

      // Set initial bounds (no longer update on zoom/move to prevent marker flickering)
      setMapBounds(leafletMap.getBounds());
    };
    initMap();
    return () => {
      if (map) {
        map.remove();
      }
    };
  }, []);

  // Update markers when map or filtered services change
  useEffect(() => {
    if (!map) return;
    const updateMarkers = async () => {
      try {
        // Clear existing markers from ref
        markersRef.current.forEach(marker => {
          map.removeLayer(marker);
        });
        markersRef.current = [];
        
        const L = await import('leaflet');
        if (viewMode === 'services') {
          // Only proceed if we have services
          if (servicesWithLocation.length === 0) return;

          // Add markers for services with location
          servicesWithLocation.forEach(service => {
            if (!service.latitude || !service.longitude) return;

            // Check if this service is selected
            const isSelected = selectedService?.id === service.id;
            const size = isSelected ? 32 : 28;

            // Generate proper service slug
            const serviceSlug = createServiceSlug(service.id, service.name);
            const trRow = serviceTranslationsMap?.[String(service.id)];
            const displayServiceName =
              lang === 'en'
                ? trRow?.name_en || service.name
                : lang === 'ru'
                  ? trRow?.name_ru || service.name
                  : service.name;
            const defaultServiceDesc =
              lang === 'en'
                ? 'Verified auto repair and maintenance service by a qualified mechanic.'
                : lang === 'ru'
                  ? 'Проверенный ремонт и обслуживание автомобиля квалифицированным мастером.'
                  : 'მოიცავს მანქანის შეკეთებას და მომსახურებას პროფესიონალური მექანიკოსების მიერ.';
            const displayServiceDesc =
              (lang === 'en'
                ? trRow?.description_en || service.description
                : lang === 'ru'
                  ? trRow?.description_ru || service.description
                  : service.description) || defaultServiceDesc;
            const photoPlaceholderText =
              lang === 'en' ? 'Service Photo' : lang === 'ru' ? 'Фото сервиса' : 'სერვისის ფოტო';
            const displayAddress =
              lang === 'ka'
                ? service.address || (service.city && service.district ? `${service.city}, ${service.district}` : service.city || 'მისამართი მითითებული არ არის')
                : service.city && service.district
                  ? `${translateCity(service.city)}, ${translateDistrict(service.district)}`
                  : service.city
                    ? translateCity(service.city)
                    : lang === 'en'
                      ? 'Address not specified'
                      : 'Адрес не указан';
            const viewDetailsLabel =
              lang === 'en' ? 'View Details' : lang === 'ru' ? 'Подробнее' : 'დეტალების ნახვა';
            const serviceHref = lPath(`/service/${serviceSlug}`);

            // Create custom icon without shadow
            const customIcon = L.divIcon({
              html: createCustomMarkerHTML(service, isSelected),
              className: 'custom-div-icon',
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
              popupAnchor: [0, -size / 2]
            });
            const marker = L.marker([service.latitude, service.longitude], {
              icon: customIcon
            }).addTo(map).bindPopup(`
              <div style="max-width: 280px; min-width: 250px;">
                <!-- Service Name -->
                <h3 style="margin: 0 0 12px 0; font-weight: 600; font-size: 16px; color: #1a1a1a; line-height: 1.2;">${esc(displayServiceName)}</h3>
                
                <!-- Service Photo -->
                ${service.photos && service.photos.length > 0 ? `<img src="${safeUrl(getOptimizedImageUrl(service.photos[0], 400, 300, 70, { cropToFit: true }))}" 
                        alt="${esc(displayServiceName)}" 
                        width="250" 
                        height="120"
                        loading="lazy"
                        decoding="async"
                        style="width: 100%; height: 120px; object-fit: cover; border-radius: 6px; margin-bottom: 12px;" />` : `<div style="width: 250px; height: 120px; background: linear-gradient(135deg, #f0f7ff 0%, #e6f3ff 100%); border-radius: 6px; margin-bottom: 12px; display: flex; align-items: center; justify-content: center; color: #0F4C81; font-size: 14px; text-align: center;">
                    <div>
                      <div style="font-size: 24px; margin-bottom: 4px;">🔧</div>
                      <div>${esc(photoPlaceholderText)}</div>
                    </div>
                   </div>`}
                
                <!-- Short Description (2-3 lines max) -->
                <p style="margin: 0 0 12px 0; color: #666; font-size: 14px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                  ${esc(displayServiceDesc)}
                </p>
                
                <!-- Address -->
                <div style="margin: 0 0 12px 0; color: #555; font-size: 13px; display: flex; align-items: center; gap: 6px;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="color: #0F4C81;">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                  </svg>
                  <span>${esc(displayAddress)}</span>
                </div>
                
                <!-- View Details Button -->
                <button onclick="window.location.href='${esc(serviceHref)}'" 
                        style="
                          width: 100%; 
                          background-color: #0F4C81; 
                          color: white; 
                          border: none; 
                          padding: 10px 16px; 
                          border-radius: 6px; 
                          font-size: 14px; 
                          font-weight: 500; 
                          cursor: pointer;
                          transition: background-color 0.2s;
                        "
                        onmouseover="this.style.backgroundColor='#0d3f6b'"
                        onmouseout="this.style.backgroundColor='#0F4C81'">
                  ${esc(viewDetailsLabel)}
                </button>
              </div>
            `);

            // Handle marker click - open popup and move service to top of sidebar
            marker.on('click', () => {
              // Set selected service
              setSelectedService(service);

              // Move clicked service to top of the list by scrolling to top of sidebar
              requestAnimationFrame(() => {
                const sidebarScrollContainer = document.querySelector('.sidebar-scroll-container');
                if (sidebarScrollContainer) {
                  sidebarScrollContainer.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                  });
                }
              });
            });

            // Auto-open popup for selected service
            if (isSelected) {
              setTimeout(() => {
                marker.openPopup();
              }, 100);
            }
            
            markersRef.current.push(marker);
          });
        } else if (viewMode === 'laundries') {
          // Render laundries markers
          const laundriesWithLocation = laundries.filter(laundry => laundry.latitude && laundry.longitude);
          laundriesWithLocation.forEach(laundry => {
            const size = 28;
            const customIcon = L.divIcon({
              html: `
                <div style="
                  width: ${size}px;
                  height: ${size}px;
                  background-color: #0891B2;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border: 3px solid white;
                  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  cursor: pointer;
                ">
                  <div style="color: white; font-size: 12px;">🚿</div>
                </div>
              `,
              className: 'custom-div-icon',
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
              popupAnchor: [0, -size / 2]
            });
            const marker = L.marker([laundry.latitude, laundry.longitude], {
              icon: customIcon
            }).addTo(map).bindPopup(`
              <div style="max-width: 280px; min-width: 250px;">
                <h3 style="margin: 0 0 12px 0; font-weight: 600; font-size: 16px;">${esc(laundry.name)}</h3>
                ${laundry.photos?.[0] ? `<img src="${safeUrl(getOptimizedImageUrl(laundry.photos[0], 400, 300, 70, { cropToFit: true }))}" alt="${esc(laundry.name)}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 6px; margin-bottom: 12px;" />` : `<div style="width: 100%; height: 120px; background: linear-gradient(135deg, #f0f7ff 0%, #e6f3ff 100%); border-radius: 6px; margin-bottom: 12px; display: flex; align-items: center; justify-content: center;">🚿</div>`}
                ${laundry.description ? `<p style="margin: 0 0 12px 0; color: #666; font-size: 14px;">${esc(laundry.description.substring(0, 120))}</p>` : ''}
                ${laundry.address ? `<div style="margin-bottom: 12px;">📍 ${esc(laundry.address)}</div>` : ''}
                ${laundry.contact_number ? `<button onclick="window.open('tel:${esc(laundry.contact_number)}', '_self')" style="background: #0891B2; color: white; border: none; padding: 8px 16px; border-radius: 8px; font-size: 14px; width: 100%; cursor: pointer;">
                    📞 ${esc(laundry.contact_number)}
                  </button>` : ''}
              </div>
            `);
            
            markersRef.current.push(marker);
          });
        } else if (viewMode === 'drives') {
          // Render drives markers
          const drivesWithLocation = drives.filter(drive => drive.latitude && drive.longitude);
          drivesWithLocation.forEach(drive => {
            const size = 28;
            const customIcon = L.divIcon({
              html: `
                <div style="
                  width: ${size}px;
                  height: ${size}px;
                  background-color: #16A34A;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border: 3px solid white;
                  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  cursor: pointer;
                ">
                  <div style="color: white; font-size: 12px;">🚗</div>
                </div>
              `,
              className: 'custom-div-icon',
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
              popupAnchor: [0, -size / 2]
            });
            const marker = L.marker([drive.latitude, drive.longitude], {
              icon: customIcon
            }).addTo(map).bindPopup(`
              <div style="max-width: 280px; min-width: 250px;">
                <h3 style="margin: 0 0 12px 0; font-weight: 600; font-size: 16px;">${esc(drive.name)}</h3>
                ${drive.photos?.[0] ? `<img src="${safeUrl(getOptimizedImageUrl(drive.photos[0], 400, 300, 70, { cropToFit: true }))}" alt="${esc(drive.name)}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 6px; margin-bottom: 12px;" />` : ''}
                ${drive.description ? `<p style="margin: 0 0 12px 0; color: #666; font-size: 14px;">${esc(drive.description.substring(0, 120))}</p>` : ''}
                ${drive.address ? `<div style="margin-bottom: 12px;">📍 ${esc(drive.address)}</div>` : ''}
                ${drive.contact_number ? `<button onclick="window.open('tel:${esc(drive.contact_number)}', '_self')" style="background: #16A34A; color: white; border: none; padding: 8px 16px; border-radius: 8px; font-size: 14px; width: 100%; cursor: pointer;">
                    📞 ${esc(drive.contact_number)}
                  </button>` : ''}
              </div>
            `);
            
            markersRef.current.push(marker);
          });
        } else if (viewMode === 'chargers') {
          // Render chargers markers
          filteredChargers.forEach(charger => {
            const isFastCharger = charger.type === 'fast_charger' || charger.status === 'fast';
            const size = isFastCharger ? 32 : 28;
            const isSelected = selectedCharger?.id === charger.id;
            const markerColor = getChargerColor(charger.type);
            
            const customIcon = L.divIcon({
              html: `
                <div style="
                  width: ${size}px;
                  height: ${size}px;
                  background-color: ${markerColor};
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border: ${isSelected ? '4px' : '3px'} solid white;
                  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  cursor: pointer;
                  ${isSelected ? 'transform: scale(1.2);' : ''}
                ">
                  <div style="color: white; font-size: ${isFastCharger ? '14px' : '12px'};">⚡</div>
                </div>
              `,
              className: 'custom-div-icon',
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
              popupAnchor: [0, -size / 2]
            });
            
            const chargerTitle = getChargerDisplayName(charger, lang);
            const fastPopupLabel = lang === 'en' ? '⚡ Fast' : lang === 'ru' ? '⚡ Быстрая' : '⚡ სწრაფი';
            const sourcePopupLabel = lang === 'en' ? 'Network:' : lang === 'ru' ? 'Сеть:' : 'წყარო:';
            const marker = L.marker([charger.latitude, charger.longitude], {
              icon: customIcon
            }).addTo(map).bindPopup(`
              <div style="max-width: 280px; min-width: 250px;">
                <h3 style="margin: 0 0 12px 0; font-weight: 600; font-size: 16px;">${esc(chargerTitle)}</h3>
                <div style="display: flex; gap: 6px; margin-bottom: 12px; flex-wrap: wrap;">
                  <span style="background: ${markerColor}20; color: ${markerColor}; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500;">
                    ${esc(getChargerTypeLabel(charger.type, lang))}
                  </span>
                  ${isFastCharger ? `<span style="background: #dcfce7; color: #16a34a; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500;">${esc(fastPopupLabel)}</span>` : ''}
                </div>
                <div style="margin-bottom: 8px; color: #666; font-size: 13px;">
                  <strong>${esc(sourcePopupLabel)}</strong> ${esc(charger.source)}
                </div>
                ${lang === 'ka' && charger.name_en ? `<div style="margin-bottom: 8px; color: #999; font-size: 12px;">${esc(charger.name_en)}</div>` : ''}
              </div>
            `);

            marker.on('click', () => {
              setSelectedCharger(charger);
              requestAnimationFrame(() => {
                const sidebarScrollContainer = document.querySelector('.sidebar-scroll-container');
                if (sidebarScrollContainer) {
                  sidebarScrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
                }
              });
            });
            
            markersRef.current.push(marker);
          });
        } else if (viewMode === 'stations') {
          // Render fuel stations markers
          filteredStations.forEach(station => {
            const size = 28;
            const isSelected = selectedStation?.id === station.id;
            const markerColor = getFuelStationColor(station.brand);
            const logo = getFuelStationLogo(station.brand);
            
            const activeFuelTypes = Object.entries(station.fuel_types)
              .filter(([_, available]) => available)
              .map(([type]) => getFuelTypeLabel(type, lang));
            const stationTitle = formatStationName(station.name, station.brand, lang);
            const stationCityDisplay = station.address?.city
              ? (lang === 'ka' ? station.address.city : translateCity(station.address.city))
              : '';
            const stationStreetDisplay =
              station.address?.street && (lang === 'ka' || !/[ა-ჰ]/.test(station.address.street))
                ? station.address.street
                : '';
            const stationAddrDisplay = [stationStreetDisplay, stationCityDisplay].filter(Boolean).join(', ');
            
            const logoSize = 36;
            const customIcon = L.divIcon({
              html: `
                <div style="
                  width: ${logoSize}px;
                  height: ${logoSize}px;
                  background-color: white;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border: ${isSelected ? '4px' : '3px'} solid ${markerColor};
                  box-shadow: 0 3px 8px rgba(0,0,0,0.35);
                  cursor: pointer;
                  ${isSelected ? 'transform: scale(1.2);' : ''}
                  overflow: hidden;
                  padding: 4px;
                ">
                  ${logo ? `<img src="${logo}" style="width: 100%; height: 100%; object-fit: contain;" />` : `<div style="color: ${markerColor}; font-size: 16px;">⛽</div>`}
                </div>
              `,
              className: 'custom-div-icon',
              iconSize: [logoSize, logoSize],
              iconAnchor: [logoSize / 2, logoSize / 2],
              popupAnchor: [0, -logoSize / 2]
            });
            
            const marker = L.marker([station.latitude, station.longitude], {
              icon: customIcon
            }).addTo(map).bindPopup(`
              <div style="max-width: 280px; min-width: 250px;">
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                  ${logo ? `<img src="${safeUrl(logo)}" alt="${esc(station.brand)}" style="width: 40px; height: 40px; object-fit: contain;" />` : ''}
                  <h3 style="margin: 0; font-weight: 600; font-size: 16px;">${esc(stationTitle)}</h3>
                </div>
                <div style="display: flex; gap: 4px; margin-bottom: 12px; flex-wrap: wrap;">
                  ${activeFuelTypes.map(type => `
                    <span style="background: ${markerColor}20; color: ${markerColor}; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 500;">
                      ${esc(type)}
                    </span>
                  `).join('')}
                </div>
                ${station.opening_hours ? `<div style="margin-bottom: 8px; color: #666; font-size: 13px;">🕐 ${esc(station.opening_hours)}</div>` : ''}
                ${stationAddrDisplay ? `<div style="margin-bottom: 8px; color: #666; font-size: 13px;">📍 ${esc(stationAddrDisplay)}</div>` : ''}
                ${station.phone ? `<button onclick="window.open('tel:${esc(station.phone)}', '_self')" style="background: ${markerColor}; color: white; border: none; padding: 8px 16px; border-radius: 8px; font-size: 14px; width: 100%; cursor: pointer; margin-top: 8px;">
                    📞 ${esc(station.phone)}
                  </button>` : ''}
              </div>
            `);

            marker.on('click', () => {
              setSelectedStation(station);
              requestAnimationFrame(() => {
                const sidebarScrollContainer = document.querySelector('.sidebar-scroll-container');
                if (sidebarScrollContainer) {
                  sidebarScrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
                }
              });
            });
            
            markersRef.current.push(marker);
          });
        }
      } catch (error) {
        console.error('Error updating markers:', error);
      }
    };
    updateMarkers();
  }, [map, viewMode, services, laundries, drives, chargers, filteredChargers, filteredStations, selectedService, selectedCharger, selectedStation, lang, serviceTranslationsMap]);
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
            <div className="inline-flex items-center gap-1 p-1 bg-muted rounded-lg overflow-x-auto scrollbar-hide">
              {([
                { k: "services" as const, l: ui.services, Icon: Wrench, n: serviceTabCount, to: lPath("/map") },
                { k: "chargers" as const, l: lang === "en" ? "EV Chargers" : lang === "ru" ? "EV Зарядки" : "EV დამტენები", Icon: BatteryCharging, n: chargerTabCount, to: lPath("/map/chargers") },
                { k: "stations" as const, l: lang === "en" ? "Gas Stations" : lang === "ru" ? "АЗС" : "საწვავები", Icon: Fuel, n: stationTabCount, to: lPath("/map/stations") },
              ]).map((t) => {
                const active = viewMode === t.k;
                return (
                  <Link key={t.k} to={t.to} onClick={() => setViewMode(t.k)}
                    className={`h-9 px-3.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${active ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                    <t.Icon className="h-3.5 w-3.5" /> {t.l}
                    <span className={`ml-0.5 inline-grid place-items-center h-4 min-w-[26px] px-1 rounded-full text-[10px] font-bold tabular-nums ${active ? "bg-primary text-primary-foreground" : "bg-white text-muted-foreground"}`}>{t.n}</span>
                  </Link>
                );
              })}
            </div>

            {/* filters — pushed to the right on desktop, full-width new line on mobile */}
            <div className="flex gap-2 w-full md:w-auto md:ml-auto">
              {viewMode === "services" && (
                <button type="button" onClick={() => setCatOpen(true)}
                  className={`flex-1 md:flex-none h-10 px-3.5 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 border transition ${selectedCategoryName ? "bg-brand-50 border-brand-200 text-brand-800" : "bg-white border-border hover:border-foreground text-foreground"}`}>
                  <LayoutGrid className="h-4 w-4 shrink-0" /> <span className="truncate">{selectedCategoryName ? translateCategory(selectedCategoryName) : (lang === "en" ? "All Categories" : lang === "ru" ? "Все категории" : "ყველა კატეგორია")}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 ml-auto md:ml-0 shrink-0" />
                </button>
              )}
              <button type="button" onClick={() => setCityOpen(true)}
                className={`flex-1 md:flex-none h-10 px-3.5 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 border transition ${selectedCity ? "bg-brand-50 border-brand-200 text-brand-800" : "bg-white border-border hover:border-foreground text-foreground"}`}>
                <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{selectedCity ? translateCity(selectedCity) : (lang === "en" ? "All Cities" : lang === "ru" ? "Все города" : "ყველა ქალაქი")}</span>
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
            </div>

            {(selectedCategory !== "all" || selectedCity) && (
              <button type="button" onClick={() => { setSelectedCategory("all"); setSelectedCity(null); }} className="text-[12px] text-muted-foreground hover:text-foreground underline underline-offset-2 font-semibold shrink-0">
                {lang === "en" ? "Clear" : lang === "ru" ? "Сбросить" : "გასუფთავება"}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="flex h-[calc(100vh-64px-116px)] md:h-[calc(100vh-64px-61px)] min-h-[460px] flex-col md:flex-row">
        {/* Left Sidebar - Services/Laundries List (20% width on desktop, hidden on mobile) */}
        <div className="hidden md:flex md:w-1/5 bg-white border-r border-gray-200 overflow-hidden flex-col h-full">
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
          
          <div className="flex-1 overflow-y-auto sidebar-scroll-container">
            {/* Results Header */}
            {!layerLoading && <div className="px-4 py-2 border-b border-border bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  {lang === "en" ? (
                    <>
                      <strong>
                        {viewMode === 'services' ? sortedFilteredServices.length : viewMode === 'laundries' ? laundries?.length || 0 : viewMode === 'chargers' ? filteredChargers.length : viewMode === 'stations' ? filteredStations.length : drives?.length || 0}
                      </strong>{' '}
                      {viewMode === 'services' ? 'services found' : viewMode === 'laundries' ? 'car washes found' : viewMode === 'chargers' ? 'chargers found' : viewMode === 'stations' ? 'stations found' : 'grounds found'}
                    </>
                  ) : lang === "ru" ? (
                    <>
                      Найдено:{' '}
                      <strong>
                        {viewMode === 'services' ? sortedFilteredServices.length : viewMode === 'laundries' ? laundries?.length || 0 : viewMode === 'chargers' ? filteredChargers.length : viewMode === 'stations' ? filteredStations.length : drives?.length || 0}
                      </strong>{' '}
                      {viewMode === 'services' ? 'сервисов' : viewMode === 'laundries' ? 'автомоек' : viewMode === 'chargers' ? 'зарядок' : viewMode === 'stations' ? 'АЗС' : 'площадок'}
                    </>
                  ) : (
                    <>
                      <strong>
                        {viewMode === 'services' ? sortedFilteredServices.length : viewMode === 'laundries' ? laundries?.length || 0 : viewMode === 'chargers' ? filteredChargers.length : viewMode === 'stations' ? filteredStations.length : drives?.length || 0}
                      </strong>{' '}
                      {viewMode === 'services' ? 'სერვისი' : viewMode === 'laundries' ? 'სამრეცხაო' : viewMode === 'chargers' ? 'დამტენი' : viewMode === 'stations' ? 'სადგური' : 'დრაივი'} ნაპოვნია
                    </>
                  )}
                  {viewMode === 'services' && servicesWithLocation.length !== sortedFilteredServices.length && <span className="ml-2 text-xs">
                      ({servicesWithLocation.length} {lang === "en" ? "on map" : lang === "ru" ? "на карте" : "რუკაზე"})
                    </span>}
                </p>
              </div>}

            <div key={viewMode} className="p-2 md:p-4">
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
                    {laundries?.map(laundry => (
                      <div key={laundry.id}>
                        <LaundryCard laundry={laundry} onViewDetails={() => {
                          setSelectedService(null);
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
                    {drives?.map(drive => (
                      <div key={drive.id}>
                        <DriveCard drive={drive} onClick={() => {
                          setSelectedService(null);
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
                    {filteredChargers.map(charger => (
                      <div key={charger.id}>
                        <ChargerCard 
                          charger={charger} 
                          isSelected={selectedCharger?.id === charger.id}
                          onClick={() => {
                            setSelectedCharger(charger);
                            if (map && charger.latitude && charger.longitude) {
                              map.setView([charger.latitude, charger.longitude], 15);
                            }
                          }} 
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
                    {filteredStations.map(station => (
                      <div key={station.id}>
                        <FuelStationCard 
                          station={station} 
                          isSelected={selectedStation?.id === station.id}
                          onClick={() => {
                            setSelectedStation(station);
                            if (map && station.latitude && station.longitude) {
                              map.setView([station.latitude, station.longitude], 15);
                            }
                          }} 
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
                    {sortedFilteredServices.map(service => (
                      <div
                        key={service.id}
                        className={`cursor-pointer transition-all ${selectedService?.id === service.id ? 'ring-2 ring-primary rounded-lg' : ''}`}
                        onClick={() => {
                          setSelectedService(service);
                          if (map && service.latitude && service.longitude) {
                            map.setView([service.latitude, service.longitude], 15);
                            markersRef.current.forEach(marker => {
                              const pos = marker.getLatLng();
                              if (Math.abs(pos.lat - service.latitude) < 0.0001 && Math.abs(pos.lng - service.longitude) < 0.0001) {
                                marker.openPopup();
                              }
                            });
                          }
                        }}
                      >
                        <ServiceCard service={service} />
                      </div>
                    ))}
                  </div>
                )
              ) : null}
            </div>
          </div>
        </div>

        {/* Right Side - Map (80% width on desktop, full height on mobile) */}
        <div className="w-full md:w-4/5 h-full flex flex-col">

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
          <div className="flex-1 relative z-0 pb-16 md:pb-0">
            <div ref={mapRef} className="h-full w-full z-0" />

            {/* My-location FAB (Google-Maps style, icon only, bottom-right) */}
            <button
              type="button"
              onClick={detectMyLocation}
              title={lang === "en" ? "Near me" : lang === "ru" ? "Рядом со мной" : "ჩემთან ახლოს"}
              aria-label={lang === "en" ? "Near me" : lang === "ru" ? "Рядом со мной" : "ჩემთან ახლოს"}
              className="absolute right-4 bottom-44 md:right-6 md:bottom-28 z-[500] h-11 w-11 rounded-full bg-white shadow-lg border border-border grid place-items-center text-foreground hover:text-primary hover:border-primary transition">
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
            <div className="absolute bottom-20 md:bottom-4 right-4 bg-background p-2 rounded-lg shadow-lg">
              <div className="text-xs text-muted-foreground">
                <strong>
                  {layerLoading ? '…' : viewMode === 'services' ? servicesWithLocation.length :
                   viewMode === 'laundries' ? laundries?.length || 0 : 
                   viewMode === 'chargers' ? filteredChargers.length : 
                   viewMode === 'stations' ? filteredStations.length :
                   drives?.length || 0}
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
                onClose={() => {
                  setSelectedCharger(null);
                  setSelectedStation(null);
                }}
              />
            </div>
          </div>

          {/* Mobile Bottom Sheet - for laundries, drives, chargers, stations */}
          <div className="md:hidden">
            <MapBottomSheet
              viewMode={viewMode}
              laundries={laundries || []}
              drives={drives || []}
              chargers={filteredChargers}
              stations={filteredStations}
              selectedId={selectedCharger?.id || selectedStation?.id}
              onItemClick={(item) => {
                if (viewMode === 'chargers') {
                  setSelectedCharger(item);
                  if (map && item.latitude && item.longitude) {
                    map.setView([item.latitude, item.longitude], 15);
                  }
                } else if (viewMode === 'stations') {
                  setSelectedStation(item);
                  if (map && item.latitude && item.longitude) {
                    map.setView([item.latitude, item.longitude], 15);
                  }
                } else if (viewMode === 'laundries' || viewMode === 'drives') {
                  if (map && item.latitude && item.longitude) {
                    map.setView([item.latitude, item.longitude], 15);
                  }
                }
              }}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              chargerFilter={chargerFilter}
              onChargerFilterChange={setChargerFilter}
              fastChargersCount={fastChargersCount}
              stationBrandFilter={stationBrandFilter}
              onStationBrandFilterChange={setStationBrandFilter}
              stationBrandCounts={stationBrandCounts}
            />
          </div>
        </div>
      </div>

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

export default Map;