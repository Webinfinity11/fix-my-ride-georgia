export interface FuelStation {
  id: string;
  name: string;
  brand: FuelBrand;
  latitude: number;
  longitude: number;
  address?: {
    street?: string;
    housenumber?: string;
    city?: string;
    postcode?: string;
  };
  opening_hours?: string;
  phone?: string;
  website?: string;
  fuel_types: {
    diesel: boolean;
    octane_95: boolean;
    octane_98: boolean;
    lpg: boolean;
    cng: boolean;
  };
  services: {
    shop: boolean;
    car_wash: boolean;
    toilets: boolean;
    atm: boolean;
  };
}

export type FuelBrand = 'SOCAR' | 'WISSOL' | 'ROMPETROL' | 'GULF' | 'PORTAL';

// Brand colors for markers
export const brandColors: Record<FuelBrand, string> = {
  'SOCAR': '#00A651',
  'WISSOL': '#E31E24',
  'ROMPETROL': '#FFCC00',
  'GULF': '#FF6B00',
  'PORTAL': '#2E3192',
};

// Brand logos (existing files)
export const brandLogos: Record<FuelBrand, string> = {
  'SOCAR': '/fuel-company-logos/socar-logo.svg',
  'WISSOL': '/fuel-company-logos/wissol-logo.png',
  'ROMPETROL': '/fuel-company-logos/rompetrol-logo.png',
  'GULF': '/fuel-company-logos/gulf-logo.png',
  'PORTAL': '/fuel-company-logos/portal-logo.svg',
};

// Fuel type labels in Georgian
export const fuelTypeLabels: Record<string, string> = {
  'diesel': 'დიზელი',
  'octane_95': '95',
  'octane_98': '98',
  'lpg': 'LPG',
  'cng': 'CNG',
};

// Service labels in Georgian
export const serviceLabels: Record<string, string> = {
  'shop': 'მაღაზია',
  'car_wash': 'სამრეცხაო',
  'toilets': 'ტუალეტი',
  'atm': 'ATM',
};

// Map Georgian brand names to English
export const brandNameMap: Record<string, FuelBrand> = {
  'სოკარი': 'SOCAR',
  'ვისოლი': 'WISSOL',
  'რომპეტროლი': 'ROMPETROL',
  'გალფი': 'GULF',
  'პორტალი': 'PORTAL',
  'SOCAR': 'SOCAR',
  'WISSOL': 'WISSOL',
  'ROMPETROL': 'ROMPETROL',
  'GULF': 'GULF',
  'PORTAL': 'PORTAL',
};

export const getFuelStationColor = (brand: FuelBrand): string => {
  return brandColors[brand] || '#6B7280';
};

export const getFuelStationLogo = (brand: FuelBrand): string => {
  return brandLogos[brand] || '';
};

export const getFuelTypeLabel = (type: string, lang: 'ka' | 'en' | 'ru' = 'ka'): string => {
  if (type === 'diesel') {
    return lang === 'en' ? 'Diesel' : lang === 'ru' ? 'Дизель' : 'დიზელი';
  }
  return fuelTypeLabels[type] || type;
};

const BRAND_DISPLAY_EN: Record<FuelBrand, string> = {
  SOCAR: 'SOCAR',
  WISSOL: 'Wissol',
  ROMPETROL: 'Rompetrol',
  GULF: 'Gulf',
  PORTAL: 'Portal',
};

export const formatStationName = (name: string, brand: FuelBrand, lang: 'ka' | 'en' | 'ru' = 'ka'): string => {
  if (lang === 'ka') return name;
  let cleaned = (name || '')
    .replace(/სოკარი/gi, 'SOCAR')
    .replace(/ვისოლი/gi, 'Wissol')
    .replace(/რომპეტროლი/gi, 'Rompetrol')
    .replace(/გალფი/gi, 'Gulf')
    .replace(/პორტალი/gi, 'Portal')
    .replace(/ბენზინგასამართი სადგური/gi, lang === 'en' ? 'Gas Station' : 'АЗС')
    .trim();
  if (/[ა-ჰ]/.test(cleaned)) {
    const numMatch = cleaned.match(/#\s*\d+|\d+/);
    const suffix = numMatch ? ` ${numMatch[0]}` : '';
    return `${BRAND_DISPLAY_EN[brand] || brand}${suffix}`;
  }
  return cleaned || BRAND_DISPLAY_EN[brand] || brand;
};
