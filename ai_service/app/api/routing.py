"""
OR-Tools Route Optimization API Route (Issue #10).
"""

from fastapi import APIRouter, HTTPException
from ai_service.app.schemas.routing import RouteOptimizeRequest, RouteOptimizeResponse
from ai_service.app.optimization.solver import solve_cvrp
from ai_service.app.utils.logger import logger

router = APIRouter(tags=["Route Optimization"])

@router.post("/optimize-route", response_model=RouteOptimizeResponse)
def optimize_route_endpoint(request: RouteOptimizeRequest):
    """
    Solve Capacitated Vehicle Routing Problem (CVRP) with Google OR-Tools.
    Generates multi-stop pickup routes and compares against unoptimized baseline.
    """
    try:
        response = solve_cvrp(request)
        return response
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error during route optimization: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Route optimization failed: {str(e)}")

@router.get("/logistics/real-data")
def get_real_logistics_data():
    """
    Fetch live registered farmers, active inventory lots, fleet vehicles, and mandis
    directly from KisanFlow database (kisanflow_local.sqlite).
    """
    from ai_service.app.services.database_service import fetch_real_logistics_data
    data = fetch_real_logistics_data()
    return data

@router.get("/logistics/scenarios")
def get_logistics_scenarios():
    """
    Return predefined real-world agricultural scenarios populated directly from the database.
    """
    from ai_service.app.services.database_service import fetch_real_logistics_data
    data = fetch_real_logistics_data()
    return {"scenarios": data.get("scenarios", [])}

