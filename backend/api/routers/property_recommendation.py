# backend/api/routers/property_recommendation.py

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/property", tags=["property"])

class PropertyRecommendationRequest(BaseModel):
    street: str
    house_number: str
    zip_code: str
    city: str
    # add your criteria fields here (budget, rooms, etc.)

class PropertyRecommendationResponse(BaseModel):
    # define what you return
    recommendation: str

@router.post("/recommendation", response_model=PropertyRecommendationResponse)
async def property_recommendation(payload: PropertyRecommendationRequest):
    # call your service here
    # result = await recommend_property_async(payload)
    # if not result: raise HTTPException(...)
    return PropertyRecommendationResponse(recommendation="TODO")
