import express from "express";
import {
  adminUserController,
  adminOrderController,
  adminStockController,
  adminFundsController,
  adminDashboardController,
  adminSupportController,
  adminCommunityController,
} from "../../../../di/admin/container";
import { requireRole } from "../../middlewares/roleMiddleware";
import { authMiddleware } from "../../../../di/auth/container";
import { notificationController } from "../../../../di/notification/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Administrative API routes guarded by authentication and `ADMIN` role-based access control.
 */
const router = express.Router();

router.get(
  ApiRoutes.ADMIN.DASHBOARD,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminDashboardController.getDashboard.bind(adminDashboardController)
);

router.get(
  ApiRoutes.ADMIN.USERS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminUserController.getUsers.bind(adminUserController)
);

router.patch(
  ApiRoutes.ADMIN.UPDATE_USER_STATUS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminUserController.updateUserStatus.bind(adminUserController)
);

router.get(
  ApiRoutes.ADMIN.ORDER_METRICS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminOrderController.getMetrics.bind(adminOrderController)
);

router.get(
  ApiRoutes.ADMIN.ORDERS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminOrderController.getOrders.bind(adminOrderController)
);

router.post(
  ApiRoutes.ADMIN.CANCEL_ORDER,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminOrderController.cancelOrder.bind(adminOrderController)
);

router.get(
  ApiRoutes.ADMIN.ORDER_DETAILS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminOrderController.getOrderDetails.bind(adminOrderController)
);

router.get(
  ApiRoutes.ADMIN.STOCKS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.getStocks.bind(adminStockController)
);

router.post(
  ApiRoutes.ADMIN.CREATE_STOCK,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.createStock.bind(adminStockController)
);

router.post(
  ApiRoutes.ADMIN.VERIFY_STOCK,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.verifyStock.bind(adminStockController)
);

router.patch(
  ApiRoutes.ADMIN.UPDATE_STOCK_STATUS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.updateStockStatus.bind(adminStockController)
);

router.put(
  ApiRoutes.ADMIN.UPDATE_STOCK,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.updateStock.bind(adminStockController)
);

router.delete(
  ApiRoutes.ADMIN.DELETE_STOCK,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminStockController.deleteStock.bind(adminStockController)
);

router.get(
  ApiRoutes.ADMIN.FUNDS_METRICS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.getMetrics.bind(adminFundsController)
);

router.get(
  ApiRoutes.ADMIN.FUNDS_PAYMENTS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.getPaymentOrders.bind(adminFundsController)
);

router.post(
  ApiRoutes.ADMIN.RECONCILE_PAYMENT,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.reconcilePaymentOrder.bind(adminFundsController)
);

router.get(
  ApiRoutes.ADMIN.FUNDS_WALLETS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.getWallets.bind(adminFundsController)
);

router.patch(
  ApiRoutes.ADMIN.UPDATE_WALLET_STATUS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.updateWalletStatus.bind(adminFundsController)
);

router.get(
  ApiRoutes.ADMIN.FUNDS_CURRENCY_RATE,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.getCurrencyRate.bind(adminFundsController)
);

router.patch(
  ApiRoutes.ADMIN.FUNDS_CURRENCY_RATE,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminFundsController.updateCurrencyRate.bind(adminFundsController)
);

router.get(
  ApiRoutes.ADMIN.BROADCAST_NOTIFICATION,
  authMiddleware,
  requireRole(["ADMIN"]),
  notificationController.getBroadcastHistory.bind(notificationController)
);

router.post(
  ApiRoutes.ADMIN.BROADCAST_NOTIFICATION,
  authMiddleware,
  requireRole(["ADMIN"]),
  notificationController.broadcastAnnouncement.bind(notificationController)
);

router.get(
  ApiRoutes.ADMIN.TICKET_METRICS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.getMetrics.bind(adminSupportController)
);

router.get(
  ApiRoutes.ADMIN.TICKET_UPLOAD_SIGNATURE,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.getUploadSignature.bind(adminSupportController)
);

router.get(
  ApiRoutes.ADMIN.TICKETS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.getTickets.bind(adminSupportController)
);

router.get(
  ApiRoutes.ADMIN.TICKET_DETAILS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.getTicketDetail.bind(adminSupportController)
);

router.post(
  ApiRoutes.ADMIN.TICKET_MESSAGES,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.replyToTicket.bind(adminSupportController)
);

router.patch(
  ApiRoutes.ADMIN.TICKET_STATUS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminSupportController.updateTicketStatus.bind(adminSupportController)
);

router.post(
  ApiRoutes.ADMIN.COMMUNITY_CHANNELS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.createChannel.bind(adminCommunityController)
);

router.patch(
  ApiRoutes.ADMIN.COMMUNITY_CHANNEL_ITEM,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.updateChannel.bind(adminCommunityController)
);

router.patch(
  ApiRoutes.ADMIN.COMMUNITY_MESSAGE_PIN,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.pinMessage.bind(adminCommunityController)
);

router.delete(
  ApiRoutes.ADMIN.COMMUNITY_MESSAGE_DELETE,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.deleteMessage.bind(adminCommunityController)
);

router.patch(
  ApiRoutes.ADMIN.COMMUNITY_USER_MODERATION,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.moderateUser.bind(adminCommunityController)
);

router.get(
  ApiRoutes.ADMIN.COMMUNITY_REPORTS,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.getReports.bind(adminCommunityController)
);

router.patch(
  ApiRoutes.ADMIN.COMMUNITY_REPORT_REVIEW,
  authMiddleware,
  requireRole(["ADMIN"]),
  adminCommunityController.reviewReport.bind(adminCommunityController)
);

export default router;
