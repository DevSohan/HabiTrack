import asyncio
from contextlib import closing
from typing import Optional

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.admin_area_dto import AdminAreaDTO


async def search_admin_areas(q: str, admin_level: Optional[int] = None) -> list[AdminAreaDTO]:
    def _query() -> list[AdminAreaDTO]:
        if not q.strip():
            return []

        sql = """
            SELECT id, name, admin_level
            FROM admin_boundaries
            WHERE name ILIKE %s
        """
        params: list[object] = [f"%{q.strip()}%"]

        if admin_level is not None:
            sql += " AND admin_level = %s"
            params.append(admin_level)

        sql += " ORDER BY name LIMIT 50"

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, tuple(params))
                rows = cur.fetchall()

        return [AdminAreaDTO(**row) for row in rows]

    return await asyncio.to_thread(_query)


async def get_admin_area(area_id: int) -> Optional[AdminAreaDTO]:
    def _query() -> Optional[AdminAreaDTO]:
        sql = """
            SELECT
                id,
                name,
                admin_level,
                ST_AsGeoJSON(ST_SimplifyPreserveTopology(geom, 0.001))::json AS geom
            FROM admin_boundaries
            WHERE id = %s
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql, (area_id,))
                row = cur.fetchone()

        return AdminAreaDTO(**row) if row else None

    return await asyncio.to_thread(_query)
