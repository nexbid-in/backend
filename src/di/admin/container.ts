import { UserRepository } from "../../infrastructure/repositories/user/UserRepository";
import { AdminOrderQueryRepository } from "../../infrastructure/repositories/admin/AdminOrderQueryRepository";
import { AdminStockQueryRepository } from "../../infrastructure/repositories/admin/AdminStockQueryRepository";
import { GetUsersUseCase } from "../../application/use-cases/admin/GetUsersUseCase";
import { AdminUserController } from "../../presentation/http/controllers/admin/AdminUserController";
import { UpdateUserStatusUseCase } from "../../application/use-cases/admin/UpdateUserStatusUseCase";
import {
  orderRepository,
  orderCancellationService,
  positionRepository,
  squareOffPositionUseCase,
  stockRepository,
} from "../trading/container";
import {
  instrumentStatusBroadcaster,
  marketDataService,
  marketSymbolRegistry,
} from "../market/container";
import { GetAdminOrdersUseCase } from "../../application/use-cases/admin/GetAdminOrdersUseCase";
import { GetAdminOrderMetricsUseCase } from "../../application/use-cases/admin/GetAdminOrderMetricsUseCase";
import { GetAdminOrderDetailsUseCase } from "../../application/use-cases/admin/GetAdminOrderDetailsUseCase";
import { AdminCancelOrderUseCase } from "../../application/use-cases/admin/AdminCancelOrderUseCase";
import { AdminOrderController } from "../../presentation/http/controllers/admin/AdminOrderController";
import { StockFeedVerificationService } from "../../application/services/admin/StockFeedVerificationService";
import { StockLifecycleCleanupService } from "../../application/services/admin/StockLifecycleCleanupService";
import { StockPriceSnapshotService } from "../../application/services/admin/StockPriceSnapshotService";
import { GetAdminStocksUseCase } from "../../application/use-cases/admin/GetAdminStocksUseCase";
import { CreateStockUseCase } from "../../application/use-cases/admin/CreateStockUseCase";
import { UpdateStockStatusUseCase } from "../../application/use-cases/admin/UpdateStockStatusUseCase";
import { UpdateStockUseCase } from "../../application/use-cases/admin/UpdateStockUseCase";
import { DeleteStockUseCase } from "../../application/use-cases/admin/DeleteStockUseCase";
import { VerifyStockSymbolUseCase } from "../../application/use-cases/admin/VerifyStockSymbolUseCase";
import { AdminStockController } from "../../presentation/http/controllers/admin/AdminStockController";
import { AdminFundsQueryRepository } from "../../infrastructure/repositories/admin/AdminFundsQueryRepository";
import { GetAdminFundsMetricsUseCase } from "../../application/use-cases/admin/GetAdminFundsMetricsUseCase";
import { GetAdminPaymentOrdersUseCase } from "../../application/use-cases/admin/GetAdminPaymentOrdersUseCase";
import { ReconcileAdminPaymentOrderUseCase } from "../../application/use-cases/admin/ReconcileAdminPaymentOrderUseCase";
import { GetAdminWalletsUseCase } from "../../application/use-cases/admin/GetAdminWalletsUseCase";
import { UpdateAdminWalletStatusUseCase } from "../../application/use-cases/admin/UpdateAdminWalletStatusUseCase";
import { AdminFundsController } from "../../presentation/http/controllers/admin/AdminFundsController";
import { AdminDashboardQueryRepository } from "../../infrastructure/repositories/admin/AdminDashboardQueryRepository";
import { GetAdminDashboardUseCase } from "../../application/use-cases/admin/GetAdminDashboardUseCase";
import { AdminDashboardController } from "../../presentation/http/controllers/admin/AdminDashboardController";
import { AdminSupportController } from "../../presentation/http/controllers/admin/AdminSupportController";
import { AdminCommunityController } from "../../presentation/http/controllers/admin/AdminCommunityController";
import {
  communityModerationRepository,
  createCommunityChannelUseCase,
  deleteCommunityMessageUseCase,
  getCommunityReportsUseCase,
  moderateCommunityUserUseCase,
  pinCommunityMessageUseCase,
  reviewCommunityReportUseCase,
  updateCommunityChannelUseCase,
} from "../community/container";
import {
  getAdminSupportMetricsUseCase,
  getAdminTicketDetailUseCase,
  getAdminTicketsUseCase,
  replyToAdminTicketUseCase,
  updateAdminTicketStatusUseCase,
} from "../support/container";
import { getUploadSignatureUseCase } from "../user/container";
import {
  paymentGatewayService,
  paymentOrderRepository,
  virtualCurrencyRateRepository,
  virtualCurrencyRateService,
  walletRepository,
  walletTopupSettlementService,
} from "../wallet/container";
import { GetAdminCurrencyRateUseCase } from "../../application/use-cases/admin/GetAdminCurrencyRateUseCase";
import { UpdateAdminCurrencyRateUseCase } from "../../application/use-cases/admin/UpdateAdminCurrencyRateUseCase";
import { env } from "../../infrastructure/config/env";
import { logger } from "../../infrastructure/logging/logger";
import { notificationService } from "../notification/container";
import { watchlistRepository } from "../watchlist/container";

/**
 * Composition root for the Administrative domain.
 *
 * Wires administrative query repositories, order cancellation workflows, stock catalog management,
 * and admin HTTP controllers.
 */
const userRepository = new UserRepository();
const getUsersUseCase = new GetUsersUseCase(
  userRepository,
  communityModerationRepository
);
const updateUserStatusUseCase = new UpdateUserStatusUseCase(
  userRepository,
  walletRepository,
  notificationService
);

export const adminUserController = new AdminUserController(
  getUsersUseCase,
  updateUserStatusUseCase
);

const adminOrderQueryRepository = new AdminOrderQueryRepository();
const getAdminOrdersUseCase = new GetAdminOrdersUseCase(adminOrderQueryRepository);
const getAdminOrderMetricsUseCase = new GetAdminOrderMetricsUseCase(adminOrderQueryRepository);
const getAdminOrderDetailsUseCase = new GetAdminOrderDetailsUseCase(adminOrderQueryRepository);
const adminCancelOrderUseCase = new AdminCancelOrderUseCase(
  orderRepository,
  orderCancellationService,
  notificationService
);

export const adminOrderController = new AdminOrderController(
  getAdminOrdersUseCase,
  getAdminOrderMetricsUseCase,
  getAdminOrderDetailsUseCase,
  adminCancelOrderUseCase
);

const stockFeedVerificationService = new StockFeedVerificationService(
  stockRepository,
  marketDataService,
  marketSymbolRegistry
);

const adminStockQueryRepository = new AdminStockQueryRepository();
const getAdminStocksUseCase = new GetAdminStocksUseCase(adminStockQueryRepository);
const createStockUseCase = new CreateStockUseCase(
  stockRepository,
  stockFeedVerificationService,
  marketSymbolRegistry,
  notificationService
);
const stockPriceSnapshotService = new StockPriceSnapshotService(
  marketDataService,
  marketDataService,
  logger
);
const stockLifecycleCleanupService = new StockLifecycleCleanupService(
  orderRepository,
  positionRepository,
  watchlistRepository,
  orderCancellationService,
  squareOffPositionUseCase,
  logger,
  notificationService
);
const updateStockStatusUseCase = new UpdateStockStatusUseCase(
  stockRepository,
  stockPriceSnapshotService,
  stockLifecycleCleanupService,
  instrumentStatusBroadcaster,
  env.ENFORCE_MARKET_HOURS,
  notificationService
);
const updateStockUseCase = new UpdateStockUseCase(
  stockRepository,
  stockFeedVerificationService,
  marketSymbolRegistry
);
const deleteStockUseCase = new DeleteStockUseCase(
  stockRepository,
  marketSymbolRegistry
);
const verifyStockSymbolUseCase = new VerifyStockSymbolUseCase(
  stockFeedVerificationService
);

export const adminStockController = new AdminStockController(
  getAdminStocksUseCase,
  createStockUseCase,
  updateStockStatusUseCase,
  updateStockUseCase,
  deleteStockUseCase,
  verifyStockSymbolUseCase
);

const adminFundsQueryRepository = new AdminFundsQueryRepository();
const getAdminFundsMetricsUseCase = new GetAdminFundsMetricsUseCase(
  adminFundsQueryRepository
);
const getAdminPaymentOrdersUseCase = new GetAdminPaymentOrdersUseCase(
  adminFundsQueryRepository
);
const reconcileAdminPaymentOrderUseCase = new ReconcileAdminPaymentOrderUseCase(
  paymentOrderRepository,
  walletRepository,
  paymentGatewayService,
  walletTopupSettlementService,
  logger,
  notificationService
);
const getAdminWalletsUseCase = new GetAdminWalletsUseCase(
  adminFundsQueryRepository
);
const updateAdminWalletStatusUseCase = new UpdateAdminWalletStatusUseCase(
  walletRepository,
  notificationService
);
const getAdminCurrencyRateUseCase = new GetAdminCurrencyRateUseCase(
  virtualCurrencyRateRepository,
  virtualCurrencyRateService
);
const updateAdminCurrencyRateUseCase = new UpdateAdminCurrencyRateUseCase(
  virtualCurrencyRateRepository,
  virtualCurrencyRateService,
  notificationService
);

export const adminFundsController = new AdminFundsController(
  getAdminFundsMetricsUseCase,
  getAdminPaymentOrdersUseCase,
  reconcileAdminPaymentOrderUseCase,
  getAdminWalletsUseCase,
  updateAdminWalletStatusUseCase,
  getAdminCurrencyRateUseCase,
  updateAdminCurrencyRateUseCase
);

const adminDashboardQueryRepository = new AdminDashboardQueryRepository();
const getAdminDashboardUseCase = new GetAdminDashboardUseCase(
  adminDashboardQueryRepository
);

export const adminDashboardController = new AdminDashboardController(
  getAdminDashboardUseCase
);

export const adminSupportController = new AdminSupportController(
  getAdminSupportMetricsUseCase,
  getAdminTicketsUseCase,
  getAdminTicketDetailUseCase,
  replyToAdminTicketUseCase,
  updateAdminTicketStatusUseCase,
  getUploadSignatureUseCase
);

export const adminCommunityController = new AdminCommunityController(
  createCommunityChannelUseCase,
  updateCommunityChannelUseCase,
  pinCommunityMessageUseCase,
  deleteCommunityMessageUseCase,
  moderateCommunityUserUseCase,
  getCommunityReportsUseCase,
  reviewCommunityReportUseCase
);
