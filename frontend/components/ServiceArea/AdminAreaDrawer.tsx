"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "baseui/button";
import { Input } from "baseui/input";
import { searchAdminAreas, mergeServiceArea } from "@/lib/adminAreaApi";
import { AdminArea, ServiceArea } from "@/types";

interface AdminAreaDrawerProps {
  selectedAreas: AdminArea[];
  onAddArea: (area: AdminArea) => void;
  onRemoveArea: (id: number) => void;
  onMerged: (serviceArea: ServiceArea) => void;
  savedAreas: ServiceArea[];
  savedAreasLoading: boolean;
  savedAreasError: boolean;
  visibleSavedAreaIds: number[];
  onSavedAreaVisibilityChange: (id: number, visible: boolean) => void;
  openSection: "add" | "show" | null;
  onOpenSectionChange: (section: "add" | "show" | null) => void;
  className?: string;
}

export default function AdminAreaDrawer({
  selectedAreas,
  onAddArea,
  onRemoveArea,
  onMerged,
  savedAreas,
  savedAreasLoading,
  savedAreasError,
  visibleSavedAreaIds,
  onSavedAreaVisibilityChange,
  openSection,
  onOpenSectionChange,
  className,
}: AdminAreaDrawerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [serviceAreaName, setServiceAreaName] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 400);
    return () => window.clearTimeout(timeout);
  }, [searchTerm]);

  const searchQuery = useQuery({
    queryKey: ["admin-area-search", debouncedSearch],
    queryFn: () => searchAdminAreas(debouncedSearch),
    enabled: debouncedSearch.length > 0,
  });

  const mergeMutation = useMutation({
    mutationFn: () => mergeServiceArea(serviceAreaName.trim(), selectedAreas.map((area) => area.id)),
    onSuccess: (serviceArea) => {
      onMerged(serviceArea);
      setServiceAreaName("");
      void queryClient.invalidateQueries({ queryKey: ["service-areas"] });
    },
  });

  const selectedIds = useMemo(() => new Set(selectedAreas.map((area) => area.id)), [selectedAreas]);

  return (
    <aside
      className={[
        "w-full border-b border-black/5 bg-white/85 p-5 backdrop-blur md:h-[calc(100vh-73px)] md:w-[24rem] md:overflow-y-auto md:border-b-0 md:border-l",
        className ?? "",
      ].join(" ")}
    >
      <div className="space-y-3">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-slate-900"
            aria-expanded={openSection === "add"}
            aria-controls="add-service-area-content"
            onClick={() => onOpenSectionChange(openSection === "add" ? null : "add")}
          >
            <span>Add service area</span>
            <span aria-hidden="true">{openSection === "add" ? "−" : "+"}</span>
          </button>
          {openSection === "add" && (
          <div id="add-service-area-content" className="border-t border-slate-100 px-4 pb-4">
          <div className="space-y-6 py-2">
          <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Search Service Areas
          </p>
          <div className="mt-3 space-y-3">
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search Hamburg, Harburg, Altona..."
              clearOnEscape
            />
          </div>

          <div className="mt-4 space-y-2">
            {searchQuery.isFetching && (
              <p className="text-sm text-slate-500">Searching admin areas...</p>
            )}
            {searchQuery.data?.map((area) => {
              const alreadySelected = selectedIds.has(area.id);
              return (
                <button
                  key={area.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-2xl border border-black/5 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => onAddArea(area)}
                  disabled={alreadySelected}
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{area.name}</div>
                    {area.admin_level ? (
                      <div className="text-xs text-slate-500">Admin level {area.admin_level}</div>
                    ) : null}
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {alreadySelected ? "Selected" : "Add"}
                  </span>
                </button>
              );
            })}
            {!searchQuery.isFetching && debouncedSearch && searchQuery.data?.length === 0 && (
              <p className="text-sm text-slate-500">No matching admin areas found.</p>
            )}
          </div>
          </section>

          <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Selected Areas
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {selectedAreas.length === 0 && (
              <p className="text-sm text-slate-500">No admin areas selected yet.</p>
            )}
            {selectedAreas.map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => onRemoveArea(area.id)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
              >
                {area.name} ×
              </button>
            ))}
          </div>
          </section>

          <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Merge and Save
          </p>
          <div className="mt-3 space-y-3">
            <Input
              value={serviceAreaName}
              onChange={(event) => setServiceAreaName(event.target.value)}
              placeholder="Service area name"
              clearOnEscape
            />
            <Button
              isLoading={mergeMutation.isPending}
              onClick={() => mergeMutation.mutate()}
              disabled={!serviceAreaName.trim() || selectedAreas.length === 0}
            >
              Merge & Save
            </Button>
            {mergeMutation.isError && (
              <p className="text-sm text-red-600">Saving the service area failed.</p>
            )}
            {mergeMutation.isSuccess && (
              <p className="text-sm text-emerald-700">Service area saved successfully.</p>
            )}
          </div>
          </section>
          </div>
          </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-slate-900"
            aria-expanded={openSection === "show"}
            aria-controls="show-service-areas-content"
            onClick={() => onOpenSectionChange(openSection === "show" ? null : "show")}
          >
            <span>Show service areas</span>
            <span aria-hidden="true">{openSection === "show" ? "−" : "+"}</span>
          </button>
          {openSection === "show" && (
          <div id="show-service-areas-content" className="space-y-2 border-t border-slate-100 px-4 py-4">
            {savedAreasLoading && (
              <p className="text-sm text-slate-500">Loading saved service areas...</p>
            )}
            {savedAreas.map((area) => (
              <label
                key={area.id}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-black/5 bg-slate-50 px-4 py-3"
              >
                <input
                  type="checkbox"
                  checked={visibleSavedAreaIds.includes(area.id)}
                  onChange={(event) =>
                    onSavedAreaVisibilityChange(area.id, event.target.checked)
                  }
                  className="h-4 w-4 shrink-0 accent-blue-600"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900">{area.name}</div>
                  <div className="text-xs text-slate-500">
                    {area.source_ids.length} source areas
                  </div>
                </div>
              </label>
            ))}
            {!savedAreasLoading && savedAreas.length === 0 && (
              <p className="text-sm text-slate-500">No saved service areas yet.</p>
            )}
            {savedAreasError && (
              <p className="text-sm text-red-600">Loading saved service areas failed.</p>
            )}
          </div>
          )}
        </section>
      </div>
    </aside>
  );
}
