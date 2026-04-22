# Backend Plan — HabiTrack

_Last updated: 2026-04-03_

Tracks all backend work across the three modules. Task numbering is aligned with the integrated checklist in the root `PLAN.md` so related backend and frontend work can be implemented and tested together.

---

## Current State

- FastAPI app at `index.py`, routes under `api/routers/`
- One working endpoint: `GET /features/by_address` — spatial query for Hamburg features
- Property recommendation endpoint now has backend scoring and DTO support
- PostGIS DB with 10 feature tables (Hamburg data)
- `redis` in `requirements.txt` and now used for geocoding cache
- `RestaurantDTO` is defined twice in `models/get_feature_dto.py` (lines 48–59) — dead code

---

## [ ] Integrated Task 1 — Feature Discovery current-flow fixes

- [x] Task 1.1 — Remove duplicate `RestaurantDTO`
- **File**: `models/get_feature_dto.py`
- Delete the second definition of `RestaurantDTO` (lines 55–59, the exact copy)
- No logic change needed; the first definition is correct

- [ ] Task 1.2 — Verify `SportsActivitiesDTO` DB column availability
- **File**: `models/get_feature_dto.py`, `services/features_by_address.py`
- The comment in `get_feature_dto.py` marks `sports_activities` without a ✅ — confirm the table exists and has `typ` + `traegergruppe` + geometry columns
- If missing, add a note; if present, add ✅ to the comment
- No code change unless columns differ from what the DTO expects

---

## [x] Integrated Task 4 — Feature Discovery assets and performance support

- [x] Task 4.1 — Redis geocoding cache
- **Files**: `utils/geocode_address.py`, `db/cache.py` (new)
- Create `db/cache.py` — initialize a Redis client from env vars (`REDIS_HOST`, `REDIS_PORT`, default `localhost:6379`)
- In `geocode_address.py`: before calling Nominatim, check Redis for key `geocode:{street}:{house_number}:{zip_code}:{city}`; on hit return cached `(lat, lon)`; on miss geocode, store result with TTL of 86400 seconds (24h)
- Add `REDIS_HOST` and `REDIS_PORT` to `.env` (default values: `localhost`, `6379`)
- Add Redis service to `docker-compose.yml` if not present

---

## [ ] Integrated Task 6 — Service Area Builder backend

- [ ] Task 6.1 — Load admin boundaries data into PostGIS
- **Script**: `scripts/load_admin_boundaries.sh` (new)
- Source: Geofabrik OSM extract for Germany — `germany-latest.osm.pbf`
- Use `osm2pgsql` or import pre-exported GeoJSON/Shapefile of admin boundaries
- Target table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS admin_boundaries (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    admin_level INT NOT NULL,  -- 4=state, 6=district, 8=municipality
    geom GEOMETRY(MultiPolygon, 4326) NOT NULL
  );
  CREATE INDEX ON admin_boundaries USING GIST (geom);
  CREATE INDEX ON admin_boundaries (name);
  CREATE INDEX ON admin_boundaries (admin_level);
  ```
- Minimum viable import: Hamburg (level 4) + all level-6 and level-8 areas within Hamburg bounds
- Full import: all German admin levels 4–8

- [x] Task 6.2 — Create `service_areas` table migration
- **Script**: `scripts/migrations/001_create_service_areas.sql` (new)
  ```sql
  CREATE TABLE IF NOT EXISTS service_areas (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    admin_level INT,
    source_ids INT[],
    geom GEOMETRY(MultiPolygon, 4326),
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE INDEX ON service_areas USING GIST (geom);
  ```

- [x] Task 6.3 — DTOs for admin areas and service areas
- **File**: `models/admin_area_dto.py` (new)
  ```python
  class AdminAreaDTO(BaseModel):
      id: int
      name: str
      admin_level: int
      geom: Optional[Dict] = None   # GeoJSON geometry, included only when requested

  class AdminAreaSearchResponse(BaseModel):
      results: List[AdminAreaDTO]

  class ServiceAreaDTO(BaseModel):
      id: int
      name: str
      admin_level: Optional[int]
      source_ids: List[int]
      geom: Optional[Dict] = None
      created_at: datetime

  class MergeServiceAreaRequest(BaseModel):
      name: str
      admin_level: Optional[int] = None
      ids: List[int]
  ```

- [x] Task 6.4 — Admin areas service
- **File**: `services/admin_areas.py` (new)
- `search_admin_areas(q: str, admin_level: Optional[int]) -> List[AdminAreaDTO]`
  - SQL: `SELECT id, name, admin_level FROM admin_boundaries WHERE name ILIKE %s [AND admin_level = %s] LIMIT 50`
  - Use `ST_Simplify(geom, 0.001)` when returning geometry for map rendering (smaller payload)
- `get_admin_area(id: int) -> Optional[AdminAreaDTO]`
  - SQL: `SELECT id, name, admin_level, ST_AsGeoJSON(geom) FROM admin_boundaries WHERE id = %s`

- [x] Task 6.5 — Service areas service
- **File**: `services/service_areas.py` (new)
- `merge_and_save(name: str, admin_level: Optional[int], ids: List[int]) -> ServiceAreaDTO`
  - SQL:
    ```sql
    INSERT INTO service_areas (name, admin_level, source_ids, geom)
    SELECT %s, %s, %s, ST_Multi(ST_Union(geom))
    FROM admin_boundaries
    WHERE id = ANY(%s)
    RETURNING id, name, admin_level, source_ids, created_at
    ```
- `list_service_areas() -> List[ServiceAreaDTO]`
  - SQL: `SELECT id, name, admin_level, source_ids, created_at FROM service_areas ORDER BY created_at DESC`
- `get_service_area(id: int) -> Optional[ServiceAreaDTO]`
  - SQL: includes `ST_AsGeoJSON(geom)` for the full geometry

- [x] Task 6.6 — Admin areas router
- **File**: `api/routers/admin_areas.py` (new)
  ```
  GET /admin-areas/search?q=hamburg&admin_level=8  → AdminAreaSearchResponse
  GET /admin-areas/{id}                            → AdminAreaDTO (with geometry)
  ```
- Register in `api/routes.py`

- [x] Task 6.7 — Service areas router
- **File**: `api/routers/service_areas.py` (new)
  ```
  POST /service-areas/merge   body: MergeServiceAreaRequest → ServiceAreaDTO
  GET  /service-areas         → List[ServiceAreaDTO]
  GET  /service-areas/{id}    → ServiceAreaDTO (with geometry)
  ```
- Register in `api/routes.py`

---

## [ ] Integrated Task 8 — City Map backend

- [x] Task 8.1 — Load German cities data into PostGIS
- **Script**: `scripts/load_german_cities.sh` (new)
- Source: Geofabrik or OpenStreetMap place nodes (place=city/town), or a CSV from Destatis/OpenDataSoft
- Target table schema:
  ```sql
  CREATE TABLE IF NOT EXISTS german_cities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    state TEXT,
    admin_level INT,
    population INT,
    area_km2 FLOAT,
    geom GEOMETRY(Point, 4326) NOT NULL
  );
  CREATE INDEX ON german_cities USING GIST (geom);
  CREATE INDEX ON german_cities (name);
  ```

- [x] Task 8.2 — DTOs for cities
- **File**: `models/city_dto.py` (new)
  ```python
  class CityDTO(BaseModel):
      id: int
      name: str
      state: Optional[str]
      lat: float
      lon: float

  class CityDataDTO(BaseModel):
      id: int
      name: str
      lat: float
      lon: float
      value: Optional[Union[int, float, str]]  # value of the chosen column

  class ColumnInfoDTO(BaseModel):
      name: str          # column name in DB
      label: str         # human-readable label
      type: str          # "numeric" or "categorical"

  class CitySearchResponse(BaseModel):
      results: List[CityDTO]

  class CityDataResponse(BaseModel):
      column: ColumnInfoDTO
      results: List[CityDataDTO]
  ```

- [x] Task 8.3 — Cities service
- **File**: `services/cities.py` (new)
- `search_cities(q: str) -> List[CityDTO]`
  - SQL: `SELECT id, name, state, ST_Y(geom) as lat, ST_X(geom) as lon FROM german_cities WHERE name ILIKE %s ORDER BY name LIMIT 100`
- `get_available_columns() -> List[ColumnInfoDTO]`
  - Hardcoded list of queryable columns with labels and types (population, area_km2, etc.)
  - Or introspect `information_schema.columns` for the table and filter by type
- `get_city_data(ids: List[int], column: str) -> CityDataResponse`
  - Validate `column` against a whitelist before injecting into SQL (prevent injection)
  - SQL: `SELECT id, name, ST_Y(geom), ST_X(geom), {column} FROM german_cities WHERE id = ANY(%s)`

- [x] Task 8.4 — Cities router
- **File**: `api/routers/cities.py` (new)
  ```
  GET /cities?q=berlin           → CitySearchResponse
  GET /cities/columns            → List[ColumnInfoDTO]
  GET /cities/data?ids=1,2&col=population  → CityDataResponse
  ```
- Register in `api/routes.py`

---

## [x] Integrated Task 5 — Property Recommendation backend

- [x] Task 5.1 — Define recommendation scoring logic
- **File**: `services/property_recommendation.py` (new)
- Input: address + user-defined weights per feature type (e.g., `{"hospitals": 0.3, "stations": 0.5, "noise_levels": -0.2}`)
- Logic per feature:
  - Count nearby features within radius
  - For noise: invert score (more noise = lower score)
  - For green spaces: area coverage within radius
  - Normalize each feature score to 0–1, apply weight, sum → final score 0–100
- Return: `{ score: float, breakdown: {feature: score} }`

- [x] Task 5.2 — DTOs for recommendation
- **File**: `models/recommendation_dto.py` (new)
  ```python
  class FeatureWeight(BaseModel):
      name: str
      weight: float          # positive = desirable, negative = undesirable
      search_radius: int

  class RecommendationRequest(BaseModel):
      street: str
      house_number: str
      zip_code: str
      city: str
      weights: List[FeatureWeight]

  class RecommendationBreakdown(BaseModel):
      feature: str
      count: int
      raw_score: float
      weighted_score: float

  class RecommendationResponse(BaseModel):
      address: str
      total_score: float
      breakdown: List[RecommendationBreakdown]
  ```

- [x] Task 5.3 — Implement recommendation router
- **File**: `api/routers/property_recommendation.py` (replace stub)
- `POST /property/recommendation` → `RecommendationResponse`

---

## [x] Integrated Task 10 — Backend reliability and polish

- [x] Task 10.1 — Async DB queries throughout
- **File**: `services/query_helpers.py`
- `features_by_address.py` now uses `query_nearby_async` (was calling sync `query_nearby` inside an async function)
- `query_nearby` and `query_nearby_async` both use `contextlib.closing` to ensure connections are released

- [x] Task 10.2 — Structured error responses
- Global `psycopg2.OperationalError` handler → 503 `{"detail": "...", "code": "db_error"}`
- Global `Exception` handler → 500 `{"detail": "...", "code": "internal_error"}`
- Geopy exceptions (`GeocoderServiceError`, `GeocoderTimedOut`, `GeocoderUnavailable`) caught in `geocode_address.py` → returns `None` → router returns 404

- [x] Task 10.3 — Environment config consolidation
- **New**: `config.py` — single module for all env vars with explicit defaults
- `db/connection.py` and `db/cache.py` now import from `config.py` (removed hardcoded port `55432`)
- **New**: `.env.example` at project root documents all required env vars

- [x] Task 10.4 — CORS tightening for production
- `index.py` reads `ENV` and `ALLOWED_ORIGINS` from env
- Uses `["*"]` when `ENV=development` or `ALLOWED_ORIGINS` is unset; otherwise parses comma-separated origins
