from fastapi import APIRouter, HTTPException, Query

from models.admin_area_dto import AdminAreaDTO, AdminAreaSearchResponse
from services.admin_areas import get_admin_area, get_adjacent_areas, search_admin_areas

router = APIRouter(prefix="/admin-areas", tags=["admin-areas"])


@router.get("/search", response_model=AdminAreaSearchResponse)
async def search_admin_areas_route(
    q: str = Query(..., min_length=1),
):
    results = await search_admin_areas(q=q)
    return AdminAreaSearchResponse(results=results)


@router.get("/adjacent", response_model=AdminAreaSearchResponse)
async def get_adjacent_areas_route(
    ids: str = Query(..., min_length=1, description="Comma-separated admin area ids"),
):
    try:
        parsed_ids = [int(part.strip()) for part in ids.split(",") if part.strip()]
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Query param 'ids' must be a comma-separated list of integers.") from exc

    if not parsed_ids:
        raise HTTPException(status_code=422, detail="At least one admin area id is required.")

    results = await get_adjacent_areas(parsed_ids)
    return AdminAreaSearchResponse(results=results)


@router.get("/{area_id}", response_model=AdminAreaDTO)
async def get_admin_area_route(area_id: int):
    area = await get_admin_area(area_id)
    if not area:
        raise HTTPException(status_code=404, detail="Admin area not found.")
    return area
