const service = require("../services/marketplace.service");

function run(handler) {
  return async (request, response, next) => {
    try {
      response
        .status(200)
        .json({ success: true, data: await handler(request) });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = {
  getFarmer: run((request) => service.getFarmer(request.user)),
  saveFarmer: run((request) => service.saveFarmer(request.user, request.body)),
  getBuyer: run((request) => service.getBuyer(request.user)),
  saveBuyer: run((request) => service.saveBuyer(request.user, request.body)),
  listInventory: run((request) =>
    service.listInventory(request.user, request.query),
  ),
  createInventory: run((request) =>
    service.createInventory(request.user, request.body),
  ),
  approveInventory: run((request) =>
    service.approveInventory(request.user, request.params.id),
  ),
  rejectInventory: run((request) =>
    service.rejectInventory(request.user, request.params.id, request.body),
  ),
  resubmitInventory: run((request) =>
    service.resubmitInventory(request.user, request.params.id, request.body),
  ),
  getInventoryItem: run((request) =>
    service.getInventoryItem(request.user, request.params.id),
  ),
  calculateBuyerOffer: run((request) =>
    service.calculateBuyerOffer(request.user, request.body),
  ),
  createProcurement: run((request) =>
    service.createProcurement(request.user, request.body),
  ),
  listProcurement: run((request) => service.listProcurement(request.user)),
  getProcurement: run((request) =>
    service.getProcurement(request.user, request.params.id),
  ),
  acceptProcurementOffer: run((request) =>
    service.acceptProcurementOffer(request.user, request.params.id),
  ),
  rejectProcurementOffer: run((request) =>
    service.rejectProcurementOffer(request.user, request.params.id, request.body),
  ),
  matchProcurement: run((request) =>
    service.matchProcurement(request.user, request.params.id),
  ),
  optimizeAllocation: run((request) =>
    service.optimizeAllocation(request.user, request.params.id),
  ),
  confirmProcurement: run((request) =>
    service.confirmProcurement(request.user, request.params.id),
  ),
  listOrders: run((request) => service.listOrders(request.user)),
  markOutForDelivery: run((request) =>
    service.markOutForDelivery(request.user, request.params.id),
  ),
  confirmDelivered: run((request) =>
    service.confirmDelivered(request.user, request.params.id),
  ),
  updateDelivery: run((request) =>
    service.updateDelivery(
      request.user,
      request.params.id,
      request.body.status,
      request.body.exception_reason,
    ),
  ),
  listHistory: run((request) => service.listHistory(request.user)),
  optimizeProcurement: run((request) =>
    service.optimizeProcurement(request.user, request.params.id),
  ),
  getImpact: run((request) => service.getImpact(request.user)),
  getHubMetrics: run((request) => service.getHubMetrics(request.user)),
  getPriceGuidance: run((request) => service.getPriceGuidance(request.query)),
  getMSP: run((request) => service.getMSP(request.query)),
};
