import L, { LatLngBounds } from "leaflet";
import type { Geometry, MultiPolygon, Point, Polygon, Position } from "geojson";
import { FeatureResponse } from "@/types";

export function computeBounds(data: FeatureResponse): LatLngBounds {
  const seed = L.latLng(data.lat, data.long);
  const bounds = L.latLngBounds(seed, seed);

  for (const group of data.results ?? []) {
    for (const result of group.results ?? []) {
      const geometry = result.geometry as Geometry | undefined;
      if (!geometry) continue;

      if (geometry.type === "Point") {
        const [lng, lat] = (geometry as Point).coordinates as Position;
        bounds.extend(L.latLng(lat, lng));
        continue;
      }

      if (geometry.type === "Polygon") {
        const coords = (geometry as Polygon).coordinates;
        for (const ring of coords) {
          for (const [lng, lat] of ring) {
            bounds.extend(L.latLng(lat, lng));
          }
        }
        continue;
      }

      if (geometry.type === "MultiPolygon") {
        const coords = (geometry as MultiPolygon).coordinates;
        for (const polygon of coords) {
          for (const ring of polygon) {
            for (const [lng, lat] of ring) {
              bounds.extend(L.latLng(lat, lng));
            }
          }
        }
      }
    }
  }

  return bounds;
}
