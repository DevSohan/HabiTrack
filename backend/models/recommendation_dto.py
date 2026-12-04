from typing import List, Literal

from pydantic import BaseModel, Field


RecommendationFeatureName = Literal[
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
]


class FeatureWeight(BaseModel):
    name: RecommendationFeatureName
    weight: float
    search_radius: int = Field(ge=1, le=50000)


class RecommendationRequest(BaseModel):
    street: str = Field(min_length=1)
    house_number: str = Field(min_length=1)
    zip_code: str = Field(min_length=1)
    city: str = Field(min_length=1)
    weights: List[FeatureWeight] = Field(min_length=1)


class RecommendationBreakdown(BaseModel):
    feature: str
    count: int
    raw_score: float
    weighted_score: float


class RecommendationResponse(BaseModel):
    address: str
    total_score: float
    breakdown: List[RecommendationBreakdown]
