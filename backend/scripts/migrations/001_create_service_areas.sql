CREATE TABLE IF NOT EXISTS service_areas (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  admin_level INT,
  source_ids INT[],
  geom GEOMETRY(MultiPolygon, 4326),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS service_areas_geom_idx
  ON service_areas USING GIST (geom);
