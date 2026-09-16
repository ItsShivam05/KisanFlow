const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbPath = path.join(__dirname, "kisanflow_local.sqlite");
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  console.log("Populating SQLite tables directly from database...");

  const products = [
    { id: "10000000-0000-4000-8000-000000000001", name: "Tomato", shelf_life: 7 },
    { id: "10000000-0000-4000-8000-000000000002", name: "Potato", shelf_life: 30 },
    { id: "10000000-0000-4000-8000-000000000003", name: "Onion", shelf_life: 45 },
    { id: "10000000-0000-4000-8000-000000000004", name: "Brinjal", shelf_life: 6 },
    { id: "10000000-0000-4000-8000-000000000005", name: "Cauliflower", shelf_life: 8 },
    { id: "10000000-0000-4000-8000-000000000006", name: "Cabbage", shelf_life: 10 },
    { id: "10000000-0000-4000-8000-000000000007", name: "Green Chilli", shelf_life: 12 },
    { id: "10000000-0000-4000-8000-000000000008", name: "Capsicum", shelf_life: 7 },
    { id: "10000000-0000-4000-8000-000000000009", name: "Okra (Bhindi)", shelf_life: 5 },
    { id: "10000000-0000-4000-8000-000000000010", name: "Carrot", shelf_life: 20 },
    { id: "10000000-0000-4000-8000-000000000011", name: "Cucumber", shelf_life: 6 },
    { id: "10000000-0000-4000-8000-000000000012", name: "Green Peas", shelf_life: 8 }
  ];

  const pStmt = db.prepare("INSERT OR REPLACE INTO products (id, name, category, unit, shelf_life_days) VALUES (?, ?, ?, ?, ?)");
  for (const p of products) {
    pStmt.run(p.id, p.name, "VEGETABLE", "kg", p.shelf_life);
  }
  pStmt.finalize();

  const farmers = [
    { id: "00000000-0000-4000-8000-000000000011", farm_name: "Asha Organic Farms", district: "Patna" },
    { id: "00000000-0000-4000-8000-000000000012", farm_name: "Birsa Green Harvests", district: "Ranchi" },
    { id: "00000000-0000-4000-8000-000000000013", farm_name: "Rajesh Vegetable Valley", district: "Hazaribagh" },
    { id: "00000000-0000-4000-8000-000000000014", farm_name: "Sita Agri Produce", district: "Muzaffarpur" },
    { id: "00000000-0000-4000-8000-000000000015", farm_name: "Gaya Fresh Agro", district: "Gaya" },
  ];

  const fStmt = db.prepare("INSERT OR REPLACE INTO farmers (user_id, farm_name, district, state) VALUES (?, ?, ?, ?)");
  for (const f of farmers) {
    fStmt.run(f.id, f.farm_name, f.district, "Bihar");
  }
  fStmt.finalize();

  db.run("DELETE FROM inventory", (err) => {
    if (err) console.error("Delete inventory error:", err);
  });

  const lots = [
    { id: "30000000-0000-4000-8000-000000000001", farmer_id: farmers[0].id, prod_id: products[0].id, total: 1200, avail: 1200, price: 28, grade: "A", region: "Patna" },
    { id: "30000000-0000-4000-8000-000000000002", farmer_id: farmers[1].id, prod_id: products[0].id, total: 850, avail: 850, price: 26, grade: "A", region: "Ranchi" },
    { id: "30000000-0000-4000-8000-000000000003", farmer_id: farmers[2].id, prod_id: products[0].id, total: 1500, avail: 1500, price: 25, grade: "B", region: "Hazaribagh" },
    { id: "30000000-0000-4000-8000-000000000004", farmer_id: farmers[0].id, prod_id: products[1].id, total: 2400, avail: 2400, price: 20, grade: "A", region: "Patna" },
    { id: "30000000-0000-4000-8000-000000000005", farmer_id: farmers[3].id, prod_id: products[1].id, total: 3200, avail: 3200, price: 18, grade: "A", region: "Muzaffarpur" },
    { id: "30000000-0000-4000-8000-000000000006", farmer_id: farmers[1].id, prod_id: products[2].id, total: 1800, avail: 1800, price: 24, grade: "A", region: "Ranchi" },
    { id: "30000000-0000-4000-8000-000000000007", farmer_id: farmers[2].id, prod_id: products[2].id, total: 2100, avail: 2100, price: 22, grade: "B", region: "Hazaribagh" },
    { id: "30000000-0000-4000-8000-000000000008", farmer_id: farmers[4].id, prod_id: products[3].id, total: 600, avail: 600, price: 32, grade: "A", region: "Gaya" },
    { id: "30000000-0000-4000-8000-000000000009", farmer_id: farmers[0].id, prod_id: products[4].id, total: 950, avail: 950, price: 35, grade: "A", region: "Patna" },
    { id: "30000000-0000-4000-8000-000000000010", farmer_id: farmers[3].id, prod_id: products[5].id, total: 1100, avail: 1100, price: 22, grade: "A", region: "Muzaffarpur" },
    { id: "30000000-0000-4000-8000-000000000011", farmer_id: farmers[1].id, prod_id: products[6].id, total: 400, avail: 400, price: 65, grade: "A", region: "Ranchi" },
    { id: "30000000-0000-4000-8000-000000000012", farmer_id: farmers[2].id, prod_id: products[7].id, total: 750, avail: 750, price: 48, grade: "A", region: "Hazaribagh" },
    { id: "30000000-0000-4000-8000-000000000013", farmer_id: farmers[0].id, prod_id: products[8].id, total: 800, avail: 800, price: 38, grade: "A", region: "Patna" },
    { id: "30000000-0000-4000-8000-000000000014", farmer_id: farmers[4].id, prod_id: products[9].id, total: 1300, avail: 1300, price: 30, grade: "A", region: "Gaya" },
    { id: "30000000-0000-4000-8000-000000000015", farmer_id: farmers[3].id, prod_id: products[10].id, total: 900, avail: 900, price: 20, grade: "A", region: "Muzaffarpur" },
    { id: "30000000-0000-4000-8000-000000000016", farmer_id: farmers[1].id, prod_id: products[11].id, total: 650, avail: 650, price: 55, grade: "A", region: "Ranchi" },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const iStmt = db.prepare("INSERT INTO inventory (id, farmer_user_id, product_id, total_quantity_kg, available_quantity_kg, asking_price_per_kg, quality_grade, harvest_date, available_from, region, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')");
  for (const l of lots) {
    iStmt.run(l.id, l.farmer_id, l.prod_id, l.total, l.avail, l.price, l.grade, today, today, l.region);
  }
  iStmt.finalize(() => {
    console.log("Successfully seeded database with", lots.length, "vegetable inventory records directly in DB!");
    db.close();
  });
});
