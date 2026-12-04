# HabiTrack backend

This directory contains HabiTrack's FastAPI and PostGIS backend. It geocodes addresses, queries nearby spatial features, scores locations and properties, manages administrative boundaries, and stores merged service areas. Redis is used as an optional best-effort cache.

## API services

- Feature lookup around a geocoded address
- Weighted address recommendations
- Per-feature and combined location scoring
- Property suggestions from stored property geometries
- Administrative-boundary search and adjacency discovery
- Service-area merging, gap closing, storage, and retrieval

Interactive endpoint documentation is available at `/docs` while the backend is running. See the [repository README](../README.md#api-overview) for the endpoint summary.

## Start locally

From the repository root, create `.env` and start PostGIS and Redis:

```bash
cp .env.example .env
docker compose up -d postgis redis
```

Then start FastAPI on the port expected by the local frontend:

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
fastapi dev main.py --host 0.0.0.0 --port 8100
```

The default settings connect to PostgreSQL at `localhost:55432` and Redis at `localhost:6379`. Open [http://localhost:8100/docs](http://localhost:8100/docs) to inspect and invoke the API.

## Start with Docker

From the repository root:

```bash
cp .env.example .env
docker compose up --build backend postgis redis
```

The API is exposed at [http://localhost:8100](http://localhost:8100). Compose automatically overrides the database and Redis hosts with their internal service names.

## Database initialization

Create the table used for saved service areas:

```bash
docker compose exec -T postgis psql -U gisuser -d gisdb \
  < backend/scripts/migrations/001_create_service_areas.sql
```

The other spatial feature tables are data prerequisites rather than migrations in this repository. To import administrative boundaries from GeoJSON on a host with GDAL installed:

```bash
backend/scripts/load_admin_boundaries.sh /path/to/admin_boundaries.geojson
```

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `POSTGRES_HOST` | `localhost` | PostgreSQL hostname |
| `POSTGRES_PORT` | `55432` | PostgreSQL port |
| `POSTGRES_DB` | `gisdb` | Database name |
| `POSTGRES_USER` | `gisuser` | Database user |
| `POSTGRES_PASSWORD` | `gispass` | Database password |
| `REDIS_HOST` | `localhost` | Redis hostname |
| `REDIS_PORT` | `6379` | Redis port |
| `ENV` | `development` | Runtime environment |
| `ALLOWED_ORIGINS` | empty | Comma-separated production CORS origins |

Do not use the example credentials in a deployed environment.
