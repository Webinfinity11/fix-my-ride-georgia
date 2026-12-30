import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChargerLocation } from "@/types/charger";

const emptyRows: ChargerLocation[] = [];

interface GeoJSONFeature {
  type: 'Feature';
  properties: {
    name_ka?: string;
    name_en?: string;
    type?: string;
    source?: string;
    status?: string;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
}

interface GeoJSONData {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

const transformFeature = (feature: GeoJSONFeature, index: number): ChargerLocation => {
  const { properties, geometry } = feature;
  
  return {
    id: `charger-${index}`,
    name_ka: properties.name_ka || 'უცნობი დამტენი',
    name_en: properties.name_en || 'Unknown Charger',
    type: properties.type || 'charger',
    source: properties.source || 'unknown',
    status: properties.status,
    longitude: geometry.coordinates[0],
    latitude: geometry.coordinates[1],
  };
};

const fetchChargers = async (): Promise<ChargerLocation[]> => {
  const response = await fetch('/data/chargers.geojson');
  if (!response.ok) {
    throw new Error('Failed to fetch chargers data');
  }
  const geojson: GeoJSONData = await response.json();
  
  return geojson.features
    .filter(feature => feature.geometry?.type === 'Point' && feature.geometry?.coordinates)
    .map(transformFeature);
};

declare global { interface Window { __fixupChargerSnapshotCapture?: ChargerLocation[] } }
function readChargersSnapshot(): ChargerLocation[] | undefined {
  if (document.documentElement.dataset.ssg !== '/map/chargers') return undefined;
  try {
    const rows = JSON.parse(document.getElementById('chargers-initial-data')?.textContent ?? 'null');
    return Array.isArray(rows) && rows.every(row => Number.isFinite(row.latitude) && Number.isFinite(row.longitude)) ? rows : undefined;
  } catch { return undefined; }
}

export const useChargers = (enabled = true) => {
  const query = useQuery({
    enabled,
    queryKey: ['chargers'],
    queryFn: fetchChargers,
    initialData: readChargersSnapshot,
    // Packaged with this build, like the GeoJSON itself.
    staleTime: 1000 * 60 * 60, // 1 hour - static data
    gcTime: 1000 * 60 * 60 * 24, // 24 hours cache
  });

  useEffect(() => {
    if (window.__fixupPrerenderCapture && query.data?.length) window.__fixupChargerSnapshotCapture = query.data;
  }, [query.data]);
  return {
    chargers: query.data ?? emptyRows,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    hasData: query.data !== undefined,
  };
};
