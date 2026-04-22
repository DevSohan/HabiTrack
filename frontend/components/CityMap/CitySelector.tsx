"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { searchCities } from "@/lib/cityApi";
import { City } from "@/types";

interface CitySelectorProps {
  selectedCities: City[];
  onChange: (cities: City[]) => void;
}

export default function CitySelector({ selectedCities, onChange }: CitySelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchTerm]);

  const resultsQuery = useQuery({
    queryKey: ["city-search", debouncedSearch],
    queryFn: () => searchCities(debouncedSearch),
    enabled: debouncedSearch.length > 0,
  });

  const selectedIds = useMemo(() => new Set(selectedCities.map((city) => city.id)), [selectedCities]);

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Cities</p>
      <div className="mt-3 space-y-3">
        <input
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search Berlin, Hamburg, Munich..."
        />
        <div className="flex flex-wrap gap-2">
          {selectedCities.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => onChange(selectedCities.filter((item) => item.id !== city.id))}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
            >
              {city.name} ×
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {resultsQuery.isFetching && <p className="text-sm text-slate-500">Searching cities...</p>}
          {resultsQuery.data?.map((city) => (
            <button
              key={city.id}
              type="button"
              className="flex w-full items-center justify-between rounded-2xl border border-black/5 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100 disabled:opacity-50"
              disabled={selectedIds.has(city.id)}
              onClick={() => onChange([...selectedCities, city])}
            >
              <div>
                <div className="text-sm font-semibold text-slate-900">{city.name}</div>
                <div className="text-xs text-slate-500">{city.state ?? "Unknown state"}</div>
              </div>
              <span className="text-xs font-medium text-slate-600">
                {selectedIds.has(city.id) ? "Selected" : "Add"}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
