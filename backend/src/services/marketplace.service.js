const crypto = require("crypto");
const { pool } = require("../config/database");

function httpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function requireRole(user, roles) {
  if (!roles.includes(user.role))
    throw httpError("You are not authorized for this action", 403);
}

function parseNumber(value, name, { positive = false } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || (positive ? number <= 0 : number < 0))
    throw httpError(
      `${name} must be ${positive ? "greater than zero" : "a valid non-negative number"}`,
    );
  return number;
}

async function getProfile(user, table, idColumn, role) {
  requireRole(user, [role]);
  const result = await pool.query(
    `SELECT * FROM ${table} WHERE ${idColumn} = $1`,
    [user.id],
  );
  if (!result.rows[0])
    throw httpError(`${role.toLowerCase()} profile not found`, 404);
  return result.rows[0];
}

async function saveProfile(user, table, idColumn, role, body, fields) {
  requireRole(user, [role]);
  const missing = fields.find(
    (field) =>
      field !== "phone" && (body[field] === undefined || body[field] === ""),
  );
  if (missing) throw httpError(`${missing} is required`);
  const values = fields.map((field) => body[field]);
  const placeholders = fields.map((_, index) => `$${index + 2}`).join(", ");
  const updates = fields
    .map((field, index) => `${field} = $${index + 2}`)
    .join(", ");
  const result = await pool.query(
    `INSERT INTO ${table} (${idColumn}, ${fields.join(", ")}) VALUES ($1, ${placeholders}) ON CONFLICT (${idColumn}) DO UPDATE SET ${updates}, updated_at = NOW() RETURNING *`,
    [user.id, ...values],
  );
  return result.rows[0];
}

async function getFarmer(user) {
  return getProfile(user, "farmers", "user_id", "FARMER");
}
async function saveFarmer(user, body) {
  return saveProfile(user, "farmers", "user_id", "FARMER", body, [
    "farm_name",
    "phone",
    "village",
    "district",
    "state",
    "latitude",
    "longitude",
  ]);
}
async function getBuyer(user) {
  return getProfile(user, "buyers", "user_id", "BUYER");
}
async function saveBuyer(user, body) {
  return saveProfile(user, "buyers", "user_id", "BUYER", body, [
    "organization_name",
    "phone",
    "buyer_type",
    "destination_name",
    "region",
    "latitude",
    "longitude",
  ]);
}

const REGIONAL_WAREHOUSES = [
  { name: "Patna Central Mandi Warehouse Hub", region: "Patna", latitude: 25.5941, longitude: 85.1376 },
  { name: "Ranchi Agro Logistics Depot", region: "Ranchi", latitude: 23.3441, longitude: 85.3096 },
  { name: "Muzaffarpur Cold Storage Hub", region: "Muzaffarpur", latitude: 26.1209, longitude: 85.3647 },
  { name: "Gaya Regional Logistics Mandi", region: "Gaya", latitude: 24.7914, longitude: 85.0002 },
  { name: "Varanasi Agricultural Terminal Depot", region: "Varanasi", latitude: 25.3176, longitude: 82.9739 },
  { name: "Dhanbad Agro Distribution Center", region: "Dhanbad", latitude: 23.7957, longitude: 86.4304 },
  { name: "Jamshedpur Central Cold Hub", region: "Jamshedpur", latitude: 22.8046, longitude: 86.2029 },
  { name: "Hazaribagh Produce Warehouse", region: "Hazaribagh", latitude: 23.9925, longitude: 85.3637 },
];

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 28.0;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(10, Math.round(R * c * 10) / 10);
}

function findNearestWarehouse(region, lat, lon) {
  if (lat && lon) {
    let nearest = REGIONAL_WAREHOUSES[0];
    let minDistance = calculateDistanceKm(lat, lon, nearest.latitude, nearest.longitude);
    for (const wh of REGIONAL_WAREHOUSES) {
      const dist = calculateDistanceKm(lat, lon, wh.latitude, wh.longitude);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = wh;
      }
    }
    return { warehouse: nearest, distance_km: minDistance };
  }
  const match = REGIONAL_WAREHOUSES.find(
    (w) => w.region.toLowerCase() === (region || "").toLowerCase()
  );
  if (match) return { warehouse: match, distance_km: 25.0 };
  return { warehouse: REGIONAL_WAREHOUSES[0], distance_km: 28.0 };
}

async function ensureProduct(productIdOrName) {
  if (!productIdOrName) return { id: crypto.randomUUID(), name: "Tomato" };
  const str = String(productIdOrName).trim();

  // Try finding by id::text or name
  const existing = await pool.query(
    "SELECT id, name FROM products WHERE id::text = $1::text OR LOWER(name) = LOWER($1::text)",
    [str]
  );
  if (existing.rows[0]) {
    return existing.rows[0];
  }

  // If not found, insert into products
  const newId = crypto.randomUUID();
  try {
    const inserted = await pool.query(
      "INSERT INTO products (id, name, category, unit, shelf_life_days) VALUES ($1, $2, 'VEGETABLE', 'kg', 7) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id, name",
      [newId, str]
    );
    return inserted.rows[0] || { id: newId, name: str };
  } catch (_e) {
    return { id: newId, name: str };
  }
}

async function listInventory(user, filters = {}) {
  const mspService = require("./msp.service");
  const values = [];
  const conditions = [];

  if (user.role === "FARMER") {
    values.push(user.id);
    conditions.push(`i.farmer_user_id = $${values.length}`);
  } else if (user.role === "BUYER" || user.role === "CONSUMER") {
    conditions.push("i.status = 'ACTIVE'");
    conditions.push("i.available_quantity_kg > 0");
    conditions.push("COALESCE(i.review_status, 'APPROVED') = 'APPROVED'");
  } else if (user.role === "ADMIN") {
    if (filters.review_status) {
      values.push(filters.review_status);
      conditions.push(`i.review_status = $${values.length}`);
    }
  }

  if (filters.product) {
    values.push(filters.product);
    conditions.push(`(LOWER(p.name) = LOWER($${values.length}::text) OR i.product_id::text = $${values.length}::text)`);
  }
  if (filters.region) {
    values.push(filters.region);
    conditions.push(`LOWER(i.region) = LOWER($${values.length}::text)`);
  }
  if (filters.quality) {
    values.push(filters.quality);
    conditions.push(`i.quality_grade <= $${values.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query(
    `SELECT i.*, 
            COALESCE(p.name, i.product_id::text) AS product_name, 
            COALESCE(p.shelf_life_days, 7) AS shelf_life_days, 
            COALESCE(f.farm_name, fp.name, u.name, 'KisanFlow Farmer') AS supplier_name,
            COALESCE(i.farmer_user_id::text, i.fpo_id::text, 'N/A') AS supplier_id,
            COALESCE(i.reserved_quantity_kg, 0) AS reserved_quantity_kg,
            (i.available_quantity_kg) AS remaining_quantity_kg
     FROM inventory i 
     LEFT JOIN products p ON (p.id::text = i.product_id::text OR LOWER(p.name) = LOWER(i.product_id::text)) 
     LEFT JOIN farmers f ON f.user_id = i.farmer_user_id 
     LEFT JOIN users u ON u.id = i.farmer_user_id
     LEFT JOIN fpos fp ON fp.id = i.fpo_id 
     ${whereClause} 
     ORDER BY i.created_at DESC`,
    values,
  );

  return result.rows.map((row) => {
    const mspInfo = mspService.getMSP(row.product_name);
    const aiRec = row.ai_reference_price != null 
      ? Number(row.ai_reference_price) 
      : (mspInfo ? Math.round(mspInfo.price_per_kg * 1.15 * 10) / 10 : Number(row.asking_price_per_kg));
    const askingPrice = Number(row.asking_price_per_kg);
    const priceDiff = Math.round((askingPrice - aiRec) * 10) / 10;

    return {
      ...row,
      review_status: row.review_status || "APPROVED",
      ai_reference_price: aiRec,
      ai_recommended_price: aiRec,
      demand_level: row.demand_level || "High",
      price_difference: priceDiff,
      msp_reference_price: mspInfo ? mspInfo.price_per_kg : null,
      remaining_quantity_kg: Number(row.available_quantity_kg),
    };
  });
}

async function createInventory(user, body) {
  requireRole(user, ["FARMER", "FPO"]);
  const mspService = require("./msp.service");

  const quantity = parseNumber(body.total_quantity_kg, "total_quantity_kg", {
    positive: true,
  });
  const price = parseNumber(body.asking_price_per_kg, "asking_price_per_kg", {
    positive: true,
  });
  if (!body.product_id || !body.harvest_date)
    throw httpError("product_id and harvest_date are required");
  const farmerId = user.role === "FARMER" ? user.id : null;
  const fpoId = user.role === "FPO" ? body.fpo_id : null;
  if (user.role === "FPO" && !fpoId)
    throw httpError("fpo_id is required for FPO inventory");

  if (user.role === "FARMER") {
    await pool.query(
      `INSERT INTO farmers (user_id, farm_name, village, district, state)
       VALUES ($1, $2, 'Patna Village', 'Patna', 'Bihar')
       ON CONFLICT (user_id) DO NOTHING`,
      [user.id, `${user.name || "Farmer"}'s Farm`]
    );
  }

  // Resolve product name and UUID
  const prod = await ensureProduct(body.product_id);
  const productName = prod.name;
  const productId = prod.id;

  const region = body.region || "Patna";
  const quality = body.quality_grade || "A";
  let aiReferencePrice = price;
  let demandLevel = "High";

  try {
    const guidance = await mspService.getPriceGuidance(productName, region, quality);
    if (guidance && guidance.ai_guidance) {
      aiReferencePrice = Number(guidance.ai_guidance.recommended_price_per_kg || guidance.reference_msp.price_per_kg);
      demandLevel = guidance.market_signal?.demand_level || "High";
    }
  } catch (_e) {
    // fallback
  }

  const result = await pool.query(
    `INSERT INTO inventory (
      id, farmer_user_id, fpo_id, product_id, total_quantity_kg, available_quantity_kg,
      asking_price_per_kg, quality_grade, harvest_date, available_from, latitude, longitude,
      region, status, review_status, ai_reference_price, demand_level, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::date, CURRENT_DATE), $11, $12, $13, 'ACTIVE', 'PENDING', $14, $15, $16)
    RETURNING *`,
    [
      crypto.randomUUID(),
      farmerId,
      fpoId,
      productId,
      quantity,
      quantity,
      price,
      quality,
      body.harvest_date,
      body.available_from || null,
      body.latitude || 25.5941,
      body.longitude || 85.1376,
      region,
      aiReferencePrice,
      demandLevel,
      body.notes || null,
    ],
  );
  return {
    ...result.rows[0],
    product_name: productName,
    ai_reference_price: aiReferencePrice,
    demand_level: demandLevel,
    price_difference: Math.round((price - aiReferencePrice) * 10) / 10,
  };
}

async function approveInventory(user, id) {
  requireRole(user, ["ADMIN"]);
  const existing = await pool.query("SELECT * FROM inventory WHERE id = $1", [id]);
  if (!existing.rows[0]) throw httpError("Inventory item not found", 404);

  const result = await pool.query(
    "UPDATE inventory SET review_status = 'APPROVED', rejection_reason = NULL, updated_at = NOW() WHERE id = $1 RETURNING *",
    [id]
  );
  return result.rows[0];
}

async function rejectInventory(user, id, body = {}) {
  requireRole(user, ["ADMIN"]);
  const existing = await pool.query("SELECT * FROM inventory WHERE id = $1", [id]);
  if (!existing.rows[0]) throw httpError("Inventory item not found", 404);

  const reason = (body.rejection_reason || body.reason || "").trim();
  if (!reason) {
    throw httpError("Rejection reason/description is required for admin rejection", 400);
  }

  const result = await pool.query(
    "UPDATE inventory SET review_status = 'REJECTED', rejection_reason = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
    [reason, id]
  );
  return result.rows[0];
}

async function resubmitInventory(user, id, body = {}) {
  requireRole(user, ["FARMER", "FPO"]);
  const mspService = require("./msp.service");

  const originalRes = await pool.query("SELECT * FROM inventory WHERE id = $1", [id]);
  if (!originalRes.rows[0]) throw httpError("Original supply request not found", 404);
  const orig = originalRes.rows[0];

  if (user.role === "FARMER" && orig.farmer_user_id !== user.id) {
    throw httpError("You cannot resubmit this item", 403);
  }

  const quantity = body.total_quantity_kg ? parseNumber(body.total_quantity_kg, "total_quantity_kg", { positive: true }) : orig.total_quantity_kg;
  const price = body.asking_price_per_kg ? parseNumber(body.asking_price_per_kg, "asking_price_per_kg", { positive: true }) : orig.asking_price_per_kg;

  const prod = await ensureProduct(orig.product_id);
  const productName = prod.name;
  const productId = prod.id;

  const region = body.region || orig.region || "Patna";
  const quality = body.quality_grade || orig.quality_grade || "A";
  let aiReferencePrice = price;
  let demandLevel = "High";

  try {
    const guidance = await mspService.getPriceGuidance(productName, region, quality);
    if (guidance && guidance.ai_guidance) {
      aiReferencePrice = Number(guidance.ai_guidance.recommended_price_per_kg || guidance.reference_msp.price_per_kg);
      demandLevel = guidance.market_signal?.demand_level || "High";
    }
  } catch (_e) {}

  const newId = crypto.randomUUID();
  const result = await pool.query(
    `INSERT INTO inventory (
      id, farmer_user_id, fpo_id, product_id, total_quantity_kg, available_quantity_kg,
      asking_price_per_kg, quality_grade, harvest_date, available_from, latitude, longitude,
      region, status, review_status, ai_reference_price, demand_level, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::date, CURRENT_DATE), $11, $12, $13, 'ACTIVE', 'PENDING', $14, $15, $16)
    RETURNING *`,
    [
      newId,
      orig.farmer_user_id,
      orig.fpo_id,
      productId,
      quantity,
      quantity,
      price,
      quality,
      body.harvest_date || orig.harvest_date,
      body.available_from || orig.available_from,
      orig.latitude,
      orig.longitude,
      region,
      aiReferencePrice,
      demandLevel,
      body.notes || `Resubmitted price request for ${productName}`,
    ]
  );

  return {
    ...result.rows[0],
    product_name: productName,
    ai_reference_price: aiReferencePrice,
    demand_level: demandLevel,
    price_difference: Math.round((price - aiReferencePrice) * 10) / 10,
  };
}

async function getInventoryItem(user, id) {
  const result = await pool.query(
    `SELECT i.*, 
            COALESCE(p.name, i.product_id::text) AS product_name,
            COALESCE(f.farm_name, fp.name, u.name, 'KisanFlow Farmer') AS supplier_name
     FROM inventory i
     LEFT JOIN products p ON (p.id::text = i.product_id::text OR LOWER(p.name) = LOWER(i.product_id::text))
     LEFT JOIN farmers f ON f.user_id = i.farmer_user_id
     LEFT JOIN users u ON u.id = i.farmer_user_id
     LEFT JOIN fpos fp ON fp.id = i.fpo_id
     WHERE i.id = $1`,
    [id]
  );
  if (!result.rows[0]) throw httpError("Inventory item not found", 404);
  if (user.role === "FARMER" && result.rows[0].farmer_user_id !== user.id)
    throw httpError("You cannot access this inventory item", 403);
  return result.rows[0];
}

async function calculateBuyerOffer(user, body) {
  const mspService = require("./msp.service");
  const quantity = parseNumber(body.requested_quantity_kg, "requested_quantity_kg", { positive: true });

  const prod = await ensureProduct(body.product_id || body.product_name || "Tomato");
  const productName = prod.name;
  const productId = prod.id;

  const region = body.destination_region || "Patna";
  const guidance = await mspService.getPriceGuidance(productName, region, body.quality_requirement || "B");

  // 1. Base ML / Reference Price per kg
  const basePricePerKg = Number(
    guidance.ai_guidance?.recommended_price_per_kg ||
    guidance.reference_msp?.price_per_kg ||
    23.0
  );
  const baseCost = Math.round(basePricePerKg * quantity * 100) / 100;

  // 2. Nearest Warehouse & Logistics Route Cost
  const lat = body.destination_latitude ? Number(body.destination_latitude) : null;
  const lon = body.destination_longitude ? Number(body.destination_longitude) : null;
  const { warehouse, distance_km } = findNearestWarehouse(region, lat, lon);
  const costPerKm = 20; // INR per km
  const routeCostInr = Math.round(distance_km * costPerKm);

  // 3. 1% Government Profit Component
  const govProfitInr = Math.round((baseCost + routeCostInr) * 0.01 * 100) / 100;

  // 4. Final Offer Price
  const finalTotalPriceInr = Math.round((baseCost + routeCostInr + govProfitInr) * 100) / 100;
  const finalOfferPricePerKg = Math.round((finalTotalPriceInr / quantity) * 100) / 100;

  return {
    product_id: productId,
    product_name: productName,
    requested_quantity_kg: quantity,
    base_price_per_kg: basePricePerKg,
    base_cost_inr: baseCost,
    nearest_warehouse: `${warehouse.name} (${distance_km} km)`,
    warehouse_name: warehouse.name,
    warehouse_distance_km: distance_km,
    route_cost_inr: routeCostInr,
    gov_profit_inr: govProfitInr,
    gov_profit_percent: 1,
    final_total_price_inr: finalTotalPriceInr,
    final_offer_price_per_kg: finalOfferPricePerKg,
    ai_guidance_details: guidance,
  };
}

async function createProcurement(user, body) {
  requireRole(user, ["BUYER", "ADMIN"]);
  const offer = await calculateBuyerOffer(user, body);
  const quantity = offer.requested_quantity_kg;

  await pool.query(
    `INSERT INTO buyers (user_id, organization_name, buyer_type, destination_name, region)
     VALUES ($1, $2, 'RETAILER', $3, $4)
     ON CONFLICT (user_id) DO NOTHING`,
    [user.id, `${user.name || "Buyer"} Org`, body.destination_name || "Central Receiving Hub", body.destination_region || "Patna"]
  );

  const result = await pool.query(
    `INSERT INTO procurement_requests (
      id, buyer_user_id, product_id, requested_quantity_kg,
      base_price_per_kg, route_cost_inr, gov_profit_inr,
      final_offer_price_per_kg, final_total_price_inr, nearest_warehouse,
      quality_requirement, required_by, destination_name, destination_region,
      destination_latitude, destination_longitude, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'OFFER_READY')
    RETURNING *`,
    [
      crypto.randomUUID(),
      user.id,
      offer.product_id,
      quantity,
      offer.base_price_per_kg,
      offer.route_cost_inr,
      offer.gov_profit_inr,
      offer.final_offer_price_per_kg,
      offer.final_total_price_inr,
      offer.nearest_warehouse,
      body.quality_requirement || "B",
      body.required_by || new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
      body.destination_name || "Central Receiving Hub",
      body.destination_region || "Patna",
      body.destination_latitude || 25.5941,
      body.destination_longitude || 85.1376,
    ],
  );

  return {
    ...result.rows[0],
    product_name: offer.product_name,
    ...offer,
  };
}

async function listProcurement(user) {
  requireRole(user, ["BUYER", "ADMIN"]);
  if (user.role === "ADMIN") {
    const result = await pool.query(
      `SELECT r.*, 
              COALESCE(p.name, r.product_id::text) AS product_name,
              COALESCE(b.organization_name, u.name, 'Buyer Organization') AS buyer_name,
              COALESCE((SELECT SUM(a.allocated_quantity_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0) AS current_fulfilled_kg,
              COALESCE((SELECT SUM(a.allocated_quantity_kg * a.price_per_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0) AS estimated_procurement_cost,
              (r.requested_quantity_kg - COALESCE((SELECT SUM(a.allocated_quantity_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0)) AS remaining_demand_kg
       FROM procurement_requests r 
       LEFT JOIN products p ON (p.id = r.product_id OR LOWER(p.name) = LOWER(r.product_id::text)) 
       LEFT JOIN buyers b ON b.user_id = r.buyer_user_id
       LEFT JOIN users u ON u.id = r.buyer_user_id
       ORDER BY r.created_at DESC`
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT r.*, 
            COALESCE(p.name, r.product_id::text) AS product_name,
            COALESCE(b.organization_name, u.name, 'Buyer Organization') AS buyer_name,
            COALESCE((SELECT SUM(a.allocated_quantity_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0) AS current_fulfilled_kg,
            COALESCE((SELECT SUM(a.allocated_quantity_kg * a.price_per_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0) AS estimated_procurement_cost,
            (r.requested_quantity_kg - COALESCE((SELECT SUM(a.allocated_quantity_kg) FROM procurement_allocations a WHERE a.procurement_request_id = r.id), 0)) AS remaining_demand_kg
     FROM procurement_requests r 
     LEFT JOIN products p ON (p.id = r.product_id OR LOWER(p.name) = LOWER(r.product_id::text)) 
     LEFT JOIN buyers b ON b.user_id = r.buyer_user_id
     LEFT JOIN users u ON u.id = r.buyer_user_id
     WHERE r.buyer_user_id = $1 
     ORDER BY r.created_at DESC`,
    [user.id],
  );
  return result.rows;
}

async function getProcurement(user, id) {
  const result = await pool.query(
    `SELECT r.*, 
            COALESCE(p.name, r.product_id::text) AS product_name,
            COALESCE(b.organization_name, u.name, 'Buyer Organization') AS buyer_name
     FROM procurement_requests r 
     LEFT JOIN products p ON (p.id = r.product_id OR LOWER(p.name) = LOWER(r.product_id::text)) 
     LEFT JOIN buyers b ON b.user_id = r.buyer_user_id
     LEFT JOIN users u ON u.id = r.buyer_user_id
     WHERE r.id = $1`,
    [id],
  );
  if (!result.rows[0]) throw httpError("Procurement request not found", 404);
  if (user.role === "BUYER" && result.rows[0].buyer_user_id !== user.id)
    throw httpError("You cannot access this procurement request", 403);
  return result.rows[0];
}

async function matchProcurement(user, id) {
  const request = await getProcurement(user, id);
  requireRole(user, ["BUYER", "ADMIN"]);
  const inventory = await listInventory(
    { role: "ADMIN", id: user.id },
    { product: request.product_name, region: request.destination_region },
  );
  const payload = {
    requirement: {
      product: request.product_name,
      required_quantity_kg: Number(request.requested_quantity_kg),
      region: request.destination_region,
      buyer_location: {
        latitude: Number(request.destination_latitude),
        longitude: Number(request.destination_longitude),
      },
      required_by: request.required_by,
      minimum_quality: request.quality_requirement,
      max_budget_per_kg: request.max_price_per_kg
        ? Number(request.max_price_per_kg)
        : null,
    },
    custom_suppliers: inventory.map((item) => ({
      supplier_id: item.id,
      name: item.supplier_name || "KisanFlow supplier",
      supplier_type: item.fpo_id ? "FPO" : "Farmer",
      product: item.product_name,
      available_quantity_kg: Number(item.available_quantity_kg),
      price_per_kg: Number(item.asking_price_per_kg),
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      quality_grade: item.quality_grade,
      reliability_score: 0.85,
      freshness_days: Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(item.harvest_date).getTime()) / 86400000,
        ),
      ),
      wastage_risk_score: 0.1,
    })),
  };
  let matched;
  try {
    const response = await fetch(
      `${process.env.AI_SERVICE_URL || "http://localhost:8000"}/match-suppliers`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    if (!response.ok) throw new Error("AI matching service unavailable");
    matched = await response.json();
  } catch (_error) {
    throw httpError(
      "Supplier matching is temporarily unavailable. Start the AI service and try again.",
      503,
    );
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM procurement_allocations WHERE procurement_request_id = $1 AND status = 'PROPOSED'",
      [id],
    );
    for (const allocation of matched.selected_suppliers)
      await client.query(
        "INSERT INTO procurement_allocations (id, procurement_request_id, inventory_id, supplier_user_id, fpo_id, allocated_quantity_kg, price_per_kg, matching_score, distance_km, matching_reasons) SELECT $1, $2, i.id, i.farmer_user_id, i.fpo_id, $3, $4, $5, $6, $7 FROM inventory i WHERE i.id = $8",
        [
          crypto.randomUUID(),
          id,
          allocation.allocated_quantity_kg,
          allocation.price_per_kg,
          allocation.score,
          allocation.distance_km,
          JSON.stringify(allocation.reasons),
          allocation.supplier_id,
        ],
      );
    await client.query(
      "UPDATE procurement_requests SET status = 'MATCHED', updated_at = NOW() WHERE id = $1",
      [id],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return matched;
}

async function optimizeAllocation(user, id) {
  const request = await getProcurement(user, id);
  requireRole(user, ["BUYER", "FPO", "ADMIN"]);
  const inventory = await listInventory(user, { product: request.product_name });

  const payload = {
    product_name: request.product_name,
    demand_quantity_kg: Number(request.requested_quantity_kg),
    max_price_per_kg: request.max_price_per_kg ? Number(request.max_price_per_kg) : null,
    quality_requirement: request.quality_requirement || "B",
    required_by: request.required_by,
    destination: {
      latitude: Number(request.destination_latitude),
      longitude: Number(request.destination_longitude),
      name: request.destination_name
    },
    candidates: inventory.map((item) => ({
      supplier_id: item.id,
      name: item.supplier_name || "KisanFlow supplier",
      supplier_type: item.fpo_id ? "FPO" : "Farmer",
      available_quantity_kg: Number(item.available_quantity_kg),
      price_per_kg: Number(item.asking_price_per_kg),
      quality_grade: item.quality_grade,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      reliability_score: 0.85,
      freshness_days: Math.max(
        0,
        Math.floor((Date.now() - new Date(item.harvest_date).getTime()) / 86400000)
      ),
      shelf_life_days: Number(item.shelf_life_days) || 7
    }))
  };

  const aiService = require("./ai.service");
  return aiService.optimizeAllocation(payload);
}

async function confirmProcurement(user, id) {
  const request = await getProcurement(user, id);
  requireRole(user, ["BUYER", "ADMIN"]);
  const buyerId = user.role === "BUYER" ? user.id : request.buyer_user_id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const allocations = await client.query(
      "SELECT a.*, i.available_quantity_kg FROM procurement_allocations a JOIN inventory i ON i.id = a.inventory_id WHERE a.procurement_request_id = $1 AND a.status = 'PROPOSED' FOR UPDATE OF i",
      [id],
    );
    if (!allocations.rows.length)
      throw httpError(
        "No proposed allocations found. Match the request first",
        409,
      );
    for (const allocation of allocations.rows)
      if (
        Number(allocation.available_quantity_kg) <
        Number(allocation.allocated_quantity_kg)
      )
        throw httpError("Inventory changed; rematch this request", 409);
    for (const allocation of allocations.rows) {
      await client.query(
        "UPDATE inventory SET available_quantity_kg = available_quantity_kg - $1, reserved_quantity_kg = reserved_quantity_kg + $1, updated_at = NOW() WHERE id = $2",
        [allocation.allocated_quantity_kg, allocation.inventory_id],
      );
      await client.query(
        "UPDATE procurement_allocations SET status = 'CONFIRMED' WHERE id = $1",
        [allocation.id],
      );
      const orderId = crypto.randomUUID();
      await client.query(
        "INSERT INTO orders (id, procurement_request_id, buyer_user_id, supplier_user_id, fpo_id, status, total_amount) VALUES ($1, $2, $3, $4, $5, 'CONFIRMED', $6)",
        [
          orderId,
          id,
          buyerId,
          allocation.supplier_user_id,
          allocation.fpo_id,
          Number(allocation.allocated_quantity_kg) *
            Number(allocation.price_per_kg),
        ],
      );
      await client.query(
        "INSERT INTO order_items (id, order_id, inventory_id, product_id, quantity_kg, price_per_kg) VALUES ($1, $2, $3, $4, $5, $6)",
        [
          crypto.randomUUID(),
          orderId,
          allocation.inventory_id,
          request.product_id,
          allocation.allocated_quantity_kg,
          allocation.price_per_kg,
        ],
      );
      await client.query(
        "INSERT INTO deliveries (id, order_id, status, expected_delivery) VALUES ($1, $2, 'PICKUP_PENDING', $3)",
        [crypto.randomUUID(), orderId, request.required_by],
      );
    }
    await client.query(
      "UPDATE procurement_requests SET status = 'CONFIRMED', updated_at = NOW() WHERE id = $1",
      [id],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return { procurement_request_id: id, status: "CONFIRMED" };
}

async function getHubMetrics(user) {
  requireRole(user, ["ADMIN", "BUYER", "FARMER", "FPO"]);
  
  const suppliesRes = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(available_quantity_kg), 0) as total_available_kg, COALESCE(SUM(available_quantity_kg * asking_price_per_kg), 0) as total_supply_value FROM inventory WHERE status = 'ACTIVE' AND available_quantity_kg > 0"
  );
  
  const requestsRes = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(requested_quantity_kg), 0) as total_requested_kg, COUNT(CASE WHEN status IN ('PENDING', 'MATCHED') THEN 1 END) as pending_matches FROM procurement_requests"
  );
  
  const ordersRes = await pool.query(
    "SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total_gmv FROM orders WHERE status = 'CONFIRMED'"
  );
  
  const totalAvailable = Number(suppliesRes.rows[0]?.total_available_kg || 0);
  const totalRequested = Number(requestsRes.rows[0]?.total_requested_kg || 0);
  const fulfillmentRate = totalRequested > 0 ? Math.min(100, Math.round((totalAvailable / totalRequested) * 100)) : 100;
  
  return {
    active_supplies_count: Number(suppliesRes.rows[0]?.count || 0),
    total_available_kg: totalAvailable,
    open_requests_count: Number(requestsRes.rows[0]?.count || 0),
    total_requested_kg: totalRequested,
    pending_matches_count: Number(requestsRes.rows[0]?.pending_matches || 0),
    active_orders_count: Number(ordersRes.rows[0]?.count || 0),
    estimated_procurement_value_inr: Math.round(Number(suppliesRes.rows[0]?.total_supply_value || 0) + Number(ordersRes.rows[0]?.total_gmv || 0)),
    fulfillment_rate_percent: fulfillmentRate
  };
}

async function getPriceGuidance(query) {
  const mspService = require("./msp.service");
  return mspService.getPriceGuidance(query.commodity || query.crop, query.region, query.quality_grade || "A");
}

async function getMSP(query) {
  const mspService = require("./msp.service");
  return mspService.getMSP(query.commodity || query.crop, query.season, query.year);
}

async function acceptProcurementOffer(user, id) {
  requireRole(user, ["BUYER", "ADMIN"]);
  const request = await getProcurement(user, id);

  if (request.status === "ACCEPTED" || request.status === "CONFIRMED") {
    const existingOrder = await pool.query("SELECT * FROM orders WHERE procurement_request_id = $1", [id]);
    if (existingOrder.rows[0]) {
      return { procurement_request_id: id, order_id: existingOrder.rows[0].id, status: existingOrder.rows[0].status };
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Update procurement request status to ACCEPTED
    await client.query(
      "UPDATE procurement_requests SET status = 'ACCEPTED', updated_at = NOW() WHERE id = $1",
      [id]
    );

    // 2. Create Order in ACCEPTED / PROCESSING status
    const orderId = crypto.randomUUID();
    const buyerId = request.buyer_user_id || user.id;
    const finalAmount = Number(request.final_total_price_inr || (request.requested_quantity_kg * (request.final_offer_price_per_kg || 25)));

    await client.query(
      `INSERT INTO buyers (user_id, organization_name, buyer_type, destination_name, region)
       VALUES ($1, $2, 'RETAILER', $3, $4)
       ON CONFLICT (user_id) DO NOTHING`,
      [buyerId, `${user.name || "Buyer"} Org`, request.destination_name || "Central Receiving Hub", request.destination_region || "Patna"]
    );

    await client.query(
      `INSERT INTO orders (
        id, procurement_request_id, buyer_user_id, product_name, quantity_kg,
        base_price_per_kg, route_cost_inr, gov_profit_inr, final_price_per_kg,
        status, total_amount, payment_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'ACCEPTED', $10, 'PENDING')`,
      [
        orderId,
        id,
        buyerId,
        request.product_name,
        request.requested_quantity_kg,
        request.base_price_per_kg,
        request.route_cost_inr,
        request.gov_profit_inr,
        request.final_offer_price_per_kg,
        finalAmount,
      ]
    );

    // 3. Create delivery record
    await client.query(
      "INSERT INTO deliveries (id, order_id, status, expected_delivery) VALUES ($1, $2, 'PICKUP_PENDING', $3)",
      [crypto.randomUUID(), orderId, request.required_by]
    );

    // 4. Try matching with approved available inventory
    try {
      const availRes = await client.query(
        `SELECT * FROM inventory 
         WHERE (product_id::text = $1::text OR LOWER(product_id::text) = LOWER($2::text)) 
           AND status = 'ACTIVE' 
           AND COALESCE(review_status, 'APPROVED') = 'APPROVED' 
           AND available_quantity_kg > 0
         ORDER BY available_quantity_kg DESC`,
        [request.product_id, request.product_name]
      );
      let needed = Number(request.requested_quantity_kg);
      for (const inv of availRes.rows) {
        if (needed <= 0) break;
        const allocQty = Math.min(needed, Number(inv.available_quantity_kg));
        await client.query(
          "UPDATE inventory SET available_quantity_kg = available_quantity_kg - $1, reserved_quantity_kg = reserved_quantity_kg + $1, updated_at = NOW() WHERE id = $2",
          [allocQty, inv.id]
        );
        await client.query(
          `INSERT INTO order_items (id, order_id, inventory_id, product_id, quantity_kg, price_per_kg)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [crypto.randomUUID(), orderId, inv.id, request.product_id, allocQty, inv.asking_price_per_kg]
        );
        needed -= allocQty;
      }
    } catch (_allocErr) {
      console.warn("[KisanFlow] Auto inventory allocation note:", _allocErr.message);
    }

    await client.query("COMMIT");
    return {
      procurement_request_id: id,
      order_id: orderId,
      status: "ACCEPTED",
      order_status: "ACCEPTED",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function rejectProcurementOffer(user, id, body = {}) {
  requireRole(user, ["BUYER", "ADMIN"]);
  const reason = (body.rejection_reason || body.reason || "Buyer declined calculated offer").trim();
  await pool.query(
    "UPDATE procurement_requests SET status = 'REJECTED', rejection_reason = $1, updated_at = NOW() WHERE id = $2",
    [reason, id]
  );
  return {
    procurement_request_id: id,
    status: "REJECTED",
    rejection_reason: reason,
  };
}

async function listOrders(user) {
  let query = `
    SELECT DISTINCT o.*, 
           COALESCE(o.product_name, p.name, pr.product_id::text, 'Agricultural Produce') AS product_name,
           COALESCE(o.quantity_kg, pr.requested_quantity_kg, 0) AS quantity_kg,
           COALESCE(b.organization_name, bu.name, 'Buyer Organization') AS buyer_name,
           d.status AS delivery_status, 
           d.expected_delivery,
           d.actual_delivery
    FROM orders o
    LEFT JOIN procurement_requests pr ON pr.id = o.procurement_request_id
    LEFT JOIN products p ON (p.id = pr.product_id OR LOWER(p.name) = LOWER(pr.product_id::text))
    LEFT JOIN buyers b ON b.user_id = o.buyer_user_id
    LEFT JOIN users bu ON bu.id = o.buyer_user_id
    LEFT JOIN deliveries d ON d.order_id = o.id
  `;
  let params = [];

  if (user.role === "BUYER" || user.role === "CONSUMER") {
    query += " WHERE o.buyer_user_id = $1";
    params.push(user.id);
  } else if (user.role === "FARMER") {
    query += ` WHERE o.supplier_user_id = $1 OR o.id IN (SELECT oi.order_id FROM order_items oi JOIN inventory i ON i.id = oi.inventory_id WHERE i.farmer_user_id = $1)`;
    params.push(user.id);
  } else if (user.role === "FPO") {
    query += ` WHERE o.fpo_id = $1 OR o.supplier_user_id = $1 OR o.id IN (SELECT oi.order_id FROM order_items oi JOIN inventory i ON i.id = oi.inventory_id WHERE i.fpo_id = $1)`;
    params.push(user.id);
  } else if (user.role === "ADMIN") {
    // Admin sees all orders
  } else {
    throw httpError("Orders are not available for this role", 403);
  }

  query += " ORDER BY o.created_at DESC";

  const result = await pool.query(query, params);
  return result.rows.map((row) => ({
    ...row,
    total_amount: Number(row.total_amount),
    base_price_per_kg: row.base_price_per_kg != null ? Number(row.base_price_per_kg) : null,
    route_cost_inr: row.route_cost_inr != null ? Number(row.route_cost_inr) : null,
    gov_profit_inr: row.gov_profit_inr != null ? Number(row.gov_profit_inr) : null,
    final_price_per_kg: row.final_price_per_kg != null ? Number(row.final_price_per_kg) : null,
    quantity_kg: Number(row.quantity_kg || 0),
  }));
}

async function markOutForDelivery(user, orderId) {
  requireRole(user, ["ADMIN"]);
  const orderRes = await pool.query("SELECT * FROM orders WHERE id = $1", [orderId]);
  if (!orderRes.rows[0]) throw httpError("Order not found", 404);

  await pool.query("UPDATE orders SET status = 'OUT_FOR_DELIVERY', updated_at = NOW() WHERE id = $1", [orderId]);
  await pool.query("UPDATE deliveries SET status = 'OUT_FOR_DELIVERY', updated_at = NOW() WHERE order_id = $1", [orderId]);

  return {
    order_id: orderId,
    status: "OUT_FOR_DELIVERY",
    delivery_status: "OUT_FOR_DELIVERY",
  };
}

async function confirmDelivered(user, orderId) {
  requireRole(user, ["BUYER", "ADMIN"]);
  const orderRes = await pool.query(
    "SELECT * FROM orders WHERE id = $1 AND (buyer_user_id = $2 OR $3::text = 'ADMIN')",
    [orderId, user.id, user.role]
  );
  if (!orderRes.rows[0]) throw httpError("Order not found or unauthorized", 404);

  await pool.query("UPDATE orders SET status = 'DELIVERED', updated_at = NOW() WHERE id = $1", [orderId]);
  await pool.query("UPDATE deliveries SET status = 'DELIVERED', actual_delivery = NOW(), updated_at = NOW() WHERE order_id = $1", [orderId]);

  return {
    order_id: orderId,
    status: "DELIVERED",
    delivery_status: "DELIVERED",
  };
}

async function updateDelivery(user, orderId, status, exceptionReason) {
  requireRole(user, ["FARMER", "BUYER", "CONSUMER", "FPO", "ADMIN"]);
  if (
    ![
      "PICKUP_PENDING",
      "PICKED_UP",
      "IN_TRANSIT",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "EXCEPTION",
    ].includes(status)
  )
    throw httpError("Invalid delivery status");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT o.*, d.id AS delivery_id
       FROM orders o
       JOIN deliveries d ON d.order_id = o.id
       WHERE o.id = $1
         AND (
           o.buyer_user_id = $2
           OR o.supplier_user_id = $2
           OR o.fpo_id = $2
           OR $3::text = 'ADMIN'
           OR o.id IN (
             SELECT oi.order_id
             FROM order_items oi
             JOIN inventory i ON i.id = oi.inventory_id
             WHERE i.farmer_user_id = $2 OR i.fpo_id = $2
           )
         )`,
      [orderId, user.id, user.role],
    );
    if (!result.rows[0]) throw httpError("Order not found", 404);

    await client.query(
      "UPDATE deliveries SET status = $1::text, exception_reason = $2, actual_delivery = CASE WHEN $1::text = 'DELIVERED' THEN NOW() ELSE actual_delivery END, updated_at = NOW() WHERE id = $3",
      [status, exceptionReason || null, result.rows[0].delivery_id],
    );

    const orderStatus =
      status === "DELIVERED"
        ? "DELIVERED"
        : status === "OUT_FOR_DELIVERY"
          ? "OUT_FOR_DELIVERY"
          : status === "IN_TRANSIT"
            ? "IN_TRANSIT"
            : status === "PICKED_UP"
              ? "PICKUP_SCHEDULED"
              : result.rows[0].status;

    await client.query(
      "UPDATE orders SET status = $1::text, updated_at = NOW() WHERE id = $2",
      [orderStatus, orderId],
    );

    if (status === "EXCEPTION") {
      const items = await client.query(
        "SELECT inventory_id, quantity_kg FROM order_items WHERE order_id = $1",
        [orderId],
      );
      for (const item of items.rows) {
        await client.query(
          "UPDATE inventory SET reserved_quantity_kg = GREATEST(0, reserved_quantity_kg - $1), available_quantity_kg = available_quantity_kg + $1, updated_at = NOW() WHERE id = $2",
          [item.quantity_kg, item.inventory_id],
        );
      }
    }

    await client.query("COMMIT");

    return {
      order_id: orderId,
      delivery_status: status,
      order_status: orderStatus,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function listHistory(user) {
  const isFarmer = user.role === "FARMER" || user.role === "FPO";
  const isBuyer = user.role === "BUYER" || user.role === "CONSUMER";
  const isAdmin = user.role === "ADMIN";

  let farmerSupplies = [];
  let buyerRequests = [];

  if (isFarmer || isAdmin) {
    const supplyQuery = `
      SELECT i.*, 
             COALESCE(p.name, i.product_id::text) AS product_name,
             COALESCE(f.farm_name, fp.name, u.name, 'KisanFlow Farmer') AS supplier_name,
             (i.asking_price_per_kg - COALESCE(i.ai_reference_price, i.asking_price_per_kg)) AS price_difference
      FROM inventory i
      LEFT JOIN products p ON (p.id = i.product_id OR LOWER(p.name) = LOWER(i.product_id::text))
      LEFT JOIN farmers f ON f.user_id = i.farmer_user_id
      LEFT JOIN users u ON u.id = i.farmer_user_id
      LEFT JOIN fpos fp ON fp.id = i.fpo_id
      ${isFarmer ? "WHERE i.farmer_user_id = $1" : ""}
      ORDER BY i.created_at DESC
    `;
    const sRes = await pool.query(supplyQuery, isFarmer ? [user.id] : []);
    farmerSupplies = sRes.rows.map((row) => ({
      ...row,
      asking_price_per_kg: Number(row.asking_price_per_kg),
      total_quantity_kg: Number(row.total_quantity_kg),
      ai_reference_price: row.ai_reference_price != null ? Number(row.ai_reference_price) : null,
      price_difference: row.price_difference != null ? Math.round(Number(row.price_difference) * 10) / 10 : 0,
    }));
  }

  if (isBuyer || isAdmin) {
    const reqQuery = `
      SELECT r.*,
             COALESCE(p.name, r.product_id::text) AS product_name,
             COALESCE(b.organization_name, u.name, 'Buyer Organization') AS buyer_name
      FROM procurement_requests r
      LEFT JOIN products p ON (p.id = r.product_id OR LOWER(p.name) = LOWER(r.product_id::text))
      LEFT JOIN buyers b ON b.user_id = r.buyer_user_id
      LEFT JOIN users u ON u.id = r.buyer_user_id
      ${isBuyer ? "WHERE r.buyer_user_id = $1" : ""}
      ORDER BY r.created_at DESC
    `;
    const rRes = await pool.query(reqQuery, isBuyer ? [user.id] : []);
    buyerRequests = rRes.rows.map((row) => ({
      ...row,
      requested_quantity_kg: Number(row.requested_quantity_kg),
      base_price_per_kg: row.base_price_per_kg != null ? Number(row.base_price_per_kg) : null,
      route_cost_inr: row.route_cost_inr != null ? Number(row.route_cost_inr) : null,
      gov_profit_inr: row.gov_profit_inr != null ? Number(row.gov_profit_inr) : null,
      final_offer_price_per_kg: row.final_offer_price_per_kg != null ? Number(row.final_offer_price_per_kg) : null,
      final_total_price_inr: row.final_total_price_inr != null ? Number(row.final_total_price_inr) : null,
    }));
  }

  const ordersList = await listOrders(user);

  return {
    role: user.role,
    farmer_supplies: farmerSupplies,
    buyer_requests: buyerRequests,
    orders: ordersList,
  };
}

async function optimizeProcurement(user, id) {
  const request = await getProcurement(user, id);
  requireRole(user, ["BUYER"]);
  const result = await pool.query(
    `SELECT o.id AS order_id, oi.quantity_kg, i.latitude, i.longitude,
       COALESCE(f.farm_name, fp.name) AS supplier_name
     FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN inventory i ON i.id = oi.inventory_id
     LEFT JOIN farmers f ON f.user_id = i.farmer_user_id LEFT JOIN fpos fp ON fp.id = i.fpo_id
     WHERE o.procurement_request_id = $1 AND o.status <> 'CANCELLED'`,
    [id],
  );
  if (!result.rows.length)
    throw httpError(
      "Confirm the procurement request before planning a route",
      409,
    );
  let optimized;
  try {
    const response = await fetch(
      `${process.env.AI_SERVICE_URL || "http://localhost:8000"}/optimize-route`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          depot_coordinates: {
            latitude: Number(request.destination_latitude),
            longitude: Number(request.destination_longitude),
          },
          depot_name: request.destination_name,
          pickups: result.rows.map((row) => ({
            supplier_id: row.order_id,
            name: row.supplier_name || "Supplier",
            latitude: Number(row.latitude),
            longitude: Number(row.longitude),
            quantity_kg: Number(row.quantity_kg),
          })),
          vehicle_capacity_kg: 5000,
          fleet_size: 4,
        }),
      },
    );
    if (!response.ok) throw new Error("AI route service unavailable");
    optimized = await response.json();
  } catch (_error) {
    throw httpError(
      "Route optimization is temporarily unavailable. Start the AI service and try again.",
      503,
    );
  }
  const comparison = optimized.baseline_comparison || {};
  const routeId = crypto.randomUUID();
  await pool.query(
    "INSERT INTO routes (id, procurement_request_id, status, total_distance_km, estimated_time_hours, estimated_cost, baseline_cost, savings, optimizer_payload) VALUES ($1, $2, 'PLANNED', $3, $4, $5, $6, $7, $8)",
    [
      routeId,
      id,
      optimized.total_distance_km,
      optimized.total_travel_time_hours || 0,
      optimized.total_transport_cost_inr,
      comparison.baseline_cost_inr || 0,
      comparison.cost_saved_inr || 0,
      JSON.stringify(optimized),
    ],
  );
  for (const route of optimized.routes || [])
    for (const stop of route.stops || []) {
      await pool.query(
        "INSERT INTO route_stops (id, route_id, order_id, stop_sequence, stop_type, name, latitude, longitude, quantity_kg) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        [
          crypto.randomUUID(),
          routeId,
          stop.node_id === "depot_start" || stop.node_id === "depot_end"
            ? null
            : stop.node_id,
          stop.sequence,
          stop.stop_type.toUpperCase(),
          stop.name,
          stop.latitude,
          stop.longitude,
          stop.pickup_quantity_kg || 0,
        ],
      );
    }
  await pool.query(
    "UPDATE procurement_requests SET status = 'PICKUP_SCHEDULED', updated_at = NOW() WHERE id = $1",
    [id],
  );
  return { route_id: routeId, ...optimized };
}

async function getImpact(user) {
  requireRole(user, ["FARMER", "BUYER", "CONSUMER", "FPO", "ADMIN"]);
  const result = await pool.query(
    "SELECT COALESCE(SUM(r.savings), 0) AS logistics_savings, COALESCE(SUM(r.total_distance_km), 0) AS optimized_km, COALESCE(SUM((r.optimizer_payload->'baseline_comparison'->>'baseline_distance_km')::numeric), 0) AS baseline_km, COALESCE(SUM(r.baseline_cost), 0) AS baseline_cost, COALESCE(SUM(r.estimated_cost), 0) AS optimized_cost, COUNT(DISTINCT o.id) AS confirmed_orders FROM routes r LEFT JOIN procurement_requests pr ON pr.id = r.procurement_request_id LEFT JOIN orders o ON o.procurement_request_id = pr.id WHERE ($1 IN ('ADMIN', 'CONSUMER', 'FARMER', 'FPO') OR pr.buyer_user_id = $2)",
    [user.role, user.id],
  );
  const row = result.rows[0];
  return {
    ...row,
    kilometers_saved: Math.max(
      0,
      Number(row.baseline_km) - Number(row.optimized_km),
    ),
    demo_label:
      "Calculated from confirmed routes; values are zero until a route is planned.",
  };
}

module.exports = {
  getFarmer,
  saveFarmer,
  getBuyer,
  saveBuyer,
  listInventory,
  createInventory,
  approveInventory,
  rejectInventory,
  resubmitInventory,
  getInventoryItem,
  calculateBuyerOffer,
  createProcurement,
  listProcurement,
  getProcurement,
  acceptProcurementOffer,
  rejectProcurementOffer,
  matchProcurement,
  optimizeAllocation,
  confirmProcurement,
  listOrders,
  markOutForDelivery,
  confirmDelivered,
  updateDelivery,
  listHistory,
  optimizeProcurement,
  getImpact,
  getHubMetrics,
  getPriceGuidance,
  getMSP,
};
