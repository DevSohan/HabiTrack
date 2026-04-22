from fastapi import APIRouter, HTTPException, Query

from models.city_dto import CityDataResponse, CitySearchResponse, ColumnInfoDTO
from services.cities import get_available_columns, get_city_data, search_cities

router = APIRouter(prefix="/cities", tags=["cities"])


@router.get("", response_model=CitySearchResponse)
async def search_cities_route(q: str = Query(..., min_length=1)):
    results = await search_cities(q)
    return CitySearchResponse(results=results)


@router.get("/columns", response_model=list[ColumnInfoDTO])
async def get_columns_route():
    return await get_available_columns()


@router.get("/data", response_model=CityDataResponse)
async def get_city_data_route(
    ids: str = Query(..., description="Comma-separated city ids"),
    col: str = Query(..., description="Selected data column"),
):
    city_ids = [int(item) for item in ids.split(",") if item.strip()]
    if not city_ids:
        raise HTTPException(status_code=422, detail="At least one city id is required.")

    try:
        return await get_city_data(city_ids, col)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
