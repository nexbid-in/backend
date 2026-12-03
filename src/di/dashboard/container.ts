import { UserRepository } from "../../infrastructure/repositories/user/UserRepository";
import { WalletRepository } from "../../infrastructure/repositories/wallet/WalletRepository";
import { PositionRepository } from "../../infrastructure/repositories/trading/PositionRepository";
import { TradeRepository } from "../../infrastructure/repositories/trading/TradeRepository";
import { StockRepository } from "../../infrastructure/repositories/stock/StockRepository";
import { marketQuoteBatchService } from "../market/container";
import { env } from "../../infrastructure/config/env";
import { GetDashboardOverviewUseCase } from "../../application/use-cases/dashboard/GetDashboardOverviewUseCase";
import { DashboardController } from "../../presentation/http/controllers/dashboard/DashboardController";

/**
 * Composition root for User Dashboard aggregation.
 *
 * Joins user, wallet, position, and trade repositories with live market quote aggregators to serve dashboard summaries.
 */
const userRepository = new UserRepository();
const walletRepository = new WalletRepository();
const positionRepository = new PositionRepository();
const tradeRepository = new TradeRepository();
const stockRepository = new StockRepository();

export const getDashboardOverviewUseCase = new GetDashboardOverviewUseCase(
  userRepository,
  walletRepository,
  positionRepository,
  tradeRepository,
  stockRepository,
  marketQuoteBatchService,
  env.ENFORCE_MARKET_HOURS
);

export const dashboardController = new DashboardController(
  getDashboardOverviewUseCase
);
