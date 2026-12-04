# backend/api/routes.py

from fastapi import APIRouter
from api.routers.admin_areas import router as admin_areas_router
from api.routers.features_by_address import router as features_router
from api.routers.property_recommendation import router as property_router
from api.routers.score import router as score_router
from api.routers.service_areas import router as service_areas_router
from api.routers.suggestions import router as suggestions_router

router = APIRouter()

router.include_router(features_router)
router.include_router(property_router)
router.include_router(score_router)
router.include_router(suggestions_router)
router.include_router(admin_areas_router)
router.include_router(service_areas_router)
