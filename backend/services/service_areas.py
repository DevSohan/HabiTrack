import asyncio
from contextlib import closing
from typing import Optional

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.admin_area_dto import ServiceAreaDTO


async def merge_and_save(name: str, admin_level: Optional[int], ids: list[int]) -> ServiceAreaDTO:
    def _query() -> ServiceAreaDTO:
        sql = """
            INSERT INTO service_areas (name, admin_level, source_ids, geom)
            SELECT %s, %s, %s::int[], ST_Multi(ST_Union(geom))
            FROM admin_boundaries
            WHERE id = ANY(%s::int[])
            RETURNING id, name, admin_level, source_ids, created_at
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, (name, admin_level, ids, ids))
                row = cur.fetchone()
                conn.commit()

        if not row:
            raise ValueError("No service area could be created for the provided ids.")

        return ServiceAreaDTO(**row)

    return await asyncio.to_thread(_query)


async def list_service_areas() -> list[ServiceAreaDTO]:
    def _query() -> list[ServiceAreaDTO]:
        sql = """
            SELECT id, name, admin_level, source_ids, created_at
            FROM service_areas
            ORDER BY created_at DESC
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
                id,
                name,
                admin_level,
                source_ids,
                ST_AsGeoJSON(geom)::json AS geom,
                created_at
            FROM service_areas
            WHERE id = %s
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, (area_id,))
                row = cur.fetchone()

        return ServiceAreaDTO(**row) if row else None

    return await asyncio.to_thread(_query)
