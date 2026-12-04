#!/usr/bin/env bash
set -Eeuo pipefail

backend_image=${1:?backend image required}
frontend_image=${2:?frontend image required}
[[ "$backend_image" =~ ^ghcr\.io/[a-z0-9._/-]+/backend:[a-f0-9]{40}$ && "$frontend_image" =~ ^ghcr\.io/[a-z0-9._/-]+/frontend:[a-f0-9]{40}$ ]] || { echo 'Invalid commit-tagged image' >&2; exit 1; }
cd "$(dirname "$0")"
export HABITRACK_BACKEND_IMAGE="$backend_image" HABITRACK_FRONTEND_IMAGE="$frontend_image"
compose=(docker compose -p habitrack -f compose.yaml)
docker network inspect devsohan >/dev/null
old_backend=$("${compose[@]}" ps -q backend)
old_frontend=$("${compose[@]}" ps -q habitrack-frontend)
old_backend_image=''
old_frontend_image=''
[[ -z "$old_backend" ]] || old_backend_image=$(docker inspect --format '{{.Config.Image}}' "$old_backend")
[[ -z "$old_frontend" ]] || old_frontend_image=$(docker inspect --format '{{.Config.Image}}' "$old_frontend")
# Pull first so a registry failure leaves the running application untouched.
"${compose[@]}" pull backend habitrack-frontend
new_database=false
if ! docker volume inspect habitrack_postgis_data >/dev/null 2>&1; then new_database=true; fi
"${compose[@]}" up -d --wait postgis redis
if [[ "$new_database" == true ]]; then
  container=$("${compose[@]}" ps -q postgis)
  for attempt in {1..120}; do
    if docker logs "$container" 2>&1 | grep -q 'PostgreSQL init process complete; ready for start up' && \
       docker exec "$container" sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; then break; fi
    if [[ "$attempt" == 120 ]]; then echo 'PostGIS initialization timed out' >&2; exit 1; fi
    sleep 2
  done
  test -s latest.dump
  docker exec "$container" sh -c 'dropdb -U "$POSTGRES_USER" -- "$POSTGRES_DB"'
  docker exec "$container" sh -c 'createdb -U "$POSTGRES_USER" -T template0 -- "$POSTGRES_DB"'
  docker cp latest.dump "$container":/tmp/latest.dump
  docker exec "$container" sh -c 'pg_restore --verbose -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-acl --exit-on-error /tmp/latest.dump'
  docker exec "$container" rm /tmp/latest.dump
fi
"${compose[@]}" exec -T postgis sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT 1 FROM public.properties LIMIT 1"' >/dev/null
"${compose[@]}" exec -T postgis sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < migration.sql
rollback() {
  echo 'Deployment failed; attempting to restore previous application images. Database migrations are not rolled back.' >&2
  if [[ -n "$old_backend_image" && -n "$old_frontend_image" ]]; then
    HABITRACK_BACKEND_IMAGE="$old_backend_image" HABITRACK_FRONTEND_IMAGE="$old_frontend_image" "${compose[@]}" up -d --no-deps backend habitrack-frontend || true
  fi
}
trap rollback ERR
"${compose[@]}" up -d --no-deps backend habitrack-frontend
for attempt in {1..60}; do
  if "${compose[@]}" exec -T backend python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/service-areas', timeout=3)" >/dev/null 2>&1 && \
     "${compose[@]}" exec -T habitrack-frontend node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
    trap - ERR
    echo 'Deployment healthy'
    exit 0
  fi
  sleep 2
done
"${compose[@]}" logs --tail 100 backend habitrack-frontend
false
