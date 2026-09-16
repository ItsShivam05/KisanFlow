const { pool } = require("../config/database");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function callAiService(endpoint, body, method = "POST") {
  try {
    const response = await fetch(`${AI_SERVICE_URL}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI service error: ${response.statusText} (${errorText})`);
    }
    return await response.json();
  } catch (error) {
    console.error(`AI service call to ${endpoint} failed:`, error.message);
    throw createHttpError(
      "AI insights are temporarily unavailable. Ensure the AI service is running at " + AI_SERVICE_URL,
      503
    );
  }
}

async function getDemandForecast({ product = "Tomato", region = "Patna", horizon_days = 7 }) {
  return callAiService("/forecast", {
    product,
    region,
    horizon_days: Number(horizon_days) || 7,
  });
}

async function getPriceEstimate({ product = "Tomato", region = "Patna", historical_baseline_price = 25 }) {
  return callAiService("/price-estimate", {
    commodity: product,
    region,
    historical_baseline_price: Number(historical_baseline_price) || 25,
  });
}

async function optimizeAllocation(payload) {
  return callAiService("/optimize-allocation", payload);
}

async function runPipeline(payload) {
  return callAiService("/pipeline/run", payload);
}

async function getCropPlanningMarketData(region = "Patna") {
  // Query live database products
  const productsResult = await pool.query(
    "SELECT id, name, category, unit, shelf_life_days FROM products ORDER BY name ASC"
  );

  // Query live active inventory from database
  const inventoryResult = await pool.query(
    `SELECT 
       COALESCE(p.name, i.product_id::text) AS product_name,
       COUNT(i.id) AS active_lots_count,
       COALESCE(SUM(i.available_quantity_kg), 0) AS total_available_kg,
       COALESCE(AVG(i.asking_price_per_kg), 0) AS avg_asking_price,
       COALESCE(MIN(i.asking_price_per_kg), 0) AS min_asking_price,
       COALESCE(MAX(i.asking_price_per_kg), 0) AS max_asking_price,
       COUNT(DISTINCT i.farmer_user_id) AS active_farmers_count
     FROM inventory i
     LEFT JOIN products p ON (p.id = i.product_id OR LOWER(p.name) = LOWER(i.product_id::text))
     WHERE i.status = 'ACTIVE' AND i.available_quantity_kg > 0
     GROUP BY COALESCE(p.name, i.product_id::text)`
  );

  // Query live buyer procurement demands from database
  const demandResult = await pool.query(
    `SELECT 
       COALESCE(p.name, r.product_id::text) AS product_name,
       COUNT(r.id) AS open_requests_count,
       COALESCE(SUM(r.requested_quantity_kg), 0) AS total_demanded_kg,
       COALESCE(AVG(r.max_price_per_kg), 0) AS avg_buyer_budget_price
     FROM procurement_requests r
     LEFT JOIN products p ON (p.id = r.product_id OR LOWER(p.name) = LOWER(r.product_id::text))
     WHERE r.status IN ('PENDING', 'MATCHED')
     GROUP BY COALESCE(p.name, r.product_id::text)`
  );

  // Query real confirmed transaction orders from database
  const ordersResult = await pool.query(
    `SELECT 
       COALESCE(p.name, oi.product_id::text) AS product_name,
       COUNT(DISTINCT o.id) AS total_orders_count,
       COALESCE(SUM(oi.quantity_kg), 0) AS total_transacted_kg,
       COALESCE(AVG(oi.price_per_kg), 0) AS avg_transacted_price,
       COALESCE(SUM(oi.quantity_kg * oi.price_per_kg), 0) AS total_gmv_inr
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     LEFT JOIN products p ON (p.id = oi.product_id OR LOWER(p.name) = LOWER(oi.product_id::text))
     GROUP BY COALESCE(p.name, oi.product_id::text)`
  );

  // Count active farmers, buyers, FPOs in database
  const userCounts = await pool.query(
    `SELECT role, COUNT(*) AS count FROM users GROUP BY role`
  );

  const stats = {
    registered_products: productsResult.rows,
    live_inventory_by_crop: inventoryResult.rows,
    live_demand_by_crop: demandResult.rows,
    confirmed_orders_by_crop: ordersResult.rows,
    user_counts: userCounts.rows.reduce((acc, row) => {
      acc[row.role] = Number(row.count);
      return acc;
    }, {}),
    timestamp: new Date().toISOString()
  };

  return stats;
}

module.exports = {
  getDemandForecast,
  getPriceEstimate,
  optimizeAllocation,
  runPipeline,
  getCropPlanningMarketData,
};
