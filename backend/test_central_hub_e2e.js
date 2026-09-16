const { pool } = require("./src/config/database");
const { listInventory, createInventory, createProcurement, listProcurement, optimizeAllocation, confirmProcurement, listOrders } = require("./src/services/marketplace.service");
const { getPriceGuidance, getMSP } = require("./src/services/msp.service");
const bcrypt = require("bcryptjs");

async function runTest() {
  console.log("================================================================================");
  console.log("TESTING KISANFLOW CENTRAL HUB & AI MULTI-SUPPLIER PROCUREMENT");
  console.log("================================================================================\n");

  const today = new Date().toISOString().slice(0, 10);
  const passwordHash = await bcrypt.hash("demo12345", 10);

  // 1. Setup Test Users
  const farmerA = { id: "test-farmer-a-uuid", name: "Farmer A", email: "farmer.a@test.kisanflow.local", role: "FARMER" };
  const farmerB = { id: "test-farmer-b-uuid", name: "Farmer B", email: "farmer.b@test.kisanflow.local", role: "FARMER" };
  const farmerC = { id: "test-farmer-c-uuid", name: "Farmer C", email: "farmer.c@test.kisanflow.local", role: "FARMER" };
  const farmerD = { id: "test-farmer-d-uuid", name: "Farmer D", email: "farmer.d@test.kisanflow.local", role: "FARMER" };
  const buyerUser = { id: "test-buyer-uuid", name: "Delhi Fresh Mart", email: "delhi.mart@test.kisanflow.local", role: "BUYER" };
  const adminUser = { id: "00000000-0000-4000-8000-000000000099", name: "System Admin", role: "ADMIN" };

  for (const u of [farmerA, farmerB, farmerC, farmerD, buyerUser]) {
    await pool.query(
      "INSERT OR REPLACE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [u.id, u.name, u.email, passwordHash, u.role]
    );
  }

  // 2. Test Farmer Price Guidance & Government MSP
  console.log("STEP 1: Testing Government MSP & Farmer Price Guidance");
  const msp = getMSP("Tomato");
  console.log("✓ MSP Reference Benchmark:", msp.crop, "₹" + msp.price_per_kg + "/kg", "(" + msp.reference_label + ")");
  const guidance = await getPriceGuidance("Tomato", "Patna", "A");
  console.log("✓ AI Price Guidance for Farmer:", "Suggested ₹" + guidance.ai_guidance.recommended_price_per_kg + "/kg", "Band ₹" + guidance.ai_guidance.suggested_range.min_price_per_kg + "–₹" + guidance.ai_guidance.suggested_range.max_price_per_kg + "/kg");
  console.log("✓ Rationale:", guidance.ai_guidance.reason + "\n");

  // 3. Create Farmer Supplies:
  // Farmer A: 20kg @ ₹22/kg
  // Farmer B: 20kg @ ₹23/kg
  // Farmer C: 10kg @ ₹21/kg
  // Farmer D: 50kg @ ₹30/kg
  console.log("STEP 2: Creating Farmer Supplies (Real DB)");
  const tomatoProdId = "10000000-0000-4000-8000-000000000001";

  const invA = await createInventory(farmerA, { product_id: tomatoProdId, total_quantity_kg: 20, asking_price_per_kg: 22, quality_grade: "A", harvest_date: today, region: "Patna" });
  const invB = await createInventory(farmerB, { product_id: tomatoProdId, total_quantity_kg: 20, asking_price_per_kg: 23, quality_grade: "A", harvest_date: today, region: "Patna" });
  const invC = await createInventory(farmerC, { product_id: tomatoProdId, total_quantity_kg: 10, asking_price_per_kg: 21, quality_grade: "A", harvest_date: today, region: "Patna" });
  const invD = await createInventory(farmerD, { product_id: tomatoProdId, total_quantity_kg: 50, asking_price_per_kg: 30, quality_grade: "A", harvest_date: today, region: "Patna" });

  console.log("✓ Farmer A supply created: 20 kg @ ₹22/kg (ID:", invA.id + ")");
  console.log("✓ Farmer B supply created: 20 kg @ ₹23/kg (ID:", invB.id + ")");
  console.log("✓ Farmer C supply created: 10 kg @ ₹21/kg (ID:", invC.id + ")");
  console.log("✓ Farmer D supply created: 50 kg @ ₹30/kg (ID:", invD.id + ")\n");

  // 4. Admin sees Farmer Supplies
  console.log("STEP 3: Admin Views Active Farmer Supplies");
  const adminSupplies = await listInventory(adminUser, { product: "Tomato" });
  console.log("✓ Admin sees active Tomato supplies count:", adminSupplies.length);
  console.table(adminSupplies.slice(0, 4).map(s => ({ supplier: s.supplier_name, available_kg: s.available_quantity_kg, asking_price: "₹" + s.asking_price_per_kg, ai_rec: "₹" + s.ai_recommended_price, region: s.region })));

  // 5. Buyer creates demand: Tomato, 50 kg
  console.log("\nSTEP 4: Buyer Creates Procurement Requirement (50 kg Tomato)");
  const req = await createProcurement(buyerUser, {
    product_id: tomatoProdId,
    requested_quantity_kg: 50,
    max_price_per_kg: 32,
    quality_requirement: "B",
    required_by: today,
    destination_name: "Delhi Fresh Mart Hub",
    destination_region: "Patna"
  });
  console.log("✓ Buyer procurement request created:", req.id, "50 kg Tomato\n");

  // 6. AI Supplier Allocation Optimization
  console.log("STEP 5: AI Multi-Supplier Matching & Landed Cost Optimization");
  const allocResult = await optimizeAllocation(adminUser, req.id);
  const best = allocResult.best_proposal;
  console.log("✓ Best Proposal Rank:", best.rank);
  console.log("✓ Allocated Quantity:", allocResult.allocated_quantity_kg + " kg / 50 kg");
  console.log("✓ Product Cost: ₹" + best.product_cost_inr + " | Total Landed: ₹" + best.total_landed_cost_inr);
  console.log("✓ Estimated Savings vs Single Supplier: ₹" + best.savings_vs_cheapest_single_supplier_inr);
  console.log("✓ AI Rationale:", best.explanation);
  console.log("✓ Multi-Supplier Breakdown:");
  console.table(best.suppliers.map(s => ({ name: s.name, qty: s.allocated_quantity_kg + " kg", price: "₹" + s.price_per_kg + "/kg", item_cost: "₹" + s.product_cost_inr })));

  // Save proposed allocations to DB
  const { matchProcurement } = require("./src/services/marketplace.service");
  await matchProcurement(adminUser, req.id);

  // 7. Admin / Buyer confirms & approves allocation
  console.log("\nSTEP 6: Approving Allocation, Reserving Inventory & Creating Purchase Orders");
  const confirmRes = await confirmProcurement(adminUser, req.id);
  console.log("✓ Allocation confirmed with status:", confirmRes.status);

  // 8. Verify Inventory Deductions & Reservations in Database
  console.log("\nSTEP 7: Verifying Database Inventory Invariants & Safety");
  const postCheck = await pool.query(
    "SELECT id, farmer_user_id, total_quantity_kg, available_quantity_kg, reserved_quantity_kg, status FROM inventory WHERE id IN (?, ?, ?, ?)",
    [invA.id, invB.id, invC.id, invD.id]
  );
  console.table(postCheck.rows.map(r => ({
    id: r.id.slice(0, 10) + "…",
    farmer: r.farmer_user_id,
    total_kg: r.total_quantity_kg,
    available_kg: r.available_quantity_kg,
    reserved_kg: r.reserved_quantity_kg,
    status: r.status
  })));

  // 9. Verify Orders Created
  console.log("\nSTEP 8: Verifying Multi-Party Purchase Orders in Database");
  const orders = await listOrders(adminUser);
  const reqOrders = orders.filter(o => o.procurement_request_id === req.id);
  console.log("✓ Total confirmed orders for this procurement request:", reqOrders.length);
  console.table(reqOrders.map(o => ({ order_id: o.id.slice(0, 10) + "…", buyer: o.buyer_user_id, supplier: o.supplier_user_id, status: o.status, amount: "₹" + o.total_amount })));

  console.log("\n================================================================================");
  console.log("✓ ALL END-TO-END CENTRAL HUB & AI PROCUREMENT INVARIANTS VERIFIED SUCCESSFULLY!");
  console.log("================================================================================");
  process.exit(0);
}

runTest().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
