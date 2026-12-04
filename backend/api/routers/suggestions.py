from fastapi import APIRouter

from models.property_dto import SuggestionsRequest, SuggestionsResponse
from services.property_suggestions import score_all_properties

router = APIRouter(prefix="/suggestions", tags=["suggestions"])


@router.post("", response_model=SuggestionsResponse)
async def get_suggestions(payload: SuggestionsRequest) -> SuggestionsResponse:
    return await score_all_properties(payload.features)
