import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useFuelStations } from "@/hooks/useFuelStations";
import { useChargers } from "@/hooks/useChargers";

/**
 * Mini version of the /map page for the homepage bento tile. Raw Leaflet
 * (react-leaflet v5 needs React 19) + lazy-loaded so it stays out of the initial
 * bundle. Shows real pins for the active layer — mechanics, fuel stations, or
 * EV chargers — and re-renders markers when the layer changes.
 */
export type MapLayer = "mechanic" | "fuel" | "ev";

const COLORS: Record<MapLayer, string> = {
  mechanic: "#1F3D6B", // brand
  fuel: "#F26B2D", // accent
  ev: "#12B76A", // success
};

type Pt = [number, number];

const MiniServiceMap = ({ layer }: { layer: MapLayer }) => {
  const ref = useRef<HTMLDivElement>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);

  const { stations } = useFuelStations(layer === "fuel");
  const { chargers } = useChargers(layer === "ev");

  const { data: services = [] } = useQuery({
    queryKey: ["public-mini-map-services"],
    enabled: layer === "mechanic",
    staleTime: 60_000,
    queryFn: async (): Promise<Pt[]> => {
      const { data, error } = await supabase
        .from("mechanic_services")
        .select("latitude, longitude")
        .eq("is_active", true)
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .limit(200);
      if (error) throw error;
      return (data || [])
        .filter(s => s.latitude && s.longitude)
        .map(s => [s.latitude!, s.longitude!] as Pt);
    },
  });

  // The whole widget is already lazy. Its boundary also handles a missing Leaflet bundle.
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([41.72, 44.83], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    groupRef.current = L.layerGroup().addTo(map);
    const timer = setTimeout(() => map.invalidateSize(), 120);
    return () => {
      clearTimeout(timer);
      groupRef.current = null;
      map.remove();
    };
  }, []);

  // Draw markers for the active layer whenever it (or its data) changes.
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.clearLayers();
    const pts: Pt[] =
      layer === "mechanic"
        ? services
        : layer === "fuel"
          ? (stations ?? []).filter((s) => s.latitude && s.longitude).map((s) => [s.latitude, s.longitude] as Pt)
          : (chargers ?? []).filter((c) => c.latitude && c.longitude).map((c) => [c.latitude, c.longitude] as Pt);
    const color = COLORS[layer];
    pts.forEach((p) =>
      L.circleMarker(p, { radius: 4, color: "#ffffff", weight: 1.5, fillColor: color, fillOpacity: 1 }).addTo(group),
    );
  }, [layer, services, stations, chargers]);

  return <div ref={ref} className="absolute inset-0 h-full w-full" style={{ background: "#E8ECF3" }} />;
};

export default MiniServiceMap;
