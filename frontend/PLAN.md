# Frontend Plan — HabiTrack

_Last updated: 2026-04-03_

Tracks all frontend work across the three modules. Task numbering is aligned with the integrated checklist in the root `PLAN.md` so related backend and frontend work can be implemented and tested together.

---

## Current State

- Next.js 15 app with a single page (`app/page.tsx`)
- Feature Discovery now supports all 10 configured feature types in a multi-select sidebar flow
- Shared app shell and navigation exist for `/`, `/service-area`, and `/city-map`
- Service Area Builder and City Map routes are both implemented in the frontend
- Missing feature-icon coverage remains the main open item for Module 1 asset completeness

---

## [x] Integrated Task 1 — Feature Discovery current-flow fixes

- [x] Task 1.1 — Fix `fetchFeatures.ts` API contract
- **File**: `lib/fetchFeatures.ts`
- Remove `search_feature` and `search_radius` params
- Build the `features` param as a JSON array string: `[{"name":"hospitals","search_radius":1000}]`
- Updated signature: `fetchFeatures(featureType: string, address: Address, radius: number)`
- The function stays the same shape externally; only the URLSearchParams construction changes:

  ```ts
  const featuresParam = JSON.stringify([
    { name: featureType, search_radius: radius },
  ]);
  params.set("features", featuresParam);
  ```

- [x] Task 1.2 — Fix `FeatureResponse` TypeScript types
- **File**: `types/index.ts`
- The backend returns:
  ```json
  { "street": "...", "house_number": "...", "zip_code": "...", "city": "...",
    "lat": 53.5, "long": 9.9,
    "results": [
      { "feature": "hospitals", "results": [ { "name": "...", "geometry": {...} } ] }
    ]
  }
  ```
- Remove the top-level `feature` field from `FeatureResponse`
- Add `FeatureResultGroup` interface: `{ feature: string; results: FeatureResult[] }`
- Change `FeatureResponse.results` to `FeatureResultGroup[]`
- Add missing feature types to the union: `Restaurant`, `EducationalInstitute`, `FloodRiskZone`, `Shop`, `SportsActivity`
  ```ts
  type Restaurant = { name?: string; amenity?: string; cuisine?: string };
  type EducationalInstitute = { name: string };
  type FloodRiskZone = { nutzungstyp: number };
  type Shop = { betrieb?: string; type?: string };
  type SportsActivity = { typ: string; traegergruppe: string };
  ```
- Add `lineshortcat: string` to the `Station` type (currently missing)

- [x] Task 1.3 — Fix `MapView.tsx` to match new type shape
- **File**: `components/MapView.tsx`
- The component currently iterates `data.results` as if it's a flat `FeatureResult[]`
- After the type fix, `data.results` is `FeatureResultGroup[]` — update the render loop:
  ```tsx
  data.results.flatMap((group) =>
    group.results.flatMap((r, i) => {
      /* existing marker/polygon logic */
    }),
  );
  ```
- Pass `group.feature` instead of `featureType` prop to `getIconByFeature` so each group uses the right icon

## [x] Integrated Task 2 — Shared app shell and UI foundation

- [x] Task 2.1 — Install base ui + Styletron
- **Terminal**: `npm install baseui styletron-engine-atomic styletron-react`
- **File**: `app/layout.tsx` — wrap children with `StyletronProvider` and `BaseProvider`
  ```tsx
  import { Client as Styletron } from "styletron-engine-atomic";
  import { Provider as StyletronProvider } from "styletron-react";
  import { LightTheme, BaseProvider } from "baseui";
  const engine = new Styletron();
  // wrap: <StyletronProvider value={engine}><BaseProvider theme={LightTheme}>
  ```
- **File**: `lib/theme.ts` (new) — export a custom `createTheme` override if brand colors differ from base ui defaults (can be a passthrough initially)
- Note: Styletron injects CSS-in-JS; Tailwind can remain for layout-only utilities (flex, grid, h-screen, etc.)

- [x] Task 2.2 — App navigation shell
- **File**: `app/layout.tsx` — add a top `<nav>` using base ui `HeaderNavigation` with three links:
  - Feature Discovery → `/`
  - Service Area → `/service-area`
  - City Map → `/city-map`
- Use Next.js `<Link>` inside base ui `StyledNavigationItem`
- Keep the `HabiTrack` title in the nav bar left slot

---

## [x] Integrated Task 3 — Multi-feature Feature Discovery

- [x] Task 3.1 — Replace `Tabs` with a left sidebar
- **Delete**: `components/Tabs.tsx` (no longer needed)
- **New file**: `components/FeatureDiscovery/Sidebar.tsx`
- Layout: fixed-width left panel (`w-72`), full viewport height, scrollable
- Sections:
  1. **Address Form** (move `AddressForm.tsx` content here or import it)
  2. **Feature selection** — checkboxes for all 10 feature types
  3. **Search radius** — single global slider (100–5000 m)
  4. **Results summary** — count of results per selected feature, updated live
- base ui components: `Checkbox`, `Slider`, `Block`, `LabelSmall`

- [x] Task 3.2 — Add all 10 feature types to the selection list
- **File**: `components/FeatureDiscovery/Sidebar.tsx`
- Define the full feature list with labels:
  ```ts
  const FEATURES = [
    { id: "hospitals", label: "Hospitals" },
    { id: "kindergartens", label: "Kindergartens" },
    { id: "educational_institutes", label: "Schools" },
    { id: "stations", label: "Transit Stations" },
    { id: "restaurants", label: "Restaurants" },
    { id: "shops", label: "Shops" },
    { id: "sports_activities", label: "Sports" },
    { id: "green_spaces_dissolved", label: "Green Spaces" },
    { id: "noise_levels", label: "Noise Levels" },
    { id: "flood_risk_zones", label: "Flood Risk Zones" },
  ];
  ```
- State: `selectedFeatures: string[]` in `app/page.tsx`, passed down to Sidebar and MapView

- [x] Task 3.3 — Parallel queries with `useQueries`
- **File**: `hooks/useFeatures.ts`
- Replace `useQuery` with `useQueries` — one query per selected feature:
  ```ts
  export const useMultiFeatures = (
    features: string[],
    address: Address,
    radius: number,
  ) =>
    useQueries({
      queries: features.map((f) => ({
        queryKey: ["features", f, address, radius],
        queryFn: () => fetchFeatures(f, address, radius),
        staleTime: 60_000,
        refetchOnWindowFocus: false,
      })),
    });
  ```
- Keep the old `useFeatures` export during transition, or remove it after MapView is updated

- [x] Task 3.4 — Update `MapView` for multiple feature responses
- **File**: `components/MapView.tsx`
- Change prop: `featureType: string` + `address` → `responses: FeatureResponse[]` + `address` + `isLoading: boolean`
- Iterate over `responses` array; for each response iterate `response.results` (the `FeatureResultGroup[]`)
- Assign a color per feature type from a fixed palette (see Task 3.5)
- Pass that color as `pathOptions` override for polygon features
- Remove `mapKey` remount hack — the map should stay mounted and layers update in place

- [x] Task 3.5 — Per-feature color palette
- **New file**: `lib/featureColors.ts`
- Define a color map for all 10 feature types:
  ```ts
  export const FEATURE_COLORS: Record<string, string> = {
    hospitals: "#E53935",
    kindergartens: "#FB8C00",
    educational_institutes: "#F4D03F",
    stations: "#1E88E5",
    restaurants: "#8E24AA",
    shops: "#00ACC1",
    sports_activities: "#43A047",
    green_spaces_dissolved: "#2E7D32",
    noise_levels: "#F57F17", // overridden per klasse in existing helper
    flood_risk_zones: "#0277BD",
  };
  ```
- Use this in `MapView` for polygon fill/stroke and in the legend

- [x] Task 3.6 — Map legend component
- **New file**: `components/FeatureDiscovery/MapLegend.tsx`
- Absolute-positioned bottom-left overlay on the map (z-index above tiles)
- Shows a colored dot + label for each currently selected feature
- base ui `Card` + `LabelSmall` styling
- Receives `activeFeatures: string[]` as prop

- [x] Task 3.7 — Update `app/page.tsx` for Module 1
- Remove `Tabs` import
- Add `Sidebar` and `MapLegend` components
- State: `selectedFeatures: string[]` (default: `['hospitals']`), `radius: number` (default: `1000`)
- Call `useMultiFeatures(selectedFeatures, address, radius)`
- Pass `responses` to `MapView`, `activeFeatures` to `MapLegend`
- Layout: `flex-row` with sidebar on left + map filling remaining width

- [x] Task 3.8 — Update `getFeatureLabel.ts` for new types
- **File**: `lib/getFeatureLabel.ts`
- Add label extraction for: `Restaurant` (name → amenity → cuisine → "Restaurant"), `Shop` (betrieb → "Shop"), `SportsActivity` (typ), `FloodRiskZone` ("Flood Risk Zone"), `EducationalInstitute` (name)
- Update `lib/featureGuards.ts` with corresponding type guards

---

## [x] Integrated Task 4 — Feature Discovery assets and performance support

- [x] Task 4.1 — Add missing icons for new feature types
- **Directory**: `public/features/`
- Check which PNGs are missing for: `educational_institutes`, `shops`, `sports_activities`, `flood_risk_zones`
- Add appropriately sized (32×32) PNG icons for any missing types
- Update `lib/getIconByFeature.ts` to include all 10 types

---

## [x] Integrated Task 7 — Service Area Builder frontend

- [x] Task 7.1 — Create route and page
- **New file**: `app/service-area/page.tsx`
- `"use client"` page
- State: `selectedAreas: AdminArea[]` (array of selected admin boundary objects)
- Layout: full-screen Leaflet map + right drawer overlay

- [x] Task 7.2 — TypeScript types for Module 2
- **File**: `types/index.ts` — add:

  ```ts
  export interface AdminArea {
    id: number;
    name: string;
    admin_level: number;
    geom?: GeoJsonGeometry; // GeoJSON geometry returned from backend
  }

  export interface ServiceArea {
    id: number;
    name: string;
    admin_level?: number;
    source_ids: number[];
    geom?: GeoJsonGeometry;
    created_at: string;
  }
  ```

- [x] Task 7.3 — API helpers for Module 2
- **New file**: `lib/adminAreaApi.ts`
  ```ts
  searchAdminAreas(q: string, adminLevel?: number): Promise<AdminArea[]>
  getAdminArea(id: number): Promise<AdminArea>
  mergeServiceArea(name: string, adminLevel: number | null, ids: number[]): Promise<ServiceArea>
  listServiceAreas(): Promise<ServiceArea[]>
  ```
- All functions call `/api/service-area/*` Next.js proxy routes

- [x] Task 7.4 — Next.js proxy routes for Module 2
- **New file**: `app/api/admin-areas/search/route.ts` — proxies `GET /admin-areas/search`
- **New file**: `app/api/admin-areas/[id]/route.ts` — proxies `GET /admin-areas/{id}`
- **New file**: `app/api/service-areas/merge/route.ts` — proxies `POST /service-areas/merge`
- **New file**: `app/api/service-areas/route.ts` — proxies `GET /service-areas`

- [x] Task 7.5 — `AdminAreaDrawer` component
- **New file**: `components/ServiceArea/AdminAreaDrawer.tsx`
- base ui `Drawer` anchored to the right, always visible (not modal)
- Sections:
  1. **Search input** — base ui `Input` with debounce (500ms); on change calls `searchAdminAreas`
  2. **Admin level filter** — base ui `Select` (All / State / District / Municipality)
  3. **Search results list** — scrollable, click a row to add to `selectedAreas`; show name + admin level badge
  4. **Selected areas** — renders each as base ui `Tag` with an `×` to remove
  5. **Merge panel**:
     - base ui `Input` for service area name
     - base ui `Select` for target admin level
     - base ui `Button` "Merge & Save" — calls `mergeServiceArea`, then clears selection

- [x] Task 7.6 — `ServiceAreaMap` component
- **New file**: `components/ServiceArea/ServiceAreaMap.tsx`
- Leaflet `MapContainer` (full screen width)
- For each item in `selectedAreas` that has a `geom`: render a `Polygon` or `MultiPolygon` layer
- Each area gets a color from a rotating palette (cycle through 8 distinct colors)
- Click polygon → base ui `Popup` / Leaflet `Popup` showing area name + admin level
- `FitMapToSelected` sub-component: auto-zooms to combined bounds of all selected areas
- Fetch geometry lazily: when an area is added to `selectedAreas`, call `getAdminArea(id)` to load geom (if not already present)

- [x] Task 7.7 — Wire up `service-area/page.tsx`
- Compose `AdminAreaDrawer` + `ServiceAreaMap`
- Lift `selectedAreas` state at page level
- Handle `onAdd`, `onRemove`, `onMerged` callbacks between drawer and page

---

## [x] Integrated Task 9 — City Map frontend

- [x] Task 9.1 — Create route and page
- **New file**: `app/city-map/page.tsx`
- `"use client"` page
- State: `selectedCityIds: number[]`, `selectedColumn: string | null`, `displayMode: 'label' | 'color' | 'both'`
- Layout: left control panel + full-screen Leaflet map

- [x] Task 9.2 — TypeScript types for Module 3
- **File**: `types/index.ts` — add:

  ```ts
  export interface City {
    id: number;
    name: string;
    state?: string;
    lat: number;
    lon: number;
  }

  export interface CityDataPoint extends City {
    value: number | string | null;
  }

  export interface ColumnInfo {
    name: string;
    label: string;
    type: "numeric" | "categorical";
  }
  ```

- [x] Task 9.3 — API helpers for Module 3
- **New file**: `lib/cityApi.ts`

  ```ts
  searchCities(q: string): Promise<City[]>
  getColumns(): Promise<ColumnInfo[]>
  getCityData(ids: number[], column: string): Promise<CityDataPoint[]>
  ```

- [x] Task 9.4 — Next.js proxy routes for Module 3
- **New file**: `app/api/cities/route.ts` — proxies `GET /cities?q=...`
- **New file**: `app/api/cities/columns/route.ts` — proxies `GET /cities/columns`
- **New file**: `app/api/cities/data/route.ts` — proxies `GET /cities/data`

- [x] Task 9.5 — `CitySelector` component
- **New file**: `components/CityMap/CitySelector.tsx`
- base ui `StatefulSelect` with `multi={true}` and `filterOption` for async search
- On input change (debounced 300ms): call `searchCities(q)` to load options
- Selected cities shown as base ui tags (built into the multi-select)
- On change: emit `selectedCityIds: number[]` to parent

- [x] Task 9.6 — `ColumnSelector` component
- **New file**: `components/CityMap/ColumnSelector.tsx`
- base ui `Select` populated from `getColumns()` (fetched once on mount, cached)
- base ui `RadioGroup` for display mode: Label / Color scale / Both
- On change: emit `{ column: string, mode: DisplayMode }` to parent

- [x] Task 9.7 — Color scale utility
- **New file**: `lib/colorScale.ts`
- `buildColorScale(values: number[]): (v: number) => string`
  - Computes min/max
  - Returns a function that maps a value to a hex color (e.g., white → dark blue for numeric; fixed palette for categorical)
- `buildLegendBuckets(values: number[], n = 5): { range: string; color: string }[]`
  - Divides values into `n` equal-width buckets
  - Returns label + color for each bucket (used by `MapLegend`)

- [x] Task 9.8 — `CityMapView` component
- **New file**: `components/CityMap/CityMapView.tsx`
- Leaflet `MapContainer` (fills remaining width)
- For each `CityDataPoint`, render a Leaflet `Marker` with a `DivIcon`:
  ```html
  <div class="city-label">
    <span class="city-name">Berlin</span>
    <span class="city-value">3.6M</span>
  </div>
  ```

  - Background color set from `colorScale(point.value)` when mode includes color
  - Text label shown when mode includes label
- `FitMapToCities` sub-component: auto-zooms to bounds of all selected cities
- `app/globals.css`: add `.city-label` styles (white box, border-radius, drop shadow)

- [x] Task 9.9 — `MapLegend` component
- **New file**: `components/CityMap/MapLegend.tsx`
- Absolute-positioned bottom-right overlay on the map
- Renders `buildLegendBuckets()` output as a vertical list of colored squares + range labels
- Only shown when `displayMode` includes color and a column is selected
- base ui `Card` + `LabelXSmall` styling

- [x] Task 9.10 — Wire up `city-map/page.tsx`
- TanStack Query hook to call `getCityData(selectedCityIds, selectedColumn)` — re-fetches when either changes
- Pass data to `CityMapView` and `MapLegend`
- Left panel: `CitySelector` + `ColumnSelector` stacked vertically

---

## [x] Integrated Task 10 — Frontend reliability and polish

- [x] Task 10.1 — Loading skeletons
- **Files**: `MapView.tsx`, `ServiceAreaMap.tsx`, `CityMapView.tsx`
- While `isLoading` is true, show a base ui `Spinner` centered over the map area
- While `isLoading` in the sidebar, show base ui `Skeleton` lines for the results count

- [x] Task 10.2 — Error boundaries
- **New file**: `components/MapErrorBoundary.tsx` — React class error boundary wrapping each map component
- On error: show a base ui `Notification` (error variant) with a retry button

## [x] Integrated Task 11 — Frontend interaction quality and deployment readiness

- [x] Task 11.1 — Debounce address input
- **File**: `components/AddressForm.tsx` (and new sidebar address form)
- Add a debounce (500ms) on the street/zip inputs using a `useDebounce` hook
- This removes the need for an explicit "Search" button press for address updates
- Addresses item in `frontend/TODO.md`

- [x] Task 11.2 — Mobile layout check
- All three pages use `flex-row` (sidebar + map) — on small screens collapse the sidebar into a bottom sheet
- Use base ui `Drawer` anchored bottom for sidebar on mobile (media query breakpoint: `md`)

- [x] Task 11.3 — Production build config
- **File**: `next.config.ts` — verify `output: 'standalone'` for Docker production image
- **File**: `Dockerfile` — update to multi-stage build: `node:20-alpine` builder → slim runner
- Remove `volume` mount for source in `docker-compose.yml` for production profile; use only named `node_modules` volume
