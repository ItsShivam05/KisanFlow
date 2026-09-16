"""
Unit and Integration Tests for Inventory Risk & Surplus Management Module.
Validates:
- Transparent composite risk score logic
- Objective function: Expected Net Value calculation
- 8 Action alternatives evaluation
- Decision explainability generation
- REST API endpoints for Admin overview, item options, and approval flow
"""

import pytest
from fastapi.testclient import TestClient

from ai_service.app.main import app
from ai_service.app.schemas.inventory_risk import (
    InventoryRiskActionType,
    RiskLevel,
    UrgencyLevel,
)
from ai_service.app.inventory_risk.decision_engine import (
    build_inventory_risk_overview,
    compute_inventory_risk,
    evaluate_action_options,
    get_inventory_risk_item,
    approve_inventory_action,
)

client = TestClient(app)


def test_action_options_evaluation():
    """Verify all 8 action alternatives are evaluated with mathematically consistent net values."""
    actions = evaluate_action_options(
        commodity="Tomato",
        quantity_kg=1000.0,
        surplus_kg=600.0,
        current_price=30.0,
        expected_future_price=24.0,
        remaining_days=3,
        region="Ranchi",
    )

    assert len(actions) == 8
    action_types = {a.action_type for a in actions}
    expected_types = {
        InventoryRiskActionType.SELL_NORMALLY,
        InventoryRiskActionType.REDIRECT_TO_MARKET,
        InventoryRiskActionType.FIND_ALTERNATIVE_BUYER,
        InventoryRiskActionType.CONTROLLED_DISCOUNT,
        InventoryRiskActionType.STORE,
        InventoryRiskActionType.PROCESSING_BUYER,
        InventoryRiskActionType.REDISTRIBUTE,
        InventoryRiskActionType.RECOVERY_OPTION,
    }
    assert action_types == expected_types

    for action in actions:
        # Expected Net Value = Expected Revenue - Transport - Storage - Wastage - Discount Loss
        expected_net = (
            action.expected_revenue
            - action.transport_cost
            - action.storage_cost
            - action.expected_wastage_cost
            - action.discount_loss
        )
        assert abs(action.expected_net_value - round(expected_net, 2)) <= 0.05


def test_composite_risk_score_bounds():
    """Ensure composite risk score stays within [0, 100] and risk levels are properly assigned."""
    test_lot = {
        "id": "test-lot-1",
        "product_name": "Fresh Tomato",
        "commodity": "Tomato",
        "total_quantity_kg": 1000.0,
        "available_quantity_kg": 1000.0,
        "asking_price_per_kg": 32.0,
        "harvest_date": "2026-09-14",
        "region": "Ranchi",
    }
    item = compute_inventory_risk(test_lot)
    assert 0 <= item.risk_score <= 100
    assert item.risk_level in [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL]
    assert item.urgency in [UrgencyLevel.LOW, UrgencyLevel.MEDIUM, UrgencyLevel.HIGH, UrgencyLevel.CRITICAL]
    assert item.recommended_action.action_type in InventoryRiskActionType
    assert len(item.why_recommended) >= 2
    assert len(item.alternative_actions) >= 1


def test_inventory_risk_overview_builder():
    """Verify overview aggregates totals accurately across lots."""
    overview = build_inventory_risk_overview()
    assert overview.total_inventory_kg > 0
    assert len(overview.items) > 0
    assert "CRITICAL" in overview.urgency_breakdown
    assert overview.total_value_at_risk_inr >= 0


def test_api_get_overview():
    """Verify GET /admin/inventory-risk endpoint."""
    res = client.get("/admin/inventory-risk")
    assert res.status_code == 200
    data = res.json()
    assert "total_inventory_kg" in data
    assert "items" in data
    assert len(data["items"]) >= 1


def test_api_reanalyze():
    """Verify POST /admin/inventory-risk/analyze endpoint."""
    res = client.post("/admin/inventory-risk/analyze")
    assert res.status_code == 200
    data = res.json()
    assert data["total_inventory_kg"] > 0


def test_api_item_options():
    """Verify GET /admin/inventory-risk/{item_id}/options endpoint."""
    overview = client.get("/admin/inventory-risk").json()
    first_item_id = overview["items"][0]["inventory_id"]

    res = client.get(f"/admin/inventory-risk/{first_item_id}/options")
    assert res.status_code == 200
    options = res.json()
    assert len(options) == 8


def test_api_approve_action():
    """Verify POST /admin/inventory-risk/approve endpoint."""
    overview = client.get("/admin/inventory-risk").json()
    first_item_id = overview["items"][0]["inventory_id"]

    payload = {
        "inventory_id": first_item_id,
        "action_type": InventoryRiskActionType.REDIRECT_TO_MARKET.value,
        "approved_quantity": 500.0,
        "notes": "Admin approved dispatch to Jamshedpur wholesale market",
    }
    res = client.post("/admin/inventory-risk/approve", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["inventory_id"] == first_item_id
    assert data["action_taken"] == InventoryRiskActionType.REDIRECT_TO_MARKET.value
    assert data["next_step_module"] == "ROUTE_OPTIMIZATION"
    assert "/logistics-simulator" in data["next_step_url"]
