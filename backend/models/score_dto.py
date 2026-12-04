from typing import List

from pydantic import BaseModel, Field

from models.recommendation_dto import RecommendationFeatureName


class ScoreFeatureRequest(BaseModel):
    name: RecommendationFeatureName
    search_radius: int = Field(ge=100, le=2000)


class ScoreRequest(BaseModel):
    street: str = Field(min_length=1)
    house_number: str = Field(min_length=1)
    zip_code: str = Field(min_length=1)
    city: str = Field(min_length=1)
    features: List[ScoreFeatureRequest] = Field(min_length=1, max_length=3)


class FeatureScoreResult(BaseModel):
    name: RecommendationFeatureName
    score: float
    nearby_count: int
    nearest_distance_m: float | None
    weight: float


class ScoreResponse(BaseModel):
    address: str
    integration_score: float
    feature_scores: List[FeatureScoreResult]
    lat: float
    long: float
