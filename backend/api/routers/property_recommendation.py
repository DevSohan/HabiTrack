from fastapi import APIRouter, HTTPException

from models.recommendation_dto import RecommendationRequest, RecommendationResponse
from services.property_recommendation import recommend_property

router = APIRouter(prefix="/property", tags=["property"])


@router.post("/recommendation", response_model=RecommendationResponse)
async def property_recommendation(
    payload: RecommendationRequest,
) -> RecommendationResponse:
    try:
        result = await recommend_property(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not result:
        raise HTTPException(status_code=404, detail="Address could not be geocoded.")

    return result
