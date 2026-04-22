from typing import List

from pydantic import BaseModel


class FeatureWeight(BaseModel):
    name: str
    weight: float
    search_radius: int


class RecommendationRequest(BaseModel):
    street: str
    house_number: str
    zip_code: str
    city: str
    weights: List[FeatureWeight]


class RecommendationBreakdown(BaseModel):
    feature: str
    count: int
    raw_score: float
    weighted_score: float


class RecommendationResponse(BaseModel):
    address: str
    total_score: float
    breakdown: List[RecommendationBreakdown]
