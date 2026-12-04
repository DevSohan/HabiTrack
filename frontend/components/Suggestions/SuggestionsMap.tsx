"use client";

import { useEffect, useMemo } from "react";
import L, { DivIcon, latLngBounds } from "leaflet";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import BasemapControl from "@/components/BasemapControl";
import { PropertyScoreResult, SuggestionsResponse } from "@/types";

function createPropertyIcon(color: string): DivIcon {
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 6px 16px rgba(15,23,42,0.2);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

const recommendedIcon = createPropertyIcon("#22c55e");
const optionalIcon = createPropertyIcon("#f59e0b");

function FitMapToProperties({
  result,
  focusedProperty,
}: {
  result: SuggestionsResponse | null;
  focusedProperty: PropertyScoreResult | null;
}) {
  const map = useMap();

  const allProperties = useMemo(() => {
    if (!result) return [];
    return [...result.recommended, ...result.optional];
  }, [result]);

  useEffect(() => {
    if (focusedProperty) {
      map.flyTo([focusedProperty.lat, focusedProperty.lon], 15, { duration: 0.75 });
      return;
    }

    if (allProperties.length === 0) {
      return;
    }

    const bounds = latLngBounds(allProperties.map((property) => [property.lat, property.lon]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [allProperties, focusedProperty, map]);

  return null;
}

export default function SuggestionsMap({
  result,
  focusedProperty,
  onFocusProperty,
}: {
  result: SuggestionsResponse | null;
  focusedProperty: PropertyScoreResult | null;
  onFocusProperty: (property: PropertyScoreResult) => void;
}) {
  const properties = result ? [...result.recommended, ...result.optional] : [];

  return (
    <div className="relative h-[calc(100vh-73px)] w-full overflow-hidden">
      <MapContainer center={[53.5511, 9.9937]} zoom={11} className="h-full w-full">
        <BasemapControl />
        <FitMapToProperties result={result} focusedProperty={focusedProperty} />

        {properties.map((property) => (
          <Marker
            key={property.gml_id}
            position={[property.lat, property.lon]}
            icon={property.tier === "recommended" ? recommendedIcon : optionalIcon}
            eventHandlers={{
              click: () => onFocusProperty(property),
            }}
          >
            <Popup>
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900">{property.gml_id}</div>
                <div className="text-xs uppercase tracking-[0.12em] text-slate-500">
                  {property.property_type}
                </div>
                <div className="text-sm text-slate-700">
                  {property.integration_score} / 100
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
