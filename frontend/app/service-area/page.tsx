"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { getAdminArea, getAdjacentAreas, listServiceAreas } from "@/lib/adminAreaApi";
import { AdminArea, ServiceArea } from "@/types";

const AdminAreaDrawer = dynamic(
  () => import("@/components/ServiceArea/AdminAreaDrawer"),
  { ssr: false },
);
const ServiceAreaMap = dynamic(
  () => import("@/components/ServiceArea/ServiceAreaMap"),
  { ssr: false },
);

export default function ServiceAreaPage() {
  const [selectedAreas, setSelectedAreas] = useState<AdminArea[]>([]);
  const [savedArea, setSavedArea] = useState<ServiceArea | null>(null);
  const [isLoadingGeometry, setIsLoadingGeometry] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [openSidebarSection, setOpenSidebarSection] = useState<"add" | "show" | null>("add");
  const [visibleSavedAreaIds, setVisibleSavedAreaIds] = useState<number[]>([]);
  const knownSavedAreaIds = useRef(new Set<number>());
  const savedAreasQuery = useQuery({
    queryKey: ["service-areas"],
    queryFn: listServiceAreas,
  });

  useEffect(() => {
    if (!savedAreasQuery.data) return;

    const availableIds = new Set(savedAreasQuery.data.map((area) => area.id));
    const newIds = savedAreasQuery.data
      .map((area) => area.id)
      .filter((id) => !knownSavedAreaIds.current.has(id));

    setVisibleSavedAreaIds((current) => [
      ...current.filter((id) => availableIds.has(id)),
      ...newIds,
    ]);
    knownSavedAreaIds.current = availableIds;
  }, [savedAreasQuery.data]);
  const adjacentAreasQuery = useQuery({
    queryKey: ["adjacent-areas", selectedAreas.map((area) => area.id).sort((a, b) => a - b).join(",")],
    queryFn: () => getAdjacentAreas(selectedAreas.map((area) => area.id)),
    enabled: selectedAreas.length > 0,
  });

  useEffect(() => {
    const missingGeometry = selectedAreas.filter((area) => !area.geom);
    if (missingGeometry.length === 0) {
      setIsLoadingGeometry(false);
      return;
    }

    let cancelled = false;

    async function loadMissingGeometry() {
      setIsLoadingGeometry(true);

      const loadedAreas = await Promise.all(
        missingGeometry.map((area) => getAdminArea(area.id).catch(() => area)),
      );

      if (cancelled) return;

      setSelectedAreas((current) =>
        current.map((area) => loadedAreas.find((loaded) => loaded.id === area.id) ?? area),
      );
      setIsLoadingGeometry(false);
    }

    loadMissingGeometry();

    return () => {
      cancelled = true;
    };
  }, [selectedAreas]);

  const handleAddArea = (area: AdminArea) => {
    setSelectedAreas((current) => {
      if (current.some((item) => item.id === area.id)) {
        return current;
      }
      return [...current, area];
    });
  };

  const handleRemoveArea = (id: number) => {
    setSelectedAreas((current) => current.filter((area) => area.id !== id));
  };

  const handleMerged = (serviceArea: ServiceArea) => {
    setSavedArea(serviceArea);
    setSelectedAreas([]);
  };

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col-reverse md:h-[calc(100vh-73px)] md:flex-row">
        <div className="relative flex-1">
          <MapErrorBoundary mapLabel="Service area map">
            <ServiceAreaMap
              selectedAreas={selectedAreas}
              adjacentAreas={adjacentAreasQuery.data ?? []}
              savedArea={savedArea}
              savedAreas={savedAreasQuery.data ?? []}
              visibleSavedAreaIds={visibleSavedAreaIds}
              showSavedAreas={openSidebarSection === "show"}
              isLoading={isLoadingGeometry || adjacentAreasQuery.isFetching}
              onAddArea={handleAddArea}
              onRemoveArea={handleRemoveArea}
            />
          </MapErrorBoundary>
          {savedArea && (
            <div className="absolute left-4 top-4 z-[500] rounded-2xl border border-black/5 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
              <div className="text-sm font-semibold text-slate-900">{savedArea.name} saved</div>
              <div className="text-xs text-slate-500">
                {savedArea.source_ids.length} source areas
              </div>
            </div>
          )}
          <div className="absolute bottom-4 right-4 z-[520] md:hidden">
            <Button kind={BUTTON_KIND.secondary} onClick={() => setIsMobileDrawerOpen(true)}>
              Areas
            </Button>
          </div>
        </div>
        <AdminAreaDrawer
          selectedAreas={selectedAreas}
          onAddArea={handleAddArea}
          onRemoveArea={handleRemoveArea}
          onMerged={handleMerged}
          savedAreas={savedAreasQuery.data ?? []}
          savedAreasLoading={savedAreasQuery.isFetching}
          savedAreasError={savedAreasQuery.isError}
          visibleSavedAreaIds={visibleSavedAreaIds}
          onSavedAreaVisibilityChange={(id, visible) =>
            setVisibleSavedAreaIds((current) =>
              visible ? [...current, id] : current.filter((item) => item !== id),
            )
          }
          openSection={openSidebarSection}
          onOpenSectionChange={setOpenSidebarSection}
          className="hidden md:block"
        />
      </div>
      <Drawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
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
        <AdminAreaDrawer
          selectedAreas={selectedAreas}
          onAddArea={handleAddArea}
          onRemoveArea={handleRemoveArea}
          onMerged={handleMerged}
          savedAreas={savedAreasQuery.data ?? []}
          savedAreasLoading={savedAreasQuery.isFetching}
          savedAreasError={savedAreasQuery.isError}
          visibleSavedAreaIds={visibleSavedAreaIds}
          onSavedAreaVisibilityChange={(id, visible) =>
            setVisibleSavedAreaIds((current) =>
              visible ? [...current, id] : current.filter((item) => item !== id),
            )
          }
          openSection={openSidebarSection}
          onOpenSectionChange={setOpenSidebarSection}
          className="border-b-0 border-l-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
