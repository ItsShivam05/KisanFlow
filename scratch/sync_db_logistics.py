import sqlite3
import json

db_path = "backend/kisanflow_local.sqlite"
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row
cur = conn.cursor()

# 1. Check existing farmers
print("--- EXISTING FARMERS ---")
for row in cur.execute("SELECT user_id, farm_name, village, district, state, latitude, longitude FROM farmers").fetchall():
    print(dict(row))

# 2. Check if Ranchi demo farms are already in users/farmers
ranchi_farms = [
    {
        "user_id": "00000000-0000-4000-8000-000000000021",
        "email": "ormanjhi.farm@kisanflow.in",
        "name": "Mahesh Mahto",
        "farm_name": "Farm A (Ormanjhi Green Farms)",
        "phone": "+91 98351 44102",
        "village": "Ormanjhi",
        "district": "Ranchi",
        "state": "Jharkhand",
        "latitude": 23.4800,
        "longitude": 85.4800,
        "reliability_score": 0.96,
        "quantity_kg": 1000.0,
        "asking_price": 32.0,
    },
    {
        "user_id": "00000000-0000-4000-8000-000000000022",
        "email": "angara.fpo@kisanflow.in",
        "name": "Sita Devi",
        "farm_name": "Farm B (Angara Farmer Producer Co.)",
        "phone": "+91 94701 88319",
        "village": "Angara",
        "district": "Ranchi",
        "state": "Jharkhand",
        "latitude": 23.4150,
        "longitude": 85.5200,
        "reliability_score": 0.94,
        "quantity_kg": 1500.0,
        "asking_price": 31.5,
    },
    {
        "user_id": "00000000-0000-4000-8000-000000000023",
        "email": "namkum.growers@kisanflow.in",
        "name": "Birsa Munda",
        "farm_name": "Farm C (Namkum Progressive Growers)",
        "phone": "+91 91234 56789",
        "village": "Namkum",
        "district": "Ranchi",
        "state": "Jharkhand",
        "latitude": 23.3300,
        "longitude": 85.3750,
        "reliability_score": 0.92,
        "quantity_kg": 500.0,
        "asking_price": 33.0,
    },
]

# Ensure product Tomato exists
tomato_row = cur.execute("SELECT id FROM products WHERE name = 'Tomato'").fetchone()
tomato_id = tomato_row["id"] if tomato_row else "10000000-0000-4000-8000-000000000001"

for f in ranchi_farms:
    # Ensure user exists
    cur.execute("SELECT id FROM users WHERE id = ?", (f["user_id"],))
    if not cur.fetchone():
        cur.execute(
            "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, 'demo_hash', 'FARMER')",
            (f["user_id"], f["name"], f["email"])
        )
    
    # Ensure farmer exists
    cur.execute("SELECT user_id FROM farmers WHERE user_id = ?", (f["user_id"],))
    if not cur.fetchone():
        cur.execute("""
            INSERT INTO farmers (user_id, farm_name, phone, village, district, state, latitude, longitude, reliability_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (f["user_id"], f["farm_name"], f["phone"], f["village"], f["district"], f["state"], f["latitude"], f["longitude"], f["reliability_score"]))
    else:
        cur.execute("""
            UPDATE farmers SET farm_name = ?, village = ?, latitude = ?, longitude = ?, reliability_score = ?
            WHERE user_id = ?
        """, (f["farm_name"], f["village"], f["latitude"], f["longitude"], f["reliability_score"], f["user_id"]))

    # Ensure inventory item exists
    inv_id = f"30000000-0000-4000-8000-0000000000{f['user_id'][-2:]}"
    cur.execute("SELECT id FROM inventory WHERE id = ?", (inv_id,))
    if not cur.fetchone():
        cur.execute("""
            INSERT INTO inventory (
                id, farmer_user_id, product_id, total_quantity_kg, available_quantity_kg,
                asking_price_per_kg, quality_grade, harvest_date, latitude, longitude, region, status
            ) VALUES (?, ?, ?, ?, ?, ?, 'A', date('now'), ?, ?, 'Ranchi', 'ACTIVE')
        """, (inv_id, f["user_id"], tomato_id, f["quantity_kg"], f["quantity_kg"], f["asking_price"], f["latitude"], f["longitude"]))
    else:
        cur.execute("""
            UPDATE inventory SET total_quantity_kg = ?, available_quantity_kg = ?, asking_price_per_kg = ?, latitude = ?, longitude = ?
            WHERE id = ?
        """, (f["quantity_kg"], f["quantity_kg"], f["asking_price"], f["latitude"], f["longitude"], inv_id))

# Also ensure Ranchi Mandi buyer exists
cur.execute("SELECT user_id FROM buyers WHERE organization_name LIKE '%Ranchi%'")
if not cur.fetchone():
    cur.execute("""
        INSERT INTO buyers (user_id, organization_name, phone, buyer_type, destination_name, region, latitude, longitude)
        VALUES ('00000000-0000-4000-8000-000000000099', 'Ranchi Mandi (Pandra Krishi Bazar)', '+91 651 228001', 'MANDI', 'Pandra Krishi Bazar', 'Ranchi', 23.3850, 85.2810)
    """)
else:
    cur.execute("""
        UPDATE buyers SET destination_name = 'Ranchi Mandi (Pandra Krishi Bazar)', latitude = 23.3850, longitude = 85.2810
        WHERE organization_name LIKE '%Ranchi%'
    """)

# Ensure vehicle exists
cur.execute("SELECT id FROM vehicles WHERE name LIKE '%Ranchi%'")
if not cur.fetchone():
    cur.execute("""
        INSERT INTO vehicles (id, name, registration_number, capacity_kg, cost_per_km, active)
        VALUES ('40000000-0000-4000-8000-000000000099', 'KisanFlow Eicher Pro (Ranchi)', 'JH-01-KF-4000', 4000, 20.0, 1)
    """)

conn.commit()
print("--- DATABASE POPULATED SUCCESSFULLY ---")
cur.close()
conn.close()
