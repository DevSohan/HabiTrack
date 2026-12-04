import math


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

FEATURE_SCORING_PARAMS: dict[str, dict[str, float]] = {
    "hospitals": {"decay_m": 600, "count_cap": 3},
    "kindergartens": {"decay_m": 400, "count_cap": 4},
    "stations": {"decay_m": 300, "count_cap": 3},
    "restaurants": {"decay_m": 200, "count_cap": 10},
    "shops": {"decay_m": 200, "count_cap": 10},
    "green_spaces_dissolved": {"decay_m": 400, "count_cap": 2},
    "educational_institutes": {"decay_m": 500, "count_cap": 3},
    "sports_activities": {"decay_m": 400, "count_cap": 4},
}


def score_feature(
    feature_name: str,
    nearest_distance_m: float | None,
    nearby_count: int,
    *,
    avg_noise_class: float | None = None,
    intersects_flood: bool = False,
) -> float:
    if feature_name not in SUPPORTED_FEATURES:
        raise ValueError(f"Unsupported feature requested: {feature_name}")

    if feature_name == "noise_levels":
        if avg_noise_class is None:
            return 100.0
        return round(max(0.0, 100.0 - (avg_noise_class * 20.0)), 2)

    if feature_name == "flood_risk_zones":
        return 0.0 if intersects_flood else 100.0

    params = FEATURE_SCORING_PARAMS[feature_name]
    if nearest_distance_m is None:
        proximity_score = 0.0
    else:
        proximity_score = math.exp(-nearest_distance_m / params["decay_m"]) * 100.0

    count_score = min(1.0, max(0, nearby_count) / params["count_cap"]) * 100.0
    feature_score = (0.6 * proximity_score) + (0.4 * count_score)
    return round(feature_score, 2)
