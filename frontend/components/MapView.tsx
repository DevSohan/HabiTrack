"use client";

import { useEffect } from "react";
import { Spinner } from "baseui/spinner";
import { LatLngTuple, latLngBounds, PathOptions } from "leaflet";
import type { Geometry, Position } from "geojson";
import { MapContainer, Marker, Polygon as LPolygon, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { FEATURE_COLORS } from "@/lib/featureColors";
import { computeBounds } from "@/lib/computeBounds";
import { getFeatureLabel } from "@/lib/getFeatureLabel";
import { getIconByFeature } from "@/lib/getIconByFeature";
import { getPathOptionsByKlasse } from "@/lib/getPathOptionsByKlasse";
import { isMultiPolygon, isPoint, isPolygon } from "@/lib/geojsonGuards";
import { FeatureResponse, FeatureResult, FeatureType } from "@/types";

function FitMapToResponses({ responses }: { responses: FeatureResponse[] }) {
  const map = useMap();

  useEffect(() => {
    if (responses.length === 0) return;

    const mergedBounds = latLngBounds([]);
    for (const response of responses) {
      const bounds = computeBounds(response);
      if (bounds.isValid()) {
        mergedBounds.extend(bounds);
      }
    }

    if (mergedBounds.isValid()) {
      map.flyToBounds(mergedBounds, { padding: [50, 50], maxZoom: 16 });
      return;
    }

    const first = responses[0];
    map.setView([first.lat, first.long], 13);
  }, [responses, map]);

  return null;
}

function getPolygonPathOptions(result: FeatureResult, feature: FeatureType): PathOptions {
  if (feature === "noise_levels") {
    return {
      ...getPathOptionsByKlasse(result),
      fillOpacity: 0.35,
    };
  }

  const color = FEATURE_COLORS[feature];
  return {
    color,
    fillColor: color,
    fillOpacity: 0.25,
    weight: 2,
  };
}

export default function MapView({
  responses,
  fallbackCenter,
  isLoading,
}: {
  responses: FeatureResponse[];
  fallbackCenter: { lat: number; long: number };
  isLoading: boolean;
}) {
  const primaryResponse = responses[0];
  const centerLat = primaryResponse?.lat ?? fallbackCenter.lat;
  const centerLong = primaryResponse?.long ?? fallbackCenter.long;
  const toLatLng = ([lng, lat]: Position): LatLngTuple => [lat, lng];

  return (
    <div className="relative h-[calc(100vh-73px)] w-full overflow-hidden">
      <MapContainer center={[centerLat, centerLong]} zoom={13} className="h-full w-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />

        <FitMapToResponses responses={responses} />

        {primaryResponse && (
          <Marker position={[primaryResponse.lat, primaryResponse.long]} icon={getIconByFeature("home")}>
            <Popup>
              <div>
                <div>
                  <strong>Address</strong>
                </div>
                <div>
                  {primaryResponse.street} {primaryResponse.house_number}, {primaryResponse.zip_code}{" "}
                  {primaryResponse.city}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {!isLoading &&
          responses.flatMap((response) =>
            response.results.flatMap((group) =>
              group.results.flatMap((result, index) => {
                const geometry = result.geometry as Geometry | undefined;
                if (!geometry) return [];

                if (isPoint(geometry)) {
                  const [lng, lat] = geometry.coordinates;
                  return (
                    <Marker
                      key={`${group.feature}-marker-${index}`}
                      position={[lat, lng]}
                      icon={getIconByFeature(group.feature, {
                        lines: "lineshortcat" in result ? result.lineshortcat : undefined,
                      })}
                    >
                      <Popup>
                        <strong>{getFeatureLabel(result)}</strong>
                      </Popup>
                    </Marker>
                  );
                }

                if (isPolygon(geometry)) {
                  const rings = geometry.coordinates.map((ring) => ring.map(toLatLng));
                  return (
                    <LPolygon
                      key={`${group.feature}-polygon-${index}`}
                      pathOptions={getPolygonPathOptions(result, group.feature as FeatureType)}
                      positions={rings}
                    >
                      <Popup>
                        <strong>{getFeatureLabel(result)}</strong>
                      </Popup>
                    </LPolygon>
                  );
                }

                if (isMultiPolygon(geometry)) {
                  return geometry.coordinates.map((polygon, polygonIndex) => {
                    const rings = polygon.map((ring) => ring.map(toLatLng));
                    return (
                      <LPolygon
                        key={`${group.feature}-multipolygon-${index}-${polygonIndex}`}
                        pathOptions={getPolygonPathOptions(result, group.feature as FeatureType)}
                        positions={rings}
                      >
                        <Popup>
                          <strong>{getFeatureLabel(result)}</strong>
                        </Popup>
                      </LPolygon>
                    );
                  });
                }

                return [];
              }),
            ),
          )}
      </MapContainer>
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center bg-white/35 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-full border border-black/10 bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
            <Spinner $size={20} />
            <span>Loading layers...</span>
          </div>
        </div>
      )}
    </div>
  );
}
