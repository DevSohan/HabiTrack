"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "baseui/button";
import { Input } from "baseui/input";
import { searchAdminAreas, mergeServiceArea, listServiceAreas } from "@/lib/adminAreaApi";
import { AdminArea, ServiceArea } from "@/types";

interface AdminAreaDrawerProps {
  selectedAreas: AdminArea[];
  onAddArea: (area: AdminArea) => void;
  onRemoveArea: (id: number) => void;
  onMerged: (serviceArea: ServiceArea) => void;
  className?: string;
}

const ADMIN_LEVEL_OPTIONS = [
  { value: "", label: "All levels" },
  { value: "4", label: "State" },
  { value: "6", label: "District" },
  { value: "8", label: "Municipality" },
];

export default function AdminAreaDrawer({
  selectedAreas,
  onAddArea,
  onRemoveArea,
  onMerged,
  className,
}: AdminAreaDrawerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [adminLevel, setAdminLevel] = useState<number | undefined>(undefined);
  const [serviceAreaName, setServiceAreaName] = useState("");
  const [targetAdminLevel, setTargetAdminLevel] = useState<number | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 400);
    return () => window.clearTimeout(timeout);
  }, [searchTerm]);

  const searchQuery = useQuery({
    queryKey: ["admin-area-search", debouncedSearch, adminLevel],
    queryFn: () => searchAdminAreas(debouncedSearch, adminLevel),
    enabled: debouncedSearch.length > 0,
  });

  const savedAreasQuery = useQuery({
    queryKey: ["service-areas"],
    queryFn: listServiceAreas,
  });

  const mergeMutation = useMutation({
    mutationFn: () =>
      mergeServiceArea(
        serviceAreaName.trim(),
        targetAdminLevel,
        selectedAreas.map((area) => area.id),
      ),
    onSuccess: (serviceArea) => {
      onMerged(serviceArea);
      setServiceAreaName("");
      setTargetAdminLevel(null);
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
      <div className="space-y-6">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Search Admin Areas
          </p>
          <div className="mt-3 space-y-3">
            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search Hamburg, Harburg, Altona..."
              clearOnEscape
            />
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800"
              value={adminLevel ?? ""}
              onChange={(event) =>
                setAdminLevel(event.target.value ? Number(event.target.value) : undefined)
              }
            >
              {ADMIN_LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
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
                    <div className="text-xs text-slate-500">Admin level {area.admin_level}</div>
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
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800"
              value={targetAdminLevel ?? ""}
              onChange={(event) =>
                setTargetAdminLevel(event.target.value ? Number(event.target.value) : null)
              }
            >
              <option value="">No target level</option>
              <option value="4">State</option>
              <option value="6">District</option>
              <option value="8">Municipality</option>
            </select>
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

        <section>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Saved Service Areas
          </p>
          <div className="mt-3 space-y-2">
            {savedAreasQuery.data?.map((area) => (
              <div
                key={area.id}
                className="rounded-2xl border border-black/5 bg-slate-50 px-4 py-3"
              >
                <div className="text-sm font-semibold text-slate-900">{area.name}</div>
                <div className="text-xs text-slate-500">
                  {area.source_ids.length} source areas
                  {area.admin_level ? ` · level ${area.admin_level}` : ""}
                </div>
              </div>
            ))}
            {!savedAreasQuery.isFetching && savedAreasQuery.data?.length === 0 && (
              <p className="text-sm text-slate-500">No saved service areas yet.</p>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}
