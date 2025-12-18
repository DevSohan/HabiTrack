from fastapi import APIRouter, Query, HTTPException
from typing import List, Literal
from pydantic import BaseModel, Field
import json

from services.features_by_address import query_features_by_address_async
from models.get_feature_dto import FeatureResultResponse

FeatureName = Literal[
    "stations",
    "green_spaces_dissolved",
    "noise_levels",
    "hospitals",
    "kindergartens",
    "restaurants",
    "educational_institutes",
    "flood_risk_zones",
    "shops",
    "sports_activities",
]

class FeatureQuery(BaseModel):
    name: FeatureName
    search_radius: int = Field(ge=1, le=50000)

router = APIRouter(prefix="/features", tags=["features"])

@router.get("/by_address", response_model=FeatureResultResponse)
async def get_features_by_address(
    street: str,
    house_number: str,
    zip_code: str,
    city: str,
    features: str = Query(
        ...,
        description='JSON array string, e.g. [{"name":"stations","search_radius":800}]',
    ),
):
    try:
        features_raw = json.loads(features)
        feature_queries = [FeatureQuery(**f) for f in features_raw]
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Invalid 'features' format. Must be a JSON array string of {name, search_radius}.",
        )

    result = await query_features_by_address_async(
        street=street,
        house_number=house_number,
        zip_code=zip_code,
        city=city,
        features=feature_queries,
    )

    if not result:
        raise HTTPException(status_code=404, detail="No results found.")

    return result
