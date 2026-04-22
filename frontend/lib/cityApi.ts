import { City, CityDataPoint, ColumnInfo } from "@/types";

export async function searchCities(q: string): Promise<City[]> {
  const response = await fetch(`/api/cities?q=${encodeURIComponent(q)}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`City search failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.results ?? [];
}

export async function getColumns(): Promise<ColumnInfo[]> {
  const response = await fetch("/api/cities/columns", {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Column fetch failed: ${response.status}`);
  }

  return response.json();
}

export async function getCityData(ids: number[], column: string): Promise<CityDataPoint[]> {
  const params = new URLSearchParams({
    ids: ids.join(","),
    col: column,
  });

  const response = await fetch(`/api/cities/data?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`City data fetch failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.results ?? [];
}
