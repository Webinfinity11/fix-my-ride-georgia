import type { MapPin } from "./mapPins";

// Anchor cells to world pixels so a small pan doesn't regroup the same street.
export function groupPins(pins: MapPin[], project: (position: [number, number]) => {x: number; y: number}, zoom: number) {
  const groups = new Map<string, MapPin[]>();
  const cell = zoom < 14 ? 58 : 40;
  for (const pin of pins) {
    const {x, y} = project(pin.position);
    const key = [zoom, Math.floor(x / cell), Math.floor(y / cell)].join(":");
    const group = groups.get(key);
    if (group) group.push(pin);
    else groups.set(key, [pin]);
  }
  return [...groups].map(([key, items]) => {
    const position: [number, number] = [0, 0];
    for (const {position: [lat, lng]} of items) {
      position[0] += lat / items.length;
      position[1] += lng / items.length;
    }
    return { key, items, position };
  });
}
