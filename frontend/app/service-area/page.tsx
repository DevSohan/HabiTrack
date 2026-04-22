"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { getAdminArea } from "@/lib/adminAreaApi";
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
  const [lastMerged, setLastMerged] = useState<ServiceArea | null>(null);
  const [isLoadingGeometry, setIsLoadingGeometry] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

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
    setLastMerged(serviceArea);
    setSelectedAreas([]);
  };

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col-reverse md:h-[calc(100vh-73px)] md:flex-row">
        <div className="relative flex-1">
          <MapErrorBoundary mapLabel="Service area map">
            <ServiceAreaMap selectedAreas={selectedAreas} isLoading={isLoadingGeometry} />
          </MapErrorBoundary>
          {lastMerged && (
            <div className="absolute left-4 top-4 z-[500] rounded-2xl border border-black/5 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
              <div className="text-sm font-semibold text-slate-900">{lastMerged.name} saved</div>
              <div className="text-xs text-slate-500">
                {lastMerged.source_ids.length} source areas
                {lastMerged.admin_level ? ` · level ${lastMerged.admin_level}` : ""}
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
          className="border-b-0 border-l-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
