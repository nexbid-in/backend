import { env } from "../../infrastructure/config/env";
import { IMarketDataService } from "../../application/interface/services/IMarketDataService";
import { IBrokerAuthService } from "../../application/interface/services/IBrokerAuthService";
import { FyersMarketService } from "../../infrastructure/external/market/FyersMarketService";
import { FyersAuthService } from "../../infrastructure/external/market/FyersAuthService";
import { FyersTokenRefreshCron } from "../../infrastructure/cron/FyersTokenRefreshCron";
import { MockMarketService } from "../../infrastructure/external/market/MockMarketService";
import { MarketSymbolRegistry } from "../../infrastructure/external/market/MarketSymbolRegistry";
import { StockRepository } from "../../infrastructure/repositories/stock/StockRepository";
import { RedisStockStatsCacheService } from "../../infrastructure/redis/RedisStockStatsCacheService";
import { logger } from "../../infrastructure/logging/logger";
import { MarketQuoteBatchService } from "../../application/services/market/MarketQuoteBatchService";
import { GetHistoricalCandlesUseCase } from "../../application/use-cases/market/GetHistoricalCandlesUseCase";
import { GetStockOverviewUseCase } from "../../application/use-cases/market/GetStockOverviewUseCase";
import { MarketController } from "../../presentation/http/controllers/market/MarketController";
import { InstrumentStatusBroadcaster } from "../../infrastructure/websocket/InstrumentStatusBroadcaster";

/**
 * Composition root for the Market Data domain.
 *
 * Configures the live exchange provider (`FyersMarketService`) or sandbox simulator (`MockMarketService`),
 * symbol mapping registry, token refresh schedule, and market data query use cases.
 */
export const instrumentStatusBroadcaster = new InstrumentStatusBroadcaster();
export const marketSymbolRegistry = new MarketSymbolRegistry();
export const fyersAuthService: IBrokerAuthService = new FyersAuthService();
export const fyersTokenRefreshCron = new FyersTokenRefreshCron(
    fyersAuthService,
    env.MARKET_DATA_PROVIDER === "fyers"
);

export const marketDataService: IMarketDataService =
    env.MARKET_DATA_PROVIDER === "fyers"
        ? new FyersMarketService(fyersAuthService, marketSymbolRegistry, logger)
        : new MockMarketService(marketSymbolRegistry);

export const marketQuoteBatchService = new MarketQuoteBatchService(marketDataService);
export const stockRepository = new StockRepository();
export const stockStatsCacheService = new RedisStockStatsCacheService();
export const getHistoricalCandlesUseCase = new GetHistoricalCandlesUseCase(marketDataService);
export const getStockOverviewUseCase = new GetStockOverviewUseCase(
    stockRepository,
    marketDataService,
    marketDataService,
    marketDataService,
    stockStatsCacheService,
    logger
);

export const marketController = new MarketController(
    getHistoricalCandlesUseCase,
    getStockOverviewUseCase
);
