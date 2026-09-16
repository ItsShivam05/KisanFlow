"""
Main API Router aggregating all sub-routers.
"""

from fastapi import APIRouter
from ai_service.app.api.health import router as health_router
from ai_service.app.api.forecast import router as forecast_router
from ai_service.app.api.matching import router as matching_router
from ai_service.app.api.routing import router as routing_router
from ai_service.app.api.price import router as price_router
from ai_service.app.api.price_prediction import router as price_prediction_router
from ai_service.app.api.pipeline import router as pipeline_router
from ai_service.app.api.crop_planning import router as crop_planning_router
from ai_service.app.api.allocation import router as allocation_router
from ai_service.app.api.inventory_risk import router as inventory_risk_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(forecast_router)
api_router.include_router(matching_router)
api_router.include_router(routing_router)
api_router.include_router(price_router)
api_router.include_router(price_prediction_router)
api_router.include_router(pipeline_router)
api_router.include_router(crop_planning_router)
api_router.include_router(allocation_router)
api_router.include_router(inventory_risk_router)