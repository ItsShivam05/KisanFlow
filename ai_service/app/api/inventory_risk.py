"""
FastAPI Router for Admin-Facing Inventory Risk & Surplus Management.
Provides endpoints to assess perishable inventory risks, compare action trade-offs,
and record admin-approved surplus disposition decisions.
"""

from typing import Optional, List
from fastapi import APIRouter, HTTPException, Query

from ai_service.app.schemas.inventory_risk import (
    InventoryRiskOverviewResponse,
    InventoryRiskItem,
    ActionEvaluation,
    ApproveActionRequest,
    ApproveActionResponse,
)
from ai_service.app.inventory_risk.decision_engine import (
    build_inventory_risk_overview,
    get_inventory_risk_item,
    approve_inventory_action,
)
from ai_service.app.utils.logger import logger

router = APIRouter(prefix="/admin/inventory-risk", tags=["Inventory Risk & Surplus Management"])


@router.get("", response_model=InventoryRiskOverviewResponse)
def get_inventory_risk_overview():
    """
    Returns high-level inventory risk metrics, urgency distribution,
    and detailed risk evaluations for all active agricultural inventory lots.
    """
    try:
        overview = build_inventory_risk_overview()
        return overview
    except Exception as e:
        logger.error(f"Error building inventory risk overview: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to assess inventory risk: {str(e)}")


@router.post("/analyze", response_model=InventoryRiskOverviewResponse)
def analyze_inventory_risk():
    """
    Forces a fresh re-evaluation of inventory risk across all live lots
    using current market arrivals, price intelligence, and weather signals.
    """
    try:
        overview = build_inventory_risk_overview()
        return overview
    except Exception as e:
        logger.error(f"Error re-analyzing inventory risk: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to analyze inventory risk: {str(e)}")


@router.get("/{item_id}/options", response_model=List[ActionEvaluation])
def get_inventory_item_options(item_id: str):
    """
    Returns side-by-side evaluations for all 8 disposition options
    for a specific inventory lot.
    """
    item = get_inventory_risk_item(item_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Inventory lot '{item_id}' not found.")
    return [item.recommended_action] + item.alternative_actions


@router.get("/{item_id}", response_model=InventoryRiskItem)
def get_inventory_item_detail(item_id: str):
    """
    Returns full risk profile, calculation details, and recommendations for a single lot.
    """
    item = get_inventory_risk_item(item_id)
    if not item:
        raise HTTPException(status_code=404, detail=f"Inventory lot '{item_id}' not found.")
    return item


@router.post("/approve", response_model=ApproveActionResponse)
def approve_action(request: ApproveActionRequest):
    """
    Records Admin approval of a recommended or custom action on an inventory lot.
    Integrates with downstream logistics routing and buyer allocation if applicable.
    """
    try:
        qty = request.approved_quantity if request.approved_quantity is not None else request.approved_quantity_kg
        res = approve_inventory_action(
            inventory_id=request.inventory_id,
            action_type=request.action_type,
            approved_quantity=qty,
        )
        return res
    except Exception as e:
        logger.error(f"Error approving inventory action: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to record action approval: {str(e)}")
