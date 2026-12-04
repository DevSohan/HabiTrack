# HabiTrack

HabiTrack is a spatial decision-support application for exploring services around an address, evaluating location quality, finding suitable properties, and building reusable service areas from administrative boundaries.

The application consists of:

- A Next.js 15 frontend with React, Leaflet, Base Web, Styletron, and TanStack Query.
- A FastAPI backend that performs geocoding, scoring, and PostGIS spatial queries.
- PostgreSQL with PostGIS for properties, amenities, risks, boundaries, and saved service areas.
- Redis for best-effort query caching. The backend continues to work if Redis is unavailable.

## Services offered

### Feature Discovery

Search around an address and display nearby hospitals, stations, shops, restaurants, kindergartens, educational institutions, sports activities, green spaces, noise levels, and flood-risk zones. Search radii and visible feature types can be adjusted independently.

### Property Score

Calculate a 0–100 location score from selected amenities and environmental factors. Results include per-feature scores, nearby counts, distances, and the combined score.

### Property Suggestions

Score the properties stored in PostGIS and return recommended and optional candidates based on the chosen location factors.

### Service Areas

Search administrative boundaries, discover adjacent areas, filter neighbors by administrative level, merge selected boundaries, and save the result. Saved service areas can be toggled on the map and inspected through hover labels.

## Repository layout

```text
backend/             FastAPI application, spatial services, models, and data scripts
frontend/            Next.js application and backend proxy routes
docker-compose.yml   PostGIS, Redis, backend, and frontend services
.env.example         Development configuration template
```

## Prerequisites

- Node.js 20 or newer
- Python 3.11
- PostgreSQL 16 with PostGIS 3.x
- Redis 7 (recommended, but optional for local backend operation)
- GDAL/`ogr2ogr` only when importing boundary datasets with the included scripts
- Docker Desktop with Docker Compose for container startup

The application expects spatial datasets to already exist in PostGIS. Depending on the feature used, the required tables include `properties`, `hospitals`, `stations`, `shops`, `restaurants`, `kindergartens`, `educational_institutes`, `sports_activities`, `green_spaces_dissolved`, `noise_levels`, `flood_risk_zones`, and `admin_boundaries`.

## Configuration

Create the environment file:

```bash
cp .env.example .env
```

The defaults use PostgreSQL at `localhost:55432`, Redis at `localhost:6379`, and the backend at `localhost:8100`. For production, change all credentials and configure `ALLOWED_ORIGINS`.

## Start locally

The simplest local workflow runs PostGIS and Redis in Docker while FastAPI and Next.js run on the host.

1. Start infrastructure:

   ```bash
   docker compose up -d postgis redis
   ```

2. Create the saved service-area table:

   ```bash
   PGPASSWORD=gispass psql -h localhost -p 55432 -U gisuser -d gisdb \
     -f backend/scripts/migrations/001_create_service_areas.sql
   ```

3. Install and start the backend:

   ```bash
   cd backend
   python3.11 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   fastapi dev main.py --host 0.0.0.0 --port 8100
   ```

4. In another terminal, install and start the frontend:

   ```bash
   cd frontend
   printf 'NEXT_PUBLIC_API_BASE_URL=http://localhost:8100\n' > .env.local
   pnpm install
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). FastAPI documentation is available at [http://localhost:8100/docs](http://localhost:8100/docs).

## Start with Docker

Build and start the production frontend together with the backend, PostGIS, and Redis:

```bash
cp .env.example .env
docker compose --profile production up --build
```

Open:

- Application: [http://localhost:3100](http://localhost:3100)
- Backend API: [http://localhost:8100](http://localhost:8100)
- OpenAPI documentation: [http://localhost:8100/docs](http://localhost:8100/docs)
- PostgreSQL: `localhost:55432`
- Redis: `localhost:6379`

On the first run, create the service-area table:

```bash
docker compose exec -T postgis psql -U gisuser -d gisdb \
  < backend/scripts/migrations/001_create_service_areas.sql
```

Stop the stack without deleting database data:

```bash
docker compose --profile production down
```

To also delete persistent volumes, use `docker compose --profile production down --volumes`. This permanently removes locally stored database data.

## Loading administrative data

With GDAL installed on the host, import a GeoJSON boundary dataset:

```bash
backend/scripts/load_admin_boundaries.sh /path/to/admin_boundaries.geojson
```

The script connects to the default local PostGIS port. `DATABASE_URL` and `OGR_PG_DSN` can override its connection settings. The separate `backend/scripts/load_german_cities.sh` helper imports the bundled district dataset, although city routes are not currently exposed by the main API router.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/features/by_address` | Find selected spatial features around an address |
| `POST` | `/property/recommendation` | Calculate a weighted recommendation for an address |
| `POST` | `/score` | Calculate the location integration score |
| `POST` | `/suggestions` | Rank stored properties using selected factors |
| `GET` | `/admin-areas/search` | Search administrative boundaries by name |
| `GET` | `/admin-areas/adjacent` | Find areas near the selected boundaries |
| `GET` | `/admin-areas/{id}` | Fetch one boundary with geometry |
| `POST` | `/service-areas/merge` | Merge and save selected administrative areas |
| `GET` | `/service-areas` | List saved service areas and their source names |
| `GET` | `/service-areas/{id}` | Fetch one saved service area |

## Development checks

```bash
cd frontend
pnpm lint
pnpm build
```

The backend exposes its interactive schema through `/docs`; no automated backend test suite is currently included.

## CI and database backups

GitHub Actions runs separate database, migration, backend, frontend dependency installation, lint, TypeScript, test, and frontend build jobs. The frontend dependency job shares its installed packages with the checks and build through a short-lived workflow artifact. Each database-related job starts its own PostGIS and Redis containers on a Docker network named `devsohan` and restores `backups/latest.dump` into a fresh database because jobs do not share containers. The backend check exercises a database-backed endpoint. CI runs on pushes to `main` and manual dispatches, using the GitHub environment named `production`. Pull requests do not receive production secrets.

Add these **environment secrets** under the repository's Settings → Environments → `production`: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `REDIS_HOST`, `REDIS_PORT`, `ENV`, `ALLOWED_ORIGINS`, and `NEXT_PUBLIC_API_BASE_URL`. `ALLOWED_ORIGINS` may be empty; all other values are required. For this isolated CI network, set `POSTGRES_HOST=postgis`, `POSTGRES_PORT=5432`, `REDIS_HOST=redis`, `REDIS_PORT=6379`, and `NEXT_PUBLIC_API_BASE_URL=http://backend:8000`. Choose a non-system database name and credentials. CI validates the network addresses so its destructive restore cannot target an external database. GitHub environment protection rules may require approval before the job can run.

The dump is tracked with Git LFS because it exceeds GitHub's 100 MB file limit. Install Git LFS and run `git lfs install` before adding and committing `backups/latest.dump` along with `.gitattributes`. GitHub LFS storage and bandwidth limits apply. Check the dump for sensitive data before pushing it, especially to a public repository.

For ongoing schema changes, add versioned migrations instead of replacing a database with a dump: a restore replaces data and is appropriate for bootstrapping a fresh environment, while migrations preserve existing data and record incremental schema changes. The current SQL file is a starting point, but there is no migration history or automatic migration runner yet. Keep spatial datasets in a separately managed backup or import pipeline and use a smaller sanitized fixture for CI when practical.

## VPS deployment

After CI succeeds on `main`, Actions builds and publishes commit-tagged `backend` and `frontend` images to GHCR for amd64 and arm64, checks the published images, and sends a release to `~/habitrack` on the VPS over SSH. The VPS pulls the images and runs the dedicated `habitrack` Compose project. Deployment is serialized and a failed application health check attempts to restore the previous images; database migrations are not rolled back.

Configure the GitHub `production` environment with `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (an unencrypted OpenSSH private key), and `VPS_KNOWN_HOSTS` (the complete, independently verified host-key line), as in the portfolio project. Set the optional environment variable `VPS_SSH_PORT` if SSH does not use port 22. The deployment also uses `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `ALLOWED_ORIGINS` from the environment secrets. Use the actual frontend origin `https://habitrack.devsohan.com` for `ALLOWED_ORIGINS`. These database credentials are also used by CI; changing them after the production database is initialized does not change the PostgreSQL role password.

On the VPS, install Docker and its Compose plugin, ensure the SSH user can run Docker without an interactive password, and create the external `devsohan` Docker network if necessary. The VPS must be able to pull both GHCR packages: public packages need no login, while private packages require a prior `docker login ghcr.io` by the deployment user with a token authorized for `read:packages`. Point both HabiTrack hostnames to the VPS and install and reload the Caddy configuration separately. The workflow does not modify or reload Caddy.

The first deployment restores `latest.dump` only if the `habitrack_postgis_data` Docker volume does not already exist. Subsequent deployments preserve that volume and apply the SQL migration without restoring the dump. If initial restoration fails, the volume remains for inspection and will not be overwritten on retry; repair it or explicitly provision a fresh database before retrying. Back up the database before production migrations. The release retains a copy of the dump and a mode-600 `.env` under `~/habitrack`, so restrict access to that account and directory.
