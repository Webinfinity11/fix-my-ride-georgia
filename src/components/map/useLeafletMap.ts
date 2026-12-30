import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { groupPins } from "./pinGroups";
import type { SiteLang } from "@/i18n/translations";
import type { MapPin } from "./mapPins";
import "leaflet/dist/leaflet.css";
import "./mapPins.css";

type Runtime = { L: typeof import("leaflet"); map: LeafletMap };
type VisiblePin = { marker: Marker; items: MapPin[] };
const popupOptions = { maxWidth: 270, maxHeight: 290, autoPanPadding: [12, 32] as [number, number] };

export function useLeafletMap(pins: MapPin[], selected: string | null, lang: SiteLang) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const visible = useRef(new Map<string, VisiblePin>());

  useEffect(() => {
    const container = mapRef.current;
    // A captured Leaflet DOM has no working event handlers. Keep the list,
    // links and location counts in HTML and load the map on the client.
    if (!container || window.__fixupPrerenderCapture) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    const markers = visible.current;
    import("leaflet").then(L => {
      if (disposed) return;
      map = L.map(container, { fadeAnimation: false }).setView([41.7151, 44.8271], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      observer = new ResizeObserver(() => map?.invalidateSize({pan: false}));
      observer.observe(container);
      setRuntime({ L, map });
    }).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      markers.clear();
      map?.remove();
    };
  }, [attempt]);

  useEffect(() => {
    if (!runtime) return;
    const { map, L } = runtime;
    const markers = visible.current;
    // A popup opened from a group is independent of its original marker.
    // Drop it as well when changing filters or the active dataset.
    map.closePopup();
    let zoom = -1;
    let groups: ReturnType<typeof groupPins> = [];
    const sync = () => {
      if (zoom !== map.getZoom()) {
        zoom = map.getZoom();
        groups = groupPins(pins, position => map.project(position), zoom);
      }
      const bounds = map.getBounds().pad(0.2);
      const wanted = new Set<string>();
      for (const group of groups) {
        const { position, items } = group;
        if (!bounds.contains(position)) continue;
        const single = items.length === 1;
        const pin = items[0];
        const key = single ? pin.key : group.key;
        wanted.add(key);
        const previous = markers.get(key);
        if (previous && (previous.items === items || (single && previous.items[0] === pin))) continue;
        previous?.marker.remove();
        const { size, html } = single ? pin.icon() :
          {size: 38, html: `<span class="pin-count">${items.length}</span>`};
        const label = single ? pin.label : items.length + (lang === "ka" ? " ობიექტი" : lang === "ru" ? " объектов" : " locations");
        const marker = L.marker(position, {
          title: label,
          icon: L.divIcon({
            html, className: "fixup-pin", iconSize: [size, size],
            iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2],
          }),
        }).addTo(map);
        marker.getElement()?.setAttribute("aria-label", label);
        if (single) {
          marker.bindPopup(pin.popup, popupOptions).on("click", pin.select);
        } else if (zoom < 16 && items.some(item => !L.latLng(item.position).equals(pin.position))) {
          marker.on("click", () => map.setView(position, Math.min(zoom + 2, 16)));
        } else {
          // Several workshops can share an address, even at maximum zoom.
          marker.bindPopup(() => {
            const list = document.createElement("div");
            for (const item of items) {
              const button = document.createElement("button");
              button.className = "pin-choice";
              button.textContent = item.label;
              button.onclick = () => {
                item.select();
                map.openPopup(item.popup(), item.position, popupOptions);
              };
              list.append(button);
            }
            return list;
          }, popupOptions);
        }
        markers.set(key, { items, marker });
      }
      for (const [key, entry] of markers) {
        if (!wanted.has(key)) {
          entry.marker.remove();
          markers.delete(key);
        }
      }
    };
    sync();
    map.on("moveend resize", sync);
    return () => { map.off("moveend resize", sync); };
  }, [runtime, pins, lang]);

  useEffect(() => {
    if (!runtime || !selected) return;
    const markers = visible.current;
    const highlight = () => {
      const marker = markers.get(selected)?.marker;
      marker?.getElement()?.classList.add("is-selected");
      marker?.setZIndexOffset(1000);
    };
    highlight();
    runtime.map.on("moveend resize", highlight);
    return () => {
      runtime.map.off("moveend resize", highlight);
      const marker = markers.get(selected)?.marker;
      marker?.getElement()?.classList.remove("is-selected");
      marker?.setZIndexOffset(0);
    };
  }, [runtime, selected, pins]);

  function focus(key: string, latitude: number, longitude: number) {
    if (!runtime) return;
    runtime.map.setView([latitude, longitude], 16, { animate: false });
    const entry = visible.current.get(key);
    if (entry) entry.marker.openPopup();
    else {
      const pin = pins.find(item => item.key === key);
      if (pin) runtime.map.openPopup(pin.popup(), pin.position, popupOptions);
    }
  }

  return {
    mapRef, map: runtime?.map, focus, failed,
    retry: () => { setFailed(false); setAttempt(current => current + 1); },
  };
}
