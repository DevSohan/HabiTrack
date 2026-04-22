import asyncio
import math
from contextlib import closing

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.recommendation_dto import (
    FeatureWeight,
    RecommendationBreakdown,
    RecommendationRequest,
    RecommendationResponse,
)
from utils.geocode_address import geocode_address

SUPPORTED_FEATURES = {
    "green_spaces_dissolved",
    "hospitals",
    "kindergartens",
    "educational_institutes",
    "noise_levels",
    "stations",
    "restaurants",
    "flood_risk_zones",
    "shops",
    "sports_activities",
}


def _normalize_count(count: int) -> float:
    return count / (count + 3) if count >= 0 else 0.0


def _compute_feature_score(metric: dict, feature: FeatureWeight) -> RecommendationBreakdown:
    count = int(metric["count"] or 0)

    if feature.name == "green_spaces_dissolved":
        buffer_area = math.pi * (feature.search_radius ** 2)
        area_ratio = 0.0 if buffer_area == 0 else min(float(metric["area_sum"] or 0.0) / buffer_area, 1.0)
        raw_score = area_ratio
    else:
        raw_score = _normalize_count(count)
        if feature.name == "noise_levels":
            raw_score = 1 - raw_score

    weighted_score = raw_score * feature.weight

    return RecommendationBreakdown(
        feature=feature.name,
        count=count,
        raw_score=round(raw_score, 4),
        weighted_score=round(weighted_score, 4),
    )


def _query_feature_metric(point_wkt: str, feature: FeatureWeight) -> dict:
    sql = f"""
        SELECT
            COUNT(*) AS count,
            COALESCE(SUM(ST_Area(geometry::geography)), 0) AS area_sum
        FROM {feature.name}
        WHERE ST_DWithin(geometry::geography, ST_GeogFromText(%s), %s)
    """

    with closing(get_connection()) as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, (point_wkt, feature.search_radius))
            row = cur.fetchone()

    return row or {"count": 0, "area_sum": 0.0}


async def recommend_property(payload: RecommendationRequest) -> RecommendationResponse | None:
    coords = geocode_address(
        payload.street,
        payload.house_number,
        payload.zip_code,
        payload.city,
    )
    if not coords:
        return None

    lat, lon = coords
    point_wkt = f"SRID=4326;POINT({lon} {lat})"

    invalid_features = [item.name for item in payload.weights if item.name not in SUPPORTED_FEATURES]
    if invalid_features:
        raise ValueError(f"Unsupported features requested: {', '.join(invalid_features)}")

    metrics = await asyncio.gather(
        *(asyncio.to_thread(_query_feature_metric, point_wkt, feature) for feature in payload.weights)
    )

    breakdown = [
        _compute_feature_score(metric, feature)
        for feature, metric in zip(payload.weights, metrics)
    ]

    weighted_sum = sum(item.weighted_score for item in breakdown)
    max_abs_weight = sum(abs(item.weight) for item in payload.weights)
    if max_abs_weight == 0:
        total_score = 50.0
    else:
        total_score = ((weighted_sum + max_abs_weight) / (2 * max_abs_weight)) * 100

    total_score = max(0.0, min(100.0, total_score))

    return RecommendationResponse(
        address=f"{payload.street} {payload.house_number}, {payload.zip_code} {payload.city}",
        total_score=round(total_score, 2),
        breakdown=breakdown,
    )
