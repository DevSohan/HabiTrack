import asyncio
from contextlib import closing
from dataclasses import dataclass

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from services.score_engine import SUPPORTED_FEATURES

NOISE_CLASS_SQL = """
    CASE klasse
        WHEN '55 - 60 dB(A)' THEN 1
        WHEN '60 - 65 dB(A)' THEN 2
        WHEN '65 - 70 dB(A)' THEN 3
        WHEN '70 - 75 dB(A)' THEN 4
        WHEN '>= 75 dB(A)' THEN 5
        ELSE NULL
    END
"""


@dataclass
class FeatureMetrics:
    nearby_count: int
    nearest_distance_m: float | None
    avg_noise_class: float | None = None
    intersects_flood: bool = False


def query_feature_metrics(point_wkt: str, feature_name: str, search_radius: int) -> FeatureMetrics:
    if feature_name not in SUPPORTED_FEATURES:
        raise ValueError(f"Unsupported feature requested: {feature_name}")

    if feature_name == "noise_levels":
        sql = f"""
            SELECT
                COUNT(*) AS nearby_count,
                MIN(ST_Distance(geometry::geography, ST_GeogFromText(%s))) AS nearest_distance_m,
                AVG({NOISE_CLASS_SQL}) AS avg_noise_class
            FROM noise_levels
            WHERE ST_DWithin(geometry::geography, ST_GeogFromText(%s), %s)
        """
        params = (point_wkt, point_wkt, search_radius)
    elif feature_name == "flood_risk_zones":
        sql = """
            SELECT
                COUNT(*) AS nearby_count,
                MIN(ST_Distance(geometry::geography, ST_GeogFromText(%s))) AS nearest_distance_m,
                COUNT(*) > 0 AS intersects_flood
            FROM flood_risk_zones
            WHERE ST_DWithin(geometry::geography, ST_GeogFromText(%s), 100)
        """
        params = (point_wkt, point_wkt)
    else:
        sql = f"""
            SELECT
                COUNT(*) AS nearby_count,
                MIN(ST_Distance(geometry::geography, ST_GeogFromText(%s))) AS nearest_distance_m
            FROM {feature_name}
            WHERE ST_DWithin(geometry::geography, ST_GeogFromText(%s), %s)
        """
        params = (point_wkt, point_wkt, search_radius)

    with closing(get_connection()) as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            row = cur.fetchone() or {}

    return FeatureMetrics(
        nearby_count=int(row.get("nearby_count") or 0),
        nearest_distance_m=float(row["nearest_distance_m"]) if row.get("nearest_distance_m") is not None else None,
        avg_noise_class=float(row["avg_noise_class"]) if row.get("avg_noise_class") is not None else None,
        intersects_flood=bool(row.get("intersects_flood") or False),
    )


async def query_feature_metrics_async(
    point_wkt: str,
    feature_name: str,
    search_radius: int,
) -> FeatureMetrics:
    return await asyncio.to_thread(query_feature_metrics, point_wkt, feature_name, search_radius)
