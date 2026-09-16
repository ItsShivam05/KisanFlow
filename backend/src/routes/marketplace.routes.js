const express = require("express");
const controller = require("../controllers/marketplace.controller");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();
router.use(authenticate);
router.get("/farmers/me", controller.getFarmer);
router.post("/farmers/me", controller.saveFarmer);
router.patch("/farmers/me", controller.saveFarmer);
router.get("/buyers/me", controller.getBuyer);
router.post("/buyers/me", controller.saveBuyer);
router.patch("/buyers/me", controller.saveBuyer);
router.get("/inventory/search", controller.listInventory);
router.get("/inventory", controller.listInventory);
router.post("/inventory", controller.createInventory);
router.get("/inventory/:id", controller.getInventoryItem);

// Farmer Supply Review Actions (Support POST and PATCH)
router.post("/inventory/:id/approve", controller.approveInventory);
router.patch("/inventory/:id/approve", controller.approveInventory);
router.post("/inventory/:id/reject", controller.rejectInventory);
router.patch("/inventory/:id/reject", controller.rejectInventory);
router.post("/inventory/:id/resubmit", controller.resubmitInventory);
router.patch("/inventory/:id/resubmit", controller.resubmitInventory);
router.post("/inventory/:id/ask-again", controller.resubmitInventory);
router.patch("/inventory/:id/ask-again", controller.resubmitInventory);

// Buyer Procurement & Offer Actions
router.post("/procurement-requests/calculate-offer", controller.calculateBuyerOffer);
router.post("/procurement/calculate-offer", controller.calculateBuyerOffer);
router.post("/procurement-requests", controller.createProcurement);
router.post("/procurement", controller.createProcurement);
router.get("/procurement-requests", controller.listProcurement);
router.get("/procurement", controller.listProcurement);
router.get("/procurement-requests/:id", controller.getProcurement);
router.get("/procurement/:id", controller.getProcurement);
router.post("/procurement-requests/:id/accept", controller.acceptProcurementOffer);
router.patch("/procurement-requests/:id/accept", controller.acceptProcurementOffer);
router.post("/procurement/:id/accept", controller.acceptProcurementOffer);
router.patch("/procurement/:id/accept", controller.acceptProcurementOffer);
router.post("/procurement-requests/:id/reject", controller.rejectProcurementOffer);
router.patch("/procurement-requests/:id/reject", controller.rejectProcurementOffer);
router.post("/procurement/:id/reject", controller.rejectProcurementOffer);
router.patch("/procurement/:id/reject", controller.rejectProcurementOffer);
router.post("/procurement-requests/:id/match", controller.matchProcurement);
router.post(
  "/procurement-requests/:id/optimize-allocation",
  controller.optimizeAllocation,
);
router.post("/procurement-requests/:id/confirm", controller.confirmProcurement);
router.post(
  "/procurement-requests/:id/optimize-route",
  controller.optimizeProcurement,
);

// Orders & Delivery Actions (Support PATCH and POST)
router.get("/orders", controller.listOrders);
router.patch("/orders/:id/out-for-delivery", controller.markOutForDelivery);
router.post("/orders/:id/out-for-delivery", controller.markOutForDelivery);
router.patch("/orders/:id/got-delivery", controller.confirmDelivered);
router.post("/orders/:id/got-delivery", controller.confirmDelivered);
router.patch("/orders/:id/confirm-delivered", controller.confirmDelivered);
router.post("/orders/:id/confirm-delivered", controller.confirmDelivered);
router.patch("/orders/:id/delivery", controller.updateDelivery);
router.post("/orders/:id/delivery", controller.updateDelivery);

router.get("/history", controller.listHistory);
router.get("/impact", controller.getImpact);
router.get("/hub/metrics", controller.getHubMetrics);
router.get("/pricing/guidance", controller.getPriceGuidance);
router.get("/pricing/msp", controller.getMSP);
module.exports = router;
