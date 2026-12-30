import { useEffect, useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import type { LocatedService } from "@/hooks/useMapServices";
import { useServiceTranslationsMap } from "@/i18n/serviceTranslations";
import { serviceLabel } from "./mapPins";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, ChevronUp, X, MapPin, Zap, BatteryCharging, Droplet, Car, Image, Fuel } from "lucide-react";
import { ChargerLocation, getChargerTypeLabel, getChargerColor, getChargerDisplayName } from "@/types/charger";
import { FuelStation, FuelBrand, getFuelStationColor, getFuelStationLogo, getFuelTypeLabel, formatStationName } from "@/types/fuelStation";
import { Tables } from "@/integrations/supabase/types";
import { useLanguage } from "@/i18n/useLanguage";
import type { SiteLang } from "@/i18n/translations";

type Laundry = Tables<"laundries">;
type Drive = Tables<"drives">;

interface MapBottomSheetProps {
  viewMode: 'services' | 'laundries' | 'drives' | 'chargers' | 'stations';
  services: LocatedService[];
  laundries?: Laundry[];
  drives?: Drive[];
  chargers?: ChargerLocation[];
  stations?: FuelStation[];
  selectedId?: string | number | null;
  onItemClick: (item: LocatedService | Laundry | Drive | FuelStation | ChargerLocation) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  chargerFilter?: 'all' | 'fast' | 'level2';
  onChargerFilterChange?: (filter: 'all' | 'fast' | 'level2') => void;
  fastChargersCount?: number;
  stationBrandFilter?: FuelBrand | 'all';
  onStationBrandFilterChange?: (brand: FuelBrand | 'all') => void;
  stationBrandCounts?: Record<FuelBrand | 'all', number>;
}

// Simple mobile-optimized card components
const MobileLaundryCard = ({ laundry, onClick, lang }: { laundry: Laundry; onClick: () => void; lang: SiteLang }) => (
  <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
    <CardContent className="p-3">
      <div className="flex items-center gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center">
          <Droplet className="w-5 h-5 text-cyan-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{laundry.name}</h3>
          {laundry.address && (
            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              {laundry.address}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1">
            {laundry.box_count && (
              <Badge variant="secondary" className="text-xs">
                {laundry.box_count} {lang === "en" ? "bays" : lang === "ru" ? "боксов" : "ბოქსი"}
              </Badge>
            )}
            {laundry.photos && laundry.photos.length > 0 && (
              <Badge variant="outline" className="text-xs">
                <Image className="w-3 h-3 mr-1" />
                {laundry.photos.length}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);

const MobileDriveCard = ({ drive, onClick, lang }: { drive: Drive; onClick: () => void; lang: SiteLang }) => (
  <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
    <CardContent className="p-3">
      <div className="flex items-center gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
          <Car className="w-5 h-5 text-green-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{drive.name}</h3>
          {drive.address && (
            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              {drive.address}
            </p>
          )}
          {drive.photos && drive.photos.length > 0 && (
            <Badge variant="outline" className="text-xs mt-1">
              <Image className="w-3 h-3 mr-1" />
              {drive.photos.length} {lang === "en" ? "photos" : lang === "ru" ? "фото" : "ფოტო"}
            </Badge>
          )}
        </div>
      </div>
    </CardContent>
  </Card>
);

const MobileChargerCard = ({ charger, onClick, isSelected, lang }: { charger: ChargerLocation; onClick: () => void; isSelected: boolean; lang: SiteLang }) => {
  const isFastCharger = charger.type === 'fast_charger' || charger.status === 'fast';
  const typeColor = getChargerColor(charger.type);
  const fastLabel = lang === "en" ? "⚡ Fast" : lang === "ru" ? "⚡ Быстрая" : "⚡ სწრაფი";
  
  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-yellow-500 shadow-lg' : ''}`}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="flex items-center gap-3">
          <div 
            className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: typeColor }}
          >
            {isFastCharger ? (
              <BatteryCharging className="w-5 h-5 text-white" />
            ) : (
              <Zap className="w-5 h-5 text-white" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate">{getChargerDisplayName(charger, lang)}</h3>
            <div className="flex flex-wrap gap-1 mt-1">
              <Badge 
                variant="secondary" 
                className="text-xs"
                style={{ backgroundColor: `${typeColor}20`, color: typeColor }}
              >
                {getChargerTypeLabel(charger.type, lang)}
              </Badge>
              {isFastCharger && (
                <Badge className="text-xs bg-green-100 text-green-700">{fastLabel}</Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Mobile station card
const MobileStationCard = ({ station, onClick, isSelected, lang }: { station: FuelStation; onClick: () => void; isSelected: boolean; lang: SiteLang }) => {
  const brandColor = getFuelStationColor(station.brand);
  const logo = getFuelStationLogo(station.brand);
  
  const activeFuelTypes = Object.entries(station.fuel_types)
    .filter(([_, available]) => available)
    .map(([type]) => type);

  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-orange-500 shadow-lg' : ''}`}
      onClick={onClick}
    >
      <CardContent className="p-3">
        <div className="flex items-center gap-3">
          <div 
            className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center p-1"
            style={{ backgroundColor: `${brandColor}15` }}
          >
            {logo ? (
              <img src={logo} alt={station.brand} className="w-full h-full object-contain" />
            ) : (
              <Fuel className="w-5 h-5" style={{ color: brandColor }} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate">{formatStationName(station.name, station.brand, lang)}</h3>
            <div className="flex flex-wrap gap-1 mt-1">
              {activeFuelTypes.slice(0, 3).map((type) => (
                <Badge key={type} variant="secondary" className="text-[9px] px-1 py-0">
                  {getFuelTypeLabel(type, lang)}
                </Badge>
              ))}
              {activeFuelTypes.length > 3 && (
                <Badge variant="secondary" className="text-[9px] px-1 py-0">
                  +{activeFuelTypes.length - 3}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const MapBottomSheet = ({
  viewMode,
  services,
  laundries = [],
  drives = [],
  chargers = [],
  stations = [],
  selectedId,
  onItemClick,
  searchQuery,
  onSearchChange,
  chargerFilter = 'all',
  onChargerFilterChange,
  fastChargersCount = 0,
  stationBrandFilter = 'all',
  onStationBrandFilterChange,
  stationBrandCounts,
}: MapBottomSheetProps) => {
  const { lang, t, translateCity, translateDistrict } = useLanguage();
  const translations = useServiceTranslationsMap(viewMode === "services" ? lang : "ka");
  const [limit, setLimit] = useState(20);
  useEffect(() => setLimit(20), [searchQuery, chargerFilter, stationBrandFilter]);
  const [isOpen, setIsOpen] = useState(false);


  const getItemCount = () => {
    switch (viewMode) {
      case 'services': return services.length;
      case 'laundries': return laundries.length;
      case 'drives': return drives.length;
      case 'chargers': return chargers.length;
      case 'stations': return stations.length;
      default: return 0;
    }
  };

  const getFoundText = () => {
    const count = getItemCount();
    if (viewMode === "services") return t.services + " (" + count + ")";
    if (lang === "en") {
      switch (viewMode) {
        case 'laundries': return `${count} car washes found`;
        case 'drives': return `${count} practice grounds found`;
        case 'chargers': return `${count} EV chargers found`;
        case 'stations': return `${count} gas stations found`;
        default: return `${count} locations found`;
      }
    }
    if (lang === "ru") {
      switch (viewMode) {
        case 'laundries': return `Найдено автомоек: ${count}`;
        case 'drives': return `Найдено автодромов: ${count}`;
        case 'chargers': return `Найдено EV зарядок: ${count}`;
        case 'stations': return `Найдено АЗС: ${count}`;
        default: return `Найдено объектов: ${count}`;
      }
    }
    switch (viewMode) {
      case 'laundries': return `${count} სამრეცხაო ნაპოვნია`;
      case 'drives': return `${count} დრაივი ნაპოვნია`;
      case 'chargers': return `${count} დამტენი ნაპოვნია`;
      case 'stations': return `${count} სადგური ნაპოვნია`;
      default: return `${count} ობიექტი ნაპოვნია`;
    }
  };

  const allLabel = lang === "en" ? "All" : lang === "ru" ? "Все" : "ყველა";
  const fastChipLabel = lang === "en" ? "⚡ Fast" : lang === "ru" ? "⚡ Быстрые" : "⚡ სწრაფი";
  const searchPlaceholder = lang === "en" ? "Search..." : lang === "ru" ? "Поиск..." : "ძებნა...";
  const emptyText = lang === "en" ? "Nothing found" : lang === "ru" ? "Ничего не найдено" : "ვერაფერი მოიძებნა";

  const choose = (item: Parameters<MapBottomSheetProps["onItemClick"]>[0]) => {
    setIsOpen(false);
    onItemClick(item);
  };

  return (
    <>
      {/* Collapsed Peek Bar — hidden while a preview card is open so its
          "მარშრუტი" button isn't covered on mobile */}
      {!isOpen && !selectedId && (
        <button type="button" data-map-list
          className="shrink-0 h-14 w-full bg-background border-t rounded-t-2xl shadow-lg z-40 cursor-pointer"
          onClick={() => setIsOpen(true)}
        >
          <div className="flex flex-col items-center py-3 px-4">
            <div className="w-10 h-1 bg-muted-foreground/30 rounded-full mb-2" />
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-medium">
                {getFoundText()}
              </span>
              <ChevronUp className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </button>
      )}

      {/* Full Drawer */}
      <Drawer
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <DrawerContent className="h-[min(72dvh,640px)] rounded-t-3xl">
          <DrawerHeader className="pb-2">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-base">
                {getFoundText()}
              </DrawerTitle>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8"
                aria-label={lang === "en" ? "Close" : lang === "ru" ? "Закрыть" : "დახურვა"}
                onClick={() => setIsOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DrawerHeader>

          {/* Search */}
          <div className="px-4 pb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9 h-10 rounded-full bg-muted/50"
              />
            </div>
          </div>

          {/* Charger Filter Chips */}
          {viewMode === 'chargers' && onChargerFilterChange && (
            <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
              <Button
                variant={chargerFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                className="rounded-full text-xs h-8 shrink-0"
                onClick={() => onChargerFilterChange('all')}
              >
                {allLabel} ({chargers.length})
              </Button>
              <Button
                variant={chargerFilter === 'fast' ? 'default' : 'outline'}
                size="sm"
                className={`rounded-full text-xs h-8 shrink-0 ${chargerFilter === 'fast' ? 'bg-green-600 hover:bg-green-700' : ''}`}
                onClick={() => onChargerFilterChange('fast')}
              >
                {fastChipLabel} ({fastChargersCount})
              </Button>
              <Button
                variant={chargerFilter === 'level2' ? 'default' : 'outline'}
                size="sm"
                className="rounded-full text-xs h-8 shrink-0"
                onClick={() => onChargerFilterChange('level2')}
              >
                Level 2
              </Button>
            </div>
          )}

          {/* Station Brand Filter Chips */}
          {viewMode === 'stations' && onStationBrandFilterChange && stationBrandCounts && (
            <div className="flex gap-2 px-4 pb-3 overflow-x-auto">
              <Button
                variant={stationBrandFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                className="rounded-full text-xs h-8 shrink-0"
                onClick={() => onStationBrandFilterChange('all')}
              >
                {allLabel} ({stationBrandCounts.all})
              </Button>
              {(['SOCAR', 'WISSOL', 'ROMPETROL', 'GULF', 'PORTAL'] as FuelBrand[]).map(brand => (
                <Button
                  key={brand}
                  variant={stationBrandFilter === brand ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-full text-xs h-8 shrink-0 gap-1"
                  style={stationBrandFilter === brand ? { backgroundColor: getFuelStationColor(brand) } : {}}
                  onClick={() => onStationBrandFilterChange(brand)}
                >
                  <img src={getFuelStationLogo(brand)} alt={brand} className="w-4 h-4 object-contain" />
                  {stationBrandCounts[brand]}
                </Button>
              ))}
            </div>
          )}

          {/* Items List */}
          <div key={[searchQuery,chargerFilter,stationBrandFilter].join("|")} className="min-h-0 flex-1 overflow-y-auto px-4">
            <div className="space-y-2 pb-4">
              {viewMode === "services" && services.slice(0, limit).map(service => (
                <button key={service.id} type="button" data-map-service
                  className="block w-full rounded-xl border p-3 text-left hover:bg-muted"
                  onClick={() => choose(service)}>
                  <span className="block truncate text-sm font-semibold">{serviceLabel(service, lang, translations)}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[translateCity(service.city), translateDistrict(service.district), service.address].filter(Boolean).join(" · ")}
                  </span>
                </button>
              ))}
              {viewMode === 'chargers' && chargers.slice(0, limit).map((charger) => (
                <MobileChargerCard
                  key={charger.id}
                  charger={charger}
                  onClick={() => choose(charger)}
                  isSelected={selectedId === charger.id}
                  lang={lang}
                />
              ))}

              {viewMode === 'stations' && stations.slice(0, limit).map((station) => (
                <MobileStationCard
                  key={station.id}
                  station={station}
                  onClick={() => choose(station)}
                  isSelected={selectedId === station.id}
                  lang={lang}
                />
              ))}

              {viewMode === 'laundries' && laundries.slice(0, limit).map((laundry) => (
                <MobileLaundryCard
                  key={laundry.id}
                  laundry={laundry}
                  onClick={() => choose(laundry)}
                  lang={lang}
                />
              ))}

              {viewMode === 'drives' && drives.slice(0, limit).map((drive) => (
                <MobileDriveCard
                  key={drive.id}
                  drive={drive}
                  onClick={() => choose(drive)}
                  lang={lang}
                />
              ))}

              {getItemCount() > limit && (
                <Button variant="outline" className="w-full" onClick={() => setLimit(n => n + 20)}>
                  {lang === "en" ? "Load more" : lang === "ru" ? "Показать ещё" : "მეტის ნახვა"}
                </Button>
              )}
              {getItemCount() === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">{emptyText}</p>
                </div>
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};
