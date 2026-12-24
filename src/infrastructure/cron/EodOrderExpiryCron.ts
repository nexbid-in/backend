import cron from "node-cron";
import { INotificationService } from "../../application/interface/services/INotificationService";
import { IOrderMatchingEngine } from "../../application/interface/services/IOrderMatchingEngine";
import { MarketHoursService } from "../../application/services/trading/MarketHoursService";
import { OrderCancellationService } from "../../application/services/trading/OrderCancellationService";
import {
  NotificationSeverity,
  NotificationType,
} from "../../domain/entities/notification/Notification";
import { IOrderRepository } from "../../domain/repositories/trading/IOrderRepository";
import { logger } from "../logging/logger";

/**
 * Scheduled cron job managing end-of-day order cleanup:
 * 1. Cancels unfulfilled Day orders at 15:31 IST (1 minute after regular exchange close).
 * 2. Sweeps stale orders at 00:00 IST midnight rollover.
 */
export class EodOrderExpiryCron {
  private isExecuting = false;

  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _matchingEngine: IOrderMatchingEngine,
    private readonly _cancellationService: OrderCancellationService,
    private readonly _enforceMarketHours: boolean,
    private readonly _eodSchedule: string = "31 15 * * 1-5",
    private readonly _rolloverSchedule: string = "0 0 * * *",
    private readonly _notificationService?: INotificationService
  ) {}

  public start(): void {
    logger.info(
      { eodSchedule: this._eodSchedule, rolloverSchedule: this._rolloverSchedule },
      "Initializing EOD Day-Order Expiry & Midnight Rollover Crons"
    );

    cron.schedule(
      this._eodSchedule,
      async () => {
        if (this._enforceMarketHours) {
          await this.expirePendingDayOrders();
        }
      },
      { timezone: "Asia/Kolkata" }
    );

    cron.schedule(
      this._rolloverSchedule,
      async () => {
        await this.expireStaleDayOrders();
      },
      { timezone: "Asia/Kolkata" }
    );
  }

  public async expireStaleDayOrders(): Promise<void> {
    const startOfTodayIst = MarketHoursService.getStartOfTodayIst();
    await this.expirePendingDayOrders(startOfTodayIst);
  }

  public async expirePendingDayOrders(beforeDate?: Date): Promise<void> {
    if (this.isExecuting) {
      logger.warn("EOD order expiry job is already running; skipping duplicate cycle");
      return;
    }

    this.isExecuting = true;
    try {
      const pendingDayOrders = await this._orderRepo.findPendingDayOrders(beforeDate);
      if (pendingDayOrders.length === 0) {
        return;
      }

      logger.info(
        { count: pendingDayOrders.length, beforeDate: beforeDate?.toISOString() },
        "Expiring pending day orders and releasing blocked margin"
      );

      for (const order of pendingDayOrders) {
        try {
          this._matchingEngine.removeOrderFromBook(order.id, order.symbol);

          const current = await this._orderRepo.findById(order.id);
          if (!current || !current.isPending()) {
            continue;
          }

          await this._cancellationService.cancelOrder(
            current,
            "Day order expired at market close"
          );

          await this._notificationService?.notifyUser({
            userId: current.userId,
            type: NotificationType.EOD_ORDER_EXPIRED,
            severity: NotificationSeverity.INFO,
            title: `Order Expired: ${current.symbol}`,
            message: `Your pending ${current.side} order for ${current.quantity} shares of ${current.symbol} expired at market close. Any blocked margin has been released.`,
            metadata: {
              orderId: current.id,
              symbol: current.symbol,
              side: current.side,
              quantity: current.quantity,
            },
            dedupKey: `eod_expire:${current.id}`,
          });

          logger.info(
            { orderId: current.id, symbol: current.symbol, userId: current.userId },
            "Expired pending day order"
          );
        } catch (orderErr) {
          logger.error(
            { orderErr, orderId: order.id, symbol: order.symbol },
            "Failed to expire pending day order"
          );
        }
      }
    } catch (err) {
      logger.error({ err }, "Error executing EOD order expiry job");
    } finally {
      this.isExecuting = false;
    }
  }
}
