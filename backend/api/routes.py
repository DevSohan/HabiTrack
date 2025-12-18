# backend/api/routes.py

from fastapi import APIRouter
from api.routers.features_by_address import router as features_router
from api.routers.property_recommendation import router as property_router

router = APIRouter()

router.include_router(features_router)
router.include_router(property_router)
