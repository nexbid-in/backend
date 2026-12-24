import { Router } from "express";
import { ApiRoutes } from "../constants/ApiRoutes";

import AuthRoutes from "./auth/auth.routes";
import AdminRoutes from "./admin/admin.routes";
import UserRoutes from "./user/user.routes";
import WalletRoutes from "./wallet/wallet.routes";
import StockRoutes from "./stock/stock.routes";
import WatchlistRoutes from "./watchlist/watchlist.routes";
import marketRoutes from "./market/market.routes";
import orderRoutes from "./trading/order.routes";
import portfolioRoutes from "./trading/portfolio.routes";
import dashboardRoutes from "./dashboard/dashboard.routes";
import journalRoutes from "./journal/journal.routes";
import notificationRoutes from "./notification/notification.routes";
import ticketRoutes from "./support/ticket.routes";
import communityRoutes from "./community/community.routes";
import alertRoutes from "./alerts/alert.routes";

/**
 * Root API router mounting modular sub-routers across auth, admin, trading, wallet, and market domains.
 */
const router = Router();

router.use(ApiRoutes.AUTH.BASE, AuthRoutes);
router.use(ApiRoutes.ADMIN.BASE, AdminRoutes);
router.use(ApiRoutes.USER.BASE, UserRoutes);
router.use(ApiRoutes.WALLET.BASE, WalletRoutes);
router.use(ApiRoutes.STOCKS.BASE, StockRoutes);
router.use(ApiRoutes.WATCHLIST.BASE, WatchlistRoutes);
router.use(ApiRoutes.MARKET.BASE, marketRoutes);
router.use(ApiRoutes.ORDERS.BASE, orderRoutes);
router.use(ApiRoutes.PORTFOLIO.BASE, portfolioRoutes);
router.use(ApiRoutes.DASHBOARD.BASE, dashboardRoutes);
router.use(ApiRoutes.JOURNAL.BASE, journalRoutes);
router.use(ApiRoutes.NOTIFICATIONS.BASE, notificationRoutes);
router.use(ApiRoutes.TICKETS.BASE, ticketRoutes);
router.use(ApiRoutes.COMMUNITY.BASE, communityRoutes);
router.use(ApiRoutes.ALERTS.BASE, alertRoutes);

export default router;