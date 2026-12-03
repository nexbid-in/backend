import http from "http";
import { createApp } from "./presentation/http/app";
import { connectPrisma } from "./infrastructure/database/prisma";
import { connectRedis } from "./infrastructure/config/redis";
import { env } from "./infrastructure/config/env";
import { logger } from "./infrastructure/logging/logger";
import { paymentReconciliationCron } from "./di/wallet/container";
import {
    instrumentStatusBroadcaster,
    marketDataService,
    fyersTokenRefreshCron,
    marketSymbolRegistry,
} from "./di/market/container";
import {
    orderMatchingEngine,
    autoSquareOffCron,
    amoDispatchCron,
    eodOrderExpiryCron,
    stockRepository,
} from "./di/trading/container";
import { MarketWebSocketGateway } from "./infrastructure/websocket/MarketWebSocketGateway";

/**
 * Application entry point and server bootstrapping orchestrator.
 *
 * Coordinates initialization in deterministic sequence:
 * 1. Establishes PostgreSQL (Prisma) and Redis connections.
 * 2. Hydrates the in-memory `marketSymbolRegistry` from active database stocks.
 * 3. Mounts the real-time `MarketWebSocketGateway` on the HTTP server.
 * 4. Expires any stale day orders left pending from previous market sessions.
 * 5. Hydrates resting limit orders and starts the virtual `OrderMatchingEngine`.
 * 6. Binds the HTTP listener and starts all periodic background cron jobs.
 */
const startServer = async () => {
    try {
        const app = createApp();
        const server = http.createServer(app);

        await connectPrisma();
        await connectRedis();

        const initialStocks = await stockRepository.findAll();
        marketSymbolRegistry.init(initialStocks);

        new MarketWebSocketGateway(
            server,
            marketDataService,
            marketDataService,
            marketSymbolRegistry,
            instrumentStatusBroadcaster
        );
        await eodOrderExpiryCron.expireStaleDayOrders();
        await orderMatchingEngine.start();

        const PORT = env.PORT;
        server.listen(PORT, () => {
            logger.info(`Server is running on port ${PORT}`);
            paymentReconciliationCron.start();
            fyersTokenRefreshCron.start();
            autoSquareOffCron.start();
            amoDispatchCron.start();
            eodOrderExpiryCron.start();
        });
    } catch (error: unknown) {
        logger.error({ error }, "Failed to start server");
        process.exit(1);
    }
};

process.on("uncaughtException", (error: Error) => {
    logger.error({ error }, "Uncaught exception in process event loop");
});

process.on("unhandledRejection", (reason: unknown) => {
    logger.error({ reason }, "Unhandled promise rejection in process event loop");
});

void startServer();
