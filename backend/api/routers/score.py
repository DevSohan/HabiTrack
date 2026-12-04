import asyncio

from fastapi import APIRouter, HTTPException

from models.score_dto import FeatureScoreResult, ScoreRequest, ScoreResponse
from services.score_engine import score_feature
from services.score_metrics import query_feature_metrics_async
from utils.geocode_address import geocode_address

router = APIRouter(prefix="/score", tags=["score"])


@router.post("", response_model=ScoreResponse)
async def calculate_score(payload: ScoreRequest) -> ScoreResponse:
    coords = geocode_address(
        payload.street,
        payload.house_number,
        payload.zip_code,
        payload.city,
    )
    if not coords:
        raise HTTPException(status_code=404, detail="Address could not be geocoded.")

    lat, lon = coords
    point_wkt = f"SRID=4326;POINT({lon} {lat})"
    default_weight = round(1 / len(payload.features), 4)

    metrics = await asyncio.gather(
        *(
            query_feature_metrics_async(point_wkt, feature.name, feature.search_radius)
            for feature in payload.features
        )
    )

    feature_scores = [
        FeatureScoreResult(
            name=feature.name,
            score=score_feature(
                feature.name,
                metric.nearest_distance_m,
                metric.nearby_count,
                avg_noise_class=metric.avg_noise_class,
                intersects_flood=metric.intersects_flood,
            ),
            nearby_count=metric.nearby_count,
            nearest_distance_m=round(metric.nearest_distance_m, 2)
            if metric.nearest_distance_m is not None
            else None,
            weight=default_weight,
        )
        for feature, metric in zip(payload.features, metrics)
    ]

    integration_score = round(sum(item.score * item.weight for item in feature_scores), 2)

    return ScoreResponse(
        address=f"{payload.street} {payload.house_number}, {payload.zip_code} {payload.city}",
        integration_score=integration_score,
        feature_scores=feature_scores,
        lat=lat,
        long=lon,
    )
