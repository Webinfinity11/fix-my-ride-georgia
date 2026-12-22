export interface ChargerLocation {
  id: string;
  name_ka: string;
  name_en: string;
  type: ChargerLocationType;
  source: 'emotors' | 'espace' | string;
  status?: 'level2' | 'fast' | string;
  latitude: number;
  longitude: number;
}

export type ChargerLocationType = 
  | 'hotel' 
  | 'shopping' 
  | 'gas_station' 
  | 'business' 
  | 'clinic' 
  | 'hospital'
  | 'recreation'
  | 'university'
  | 'charger'
  | 'fast_charger'
  | string;

// Georgian translations for charger types
export const chargerTypeLabels: Record<string, string> = {
  'hotel': 'სასტუმრო',
  'shopping': 'სავაჭრო ცენტრი',
  'gas_station': 'ბენზინგასამართი',
  'business': 'ბიზნეს ცენტრი',
  'clinic': 'კლინიკა',
  'hospital': 'საავადმყოფო',
  'recreation': 'დასასვენებელი',
  'university': 'უნივერსიტეტი',
  'charger': 'დამტენი',
  'fast_charger': 'სწრაფი დამტენი',
};

export const chargerTypeLabelsEn: Record<string, string> = {
  'hotel': 'Hotel',
  'shopping': 'Shopping Mall',
  'gas_station': 'Gas Station',
  'business': 'Business Center',
  'clinic': 'Clinic',
  'hospital': 'Hospital',
  'recreation': 'Park / Recreation',
  'university': 'University',
  'charger': 'EV Charger',
  'fast_charger': 'DC Fast Charger',
};

export const chargerTypeLabelsRu: Record<string, string> = {
  'hotel': 'Отель',
  'shopping': 'Торговый центр',
  'gas_station': 'АЗС',
  'business': 'Бизнес-центр',
  'clinic': 'Клиника',
  'hospital': 'Больница',
  'recreation': 'Парк / отдых',
  'university': 'Университет',
  'charger': 'EV зарядка',
  'fast_charger': 'Быстрая зарядка',
};

// Colors for different charger types
export const chargerTypeColors: Record<string, string> = {
  'fast_charger': '#16A34A', // Green for fast chargers
  'charger': '#EAB308', // Yellow for regular chargers
  'gas_station': '#EA580C', // Orange
  'hotel': '#8B5CF6', // Purple
  'shopping': '#EC4899', // Pink
  'business': '#3B82F6', // Blue
  'clinic': '#EF4444', // Red
  'hospital': '#EF4444', // Red
  'recreation': '#14B8A6', // Teal
  'university': '#6366F1', // Indigo
};

// Get color for charger type
export const getChargerColor = (type: string): string => {
  return chargerTypeColors[type] || '#EAB308'; // Default yellow
};

// Get label for charger type
export const getChargerTypeLabel = (type: string, lang: 'ka' | 'en' | 'ru' = 'ka'): string => {
  if (lang === 'en') return chargerTypeLabelsEn[type] || chargerTypeLabels[type] || type;
  if (lang === 'ru') return chargerTypeLabelsRu[type] || chargerTypeLabelsEn[type] || chargerTypeLabels[type] || type;
  return chargerTypeLabels[type] || type;
};

export const getChargerDisplayName = (charger: Pick<ChargerLocation, 'name_ka' | 'name_en'>, lang: 'ka' | 'en' | 'ru' = 'ka'): string => {
  if (lang !== 'ka' && charger.name_en && charger.name_en.trim().length > 0) {
    return charger.name_en;
  }
  return charger.name_ka || charger.name_en || '';
};
