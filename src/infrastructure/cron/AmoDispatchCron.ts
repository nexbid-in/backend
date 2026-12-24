import cron from "node-cron";
import { INotificationService } from "../../application/interface/services/INotificationService";
import { IOrderMatchingEngine } from "../../application/interface/services/IOrderMatchingEngine";
import { OrderCancellationService } from "../../application/services/trading/OrderCancellationService";
import { OrderPricingService } from "../../application/services/trading/OrderPricingService";
import {
  NotificationSeverity,
  NotificationType,
} from "../../domain/entities/notification/Notification";
import { OrderType } from "../../domain/entities/trading/Order";
import { IStockRepository } from "../../domain/repositories/stock/IStockRepository";
import { IOrderRepository } from "../../domain/repositories/trading/IOrderRepository";
import { logger } from "../logging/logger";

/**
 * Scheduled cron job executing at 09:15 IST on Indian market trading days (Monday - Friday).
 * Submits pending After Market Orders (AMO) into the live matching engine upon market opening,
 * and cancels any queued AMOs whose instrument became non-tradable overnight.
 */
export class AmoDispatchCron {
  private isExecuting = false;

  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _stockRepo: IStockRepository,
    private readonly _pricingService: OrderPricingService,
    private readonly _matchingEngine: IOrderMatchingEngine,
    private readonly _cancellationService: OrderCancellationService,
    private readonly _cronSchedule: string = "15 9 * * 1-5",
    private readonly _notificationService?: INotificationService
  ) {}

  public start(): void {
    logger.info(
      { schedule: this._cronSchedule },
      "Initializing After-Market Orders (AMO) Dispatch Cron (09:15 AM IST)"
    );

    cron.schedule(
      this._cronSchedule,
      async () => {
        await this.runJob();
      },
      { timezone: "Asia/Kolkata" }
    );
  }

  public async runJob(): Promise<void> {
    if (this.isExecuting) {
      logger.warn("AMO dispatch job is already running; skipping duplicate cycle");
      return;
    }

    this.isExecuting = true;
    try {
      logger.info("Executing scheduled After-Market Orders (AMO) dispatch job...");
      const pendingAmos = await this._orderRepo.findPendingAmoOrders();

      if (pendingAmos.length === 0) {
        logger.info("No pending AMOs found to dispatch");
        return;
      }

      logger.info(
        { count: pendingAmos.length },
        "Processing pending AMOs upon market open"
      );

      const tradableCache = new Map<string, boolean>();

      for (const order of pendingAmos) {
        try {
          const isTradable = await this.isInstrumentTradable(
            order.stockId,
            tradableCache
          );
          if (!isTradable) {
            await this._cancellationService.cancelOrder(
              order,
              "Instrument is not eligible for trading at market open."
            );
            await this._notificationService?.notifyUser({
              userId: order.userId,
              type: NotificationType.ORDER_CANCELLED,
              severity: NotificationSeverity.WARNING,
              title: `AMO Cancelled: ${order.symbol}`,
              message: `Your After Market Order (${order.side} ${order.quantity} ${order.symbol}) was cancelled at market open because the instrument is no longer tradable.`,
              metadata: {
                orderId: order.id,
                symbol: order.symbol,
                side: order.side,
                quantity: order.quantity,
              },
              dedupKey: `amo_cancel:${order.id}`,
            });
            logger.warn(
              { orderId: order.id, symbol: order.symbol },
              "Cancelled queued AMO because instrument is no longer tradable"
            );
            continue;
          }

          if (order.orderType === OrderType.MARKET) {
            const fillPrice = await this._pricingService.resolveMarketPrice(
              order.symbol,
              order.side,
              100
            );

            await this._matchingEngine.executeOrder(order, fillPrice);
            logger.info(
              { orderId: order.id, symbol: order.symbol, fillPrice },
              "Successfully executed pending Market AMO at market open"
            );
          } else {
            await this._notificationService?.notifyUser({
              userId: order.userId,
              type: NotificationType.AMO_DISPATCHED,
              severity: NotificationSeverity.INFO,
              title: `AMO Active: ${order.symbol}`,
              message: `Your After Market ${order.orderType} order (${order.side} ${order.quantity} ${order.symbol}) is now active in the live order book.`,
              metadata: {
                orderId: order.id,
                symbol: order.symbol,
                side: order.side,
                quantity: order.quantity,
                limitPrice: order.price,
              },
              dedupKey: `amo_dispatched:${order.id}`,
            });
            logger.info(
              { orderId: order.id, symbol: order.symbol, limitPrice: order.price },
              "Limit AMO is active and awaiting tick match in order book"
            );
          }
        } catch (orderErr) {
          logger.error(
            { orderErr, orderId: order.id, symbol: order.symbol },
            "Failed to dispatch pending AMO"
          );
        }
      }
    } catch (err) {
      logger.error({ err }, "Error executing AMO dispatch job");
    } finally {
      this.isExecuting = false;
    }
  }

  private async isInstrumentTradable(
    stockId: string,
    cache: Map<string, boolean>
  ): Promise<boolean> {
    const cached = cache.get(stockId);
    if (cached !== undefined) {
      return cached;
    }

    const stock = await this._stockRepo.findById(stockId);
    const isTradable = Boolean(stock?.isTradable);
    cache.set(stockId, isTradable);
    return isTradable;
  }
}
