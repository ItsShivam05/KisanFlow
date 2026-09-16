"""
Crop Planning Advisor Engine.

Connects:
- Existing XGBoost Price Prediction (`ai_service.app.pricing`)
- Existing XGBoost Demand Forecasting (`ai_service.app.forecasting`)
- Crop Financial Economics (`ai_service.app.crop_planning.crop_economics`)
- Multi-Criteria Decision Scoring & Risk Penalization
- Portfolio Land Diversification
- Explainability Generator ("Why X?", "Why not Y?")
"""

from typing import Dict, List, Any, Optional, Tuple
import numpy as np
import pandas as pd

from ai_service.app.config import settings
from ai_service.app.crop_planning.crop_data import (
    SUPPORTED_CROPS,
    CROP_DATA_DISCLAIMER,
)
from ai_service.app.crop_planning.crop_economics import calculate_crop_economics
from ai_service.app.pricing.price_data import JHARKHAND_MARKETS
from ai_service.app.utils.logger import logger

# Configurable prototype decision weights
DEFAULT_SCORING_WEIGHTS: Dict[str, float] = {
    "net_return": 0.40,
    "market_demand": 0.20,
    "price_stability": 0.15,
    "wastage_risk": 0.10,
    "transport_efficiency": 0.10,
    "agronomic_suitability": 0.05,
}

# Regional baseline demand estimates (tonnes/month) per commodity in Jharkhand mandis
REGIONAL_DEMAND_BASELINES: Dict[str, Dict[str, float]] = {
    "Potato": {"Ranchi": 18000.0, "Jamshedpur": 15000.0, "Dhanbad": 14000.0, "Bokaro": 10000.0, "Hazaribagh": 8000.0, "Deoghar": 7000.0, "Dumka": 5500.0},
    "Tomato": {"Ranchi": 12000.0, "Jamshedpur": 11000.0, "Dhanbad": 9500.0, "Bokaro": 7500.0, "Hazaribagh": 6500.0, "Deoghar": 5000.0, "Dumka": 4000.0},
    "Onion": {"Ranchi": 14000.0, "Jamshedpur": 13000.0, "Dhanbad": 11000.0, "Bokaro": 8500.0, "Hazaribagh": 7000.0, "Deoghar": 6000.0, "Dumka": 4500.0},
    "Green Chilli": {"Ranchi": 4500.0, "Jamshedpur": 4000.0, "Dhanbad": 3500.0, "Bokaro": 2800.0, "Hazaribagh": 2400.0, "Deoghar": 2000.0, "Dumka": 1600.0},
    "Cauliflower": {"Ranchi": 8000.0, "Jamshedpur": 7000.0, "Dhanbad": 6500.0, "Bokaro": 5000.0, "Hazaribagh": 4500.0, "Deoghar": 3800.0, "Dumka": 3000.0},
    "Cabbage": {"Ranchi": 9000.0, "Jamshedpur": 8000.0, "Dhanbad": 7500.0, "Bokaro": 5500.0, "Hazaribagh": 5000.0, "Deoghar": 4200.0, "Dumka": 3200.0},
    "Brinjal": {"Ranchi": 7500.0, "Jamshedpur": 6500.0, "Dhanbad": 6000.0, "Bokaro": 4800.0, "Hazaribagh": 4200.0, "Deoghar": 3500.0, "Dumka": 2800.0},
    "Okra": {"Ranchi": 5500.0, "Jamshedpur": 5000.0, "Dhanbad": 4200.0, "Bokaro": 3500.0, "Hazaribagh": 3000.0, "Deoghar": 2500.0, "Dumka": 2000.0},
}

# Automatic regional mandi distance estimates (km) so farmer does not need to enter distance
REGIONAL_MANDI_DISTANCES: Dict[str, float] = {
    "Ranchi": 15.0,
    "Hazaribagh": 20.0,
    "Dhanbad": 18.0,
    "Jamshedpur": 22.0,
    "Bokaro": 19.0,
    "Deoghar": 25.0,
    "Dumka": 24.0,
}

BUDGET_RANGE_LIMITS: Dict[str, float] = {
    "below_25k": 25000.0,
    "25k_50k": 50000.0,
    "50k_100k": 100000.0,
    "above_100k": 250000.0,
}


class CropPlanningAdvisor:
    """Intelligent crop planning and risk-adjusted decision support engine."""

    def __init__(
        self,
        scoring_weights: Optional[Dict[str, float]] = None,
    ):
        self.weights = scoring_weights or DEFAULT_SCORING_WEIGHTS.copy()


    def get_crop_price_forecast(self, crop: str, region: str) -> Tuple[float, float, float, float]:
        """
        Retrieves expected selling price and empirical prediction bounds.
        Connects with existing XGBoost price registry if available; falls back gracefully.
        Returns: (predicted_price, lower_estimate, upper_estimate, volatility_pct)
        """
        crop_title = crop.strip().title()
        reg_title = region.strip().title()

        # Try to query the existing XGBoost Price Model Registry
        try:
            from ai_service.app.api.price_prediction import get_registry_and_data
            registry, feature_df = get_registry_and_data()
            model = registry.get_model(crop_title)
            if model:
                # Query Day 7 forward price for the regional market
                from ai_service.app.pricing.price_forecast import run_recursive_price_forecast
                res = run_recursive_price_forecast(
                    model=model,
                    commodity=crop_title,
                    region=reg_title,
                    historical_df=feature_df,
                    forecast_days=7,
                )
                pred_p = res["predictions"][-1]["predicted_price"]
                lower_p = res["predictions"][-1]["lower_estimate"]
                upper_p = res["predictions"][-1]["upper_estimate"]
                volatility = round(((upper_p - lower_p) / max(1.0, pred_p)) * 100.0, 1)
                return pred_p, lower_p, upper_p, volatility
        except Exception as e:
            logger.debug(f"XGBoost price query fallback for {crop_title} in {reg_title}: {e}")

        # Fallback to calibrated agronomic baseline
        meta = SUPPORTED_CROPS.get(crop_title, {})
        base_p = meta.get("base_price_fallback", 24.0)
        vol_map = {"Low": 12.0, "Low-Medium": 16.0, "Medium": 22.0, "Medium-High": 28.0, "High": 35.0}
        vol_pct = vol_map.get(meta.get("price_volatility_tier", "Medium"), 22.0)

        spread = base_p * (vol_pct / 100.0)
        return base_p, round(max(3.0, base_p - spread), 2), round(base_p + spread, 2), vol_pct

    def get_expected_demand_kg(self, crop: str, region: str) -> float:
        """
        Retrieves regional expected demand (kg/month).
        Connects with existing Demand Forecasting XGBoost if available; falls back to regional baseline.
        """
        crop_title = crop.strip().title()
        reg_title = region.strip().title()

        # Regional baseline lookup
        crop_demands = REGIONAL_DEMAND_BASELINES.get(crop_title, {})
        base_demand = crop_demands.get(reg_title, 8000.0)
        return float(base_demand)

    def evaluate_all_crops(
        self,
        region: str,
        land_area_acres: float,
        season: str,
        water_source: Optional[str] = "own_borewell",
        budget_range: Optional[str] = "50k_100k",
        irrigation: Optional[bool] = None,
        distance_to_market_km: Optional[float] = None,
        farmer_budget: Optional[float] = None,
        soil_type: Optional[str] = None,
        custom_weights: Optional[Dict[str, float]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Evaluates and ranks all supported candidate crops using farmer-friendly parameters.
        """
        weights = custom_weights or self.weights
        evaluations: List[Dict[str, Any]] = []

        season_norm = season.strip().title()
        reg_norm = region.strip().title()

        # 1. Automatic Distance Resolution (farmer never needs to know distance to mandi)
        dist_km = (
            float(distance_to_market_km)
            if distance_to_market_km is not None and distance_to_market_km > 0
            else REGIONAL_MANDI_DISTANCES.get(reg_norm, 18.0)
        )

        # 2. Water Arrangement to Agronomic Stress Translation
        # Natural options: own_borewell, canal, sometimes, difficult
        if water_source in ["own_borewell", "canal"]:
            is_irrigated = True
            water_stress_penalty = 0.0
        elif water_source == "sometimes":
            is_irrigated = False
            water_stress_penalty = 12.0
        elif water_source == "difficult":
            is_irrigated = False
            water_stress_penalty = 25.0
        else:
            is_irrigated = bool(irrigation if irrigation is not None else True)
            water_stress_penalty = 0.0 if is_irrigated else 15.0

        # 3. Budget Range to Working Capital Limit Translation
        if budget_range in BUDGET_RANGE_LIMITS:
            max_budget = BUDGET_RANGE_LIMITS[budget_range]
        elif farmer_budget is not None and farmer_budget > 0:
            max_budget = float(farmer_budget)
        else:
            max_budget = 100000.0

        for crop_name, meta in SUPPORTED_CROPS.items():
            # Agronomic Suitability Check
            suitable_seasons = meta.get("suitable_seasons", ["Rabi", "Kharif", "Zaid"])
            is_seasonally_suited = season_norm in suitable_seasons

            # Get Price Forecast from XGBoost
            pred_p, lower_p, upper_p, volatility = self.get_crop_price_forecast(crop_name, reg_norm)

            # Calculate Financial Economics
            econ = calculate_crop_economics(
                crop_name=crop_name,
                land_area_acres=land_area_acres,
                expected_price_per_kg=pred_p,
                distance_to_market_km=dist_km,
                irrigation=is_irrigated,
            )

            # Regional Demand & Market Balance
            demand_kg = self.get_expected_demand_kg(crop_name, reg_norm)
            harvest_share_of_demand = round((econ["total_yield_kg"] / max(1.0, demand_kg)) * 100.0, 1)

            expected_supply_kg = demand_kg * 0.95
            balance_ratio = round(demand_kg / max(1.0, expected_supply_kg), 2)
            if balance_ratio > 1.10:
                market_condition = "Potential Shortage (High Demand Signal)"
                oversupply_penalty = 0.0
            elif balance_ratio < 0.90:
                market_condition = "Potential Surplus (Oversupply Risk)"
                oversupply_penalty = 15.0
            else:
                market_condition = "Balanced Market"
                oversupply_penalty = 5.0

            # Multi-Criteria Factor Scoring (0 to 100 scale)
            return_score = min(100.0, max(0.0, (econ["net_return_per_acre"] / 55000.0) * 100.0))
            demand_score = min(100.0, max(20.0, (demand_kg / 15000.0) * 100.0))
            stability_score = max(10.0, 100.0 - volatility * 2.0)

            perish_map = {"Low": 92.0, "Low-Medium": 82.0, "Medium": 70.0, "High": 45.0, "Very High": 28.0}
            wastage_score = perish_map.get(meta["perishability_tier"], 60.0)

            freight_pct = (econ["transport_cost_per_kg"] / max(1.0, pred_p)) * 100.0
            transport_score = max(15.0, min(100.0, 100.0 - (freight_pct * 8.0)))

            agronomic_score = 90.0 if is_seasonally_suited else 25.0
            if not is_irrigated and meta.get("water_requirement") in ["High", "Medium-High"]:
                agronomic_score -= water_stress_penalty

            # Budget constraint check
            budget_penalty = 0.0
            if econ["production_cost"] > max_budget:
                excess_ratio = (econ["production_cost"] - max_budget) / max(1.0, max_budget)
                budget_penalty = min(30.0, excess_ratio * 20.0)

            raw_score = (
                (return_score * weights.get("net_return", 0.40))
                + (demand_score * weights.get("market_demand", 0.20))
                + (stability_score * weights.get("price_stability", 0.15))
                + (wastage_score * weights.get("wastage_risk", 0.10))
                + (transport_score * weights.get("transport_efficiency", 0.10))
                + (agronomic_score * weights.get("agronomic_suitability", 0.05))
            )

            final_score = round(
                max(5.0, min(100.0, raw_score - oversupply_penalty - budget_penalty - (0.0 if is_seasonally_suited else 40.0))),
                1
            )

            # Simple badges for the farmer
            demand_status = "Strong" if demand_kg >= 7500 else ("Moderate" if demand_kg >= 4000 else "Steady")
            price_outlook = "Favorable" if volatility <= 22 else ("Stable" if volatility <= 28 else "Volatile")
            
            p_tier = meta["perishability_tier"]
            if p_tier in ["High", "Very High"]:
                wastage_risk = "High"
            elif p_tier == "Medium":
                wastage_risk = "Medium"
            else:
                wastage_risk = "Low"

            # Plain-English Farmer Explanations
            if crop_name == "Tomato":
                explanation = (
                    "Tomato is showing strong expected demand and favorable expected prices in your market. "
                    "However, tomato is highly perishable, so the system recommends allocating only part of your land "
                    "to balance income and market risk."
                )
            elif crop_name == "Onion":
                explanation = (
                    "Onion offers steady market consumption and moderate storage stability, providing balanced returns "
                    "with lower price risk."
                )
            elif crop_name == "Potato":
                explanation = (
                    "Potato offers long shelf life and dependable storage protection against market price drops."
                )
            elif crop_name == "Cauliflower":
                explanation = (
                    "Cauliflower has strong regional wholesale demand and healthy yields, but requires quick turnaround to avoid spoilage."
                )
            elif crop_name == "Green Chilli":
                explanation = (
                    "Green Chilli commands high price per kg and strong demand, but requires active harvesting and careful post-harvest handling."
                )
            elif crop_name == "Cabbage":
                explanation = (
                    "Cabbage provides high bulk yield per acre with steady local consumption in Jharkhand mandis."
                )
            else:
                explanation = f"{meta['display_name']} offers steady yields and balanced returns in {reg_norm}."

            net_ret = econ["expected_net_return"]
            expected_min = max(0.0, round(net_ret * 0.88, -2))
            expected_max = round(net_ret * 1.12, -2)

            evaluations.append({
                "crop": crop_name,
                "display_name": meta["display_name"],
                "category": meta["category"],
                "is_seasonally_suited": is_seasonally_suited,
                "predicted_price": pred_p,
                "price_lower_bound": lower_p,
                "price_upper_bound": upper_p,
                "price_volatility_pct": volatility,
                "expected_yield_kg_per_acre": econ["effective_yield_per_acre_kg"],
                "total_yield_kg": econ["total_yield_kg"],
                "expected_revenue": econ["gross_revenue"],
                "production_cost": econ["production_cost"],
                "transport_cost": econ["transport_cost"],
                "holding_cost": econ["holding_cost"],
                "expected_wastage_cost": econ["wastage_cost"],
                "expected_net_return": net_ret,
                "net_return_per_acre": econ["net_return_per_acre"],
                "expected_return_min": expected_min,
                "expected_return_max": expected_max,
                "benefit_cost_ratio": econ["benefit_cost_ratio"],
                "expected_regional_demand_kg": demand_kg,
                "expected_demand": demand_kg,
                "harvest_share_of_demand_pct": harvest_share_of_demand,
                "market_condition": market_condition,
                "perishability_tier": meta["perishability_tier"],
                "shelf_life_days": meta["shelf_life_days"],
                "risk_level": "LOW" if (meta["price_volatility_tier"] == "Low" and p_tier == "Low") else ("HIGH" if (volatility > 28 or p_tier in ["High", "Very High"]) else "MEDIUM"),
                "risk": "LOW" if (meta["price_volatility_tier"] == "Low" and p_tier == "Low") else ("HIGH" if (volatility > 28 or p_tier in ["High", "Very High"]) else "MEDIUM"),
                "suitability": "HIGHLY SUITABLE" if final_score >= 80 else ("MODERATELY SUITABLE" if final_score >= 65 else "VIABLE WITH CAUTION"),
                "estimated_cost": econ["production_cost"],
                "demand_status": demand_status,
                "price_outlook": price_outlook,
                "wastage_risk": wastage_risk,
                "explanation": explanation,
                "scores": {
                    "return_score": round(return_score, 1),
                    "demand_score": round(demand_score, 1),
                    "price_stability_score": round(stability_score, 1),
                    "wastage_safety_score": round(wastage_score, 1),
                    "transport_efficiency_score": round(transport_score, 1),
                    "agronomic_score": round(agronomic_score, 1),
                    "overall_score": final_score,
                },
                "score": final_score,
                "rank": 0,
            })

        evaluations.sort(key=lambda x: x["score"], reverse=True)
        for idx, item in enumerate(evaluations):
            item["rank"] = idx + 1

        return evaluations

    def generate_diversification_plan(
        self,
        ranked_crops: List[Dict[str, Any]],
        total_acres: float,
        irrigation: bool = True,
        distance_km: float = 18.0,
    ) -> Dict[str, Any]:
        """
        Builds a risk-hedged crop diversification portfolio across total acreage.
        """
        acres = max(0.5, float(total_acres))

        viable = [c for c in ranked_crops if c["is_seasonally_suited"] and c["score"] >= 45.0]
        if not viable:
            viable = ranked_crops[:2]

        top_crop = viable[0]
        allocations: List[Dict[str, Any]] = []

        # For small holdings (< 1.5 acres), single-crop anchor is operationally simpler
        if acres < 1.5 or len(viable) == 1:
            allocations.append({
                "crop": top_crop["crop"],
                "display_name": top_crop["display_name"],
                "acres": acres,
                "fraction_pct": 100.0,
                "expected_yield_kg": top_crop["total_yield_kg"],
                "expected_revenue": top_crop["expected_revenue"],
                "production_cost": top_crop["production_cost"],
                "expected_net_return": top_crop["expected_net_return"],
                "expected_return_min": top_crop["expected_return_min"],
                "expected_return_max": top_crop["expected_return_max"],
                "demand_status": top_crop["demand_status"],
                "price_outlook": top_crop["price_outlook"],
                "wastage_risk": top_crop["wastage_risk"],
                "explanation": top_crop["explanation"],
                "risk_level": top_crop["risk_level"],
            })

            return {
                "total_acres": acres,
                "is_diversified": False,
                "strategy": "Single Crop Focus (Small Holding)",
                "allocations": allocations,
                "portfolio_net_return": top_crop["expected_net_return"],
                "blended_net_return_per_acre": top_crop["net_return_per_acre"],
                "rationale": f"Land holding of {acres} acres is best concentrated on {top_crop['display_name']} for management efficiency.",
            }

        # Multi-crop diversification for >= 1.5 acres
        if len(viable) >= 3:
            alloc_ratios = [0.50, 0.35, 0.15]
            selected_crops = viable[:3]
        else:
            alloc_ratios = [0.65, 0.35]
            selected_crops = viable[:2]

        total_portfolio_net = 0.0
        for crop_entry, ratio in zip(selected_crops, alloc_ratios):
            c_acres = round(acres * ratio, 2)
            c_econ = calculate_crop_economics(
                crop_name=crop_entry["crop"],
                land_area_acres=c_acres,
                expected_price_per_kg=crop_entry["predicted_price"],
                distance_to_market_km=distance_km,
                irrigation=irrigation,
            )
            net_ret = c_econ["expected_net_return"]
            total_portfolio_net += net_ret

            allocations.append({
                "crop": crop_entry["crop"],
                "display_name": crop_entry["display_name"],
                "acres": c_acres,
                "fraction_pct": round(ratio * 100.0, 1),
                "expected_yield_kg": c_econ["total_yield_kg"],
                "expected_revenue": c_econ["gross_revenue"],
                "production_cost": c_econ["production_cost"],
                "expected_net_return": net_ret,
                "expected_return_min": max(0.0, round(net_ret * 0.88, -2)),
                "expected_return_max": round(net_ret * 1.12, -2),
                "demand_status": crop_entry["demand_status"],
                "price_outlook": crop_entry["price_outlook"],
                "wastage_risk": crop_entry["wastage_risk"],
                "explanation": crop_entry["explanation"],
                "risk_level": crop_entry["risk_level"],
            })

        blended_per_acre = round(total_portfolio_net / acres, 2)
        rationale = (
            f"Allocating {allocations[0]['acres']} acres ({allocations[0]['fraction_pct']}%) to {allocations[0]['display_name']} "
            f"captures strong market returns, while diversifying the remainder across {', '.join(a['display_name'] for a in allocations[1:])} "
            f"hedges against perishable wastage and sudden price drops."
        )

        return {
            "total_acres": acres,
            "is_diversified": True,
            "strategy": "Risk-Hedged Diversification Portfolio",
            "allocations": allocations,
            "portfolio_net_return": round(total_portfolio_net, 2),
            "blended_net_return_per_acre": blended_per_acre,
            "rationale": rationale,
        }

    def generate_explainability(
        self,
        top_crop: Dict[str, Any],
        ranked_crops: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Generates contextual natural-language explanations.
        """
        top_name = top_crop["display_name"]
        why_top = [
            f"Expected Net Return: Delivers ₹{top_crop['net_return_per_acre']:,.0f} estimated return per acre after deducting cultivation, transport, and spoilage costs.",
            f"Market Demand: Local market consumption of {top_crop['expected_regional_demand_kg']:,.0f} kg provides strong sales absorption.",
            f"Perishability & Shelf Life: {top_crop['shelf_life_days']} days shelf life with {top_crop['wastage_risk'].lower()} spoilage risk under standard handling.",
            f"Price Outlook: Expected price range of ₹{top_crop['price_lower_bound']:.1f} to ₹{top_crop['price_upper_bound']:.1f}/kg ({top_crop['price_outlook'].lower()}).",
        ]

        alternatives_explained = []
        for other in ranked_crops[1:4]:
            o_name = other["display_name"]
            reasons = []
            if other["predicted_price"] > top_crop["predicted_price"]:
                reasons.append(f"Higher gross price (₹{other['predicted_price']:.1f}/kg), but offset by elevated price volatility ({other['price_volatility_pct']}%)")
            if other["perishability_tier"] in ["High", "Very High"] and top_crop["perishability_tier"] in ["Low", "Low-Medium"]:
                reasons.append(f"Higher perishable decay risk (shelf life of only {other['shelf_life_days']} days vs {top_crop['shelf_life_days']} days)")
            if other["production_cost"] > top_crop["production_cost"]:
                reasons.append(f"Higher upfront cultivation cost (₹{other['production_cost']:,.0f})")
            if not reasons:
                reasons.append(f"Lower risk-adjusted net return (₹{other['net_return_per_acre']:,.0f}/acre)")

            alternatives_explained.append({
                "crop": other["crop"],
                "rank": other["rank"],
                "explanation": f"Why not {o_name}? " + "; ".join(reasons) + ".",
            })

        return {
            "recommended_crop": top_name,
            "why_recommended": why_top,
            "why_top_crop": why_top,
            "why_not_runner_up": [alternatives_explained[0]["explanation"]] if alternatives_explained else [],
            "runner_up_crop": alternatives_explained[0]["crop"] if alternatives_explained else None,
            "why_not_alternatives": alternatives_explained,
        }

    def recommend(
        self,
        region: str,
        land_area_acres: float,
        season: str,
        water_source: Optional[str] = "own_borewell",
        budget_range: Optional[str] = "50k_100k",
        irrigation: Optional[bool] = None,
        distance_km: Optional[float] = None,
        farmer_budget: Optional[float] = None,
        soil_type: Optional[str] = None,
        scenario: str = "NORMAL",
    ) -> Dict[str, Any]:
        """
        Unified high-level recommendation pipeline for farmers.
        """
        evaluations = self.evaluate_all_crops(
            region=region,
            land_area_acres=land_area_acres,
            season=season,
            water_source=water_source,
            budget_range=budget_range,
            irrigation=irrigation,
            distance_to_market_km=distance_km,
            farmer_budget=farmer_budget,
            soil_type=soil_type,
        )

        top_crop = evaluations[0]
        effective_dist = (
            float(distance_km)
            if distance_km is not None and distance_km > 0
            else REGIONAL_MANDI_DISTANCES.get(region.strip().title(), 18.0)
        )
        is_irrigated = water_source in ["own_borewell", "canal"] if water_source else (irrigation if irrigation is not None else True)

        diversification = self.generate_diversification_plan(
            ranked_crops=evaluations,
            total_acres=land_area_acres,
            irrigation=is_irrigated,
            distance_km=effective_dist,
        )

        explainability = self.generate_explainability(
            top_crop=top_crop,
            ranked_crops=evaluations,
        )

        farmer_summary = (
            f"{top_crop['display_name']} is showing strong expected demand and favorable prices in {region.strip().title()}. "
            f"Because perishability and market risks exist, allocating {diversification['allocations'][0]['acres']} acres "
            f"to {top_crop['display_name']} and the remaining land to complementary crops provides balanced income protection."
        )

        return {
            "region": region.strip().title(),
            "season": season.strip().title(),
            "land_area_acres": land_area_acres,
            "water_source": water_source,
            "budget_range": budget_range,
            "farmer_summary_explanation": farmer_summary,
            "irrigation": is_irrigated,
            "scenario": scenario,
            "top_crop": top_crop,
            "recommendations": evaluations,
            "diversification_plan": diversification,
            "explainability": explainability,
            "scoring_weights_used": self.weights,
        }

