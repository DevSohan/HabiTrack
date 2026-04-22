#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_FILE="${SCRIPT_DIR}/vg2500_krs.geojson"

DB_HOST="${LOCAL_DB_HOST:-localhost}"
DB_PORT="${LOCAL_DB_PORT:-55432}"
DB_NAME="${LOCAL_DB_NAME:-gisdb}"
DB_USER="${LOCAL_DB_USER:-gisuser}"
DB_PASS="${PGPASSWORD:-gispass}"

PG_DSN="host=${DB_HOST} port=${DB_PORT} dbname=${DB_NAME} user=${DB_USER} password=${DB_PASS}"
PSQL_URL="postgresql://${DB_USER}:${DB_PASS}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

echo "Importing ${SOURCE_FILE} into german_cities..."
PGPASSWORD="${DB_PASS}" ogr2ogr \
  -f PostgreSQL \
  "PG:${PG_DSN}" \
  "${SOURCE_FILE}" \
  -nln german_cities \
  -nlt MULTIPOLYGON \
  -lco GEOMETRY_NAME=geom \
  -lco FID=id \
  -sql "SELECT OBJID AS objid, GEN AS name FROM vg2500_krs" \
  -overwrite

echo "Adding indexes and constraints..."
PGPASSWORD="${DB_PASS}" psql "${PSQL_URL}" <<'SQL'
ALTER TABLE german_cities ALTER COLUMN objid SET NOT NULL;
ALTER TABLE german_cities ALTER COLUMN name  SET NOT NULL;
CREATE INDEX IF NOT EXISTS german_cities_geom_idx ON german_cities USING GIST (geom);
CREATE INDEX IF NOT EXISTS german_cities_name_idx ON german_cities (name);
SQL

echo "Verifying import..."
PGPASSWORD="${DB_PASS}" psql "${PSQL_URL}" -c \
  "SELECT COUNT(*) AS total, MIN(name) AS first_name, MAX(name) AS last_name FROM german_cities;"

echo "Done."
