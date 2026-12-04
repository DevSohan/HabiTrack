from typing import List, Literal

from pydantic import BaseModel, Field

from models.score_dto import FeatureScoreResult, ScoreFeatureRequest


class PropertyDTO(BaseModel):
    gml_id: str
    property_type: str
    lat: float
    lon: float


class PropertyScoreResult(BaseModel):
    gml_id: str
    property_type: str
    lat: float
    lon: float
    integration_score: float
    feature_scores: List[FeatureScoreResult]
    tier: Literal["recommended", "optional"]


class SuggestionsRequest(BaseModel):
    features: List[ScoreFeatureRequest] = Field(min_length=1, max_length=3)


class SuggestionsResponse(BaseModel):
    recommended: List[PropertyScoreResult]
    optional: List[PropertyScoreResult]
