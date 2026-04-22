"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import CityMapControls from "@/components/CityMap/CityMapControls";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { getCityData, getColumns } from "@/lib/cityApi";
import { City, CityDataPoint } from "@/types";
import { DisplayMode } from "@/components/CityMap/ColumnSelector";
import { buildLegendBuckets } from "@/lib/colorScale";

const CityMapView = dynamic(() => import("@/components/CityMap/CityMapView"), { ssr: false });
const CityMapLegend = dynamic(() => import("@/components/CityMap/MapLegend"), { ssr: false });

export default function CityMapPage() {
  const [selectedCities, setSelectedCities] = useState<City[]>([]);
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("both");
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);

  const columnsQuery = useQuery({
    queryKey: ["city-columns"],
    queryFn: getColumns,
  });

  const cityDataQuery = useQuery({
    queryKey: ["city-data", selectedCities.map((city) => city.id), selectedColumn],
    queryFn: () => getCityData(selectedCities.map((city) => city.id), selectedColumn as string),
    enabled: selectedCities.length > 0 && Boolean(selectedColumn),
  });

  const cityData = useMemo<CityDataPoint[]>(
    () => cityDataQuery.data ?? [],
    [cityDataQuery.data],
  );

  const legendBuckets = useMemo(
    () =>
      buildLegendBuckets(
        cityData
          .map((point) => (typeof point.value === "number" ? point.value : Number(point.value)))
          .filter((value) => Number.isFinite(value)),
      ),
    [cityData],
  );

  const isMapLoading =
    cityDataQuery.isLoading ||
    cityDataQuery.isFetching ||
    (selectedCities.length > 0 && selectedColumn !== null && columnsQuery.isFetching);

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col md:h-[calc(100vh-73px)] md:flex-row">
        <CityMapControls
          selectedCities={selectedCities}
          onSelectedCitiesChange={setSelectedCities}
          selectedColumn={selectedColumn}
          displayMode={displayMode}
          onDisplayChange={({ column, mode }) => {
            setSelectedColumn(column);
            setDisplayMode(mode);
          }}
          columns={columnsQuery.data ?? []}
          isLoading={cityDataQuery.isFetching}
          className="hidden md:block"
        />

        <div className="relative flex-1">
          <MapErrorBoundary mapLabel="City map">
            <CityMapView data={cityData} displayMode={displayMode} isLoading={isMapLoading} />
          </MapErrorBoundary>
          {(displayMode === "color" || displayMode === "both") && selectedColumn && (
            <CityMapLegend buckets={legendBuckets} />
          )}
          <div className="absolute bottom-4 right-4 z-[520] md:hidden">
            <Button kind={BUTTON_KIND.secondary} onClick={() => setIsMobileControlsOpen(true)}>
              Map Controls
            </Button>
          </div>
        </div>
      </div>
      <Drawer
        isOpen={isMobileControlsOpen}
        onClose={() => setIsMobileControlsOpen(false)}
        anchor={ANCHOR.bottom}
        size="auto"
        closeable
        animate
        autoFocus
        showBackdrop
        overrides={{
          DrawerContainer: {
            style: {
              maxHeight: "85vh",
            },
          },
          DrawerBody: {
            style: {
              paddingTop: "0px",
              paddingRight: "0px",
              paddingBottom: "0px",
              paddingLeft: "0px",
              borderTopLeftRadius: "24px",
              borderTopRightRadius: "24px",
              overflow: "hidden",
            },
          },
        }}
      >
        <CityMapControls
          selectedCities={selectedCities}
          onSelectedCitiesChange={setSelectedCities}
          selectedColumn={selectedColumn}
          displayMode={displayMode}
          onDisplayChange={({ column, mode }) => {
            setSelectedColumn(column);
            setDisplayMode(mode);
          }}
          columns={columnsQuery.data ?? []}
          isLoading={cityDataQuery.isFetching}
          className="border-b-0 border-r-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
