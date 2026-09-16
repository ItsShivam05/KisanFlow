"""
Database service to fetch real agricultural records from KisanFlow SQLite/Postgres.
Queries registered farmers, active inventory lots, available fleet vehicles, and buyer destinations.
"""

from pathlib import Path
import sqlite3
from typing import Any, Dict, List, Optional
from ai_service.app.utils.logger import logger

def get_sqlite_path() -> Path:
    """Resolve the absolute path to kisanflow_local.sqlite"""
    # From ai_service/app/services/database_service.py -> 4 levels up to workspace root -> backend/kisanflow_local.sqlite
    base_dir = Path(__file__).resolve().parents[3]
    return base_dir / "backend" / "kisanflow_local.sqlite"

def get_db_connection() -> Optional[sqlite3.Connection]:
    db_path = get_sqlite_path()
    if not db_path.exists():
        logger.warning(f"[DB Service] SQLite database file not found at {db_path}")
        return None
    try:
        conn = sqlite3.connect(str(db_path))
        conn.row_factory = sqlite3.Row
        return conn
    except Exception as e:
        logger.error(f"[DB Service] Failed to connect to SQLite: {e}")
        return None

def fetch_real_logistics_data() -> Dict[str, Any]:
    """
    Fetch real registered farmers, live inventory batches, fleet vehicles, and mandis from the database.
    """
    conn = get_db_connection()
    if not conn:
        return {
            "success": False,
            "source": "fallback",
            "message": "SQLite database offline or not found.",
            "farmers": [],
            "vehicles": [],
            "destinations": [],
            "scenarios": []
        }

    try:
        cur = conn.cursor()

        # 1. Fetch all farmers with active inventory
        farmer_inventory_rows = cur.execute("""
            SELECT f.user_id, f.farm_name, f.phone, f.village, f.district, f.state,
                   f.latitude, f.longitude, f.reliability_score,
                   i.id as inventory_id, p.name as product_name, p.shelf_life_days,
                   i.available_quantity_kg, i.asking_price_per_kg, i.quality_grade, i.harvest_date
            FROM farmers f
            JOIN inventory i ON i.farmer_user_id = f.user_id
            JOIN products p ON i.product_id = p.id
            WHERE f.latitude IS NOT NULL AND f.longitude IS NOT NULL
            ORDER BY f.district, f.farm_name
        """).fetchall()

        farmers_with_inventory = [dict(r) for r in farmer_inventory_rows]

        # 2. Fetch fleet vehicles
        vehicle_rows = cur.execute("""
            SELECT id, name, registration_number, capacity_kg, cost_per_km, active
            FROM vehicles
            WHERE active = 1
        """).fetchall()
        vehicles = [dict(r) for r in vehicle_rows]

        # 3. Fetch buyer / mandi destinations
        buyer_rows = cur.execute("""
            SELECT user_id, organization_name, destination_name, region, latitude, longitude
            FROM buyers
            WHERE latitude IS NOT NULL AND longitude IS NOT NULL
        """).fetchall()
        destinations = [dict(r) for r in buyer_rows]

        # 4. Construct Scenarios based on real clusters in database
        # Scenario 1: Ranchi Agri Corridor (Ormanjhi, Angara, Namkum -> Ranchi Mandi)
        ranchi_farms = [f for f in farmers_with_inventory if f["district"] == "Ranchi"]
        ranchi_vehicle = next((v for v in vehicles if "Ranchi" in v["name"]), vehicles[0] if vehicles else None)
        ranchi_dest = next((d for d in destinations if "Ranchi" in d["organization_name"] or d["region"] == "Ranchi"), None)

        # Scenario 2: Patna Agricultural Cluster (Phulwari Sharif, Danapur, Maner -> Patna Fresh Mart)
        patna_farms = [f for f in farmers_with_inventory if f["district"] == "Patna" and f["latitude"] is not None][:3]
        patna_vehicle = next((v for v in vehicles if "Patna" in v["name"]), vehicles[0] if vehicles else None)
        patna_dest = next((d for d in destinations if "Patna" in d["organization_name"] or d["region"] == "Patna"), None)

        # Scenario 3: Greater Jharkhand Network (Hazaribagh, Dhanbad, Jamshedpur)
        jharkhand_state_farms = [f for f in farmers_with_inventory if f["state"] == "Jharkhand" and f["district"] != "Ranchi"][:3]
        jh_vehicle = next((v for v in vehicles if "Hazaribagh" in v["name"]), vehicles[0] if vehicles else None)

        scenarios = []

        if ranchi_farms:
            scenarios.append({
                "id": "ranchi_corridor",
                "name": "Ranchi Agricultural Corridor",
                "region": "Ranchi, Jharkhand",
                "description": "Consolidated pickup across rural Ranchi farms delivering to Pandra Krishi Bazar.",
                "commodity": ranchi_farms[0]["product_name"] if ranchi_farms else "Tomato",
                "perishability": "HIGH",
                "product_value_per_kg": float(ranchi_farms[0]["asking_price_per_kg"]) if ranchi_farms else 32.0,
                "cost_per_km": float(ranchi_vehicle["cost_per_km"]) if ranchi_vehicle else 20.0,
                "vehicle": ranchi_vehicle or {
                    "id": "v-ranchi",
                    "name": "KisanFlow Eicher Pro 4T (Ranchi)",
                    "registration_number": "JH-01-KF-4000",
                    "capacity_kg": 4000.0,
                    "cost_per_km": 20.0
                },
                "depot": {
                    "id": "depot-ranchi",
                    "name": "Ranchi Central Logistics Depot",
                    "type": "depot",
                    "latitude": 23.3600,
                    "longitude": 85.3900,
                    "village": "Tatisilwai, Ranchi"
                },
                "mandi": {
                    "id": ranchi_dest["user_id"] if ranchi_dest else "mandi-ranchi",
                    "name": ranchi_dest["destination_name"] if ranchi_dest else "Ranchi Mandi (Pandra Krishi Bazar)",
                    "type": "mandi",
                    "latitude": float(ranchi_dest["latitude"]) if ranchi_dest else 23.3850,
                    "longitude": float(ranchi_dest["longitude"]) if ranchi_dest else 85.2810,
                    "village": "Pandra, Ranchi"
                },
                "farms": [
                    {
                        "id": f"farm-{idx+1}",
                        "user_id": f["user_id"],
                        "inventory_id": f["inventory_id"],
                        "name": f["farm_name"],
                        "type": "farm",
                        "village": f"{f['village']}, {f['district']}",
                        "latitude": float(f["latitude"]),
                        "longitude": float(f["longitude"]),
                        "quantity_kg": float(f["available_quantity_kg"]),
                        "commodity": f["product_name"],
                        "product_value_per_kg": float(f["asking_price_per_kg"]),
                        "reliability_score": float(f["reliability_score"]) if f["reliability_score"] else 0.9
                    }
                    for idx, f in enumerate(ranchi_farms)
                ]
            })

        if patna_farms:
            scenarios.append({
                "id": "patna_corridor",
                "name": "Patna Agricultural Cluster",
                "region": "Patna, Bihar",
                "description": "Vegetable collection across Phulwari, Danapur, and Maner farms delivering to Patna Fresh Mart.",
                "commodity": patna_farms[0]["product_name"] if patna_farms else "Tomato",
                "perishability": "HIGH",
                "product_value_per_kg": float(patna_farms[0]["asking_price_per_kg"]) if patna_farms and isinstance(patna_farms[0]["asking_price_per_kg"], (int, float)) else 28.0,
                "cost_per_km": float(patna_vehicle["cost_per_km"]) if patna_vehicle else 20.0,
                "vehicle": patna_vehicle or {
                    "id": "v-patna",
                    "name": "KisanFlow Mini Truck (Patna)",
                    "registration_number": "BR-01-KF-1001",
                    "capacity_kg": 5000.0,
                    "cost_per_km": 20.0
                },
                "depot": {
                    "id": "depot-patna",
                    "name": "Patna Logistics Hub",
                    "type": "depot",
                    "latitude": 25.5900,
                    "longitude": 85.1200,
                    "village": "Patna Central"
                },
                "mandi": {
                    "id": patna_dest["user_id"] if patna_dest else "mandi-patna",
                    "name": patna_dest["destination_name"] if patna_dest else "Patna Fresh Mart Pvt Ltd",
                    "type": "mandi",
                    "latitude": float(patna_dest["latitude"]) if patna_dest else 25.5941,
                    "longitude": float(patna_dest["longitude"]) if patna_dest else 85.1376,
                    "village": "Patna Main Mandi"
                },
                "farms": [
                    {
                        "id": f"farm-{idx+1}",
                        "user_id": f["user_id"],
                        "inventory_id": f["inventory_id"],
                        "name": f["farm_name"],
                        "type": "farm",
                        "village": f"{f['village']}, {f['district']}",
                        "latitude": float(f["latitude"]),
                        "longitude": float(f["longitude"]),
                        "quantity_kg": float(f["available_quantity_kg"]) if f["available_quantity_kg"] else 500.0,
                        "commodity": f["product_name"],
                        "product_value_per_kg": float(f["asking_price_per_kg"]) if isinstance(f["asking_price_per_kg"], (int, float)) else 28.0,
                        "reliability_score": float(f["reliability_score"]) if f["reliability_score"] else 0.88
                    }
                    for idx, f in enumerate(patna_farms)
                ]
            })

        return {
            "success": True,
            "source": "kisanflow_local.sqlite",
            "db_path": str(get_sqlite_path()),
            "total_farmers": len(farmers_with_inventory),
            "total_vehicles": len(vehicles),
            "total_destinations": len(destinations),
            "scenarios": scenarios,
            "raw_records": {
                "farmers": farmers_with_inventory[:10],
                "vehicles": vehicles,
                "destinations": destinations
            }
        }
    except Exception as e:
        logger.error(f"[DB Service] Query error: {e}", exc_info=True)
        return {
            "success": False,
            "source": "error",
            "message": str(e),
            "scenarios": []
        }
    finally:
        conn.close()
