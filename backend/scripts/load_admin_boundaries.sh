#!/usr/bin/env bash

set -euo pipefail

if [[ -z "${1:-}" ]]; then
  echo "Usage: $0 /path/to/admin_boundaries.geojson"
  exit 1
fi

SOURCE_FILE="$1"

echo "Preparing admin_boundaries table..."
psql "${DATABASE_URL:-postgresql://gisuser:gispass@localhost:55432/gisdb}" <<'SQL'
CREATE TABLE IF NOT EXISTS admin_boundaries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  admin_level INT NOT NULL,
  geom GEOMETRY(MultiPolygon, 4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_boundaries_geom_idx ON admin_boundaries USING GIST (geom);
CREATE INDEX IF NOT EXISTS admin_boundaries_name_idx ON admin_boundaries (name);
CREATE INDEX IF NOT EXISTS admin_boundaries_level_idx ON admin_boundaries (admin_level);
SQL

echo "Importing ${SOURCE_FILE} with ogr2ogr..."
ogr2ogr \
  -f PostgreSQL \
  "PG:${OGR_PG_DSN:-host=localhost port=55432 dbname=gisdb user=gisuser password=gispass}" \
  "${SOURCE_FILE}" \
  -nln admin_boundaries \
  -nlt MULTIPOLYGON \
  -lco GEOMETRY_NAME=geom \
  -lco FID=id \
  -append

echo "Admin boundaries import completed."
