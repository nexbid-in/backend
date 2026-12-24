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
import { notificationWebSocketGateway } from "./di/notification/container";
import { ticketAutoCloseCron } from "./di/support/container";
import {
    communityChannelRepository,
    communityWebSocketGateway,
} from "./di/community/container";
import { priceAlertEvaluator } from "./di/alerts/container";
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

        const marketWebSocketGateway = new MarketWebSocketGateway(
            marketDataService,
            marketDataService,
            marketSymbolRegistry,
            instrumentStatusBroadcaster,
            undefined,
            (symbol) => priceAlertEvaluator.hasActiveAlertsForSymbol(symbol)
        );

        server.on("upgrade", (request, socket, head) => {
            let pathname = "/";
            try {
                pathname = new URL(request.url ?? "/", "http://localhost").pathname;
            } catch {
                socket.write("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
                socket.destroy();
                return;
            }

            if (pathname === "/ws/market-feed") {
                marketWebSocketGateway.handleUpgrade(request, socket, head);
                return;
            }

            if (pathname === "/ws/notifications") {
                notificationWebSocketGateway.handleUpgrade(request, socket, head);
                return;
            }

            if (pathname === "/ws/community") {
                void communityWebSocketGateway.handleUpgrade(request, socket, head);
                return;
            }

            socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
            socket.destroy();
        });
        await communityChannelRepository.ensureDefaultChannels();
        await eodOrderExpiryCron.expireStaleDayOrders();
        await orderMatchingEngine.start();
        await priceAlertEvaluator.start();

        const PORT = env.PORT;
        server.listen(PORT, () => {
            logger.info(`Server is running on port ${PORT}`);
            paymentReconciliationCron.start();
            fyersTokenRefreshCron.start();
            autoSquareOffCron.start();
            amoDispatchCron.start();
            eodOrderExpiryCron.start();
            ticketAutoCloseCron.start();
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

process.on("SIGINT", () => {
    notificationWebSocketGateway.close();
    communityWebSocketGateway.close();
});

process.on("SIGTERM", () => {
    notificationWebSocketGateway.close();
    communityWebSocketGateway.close();
});

void startServer();
