"use client";

import Skeleton from "baseui/skeleton/skeleton";
import { City, ColumnInfo } from "@/types";
import CitySelector from "@/components/CityMap/CitySelector";
import ColumnSelector, { DisplayMode } from "@/components/CityMap/ColumnSelector";

interface CityMapControlsProps {
  selectedCities: City[];
  onSelectedCitiesChange: (cities: City[]) => void;
  selectedColumn: string | null;
  displayMode: DisplayMode;
  onDisplayChange: (payload: { column: string | null; mode: DisplayMode }) => void;
  columns: ColumnInfo[];
  isLoading: boolean;
  className?: string;
}

export default function CityMapControls({
  selectedCities,
  onSelectedCitiesChange,
  selectedColumn,
  displayMode,
  onDisplayChange,
  columns,
  isLoading,
  className,
}: CityMapControlsProps) {
  return (
    <aside
      className={[
        "w-full border-b border-black/5 bg-white/85 p-5 backdrop-blur",
        "md:h-[calc(100vh-73px)] md:w-[24rem] md:overflow-y-auto md:border-b-0 md:border-r",
        className ?? "",
      ].join(" ")}
    >
      <div className="space-y-6">
        <CitySelector selectedCities={selectedCities} onChange={onSelectedCitiesChange} />
        <ColumnSelector
          columns={columns}
          selectedColumn={selectedColumn}
          displayMode={displayMode}
          onChange={onDisplayChange}
        />
        {isLoading && (
          <div className="space-y-2">
            <Skeleton animation rows={1} height="16px" width="65%" />
            <Skeleton animation rows={1} height="16px" width="45%" />
          </div>
        )}
      </div>
    </aside>
  );
}
