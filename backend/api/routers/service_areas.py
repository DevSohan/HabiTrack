from fastapi import APIRouter, HTTPException

from models.admin_area_dto import MergeServiceAreaRequest, ServiceAreaDTO
from services.service_areas import get_service_area, list_service_areas, merge_and_save

router = APIRouter(prefix="/service-areas", tags=["service-areas"])


@router.post("/merge", response_model=ServiceAreaDTO)
async def merge_service_area_route(payload: MergeServiceAreaRequest):
    if not payload.ids:
        raise HTTPException(status_code=422, detail="At least one admin area id is required.")

    try:
        return await merge_and_save(
            name=payload.name,
            admin_level=payload.admin_level,
            ids=payload.ids,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("", response_model=list[ServiceAreaDTO])
async def list_service_areas_route():
    return await list_service_areas()


@router.get("/{area_id}", response_model=ServiceAreaDTO)
async def get_service_area_route(area_id: int):
    area = await get_service_area(area_id)
    if not area:
        raise HTTPException(status_code=404, detail="Service area not found.")
    return area
