"use client";

import { ReactNode, useEffect, useMemo, useState } from "react";
import { Spinner } from "baseui/spinner";
import { LatLngTuple, PathOptions, latLngBounds } from "leaflet";
import { Geometry, Position } from "geojson";
import { MapContainer, Polygon as LPolygon, Popup, Tooltip, useMap, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import BasemapControl from "@/components/BasemapControl";
import { isMultiPolygon, isPolygon } from "@/lib/geojsonGuards";
import { AdminArea, ServiceArea } from "@/types";

const SELECTED_STYLE = {
  color: "#16a34a",
  fillColor: "#22c55e",
  fillOpacity: 0.45,
  weight: 2,
};

const SAVED_STYLE = {
  color: "#16a34a",
  fillColor: "#22c55e",
  fillOpacity: 0.55,
  weight: 2,
};

const SAVED_AREAS_STYLE = {
  color: "#2563eb",
  fillColor: "#3b82f6",
  fillOpacity: 0.25,
  weight: 2,
  bubblingMouseEvents: false,
  className: "saved-service-area",
};

function FitMapToAreas({ areas }: { areas: Array<AdminArea | ServiceArea> }) {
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
  adjacentAreas,
  savedArea,
  savedAreas,
  visibleSavedAreaIds,
  showSavedAreas,
  isLoading,
  onAddArea,
  onRemoveArea,
}: {
  selectedAreas: AdminArea[];
  adjacentAreas: AdminArea[];
  savedArea: ServiceArea | null;
  savedAreas: ServiceArea[];
  visibleSavedAreaIds: number[];
  showSavedAreas: boolean;
  isLoading: boolean;
  onAddArea: (area: AdminArea) => void;
  onRemoveArea: (id: number) => void;
}) {
  const [hoveredAdjacentId, setHoveredAdjacentId] = useState<number | null>(null);
  const [visibleAdminLevels, setVisibleAdminLevels] = useState<number[]>([]);

  const availableAdminLevels = useMemo(
    () =>
      Array.from(
        new Set(
          [...selectedAreas, ...adjacentAreas]
            .map((area) => area.admin_level)
            .filter((level): level is number => level !== undefined),
        ),
      ).sort((a, b) => a - b),
    [adjacentAreas, selectedAreas],
  );

  useEffect(() => {
    if (selectedAreas.length === 0) {
      setVisibleAdminLevels([]);
      return;
    }

    setVisibleAdminLevels((current) => {
      const stillAvailable = current.filter((level) => availableAdminLevels.includes(level));
      if (stillAvailable.length > 0) {
        return stillAvailable;
      }

      const inputAdminLevel = selectedAreas[0]?.admin_level;
      const defaultLevel = inputAdminLevel ?? availableAdminLevels[0];
      return defaultLevel === undefined ? [] : [defaultLevel];
    });
  }, [availableAdminLevels, selectedAreas]);

  const renderedAreas = useMemo(
    () => selectedAreas.filter((area) => area.geom),
    [selectedAreas],
  );
  const renderedAdjacentAreas = useMemo(
    () =>
      adjacentAreas.filter(
        (area) =>
          area.geom &&
          !selectedAreas.some((selected) => selected.id === area.id) &&
          area.admin_level !== undefined &&
          visibleAdminLevels.includes(area.admin_level),
      ),
    [adjacentAreas, selectedAreas, visibleAdminLevels],
  );
  const fitAreas = useMemo(() => {
    if (showSavedAreas) {
      return savedAreas.filter(
        (area) => area.geom && visibleSavedAreaIds.includes(area.id),
      );
    }
    if (renderedAreas.length > 0) {
      return renderedAreas;
    }
    return savedArea?.geom ? [savedArea] : [];
  }, [renderedAreas, savedArea, savedAreas, showSavedAreas, visibleSavedAreaIds]);

  const toLatLng = ([lng, lat]: Position): LatLngTuple => [lat, lng];

  const renderGeometry = (
    area: AdminArea | ServiceArea,
    keyPrefix: string,
    pathOptions: PathOptions,
    popupLabel?: string,
    tooltipContent?: ReactNode,
    events?: {
      click?: () => void;
      mouseover?: () => void;
      mouseout?: () => void;
    },
    showPopup = true,
  ) => {
    const geom = area.geom as Geometry;

    if (isPolygon(geom)) {
      const rings = geom.coordinates.map((ring) => ring.map(toLatLng));
      return (
        <LPolygon
          key={`${keyPrefix}-${area.id}`}
          positions={rings}
          pathOptions={pathOptions}
          eventHandlers={events}
        >
          {showPopup ? (
            <Popup>
              <strong>{area.name}</strong>
              {popupLabel ? <div>{popupLabel}</div> : null}
            </Popup>
          ) : null}
          {tooltipContent ? <Tooltip sticky>{tooltipContent}</Tooltip> : null}
        </LPolygon>
      );
    }

    if (isMultiPolygon(geom)) {
      return geom.coordinates.map((polygon, polygonIndex) => {
        const rings = polygon.map((ring) => ring.map(toLatLng));
        return (
          <LPolygon
            key={`${keyPrefix}-${area.id}-${polygonIndex}`}
            positions={rings}
            pathOptions={pathOptions}
            eventHandlers={events}
          >
            {showPopup ? (
              <Popup>
                <strong>{area.name}</strong>
                {popupLabel ? <div>{popupLabel}</div> : null}
              </Popup>
            ) : null}
            {tooltipContent ? <Tooltip sticky>{tooltipContent}</Tooltip> : null}
          </LPolygon>
        );
      });
    }

    return null;
  };

  return (
    <div className="relative h-[calc(100vh-73px)] w-full">
      <MapContainer
        center={[53.5511, 9.9937]}
        zoom={11}
        zoomControl={false}
        className="h-full w-full"
      >
        <ZoomControl position="bottomright" />
        <BasemapControl />
        <FitMapToAreas areas={fitAreas} />

        {!showSavedAreas && savedArea?.geom
          ? renderGeometry(savedArea, "saved", SAVED_STYLE, `${savedArea.source_ids.length} source areas`)
          : null}

        {showSavedAreas
          ? savedAreas
              .filter((area) => area.geom && visibleSavedAreaIds.includes(area.id))
              .map((area) =>
                renderGeometry(
                  area,
                  "saved-area",
                  SAVED_AREAS_STYLE,
                  `${area.source_ids.length} source areas`,
                  <div>
                    <strong>{area.name}</strong>
                    <div>
                      Sources: {area.source_names.length > 0 ? area.source_names.join(", ") : "Unknown"}
                    </div>
                  </div>,
                  {
                    click: () => {
                      const activeElement = document.activeElement;
                      if (activeElement instanceof HTMLElement) activeElement.blur();
                    },
                  },
                  false,
                ),
              )
          : null}

        {renderedAdjacentAreas.map((area) =>
          renderGeometry(
            area,
            "adjacent",
            {
              color: "#dc2626",
              fillColor: "#ef4444",
              fillOpacity: hoveredAdjacentId === area.id ? 0.4 : 0.2,
              weight: 2,
            },
            "Adjacent area",
            undefined,
            {
              click: () => onAddArea(area),
              mouseover: () => setHoveredAdjacentId(area.id),
              mouseout: () => setHoveredAdjacentId((current) => (current === area.id ? null : current)),
            },
          ),
        )}

        {renderedAreas.map((area) =>
          renderGeometry(
            area,
            "selected",
            SELECTED_STYLE,
            area.admin_level ? `Admin level ${area.admin_level}` : undefined,
            undefined,
            { click: () => onRemoveArea(area.id) },
          ),
        )}
      </MapContainer>
      {availableAdminLevels.length > 0 && (
        <fieldset className="absolute right-4 top-16 z-[1000] rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-slate-800 shadow-md">
          <legend className="sr-only">Visible admin levels</legend>
          <div className="mb-1 font-semibold">Admin levels</div>
          <div className="flex flex-col gap-1">
            {availableAdminLevels.map((level) => (
              <label key={level} className="flex cursor-pointer items-center gap-2 py-0.5">
                <input
                  type="checkbox"
                  checked={visibleAdminLevels.includes(level)}
                  onChange={(event) =>
                    setVisibleAdminLevels((current) =>
                      event.target.checked
                        ? [...current, level].sort((a, b) => a - b)
                        : current.filter((item) => item !== level),
                    )
                  }
                  className="h-3.5 w-3.5 accent-emerald-600"
                />
                <span>Level {level}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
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
