from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from models.admin_area_dto import AdminAreaDTO, AdminAreaSearchResponse
from services.admin_areas import get_admin_area, search_admin_areas

router = APIRouter(prefix="/admin-areas", tags=["admin-areas"])


@router.get("/search", response_model=AdminAreaSearchResponse)
async def search_admin_areas_route(
    q: str = Query(..., min_length=1),
    admin_level: Optional[int] = None,
):
    results = await search_admin_areas(q=q, admin_level=admin_level)
    return AdminAreaSearchResponse(results=results)


@router.get("/{area_id}", response_model=AdminAreaDTO)
async def get_admin_area_route(area_id: int):
    area = await get_admin_area(area_id)
    if not area:
        raise HTTPException(status_code=404, detail="Admin area not found.")
    return area
