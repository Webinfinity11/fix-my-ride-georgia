import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, Car, CreditCard, Banknote, ExternalLink, Phone, ImageOff } from "lucide-react";
import { LazyImage } from "@/components/ui/lazy-image";
import { Link, useNavigate } from "react-router-dom";
import { memo, useState, useCallback } from "react";
import { trackServicePhone } from "@/utils/tracking";
import { PhoneRevealDialog } from "@/components/services/PhoneRevealDialog";
import { createServiceSlug, createMechanicSlug } from "@/utils/slugUtils";
import { SaveServiceButton } from "./SaveServiceButton";
import { getOptimizedImageUrl } from "@/utils/imageCompression";
import { VIPBadge } from "./VIPBadge";
import { VIPPlanType } from "@/hooks/useVIPRequests";
import { useLanguage } from "@/i18n/useLanguage";
import { transliterateGeorgianName } from "@/i18n/translations";
import { useServiceTranslation } from "@/i18n/serviceTranslations";

interface ServiceType {
  id: number;
  name: string;
  name_en?: string | null;
  name_ru?: string | null;
  slug?: string | null;
  description: string | null;
  description_en?: string | null;
  description_ru?: string | null;
  estimated_hours: number | null;
  city: string | null;
  district: string | null;
  address: string | null;
  car_brands: string[] | null;
  on_site_service: boolean;
  accepts_card_payment: boolean;
  accepts_cash_payment: boolean;
  rating: number | null;
  review_count: number | null;
  photos: string[] | null;
  vip_status?: VIPPlanType | null;
  vip_until?: string | null;
  is_vip_active?: boolean;
  category: {
    id: number;
    name: string;
  } | null;
  mechanic: {
    id: string;
    display_id?: number;
    first_name: string;
    last_name: string;
    rating: number | null;
    phone_number?: string | null;
  };
}

interface ServiceCardProps {
  service: ServiceType;
  onMapFocus?: () => void;
  priorityImage?: boolean;
}

const ServiceCard = ({ service, onMapFocus, priorityImage = false }: ServiceCardProps) => {
  const navigate = useNavigate();
  const [phoneOpen, setPhoneOpen] = useState(false);
  const { lang, t, lPath, translateCategory, translateCity, translateDistrict } = useLanguage();
  const aiTrans = useServiceTranslation(service.id, lang);

  const localizedCategory = service.category ? translateCategory(service.category.name) : "";
  const mechanicDisplayName = transliterateGeorgianName(
    `${service.mechanic.first_name || ""} ${service.mechanic.last_name || ""}`.trim(),
    lang,
  );
  const localizedName =
    lang === "en"
      ? service.name_en || aiTrans?.name_en || (localizedCategory ? `${localizedCategory} — ${mechanicDisplayName || "FixUp"}` : service.name)
      : lang === "ru"
      ? service.name_ru || aiTrans?.name_ru || (localizedCategory ? `${localizedCategory} — ${mechanicDisplayName || "FixUp"}` : service.name)
      : service.name;
  const localizedDescription =
    lang === "en"
      ? service.description_en || aiTrans?.description_en || null
      : lang === "ru"
      ? service.description_ru || aiTrans?.description_ru || null
      : service.description;

  const handleViewDetails = useCallback(() => {
    const slug = createServiceSlug(service.id, service.name);
    navigate(lPath(`/service/${slug}`));
  }, [service.id, service.name, navigate, lPath]);

  const handleViewMechanic = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const mechanicSlug = createMechanicSlug(
      service.mechanic.display_id || 0,
      service.mechanic.first_name,
      service.mechanic.last_name,
    );
    navigate(`/mechanic/${mechanicSlug}`);
  }, [service.mechanic, navigate]);

  const handlePhoneClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!service.mechanic.phone_number) return;
    // Open the shared contact popup (same as the service detail page) and
    // record the call-intent (phone view).
    trackServicePhone(service.id);
    setPhoneOpen(true);
  };

  const formatLocation = () => {
    const cName = translateCity(service.city);
    const dName = translateDistrict(service.district);
    if (lang === "ka" && service.address) {
      return service.address;
    } else if (cName && dName) {
      return `${cName}, ${dName}`;
    } else if (cName) {
      return cName;
    }
    return t.locationNotSet;
  };

  const formatPhoneNumber = (phone: string) => {
    // Format Georgian phone numbers nicely
    if (phone.startsWith("+995")) {
      return phone.replace("+995", "+995 ").replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4");
    }
    return phone;
  };

  // Check if service has photos and get the first one
  const hasPhotos = service.photos && service.photos.length > 0;
  const mainPhoto = hasPhotos ? service.photos[0] : null;

  const handleCardClick = (e: React.MouseEvent) => {
    // Only trigger map focus if clicking on the card background (not on interactive elements)
    const target = e.target as HTMLElement;
    if (
      !target.closest("button") &&
      !target.closest("h3") &&
      !target.closest('[role="button"]') &&
      !target.closest(".image-container") &&
      onMapFocus
    ) {
      onMapFocus();
    }
  };

  return (
    <Card className="group border-primary/20 hover:border-primary/40 transition-all duration-200 hover:shadow-lg rounded-lg">
      <CardContent className="p-0" onClick={handleCardClick}>
        {/* Main Photo or Placeholder */}
        <div
          className="relative overflow-hidden cursor-pointer image-container rounded-t-lg"
          onClick={handleViewDetails}
        >
          {/* VIP badge wrapper: ყოველთვის ჩასადგომია აქ ფოტოს თავზე */}
          {service.is_vip_active && service.vip_status && (
            <div
              className="absolute top-2 right-2 z-20 pointer-events-auto"
              // დამატებითი სტილები: შეგიძლიათ შეცვალოთ padding და backdrop
            >
              {/* size="sm" ან "xs" — შენს VIPBadge-ის იმპლემენტაციაზეა დამოკიდებული */}
              <VIPBadge vipStatus={service.vip_status} size="sm" />
            </div>
          )}

          {mainPhoto ? (
            <div className="aspect-[4/3] overflow-hidden">
              <LazyImage
                src={getOptimizedImageUrl(mainPhoto, 400, 300, 70, { cropToFit: true })}
                alt={`${localizedName} - ${localizedCategory || (lang === 'en' ? 'Auto Service' : lang === 'ru' ? 'Автосервис' : 'ავტოსერვისი')} | Fixup.ge`}
                width={400}
                height={300}
                priority={priorityImage}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>
          ) : (
            <div className="aspect-[4/3] bg-gradient-to-br from-primary/5 to-primary/10 flex flex-col items-center justify-center border-b border-primary/10">
              <div className="text-primary/30 mb-2">
                <ImageOff size={48} />
              </div>
              <div className="text-primary/60 text-sm font-medium">Fixup.ge</div>
              <div className="text-primary/40 text-xs mt-1">
                {lang === "en" ? "Service Photo" : lang === "ru" ? "Фото сервиса" : "სერვისის ფოტო"}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          {/* Header — name on its own line (single-line, horizontal scroll with
              right fade if long); category on the line below (same behaviour). */}
          <div className="space-y-1.5">
            <div
              onClick={handleViewDetails}
              className="overflow-x-auto cursor-pointer [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ maskImage: "linear-gradient(to right, black 0%, black 90%, transparent 100%)", WebkitMaskImage: "linear-gradient(to right, black 0%, black 90%, transparent 100%)" }}
            >
              <h3 className="font-semibold text-lg text-gray-900 group-hover:text-primary transition-colors whitespace-nowrap">
                {localizedName}
              </h3>
            </div>
            {service.category && (
              <div
                className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ maskImage: "linear-gradient(to right, black 0%, black 92%, transparent 100%)", WebkitMaskImage: "linear-gradient(to right, black 0%, black 92%, transparent 100%)" }}
              >
                <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20 whitespace-nowrap">
                  {localizedCategory}
                </Badge>
              </div>
            )}

            {localizedDescription && <p className="text-sm text-gray-600 line-clamp-2">{localizedDescription}</p>}
          </div>

          {/* Mechanic Info */}
          <div className="flex items-center justify-between py-2 border-t border-gray-100">
            <div className="flex items-center space-x-2">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {mechanicDisplayName}
                </p>
                {service.mechanic.rating && (
                  <div className="flex items-center space-x-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs text-gray-600">{service.mechanic.rating.toFixed(1)}</span>
                  </div>
                )}
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleViewMechanic} className="text-primary hover:bg-primary/5">
              <ExternalLink className="w-3 h-3 mr-1" />
              {t.profile}
            </Button>
          </div>

          {/* Features + location (moved here from above, in place of the
              removed payment badges) */}
          <div className="space-y-2">
            {service.on_site_service && (
              <div>
                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                  <Car className="w-3 h-3 mr-1" />
                  {t.onSite}
                </Badge>
              </div>
            )}
            <div className="flex items-start text-sm text-gray-600">
              <MapPin className="w-4 h-4 mr-1 text-primary flex-shrink-0 mt-0.5" />
              <span className="line-clamp-2">{formatLocation()}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            {/* Save Button */}
            <SaveServiceButton serviceId={service.id} size="icon" showText={false} />

            {/* Call Button */}
            {service.mechanic.phone_number && (
              <Button
                onClick={handlePhoneClick}
                variant="outline"
                className="flex-1 border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700 hover:border-green-600 transition-colors"
              >
                <Phone className="w-4 h-4 mr-2" />
                {t.call}
              </Button>
            )}

            {/* Details Button */}
            <Button asChild className="flex-1 bg-primary hover:bg-primary-light transition-colors">
              <Link onClick={e => e.stopPropagation()} to={lPath(`/service/${createServiceSlug(service.id, service.name)}`)}>{t.details}</Link>
            </Button>
          </div>
        </div>
      </CardContent>

      {phoneOpen && service.mechanic.phone_number && (
        <PhoneRevealDialog
          open={phoneOpen}
          onOpenChange={setPhoneOpen}
          name={mechanicDisplayName}
          city={service.city}
          phone={service.mechanic.phone_number}
        />
      )}
    </Card>
  );
};

export default memo(ServiceCard);
