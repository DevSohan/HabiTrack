"use client";

import { useEffect, useMemo } from "react";
import { Spinner } from "baseui/spinner";
import { LatLngTuple, latLngBounds } from "leaflet";
import { Geometry, Position } from "geojson";
import { MapContainer, Polygon as LPolygon, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { isMultiPolygon, isPolygon } from "@/lib/geojsonGuards";
import { AdminArea } from "@/types";

const AREA_COLORS = [
  "#D1495B",
  "#00798C",
  "#30638E",
  "#EDAe49",
  "#66A182",
  "#8E5572",
  "#3C6997",
  "#AA4465",
];

function FitMapToSelected({ areas }: { areas: AdminArea[] }) {
  const map = useMap();

  useEffect(() => {
    const bounds = latLngBounds([]);

    for (const area of areas) {
      const geom = area.geom as Geometry | undefined;
      if (!geom) continue;

      if (isPolygon(geom)) {
        for (const ring of geom.coordinates) {
          for (const [lng, lat] of ring) {
            bounds.extend([lat, lng]);
          }
        }
      }

      if (isMultiPolygon(geom)) {
        for (const polygon of geom.coordinates) {
          for (const ring of polygon) {
            for (const [lng, lat] of ring) {
              bounds.extend([lat, lng]);
            }
          }
        }
      }
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
    }
  }, [areas, map]);

  return null;
}

export default function ServiceAreaMap({
  selectedAreas,
  isLoading,
}: {
  selectedAreas: AdminArea[];
  isLoading: boolean;
}) {
  const renderedAreas = useMemo(
    () => selectedAreas.filter((area) => area.geom),
    [selectedAreas],
  );

  const toLatLng = ([lng, lat]: Position): LatLngTuple => [lat, lng];

  return (
    <div className="relative h-[calc(100vh-73px)] w-full">
      <MapContainer center={[53.5511, 9.9937]} zoom={11} className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <FitMapToSelected areas={renderedAreas} />

        {renderedAreas.map((area, areaIndex) => {
          const geom = area.geom as Geometry;
          const color = AREA_COLORS[areaIndex % AREA_COLORS.length];

          if (isPolygon(geom)) {
            const rings = geom.coordinates.map((ring) => ring.map(toLatLng));
            return (
              <LPolygon
                key={`area-${area.id}`}
                positions={rings}
                pathOptions={{ color, fillColor: color, fillOpacity: 0.25, weight: 2 }}
              >
                <Popup>
                  <strong>{area.name}</strong>
                  <div>Admin level {area.admin_level}</div>
                </Popup>
              </LPolygon>
            );
          }

          if (isMultiPolygon(geom)) {
            return geom.coordinates.map((polygon, polygonIndex) => {
              const rings = polygon.map((ring) => ring.map(toLatLng));
              return (
                <LPolygon
                  key={`area-${area.id}-${polygonIndex}`}
                  positions={rings}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.25, weight: 2 }}
                >
                  <Popup>
                    <strong>{area.name}</strong>
                    <div>Admin level {area.admin_level}</div>
                  </Popup>
                </LPolygon>
              );
            });
          }

          return null;
        })}
      </MapContainer>
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/35 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-full border border-black/10 bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
            <Spinner $size={20} />
            <span>Loading admin areas...</span>
          </div>
        </div>
      )}
    </div>
  );
}
