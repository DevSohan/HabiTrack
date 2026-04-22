# HabiTrack — Claude Context

## What This Project Is

HabiTrack is a Hamburg-focused GIS web application that lets users enter a residential address and discover nearby features (transit stations, hospitals, kindergartens, restaurants, green spaces, noise zones, flood risk areas, etc.) visualized on an interactive map.

---

## Architecture

```
HabiTrack/
├── backend/          FastAPI + PostGIS (Python)
├── frontend/         Next.js 15 + Leaflet + TanStack Query (TypeScript)
└── docker-compose.yml  Three services: postgis, backend, frontend
```

### Backend (FastAPI, port 8000 in container / 8100 on host)
- **Entry**: `backend/index.py`
- **Routes**: `backend/api/routes.py` → `backend/api/routers/`
- **Core endpoints**:
  - `GET /features/by_address` — spatial query for feature types within a radius of an address
  - `POST /property/recommendation` — stub, returns `{"recommendation":"TODO"}`
- **Services**: `backend/services/features_by_address.py` (geocode → SQL → DTOs)
- **DB**: PostgreSQL + PostGIS via psycopg2 connection pool (`backend/db/connection.py`)
- **Geocoding**: GeoPy Nominatim (OpenStreetMap)

### Frontend (Next.js, port 3000 in container / 3100 on host)
- **Main page**: `frontend/app/page.tsx` — hardcoded default address in Hamburg
- **Components**: `MapView.tsx`, `AddressForm.tsx`, `Tabs.tsx`
- **Hook**: `frontend/hooks/useFeatures.ts` (TanStack React Query)
- **Proxy route**: `frontend/app/api/features_by_address/route.ts` → forwards to backend
- **Helpers**: `frontend/lib/` — icon selection, label extraction, bounds computation, noise coloring

### Database
- PostGIS on port 55432 (local) / 5432 (Docker internal)
- Credentials in `.env` (not committed)
- Tables include: stations, green_spaces_dissolved, noise_levels, hospitals, kindergartens, restaurants, educational_institutes, flood_risk_zones, shops, sports_activities

---

## Supported Feature Types

| Feature | Backend | Tabs UI | Markers | Polygons |
|---|---|---|---|---|
| hospitals | ✅ | ✅ | ✅ | — |
| kindergartens | ✅ | ✅ | ✅ | — |
| stations | ✅ | ✅ | ✅ (typed icons) | — |
| restaurants | ✅ | ✅ | ✅ | — |
| noise_levels | ✅ | ✅ | — | ✅ (color-coded) |
| green_spaces_dissolved | ✅ | ✅ | — | ✅ |
| educational_institutes | ✅ | ❌ | ✅ | — |
| shops | ✅ | ❌ | ✅ | — |
| sports_activities | ✅ | ❌ | ✅ | — |
| flood_risk_zones | ✅ | ❌ | — | ✅ |

---

## Known Bugs

1. **API contract mismatch** — `frontend/lib/fetchFeatures.ts` sends `search_feature` + `search_radius` as flat params, but the backend `GET /features/by_address` expects a `features` query param as a JSON array string (e.g., `[{"name":"hospitals","search_radius":800}]`). This likely breaks all feature fetching.

2. **Missing tabs** — `educational_institutes`, `shops`, `sports_activities`, `flood_risk_zones` are supported by the backend but not exposed in the frontend `Tabs.tsx`.

3. **Address form UX** — city is hardcoded to Hamburg; address update only triggers on button click (no debounce/live search).

---

## Development Plan

### Priority 1 — Fix broken API integration
- [ ] Fix `frontend/lib/fetchFeatures.ts` to build the `features` JSON array param matching the backend contract
- [ ] Verify end-to-end: address → geocode → spatial query → map render

### Priority 2 — Expand UI feature coverage
- [ ] Add missing tabs: `educational_institutes`, `shops`, `sports_activities`, `flood_risk_zones`
- [ ] Add icons for shops and sports activities if missing in `frontend/public/features/`
- [ ] Add popup content for `flood_risk_zones` (currently no label helper)

### Priority 3 — Address form UX improvements
- [ ] Implement debounced address update (keypress delay, ~500ms) OR a clear separate "Search" trigger — see `frontend/TODO.md`
- [ ] Show loading state while geocoding / fetching results

### Priority 4 — Property Recommendation feature
- [ ] Design scoring/recommendation logic in `backend/services/` (e.g., weight features by user preferences)
- [ ] Implement `POST /property/recommendation` endpoint fully
- [ ] Add a recommendation panel in the frontend

### Priority 5 — Robustness & polish
- [ ] Add Nominatim geocoding cache (Redis is already a listed dependency but unused)
- [ ] Externalize DB config fully via `.env` (currently some values are hardcoded in `backend/db/connection.py`)
- [ ] Add error boundary for map component
- [ ] Frontend TypeScript types (`FeatureResponse`) need alignment with actual backend response shape
- [ ] Add `restaurants`, `educational_institutes`, `shops`, `sports_activities` to `frontend/types/index.ts` if missing

---

## Running Locally

```bash
# Docker (all services)
docker-compose up

# Backend only
cd backend && fastapi dev index.py --host 0.0.0.0 --port 8000

# Frontend only
cd frontend && npm run dev
```

Ports: frontend → 3100, backend → 8100, PostGIS → 55432

---

## Environment Variables

Set in `.env` at project root (not committed):
- `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- `LOCAL_DB_HOST`, `LOCAL_DB_PORT`, `LOCAL_DB_NAME`, `LOCAL_DB_USER`, `PGPASSWORD`
- `NEXT_PUBLIC_API_BASE_URL` (default: `http://localhost:8000`)
