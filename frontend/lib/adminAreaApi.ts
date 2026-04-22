import { AdminArea, ServiceArea } from "@/types";

export async function searchAdminAreas(q: string, adminLevel?: number): Promise<AdminArea[]> {
  const params = new URLSearchParams({ q });
  if (adminLevel) {
    params.set("admin_level", String(adminLevel));
  }

  const response = await fetch(`/api/admin-areas/search?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Admin area search failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.results ?? [];
}

export async function getAdminArea(id: number): Promise<AdminArea> {
  const response = await fetch(`/api/admin-areas/${id}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Admin area fetch failed: ${response.status}`);
  }

  return response.json();
}

export async function mergeServiceArea(
  name: string,
  adminLevel: number | null,
  ids: number[],
): Promise<ServiceArea> {
  const response = await fetch("/api/service-areas/merge", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name,
      admin_level: adminLevel,
      ids,
    }),
  });

  if (!response.ok) {
    throw new Error(`Service area merge failed: ${response.status}`);
  }

  return response.json();
}

export async function listServiceAreas(): Promise<ServiceArea[]> {
  const response = await fetch("/api/service-areas", {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Service area list failed: ${response.status}`);
  }

  return response.json();
}
