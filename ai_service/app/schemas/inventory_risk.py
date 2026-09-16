"""
Schemas for Inventory Risk & Surplus Management.
Defines data contracts for inventory batches, risk evaluations, action options, and decision recommendations.
"""

from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class InventoryRiskActionType(str, Enum):
    SELL_NORMALLY = "SELL_NORMALLY"
    REDIRECT_TO_MARKET = "REDIRECT_TO_MARKET"
    FIND_ALTERNATIVE_BUYER = "FIND_ALTERNATIVE_BUYER"
    CONTROLLED_DISCOUNT = "CONTROLLED_DISCOUNT"
    STORE = "STORE"
    PROCESSING_BUYER = "PROCESSING_BUYER"
    REDISTRIBUTE = "REDISTRIBUTE"
    RECOVERY_OPTION = "RECOVERY_OPTION"


class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class UrgencyLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PerishabilityCategory(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class ActionEvaluation(BaseModel):
    action_type: InventoryRiskActionType
    title: str = Field(..., description="Action title, e.g., 'Redirect 800 kg to Ranchi Mandi'")
    expected_revenue: float = Field(..., description="Projected gross revenue in INR")
    transport_cost: float = Field(0.0, description="Estimated transportation cost in INR")
    storage_cost: float = Field(0.0, description="Estimated holding/storage cost in INR")
    expected_wastage_cost: float = Field(0.0, description="Estimated economic loss due to spoilage in INR")
    discount_loss: float = Field(0.0, description="Revenue surrendered to discounting in INR")
    expected_net_value: float = Field(..., description="Net economic value = Revenue - All applicable costs")
    risk_level: RiskLevel
    urgency: UrgencyLevel
    feasibility: bool = Field(True, description="Whether this action is operationally feasible")
    destination_market_or_buyer: Optional[str] = Field(None, description="Target destination or buyer entity name")
    distance_km: Optional[float] = Field(None, description="Distance to destination if redirected")
    explanation: str = Field(..., description="Plain-English explanation of why this option yields this net outcome")


class InventoryRiskItem(BaseModel):
    inventory_id: str
    product_name: str
    commodity: str
    current_quantity_kg: float
    available_quantity_kg: float
    current_price_per_kg: float
    expected_future_price_per_kg: float
    price_trend: str = Field(..., description="'UPWARD', 'STABLE', or 'DOWNWARD'")
    forecasted_demand_kg: float
    surplus_kg: float
    perishability: PerishabilityCategory
    harvest_date: str
    days_in_inventory: int
    estimated_remaining_shelf_life_days: int
    urgency: UrgencyLevel
    urgency_window_text: str = Field(..., description="e.g. 'Immediate action recommended' or 'Action within 24 hours'")
    risk_score: float = Field(..., description="Composite transparent risk score [0 - 100]")
    risk_level: RiskLevel
    potential_value_at_risk: float = Field(..., description="Estimated rupee value exposed to loss")
    projected_inaction_wastage_kg: float = Field(0.0, description="Projected physical spoilage kg if stock is held locally without action")
    projected_inaction_wastage_cost: float = Field(0.0, description="Rupee loss associated with holding spoilage")
    wastage_prevented_pct: float = Field(0.0, description="Percentage of surplus wastage eliminated by recommended action")
    recommended_action: ActionEvaluation
    alternative_actions: List[ActionEvaluation]
    why_recommended: List[str] = Field(..., description="Bullet points explaining why this decision is optimal")
    status: str = Field("AT_RISK", description="NORMAL, SURPLUS, AT_RISK, URGENT, CRITICAL, REDIRECTED, STORED, etc.")
    region: Optional[str] = "Ranchi"
    location_name: Optional[str] = "KisanFlow Central Aggregation Hub"


class InventoryRiskOverviewResponse(BaseModel):
    total_inventory_kg: float
    at_risk_inventory_kg: float
    surplus_inventory_kg: float
    total_value_at_risk_inr: float
    urgent_actions_count: int
    total_projected_wastage_kg: float = Field(0.0, description="Total projected wastage across all active lots if no intervention is taken")
    total_projected_wastage_cost_inr: float = Field(0.0, description="Rupee loss from holding spoilage")
    total_preventable_wastage_kg: float = Field(0.0, description="Total produce salvageable through dynamic recommendations")
    urgency_breakdown: Dict[str, float] = Field(
        default_factory=lambda: {"HIGH": 0.0, "MEDIUM": 0.0, "LOW": 0.0, "CRITICAL": 0.0}
    )
    items: List[InventoryRiskItem]
    data_source_mode: str = "Real Database + Model Intelligence (Prototype calibrated)"


class ApproveActionRequest(BaseModel):
    inventory_id: str
    action_type: InventoryRiskActionType
    approved_quantity: Optional[float] = None
    approved_quantity_kg: Optional[float] = None
    notes: Optional[str] = None


class ApproveActionResponse(BaseModel):
    success: bool
    inventory_id: str
    new_status: str
    action_taken: InventoryRiskActionType
    message: str
    next_step_module: Optional[str] = None  # e.g. "ROUTE_OPTIMIZATION", "BUYER_MATCHING"
    next_step_url: Optional[str] = None
