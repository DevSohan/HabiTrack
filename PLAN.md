# HabiTrack — Product & Technical Plan

_Last updated: 2026-04-03_

---

## Overview

HabiTrack will grow into three distinct modules, all sharing the same map canvas and UI shell:

| #   | Module                                                                                 | Status                 |
| --- | -------------------------------------------------------------------------------------- | ---------------------- |
| 1   | **Feature Discovery** — find services near an address in Hamburg                       | Partially built, buggy |
| 2   | **Service Area Builder** — compose and save custom service areas from admin boundaries | Not started            |
| 3   | **City Map** — visualize German cities with a chosen data column and legends           | Not started            |

**UI library**: [base ui (`baseui`)](https://baseweb.design) by Uber — used for all interactive components (Drawer, Select, MultiSelect, Tag, Button, Input, Tabs, etc.) replacing the current raw Tailwind approach.

---

## Integrated Delivery Checklist

This checklist groups backend and frontend work into testable batches. Complete one batch, then test the full flow before moving to the next.

### Module 1 — Feature Discovery

- [ ] Integrated Task 1 — Fix the current Feature Discovery flow so one feature search works correctly end to end
  - Backend: `backend/PLAN.md` Task 1.1, Task 1.2
  - Frontend: `frontend/PLAN.md` Task 1.1, Task 1.2, Task 1.3
  - Test together:
    - Search one feature for a valid Hamburg address
    - Confirm request shape matches backend contract
    - Confirm results render on the map without TypeScript/data-shape mismatch issues

- [x] Integrated Task 2 — Add shared app shell and base UI foundation
  - Frontend: `frontend/PLAN.md` Task 2.1, Task 2.2
  - Test together:
    - App loads with base ui and Styletron
    - Top navigation works across `/`, `/service-area`, and `/city-map`

- [ ] Integrated Task 3 — Deliver multi-feature Feature Discovery
  - Frontend: `frontend/PLAN.md` Task 3.1, Task 3.2, Task 3.3, Task 3.4, Task 3.5, Task 3.6, Task 3.7, Task 3.8
  - Test together:
    - Select multiple feature types
    - Run parallel queries
    - See multiple layers, legend entries, and per-feature result summaries on the same map

- [ ] Integrated Task 4 — Complete Feature Discovery assets and performance support
  - Backend: `backend/PLAN.md` Task 4.1
  - Frontend: `frontend/PLAN.md` Task 4.1
  - Test together:
    - New feature icons render correctly
    - Repeating the same address search uses cached geocoding behavior

- [ ] Integrated Task 5 — Add property recommendation backend extension
  - Backend: `backend/PLAN.md` Task 5.1, Task 5.2, Task 5.3
  - Test together:
    - `POST /property/recommendation` returns a score and breakdown for a sample address payload

### Module 2 — Service Area Builder

- [ ] Integrated Task 6 — Prepare Service Area backend data and API layer
  - Backend: `backend/PLAN.md` Task 6.1, Task 6.2, Task 6.3, Task 6.4, Task 6.5, Task 6.6, Task 6.7
  - Test together:
    - Search admin areas
    - Fetch one area geometry
    - Merge multiple areas and save a service area
    - List and fetch saved service areas

- [ ] Integrated Task 7 — Deliver Service Area Builder UI connected to backend
  - Frontend: `frontend/PLAN.md` Task 7.1, Task 7.2, Task 7.3, Task 7.4, Task 7.5, Task 7.6, Task 7.7
  - Depends on: Integrated Task 6
  - Test together:
    - Open `/service-area`
    - Search and select admin areas
    - Preview selected polygons on the map
    - Merge and save from the drawer UI

### Module 3 — City Map

- [ ] Integrated Task 8 — Prepare City Map backend data and API layer
  - Backend: `backend/PLAN.md` Task 8.1, Task 8.2, Task 8.3, Task 8.4
  - Test together:
    - Search cities
    - Fetch available columns
    - Fetch city data for selected IDs and a selected column

- [ ] Integrated Task 9 — Deliver City Map UI connected to backend
  - Frontend: `frontend/PLAN.md` Task 9.1, Task 9.2, Task 9.3, Task 9.4, Task 9.5, Task 9.6, Task 9.7, Task 9.8, Task 9.9, Task 9.10
  - Depends on: Integrated Task 8
  - Test together:
    - Open `/city-map`
    - Select multiple cities
    - Select a column and display mode
    - Verify labels, colors, legend, and map fit behavior

### Cross-cutting polish

- [ ] Integrated Task 10 — Improve reliability and loading/error behavior across the app
  - Backend: `backend/PLAN.md` Task 10.1, Task 10.2, Task 10.3, Task 10.4
  - Frontend: `frontend/PLAN.md` Task 10.1, Task 10.2
  - Test together:
    - Loading states appear during async operations
    - API and map failures return structured errors and user-visible fallback UI
    - Environment config and CORS behave correctly in development and production-like runs

- [ ] Integrated Task 11 — Improve interaction quality and deployment readiness
  - Frontend: `frontend/PLAN.md` Task 11.1, Task 11.2, Task 11.3
  - Test together:
    - Address input feels responsive without excessive requests
    - Layout works on mobile widths
    - Production build completes with expected Next.js and Docker setup

---

## Module 1 — Feature Discovery (Hamburg)

### What it does

User enters a Hamburg address. The app shows nearby features (hospitals, stations, noise zones, etc.) on the map. Currently single-select; upgrading to **multiselect** so multiple feature layers can be shown simultaneously.

Currently covered feature layers: `hospitals`, `kindergartens`, `educational_institutes`, `stations`, `restaurants`, `shops`, `sports_activities`, `green_spaces_dissolved`, `noise_levels`, `flood_risk_zones`.

### Current bugs to fix first

- **API contract mismatch**: `frontend/lib/fetchFeatures.ts` sends flat `search_feature` + `search_radius` params, but the backend expects `features=[{"name":"hospitals","search_radius":800}]` as a JSON array string. Fix this before anything else.
- `FeatureResponse` TypeScript type is misaligned with the actual backend response shape — audit and fix `frontend/types/index.ts`.

### Redesign

#### Layout

```
┌──────────────────────────────────────────────────────────┐
│  HabiTrack        [nav: Feature Discovery | Service Area | City Map]
├────────────────┬─────────────────────────────────────────┤
│  LEFT SIDEBAR  │                                         │
│  ─────────────  │           LEAFLET MAP                   │
│  Address Form  │                                         │
│  ─────────────  │                                         │
│  Feature       │                                         │
│  Multiselect   │                                         │
│  (checkboxes   │                                         │
│   per type)    │                                         │
│  ─────────────  │                                         │
│  Radius slider │                                         │
│  ─────────────  │                                         │
│  Results list  │                                         │
│  (count per    │                                         │
│   feature)     │                                         │
└────────────────┴─────────────────────────────────────────┘
```

#### Frontend changes

- Replace top `Tabs` with a **left sidebar panel** (base ui `StatefulPanel` or custom drawer)
- Replace single `featureType: string` state with `selectedFeatures: string[]` (array)
- `useFeatures` hook: fire one query per selected feature in parallel (TanStack Query `useQueries`)
- `MapView`: accept `responses: FeatureResponse[]` (one per feature type) and render all layers
- Add per-feature **color coding** so layers are distinguishable on the map
- Add a **map legend** panel (bottom-left) listing active layers and their colors/icons
- Expose all 10 feature types (add: `educational_institutes`, `shops`, `sports_activities`, `flood_risk_zones`)
- Add **search radius slider** (100m–5000m) per feature or global
- base ui components: `StatefulSelect` (multiselect), `Slider`, `Tag`, `ListItem`

#### Backend changes

- No structural changes needed — the existing `/features/by_address` endpoint already accepts multiple feature types per request
- Add `shops`, `sports_activities`, `educational_institutes` to the response DTOs if any fields are missing
- Implement Redis caching for Nominatim geocode results (TTL: 24h) — Redis is already in `requirements.txt`

---

## Module 2 — Service Area Builder

### What it does

User builds a custom **service area** by selecting one or more administrative boundary polygons from a searchable list (German cities + sub-levels), previews them on the map, then **merges** them into a single geometry and saves it as a named service area at a chosen admin level.

### Data requirements

- PostgreSQL/PostGIS table of German administrative boundaries (e.g., from OpenStreetMap / Geofabrik):
  - `admin_boundaries` table: `id`, `name`, `admin_level` (2=country, 4=state, 6=district, 8=municipality), `geom` (MultiPolygon)
  - Minimal viable dataset: Hamburg + neighboring states/districts
  - Full dataset: all German admin levels 4–8

- New table for saved service areas:
  ```sql
  CREATE TABLE service_areas (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    admin_level INT,
    source_ids INT[],          -- admin_boundary ids that were merged
    geom GEOMETRY(MultiPolygon, 4326),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  ```

### Layout

```
┌──────────────────────────────────────────────────────────┐
│  HabiTrack        [nav tabs]                             │
├─────────────────────────────────────────────────────────┤
│                                                          │
│           LEAFLET MAP (full width)                       │
│   Selected admin areas shown as colored polygons         │
│                                                          │
│                                          ┌─────────────┐ │
│                                          │ RIGHT DRAWER│ │
│                                          │ ─────────── │ │
│                                          │ Search:     │ │
│                                          │ [________]  │ │
│                                          │             │ │
│                                          │ Results:    │ │
│                                          │ • Hamburg   │ │
│                                          │ • Harburg   │ │
│                                          │ • ...       │ │
│                                          │ ─────────── │ │
│                                          │ Selected:   │ │
│                                          │ [Hamburg ×] │ │
│                                          │ [Harburg ×] │ │
│                                          │ ─────────── │ │
│                                          │ Admin level │ │
│                                          │ [Select ▼]  │ │
│                                          │             │ │
│                                          │ Name:       │ │
│                                          │ [________]  │ │
│                                          │             │ │
│                                          │ [Merge & Save]│
│                                          └─────────────┘ │
└──────────────────────────────────────────────────────────┘
```

### Frontend components

- **`ServiceAreaPage`** (`app/service-area/page.tsx`) — top-level page
- **`AdminAreaDrawer`** (`components/ServiceArea/AdminAreaDrawer.tsx`)
  - base ui `Drawer` (right side, persistent/overlay)
  - base ui `Input` for search — debounced, queries backend
  - Scrollable list of search results (base ui `StatefulList`)
  - Click to add → appears in "Selected" section as base ui `Tag` (dismissible)
- **`ServiceAreaMap`** (`components/ServiceArea/ServiceAreaMap.tsx`)
  - Leaflet map showing selected admin area polygons
  - Each selection gets a distinct color
  - Click polygon → popup showing area name and admin level
  - `FitMapToSelected` auto-zoom to selected areas
- **`MergePanel`** inside drawer — name input, admin level selector, "Merge & Save" button
- **State**: `selectedAreas: AdminArea[]` — lifted to page level

### Backend endpoints

```
GET  /admin-areas/search?q=hamburg&admin_level=8    → list of matching boundaries
GET  /admin-areas/:id                               → single boundary with geometry
POST /service-areas/merge                           → merge + save
     body: { name, admin_level, ids: number[] }
     → runs ST_Union(geom) over selected ids, inserts into service_areas
GET  /service-areas                                 → list saved service areas
GET  /service-areas/:id                             → single saved area with geometry
```

### Backend services

- `backend/api/routers/admin_areas.py` — search and fetch admin boundaries
- `backend/api/routers/service_areas.py` — merge, save, list, fetch service areas
- `backend/services/admin_areas.py` — SQL: `ST_Simplify` for fast rendering, search by name
- `backend/services/service_areas.py` — SQL: `ST_Union(geom)` aggregation, insert

---

## Module 3 — City Map

### What it does

Shows German cities as points/polygons on the map. User selects a subset of cities from a **multiselect dropdown** and chooses a **target column** (a numeric or categorical data field) to display as a map label and color-coded legend.

Use case example: select 20 cities, show "population" as label inside each city marker, with a color scale legend.

### Data requirements

- PostgreSQL table of German cities:
  ```sql
  CREATE TABLE german_cities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    state TEXT,
    admin_level INT,
    population INT,
    area_km2 FLOAT,
    geom GEOMETRY(Point, 4326),   -- centroid
    boundary GEOMETRY(MultiPolygon, 4326)  -- optional
  );
  ```
- The "target column" is user-selectable from whatever numeric/categorical columns exist in the table

### Layout

```
┌──────────────────────────────────────────────────────────┐
│  HabiTrack        [nav tabs]                             │
├────────────────┬─────────────────────────────────────────┤
│  LEFT PANEL    │                                         │
│  ─────────────  │           LEAFLET MAP                   │
│  Cities        │                                         │
│  Multiselect   │   [City label overlays inside markers]  │
│  [__________]  │                                         │
│  [Berlin  ×]   │                                         │
│  [Hamburg ×]   │                                         │
│  [Munich  ×]   │                                         │
│  ─────────────  │                         ┌───────────┐   │
│  Show column:  │                         │  LEGEND   │   │
│  [Population▼] │                         │ ● < 100k  │   │
│  ─────────────  │                         │ ● 100-500k│   │
│  Display as:   │                         │ ● > 500k  │   │
│  ○ Label       │                         └───────────┘   │
│  ○ Color scale │                                         │
│  ○ Both        │                                         │
└────────────────┴─────────────────────────────────────────┘
```

### Frontend components

- **`CityMapPage`** (`app/city-map/page.tsx`) — top-level page
- **`CitySelector`** (`components/CityMap/CitySelector.tsx`)
  - base ui `StatefulSelect` with `multi` — searchable, async city list
  - Shows selected cities as dismissible tags
- **`ColumnSelector`** (`components/CityMap/ColumnSelector.tsx`)
  - base ui `Select` to choose the target column
  - Radio group for display mode: label / color scale / both
- **`CityMapView`** (`components/CityMap/CityMapView.tsx`)
  - Leaflet map with `DivIcon` markers (custom HTML) — renders city name + value as label
  - Color scale computed from selected column values (min/max → color interpolation)
  - `FitMapToCities` auto-zoom
- **`MapLegend`** (`components/CityMap/MapLegend.tsx`)
  - Bottom-right Leaflet control (or absolute-positioned div)
  - Shows color buckets with value ranges
  - base ui `Card` styling

### Backend endpoints

```
GET /cities?q=berlin                     → search cities for multiselect
GET /cities/columns                      → list available data columns (name + type)
GET /cities/data?ids[]=1&ids[]=2&col=population
    → returns id, name, lat, lon, and value for the chosen column
```

---

## Shared Infrastructure

### Navigation

- Top-level nav bar with three routes: `/` (Feature Discovery), `/service-area`, `/city-map`
- base ui `HeaderNavigation` or custom with base ui `StyledNavigationList`

### Map shell

- Single `MapShell` wrapper component — provides `MapContainer` with OSM tiles
- Each module mounts its own layer components inside the shared shell
- Avoids re-mounting Leaflet on route change (use Next.js dynamic route layout trick)

### base ui setup

```bash
npm install baseui styletron-engine-atomic styletron-react
```

- Wrap `app/layout.tsx` with `StyletronProvider` + `BaseProvider` (base ui requires Styletron CSS-in-JS)
- Define a custom theme once in `frontend/lib/theme.ts`
- Note: base ui and Tailwind can coexist — use base ui for interactive components, Tailwind only for layout scaffolding

### State management

- Module 1: local React state + TanStack Query (already in place)
- Module 2: local React state; no global store needed yet
- Module 3: local React state + TanStack Query for async city search
- If shared state becomes needed across modules: add Zustand (lightweight)

---

## Implementation Sequence

### [x] Phase 1 — Foundation fixes (Module 1 bug fix + base ui setup)

- [x] Fix `frontend/lib/fetchFeatures.ts` API contract bug
- [x] Install Base ui and update the CSS styling
- [x] Define app navigation shell (3 routes)
- [x] Align TypeScript types with backend response shapes

### [x] Phase 2 — Module 1 redesign (Feature Discovery)

- [x] Replace Tabs with right sidebar drawer + Base UI multiselect
- [x] Wire `useQueries` for parallel feature fetching
- [x] Update `MapView` to accept multiple `FeatureResponse[]`
- [x] Add map legend component
- [x] Add radius slider
- [x] Expose all 10 feature types

### [ ] Phase 3 — Module 2 (Service Area Builder)

- [ ] Load and index German admin boundary data in PostGIS
- [x] Create `service_areas` persistence table and backend DTOs
- [x] Implement backend admin-area search and geometry fetch endpoints
- [x] Implement backend service-area merge, save, list, and detail endpoints
- [x] Add frontend service-area types and API helpers
- [x] Add frontend proxy routes for admin areas and service areas
- [x] Build `AdminAreaDrawer` with search, filtering, and selected tags
- [x] Build `ServiceAreaMap` with polygon rendering and fit-to-selection behavior
- [x] Wire the `/service-area` page end to end with merge-and-save flow

### [ ] Phase 4 — Module 3 (City Map)

- [ ] Load German cities data into PostGIS
- [x] Define backend DTOs for city search, columns, and city data responses
- [x] Implement backend city search, available-columns, and city-data endpoints
- [x] Add frontend city types and API helpers
- [x] Add frontend proxy routes for city search, columns, and data
- [x] Build `CitySelector` with async multi-select search
- [x] Build `ColumnSelector` with display mode controls
- [x] Implement color-scale and legend-bucket utilities
- [x] Build `CityMapView` with label and color rendering modes
- [x] Build `MapLegend` for selected city column visualization
- [x] Wire the `/city-map` page end to end

### [ ] Phase 5 — Polish

- [x] Add Redis-backed geocoding cache for Module 1
- [ ] Implement property recommendation scoring, DTOs, and API route
- [ ] Add loading skeletons and map-loading states across modules
- [ ] Add map error boundaries and structured failure UI
- [ ] Consolidate backend config and improve structured error handling
- [ ] Tighten production CORS and environment configuration
- [ ] Improve address interaction flow with debounce
- [ ] Review and adapt layouts for mobile widths
- [ ] Finalize production build and deployment configuration

---

## Open Questions

- **Admin boundary data source**: Use Geofabrik OSM extracts (free) or a licensed dataset? OSM preferred.
- **Admin levels to support**: All of 4 (state), 6 (district), 8 (municipality)? Or start with just 8?
- **Service area persistence**: Save to DB only, or also export as GeoJSON/Shapefile?
- **City Map columns**: What data columns should ship with the cities table beyond population? (area, density, income, etc.)
- **base ui vs Base UI (MUI)**: Confirming `baseui` (Uber/base ui) — it requires Styletron. If the preference is the newer headless `@base-ui-components/react` (MUI), the setup is simpler (no Styletron) but the component set is smaller.
- **Auth**: Is any authentication/multi-user support needed for saved service areas?
