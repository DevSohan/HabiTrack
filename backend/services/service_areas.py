import asyncio
from contextlib import closing
from typing import Optional

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.admin_area_dto import ServiceAreaDTO

GAP_CLOSING_TOLERANCE_METERS = 2.0


async def merge_and_save(name: str, ids: list[int]) -> ServiceAreaDTO:
    def _query() -> ServiceAreaDTO:
        sql = """
            WITH merged AS (
                SELECT ST_Union(geom) AS geom
                FROM admin_boundaries
                WHERE id = ANY(%s::int[])
            ),
            gap_closed AS (
                SELECT
                    ST_Buffer(
                        ST_Buffer(geom::geography, %s)::geography,
                        -%s
                    )::geometry AS geom
                FROM merged
            )
            INSERT INTO service_areas (name, source_ids, geom)
            SELECT
                %s,
                %s::int[],
                ST_Multi(ST_CollectionExtract(ST_MakeValid(geom), 3))
            FROM gap_closed
            RETURNING id, name, admin_level, source_ids, created_at
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    sql,
                    (
                        ids,
                        GAP_CLOSING_TOLERANCE_METERS,
                        GAP_CLOSING_TOLERANCE_METERS,
                        name,
                        ids,
                    ),
                )
                row = cur.fetchone()
                conn.commit()

        if not row:
            raise ValueError("No service area could be created for the provided ids.")

        return ServiceAreaDTO(**row)

    return await asyncio.to_thread(_query)


async def list_service_areas() -> list[ServiceAreaDTO]:
    def _query() -> list[ServiceAreaDTO]:
        sql = """
            SELECT
                sa.id,
                sa.name,
                sa.admin_level,
                sa.source_ids,
                ST_AsGeoJSON(ST_SimplifyPreserveTopology(sa.geom, 0.001))::json AS geom,
                COALESCE(
                    (
                        SELECT array_agg(b.name ORDER BY array_position(sa.source_ids, b.id))
                        FROM admin_boundaries b
                        WHERE b.id = ANY(sa.source_ids)
                    ),
                    ARRAY[]::text[]
                ) AS source_names,
                sa.created_at
            FROM service_areas sa
            ORDER BY sa.created_at DESC
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql)
                rows = cur.fetchall()

        return [ServiceAreaDTO(**row) for row in rows]

    return await asyncio.to_thread(_query)


async def get_service_area(area_id: int) -> Optional[ServiceAreaDTO]:
    def _query() -> Optional[ServiceAreaDTO]:
        sql = """
            SELECT
                sa.id,
                sa.name,
                sa.admin_level,
                sa.source_ids,
                ST_AsGeoJSON(ST_SimplifyPreserveTopology(sa.geom, 0.001))::json AS geom,
                COALESCE(
                    (
                        SELECT array_agg(b.name ORDER BY array_position(sa.source_ids, b.id))
                        FROM admin_boundaries b
                        WHERE b.id = ANY(sa.source_ids)
                    ),
                    ARRAY[]::text[]
                ) AS source_names,
                sa.created_at
            FROM service_areas sa
            WHERE sa.id = %s
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, (area_id,))
                row = cur.fetchone()

        return ServiceAreaDTO(**row) if row else None

    return await asyncio.to_thread(_query)
