import asyncio
from contextlib import closing
from typing import Optional

from psycopg2 import sql
from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.city_dto import CityDTO, CityDataDTO, CityDataResponse, ColumnInfoDTO

CITY_COLUMNS: dict[str, ColumnInfoDTO] = {
    "objid": ColumnInfoDTO(name="objid", label="Official ID", type="categorical"),
    "name": ColumnInfoDTO(name="name", label="Name", type="categorical"),
}


async def search_cities(q: str) -> list[CityDTO]:
    def _query() -> list[CityDTO]:
        if not q.strip():
            return []

        sql_query = """
            SELECT id, objid, name, ST_Y(ST_Centroid(geom)) AS lat, ST_X(ST_Centroid(geom)) AS lon
            FROM german_cities
            WHERE name ILIKE %s
            ORDER BY name
            LIMIT 100
        """

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(sql_query, (f"%{q.strip()}%",))
                rows = cur.fetchall()

        return [CityDTO(**row) for row in rows]

    return await asyncio.to_thread(_query)


async def get_available_columns() -> list[ColumnInfoDTO]:
    return list(CITY_COLUMNS.values())


async def get_city_data(ids: list[int], column: str) -> CityDataResponse:
    def _query() -> CityDataResponse:
        if column not in CITY_COLUMNS:
            raise ValueError(f"Column '{column}' is not queryable.")

        query = sql.SQL(
            """
            SELECT id, name, ST_Y(ST_Centroid(geom)) AS lat, ST_X(ST_Centroid(geom)) AS lon, {column} AS value
            FROM german_cities
            WHERE id = ANY(%s::int[])
            ORDER BY name
            """
        ).format(column=sql.Identifier(column))

        with closing(get_connection()) as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(query, (ids,))
                rows = cur.fetchall()

        return CityDataResponse(
            column=CITY_COLUMNS[column],
            results=[CityDataDTO(**row) for row in rows],
        )

    return await asyncio.to_thread(_query)
