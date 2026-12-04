import asyncio
from models.recommendation_dto import (
    FeatureWeight,
    RecommendationBreakdown,
    RecommendationRequest,
    RecommendationResponse,
)
from services.score_engine import SUPPORTED_FEATURES, score_feature
from services.score_metrics import query_feature_metrics_async
from utils.geocode_address import geocode_address


def _compute_feature_score(metric, feature: FeatureWeight) -> RecommendationBreakdown:
    score = score_feature(
        feature.name,
        metric.nearest_distance_m,
        metric.nearby_count,
        avg_noise_class=metric.avg_noise_class,
        intersects_flood=metric.intersects_flood,
    )
    raw_score = score / 100.0
    weighted_score = raw_score * feature.weight

    return RecommendationBreakdown(
        feature=feature.name,
        count=metric.nearby_count,
        raw_score=round(raw_score, 4),
        weighted_score=round(weighted_score, 4),
    )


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
        *(
            query_feature_metrics_async(point_wkt, feature.name, feature.search_radius)
            for feature in payload.weights
        )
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
