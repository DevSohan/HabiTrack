"use client";

import { useEffect, useMemo } from "react";
import { Spinner } from "baseui/spinner";
import { divIcon, latLngBounds } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { buildColorScale } from "@/lib/colorScale";
import { CityDataPoint } from "@/types";
import { DisplayMode } from "@/components/CityMap/ColumnSelector";

function FitMapToCities({ points }: { points: CityDataPoint[] }) {
  const map = useMap();

  useEffect(() => {
    const bounds = latLngBounds([]);
    points.forEach((point) => bounds.extend([point.lat, point.lon]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
    }
  }, [points, map]);

  return null;
}

function formatValue(value: CityDataPoint["value"]) {
  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
      value,
    );
  }
  return value ?? "n/a";
}

export default function CityMapView({
  data,
  displayMode,
  isLoading,
}: {
  data: CityDataPoint[];
  displayMode: DisplayMode;
  isLoading: boolean;
}) {
  const colorScale = useMemo(
    () => buildColorScale(data.map((point) => (typeof point.value === "number" ? point.value : Number(point.value)))),
    [data],
  );

  return (
    <div className="relative h-[calc(100vh-73px)] w-full">
      <MapContainer center={[51.1657, 10.4515]} zoom={6} className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        <FitMapToCities points={data} />

        {data.map((point) => {
          const showLabel = displayMode === "label" || displayMode === "both";
          const showColor = displayMode === "color" || displayMode === "both";
          const backgroundColor = showColor ? colorScale(point.value) : "#ffffff";
          const html = `
            <div class="city-label" style="background:${backgroundColor}; color:${showColor ? "#ffffff" : "#0f172a"};">
              ${showLabel ? `<span class="city-name">${point.name}</span><span class="city-value">${formatValue(point.value)}</span>` : `<span class="city-value">${formatValue(point.value)}</span>`}
            </div>
          `;

          const icon = divIcon({
            className: "city-label-wrapper",
            html,
            iconSize: [150, 52],
            iconAnchor: [75, 26],
          });

          return (
            <Marker key={point.id} position={[point.lat, point.lon]} icon={icon}>
              <Popup>
                <strong>{point.name}</strong>
                <div>{point.state ?? "Unknown state"}</div>
                <div>Value: {formatValue(point.value)}</div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/35 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-full border border-black/10 bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
            <Spinner $size={20} />
            <span>Loading city data...</span>
          </div>
        </div>
      )}
    </div>
  );
}
