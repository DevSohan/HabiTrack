import asyncio
from collections import defaultdict
from contextlib import closing

from psycopg2.extras import RealDictCursor

from db.connection import get_connection
from models.property_dto import PropertyDTO, PropertyScoreResult, SuggestionsResponse
from models.score_dto import FeatureScoreResult, ScoreFeatureRequest
from services.score_engine import SUPPORTED_FEATURES, score_feature
from services.score_metrics import NOISE_CLASS_SQL

HIGH_THRESHOLD = 65.0
MAX_RESULTS_PER_TIER = 10


def _fetch_properties() -> list[PropertyDTO]:
    sql = """
        SELECT
            gml_id,
            type AS property_type,
            ST_Y(geometry) AS lat,
            ST_X(geometry) AS lon
        FROM properties
    """

    with closing(get_connection()) as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql)
            rows = cur.fetchall()

    return [PropertyDTO(**row) for row in rows]


def _query_feature_metrics_for_properties(feature: ScoreFeatureRequest) -> dict[str, dict]:
    if feature.name not in SUPPORTED_FEATURES:
        raise ValueError(f"Unsupported feature requested: {feature.name}")

    if feature.name == "noise_levels":
        sql = f"""
            SELECT
                p.gml_id,
                COUNT(n.*) AS nearby_count,
                MIN(ST_Distance(p.geometry::geography, n.geometry::geography)) AS nearest_distance_m,
                AVG({NOISE_CLASS_SQL}) AS avg_noise_class
            FROM properties p
            LEFT JOIN noise_levels n
                ON ST_DWithin(p.geometry::geography, n.geometry::geography, %s)
            GROUP BY p.gml_id
        """
        params = (feature.search_radius,)
    elif feature.name == "flood_risk_zones":
        sql = """
            SELECT
                p.gml_id,
                COUNT(f.*) AS nearby_count,
                MIN(ST_Distance(p.geometry::geography, f.geometry::geography)) AS nearest_distance_m,
                COUNT(f.*) > 0 AS intersects_flood
            FROM properties p
            LEFT JOIN flood_risk_zones f
                ON ST_DWithin(p.geometry::geography, f.geometry::geography, 100)
            GROUP BY p.gml_id
        """
        params = ()
    else:
        sql = f"""
            SELECT
                p.gml_id,
                COUNT(t.*) AS nearby_count,
                MIN(ST_Distance(p.geometry::geography, t.geometry::geography)) AS nearest_distance_m
            FROM properties p
            LEFT JOIN {feature.name} t
                ON ST_DWithin(p.geometry::geography, t.geometry::geography, %s)
            GROUP BY p.gml_id
        """
        params = (feature.search_radius,)

    with closing(get_connection()) as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()

    return {
        row["gml_id"]: {
            "nearby_count": int(row.get("nearby_count") or 0),
            "nearest_distance_m": float(row["nearest_distance_m"]) if row.get("nearest_distance_m") is not None else None,
            "avg_noise_class": float(row["avg_noise_class"]) if row.get("avg_noise_class") is not None else None,
            "intersects_flood": bool(row.get("intersects_flood") or False),
        }
        for row in rows
    }


async def score_all_properties(features: list[ScoreFeatureRequest]) -> SuggestionsResponse:
    properties = await asyncio.to_thread(_fetch_properties)
    metrics_by_feature = await asyncio.gather(
        *(asyncio.to_thread(_query_feature_metrics_for_properties, feature) for feature in features)
    )

    property_metrics: dict[str, dict[str, dict]] = defaultdict(dict)
    for feature, metrics in zip(features, metrics_by_feature):
        for gml_id, values in metrics.items():
            property_metrics[gml_id][feature.name] = values

    recommended: list[PropertyScoreResult] = []
    optional: list[PropertyScoreResult] = []
    weight = round(1 / len(features), 4)

    for property_row in properties:
        feature_scores: list[FeatureScoreResult] = []
        high_scores = 0

        for feature in features:
            metric = property_metrics.get(property_row.gml_id, {}).get(
                feature.name,
                {
                    "nearby_count": 0,
                    "nearest_distance_m": None,
                    "avg_noise_class": None,
                    "intersects_flood": False,
                },
            )
            score = score_feature(
                feature.name,
                metric["nearest_distance_m"],
                metric["nearby_count"],
                avg_noise_class=metric["avg_noise_class"],
                intersects_flood=metric["intersects_flood"],
            )
            if score >= HIGH_THRESHOLD:
                high_scores += 1

            feature_scores.append(
                FeatureScoreResult(
                    name=feature.name,
                    score=score,
                    nearby_count=metric["nearby_count"],
                    nearest_distance_m=round(metric["nearest_distance_m"], 2)
                    if metric["nearest_distance_m"] is not None
                    else None,
                    weight=weight,
                )
            )

        integration_score = round(sum(item.score for item in feature_scores) / len(feature_scores), 2)

        if high_scores == len(features):
            tier = "recommended"
        elif len(features) >= 2 and high_scores == len(features) - 1:
            tier = "optional"
        else:
            continue

        result = PropertyScoreResult(
            gml_id=property_row.gml_id,
            property_type=property_row.property_type,
            lat=property_row.lat,
            lon=property_row.lon,
            integration_score=integration_score,
            feature_scores=feature_scores,
            tier=tier,
        )

        if tier == "recommended":
            recommended.append(result)
        else:
            optional.append(result)

    recommended.sort(key=lambda item: item.integration_score, reverse=True)
    optional.sort(key=lambda item: item.integration_score, reverse=True)

    return SuggestionsResponse(
        recommended=recommended[:MAX_RESULTS_PER_TIER],
        optional=optional[:MAX_RESULTS_PER_TIER],
    )
