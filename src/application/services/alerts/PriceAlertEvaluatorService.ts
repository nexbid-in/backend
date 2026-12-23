import {
  PriceAlert,
  PriceAlertCondition,
} from "../../../domain/entities/alerts/PriceAlert";
import { MarketTick } from "../../../domain/entities/market/MarketTick";
import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { IPriceAlertRepository } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import { ILogger } from "../../interface/services/ILogger";
import { IMarketStreamService } from "../../interface/services/IMarketDataService";
import { INotificationService } from "../../interface/services/INotificationService";
import { IPriceAlertEvaluator } from "../../interface/services/IPriceAlertEvaluator";

const LAST_PRICE_PERSIST_INTERVAL_MS = 5_000;

const CONDITION_MESSAGE_LABELS: Record<PriceAlertCondition, string> = {
  [PriceAlertCondition.ABOVE]: "rose above",
  [PriceAlertCondition.BELOW]: "dropped below",
  [PriceAlertCondition.CROSSING]: "crossed",
};

/**
 * Real-time price alert evaluation engine.
 *
 * Hydrates active alerts into an in-memory symbol index on startup, subscribes to live
 * market ticks independently of chart UI viewers, atomically triggers matched alerts,
 * and dispatches persistent + WebSocket notifications via `INotificationService`.
 */
export class PriceAlertEvaluatorService implements IPriceAlertEvaluator {
  private readonly activeAlertsBySymbol = new Map<
    string,
    Map<string, PriceAlert>
  >();
  private readonly triggeringAlertIds = new Set<string>();
  private readonly lastPersistedAtBySymbol = new Map<string, number>();

  constructor(
    private readonly _alertRepo: IPriceAlertRepository,
    private readonly _marketStream: IMarketStreamService,
    private readonly _notificationService: INotificationService,
    private readonly _logger: ILogger
  ) {}

  async start(): Promise<void> {
    try {
      const activeAlerts = await this._alertRepo.findAllActive();
      const symbols = new Set<string>();

      for (const alert of activeAlerts) {
        this.indexAlert(alert);
        symbols.add(alert.symbol);
      }

      if (symbols.size > 0) {
        await this._marketStream.subscribe(Array.from(symbols));
      }

      this._logger.info(
        {
          activeAlertCount: activeAlerts.length,
          symbols: Array.from(symbols),
        },
        "Price Alert Evaluator hydrated active alerts from database"
      );
    } catch (error) {
      this._logger.error(
        { error },
        "Failed to hydrate Price Alert Evaluator on startup"
      );
    }

    this._marketStream.onTick((tick) => {
      void this.processTick(tick);
    });

    this._logger.info(
      {},
      "Price Alert Evaluator started and listening to market ticks"
    );
  }

  async registerAlert(alert: PriceAlert): Promise<void> {
    if (!alert.isActive()) {
      this.removeAlert(alert.id, alert.symbol);
      return;
    }

    this.indexAlert(alert);
    try {
      await this._marketStream.subscribe([alert.symbol]);
    } catch (error) {
      this._logger.warn(
        { error, alertId: alert.id, symbol: alert.symbol },
        "Failed to subscribe alert symbol on market stream"
      );
    }
  }

  removeAlert(alertId: string, symbol: string): void {
    const sym = symbol.toUpperCase().trim();
    const bucket = this.activeAlertsBySymbol.get(sym);
    if (!bucket) {
      return;
    }

    bucket.delete(alertId);
    if (bucket.size === 0) {
      this.activeAlertsBySymbol.delete(sym);
      this.lastPersistedAtBySymbol.delete(sym);
    }
  }

  hasActiveAlertsForSymbol(symbol: string): boolean {
    const sym = symbol.toUpperCase().trim();
    const bucket = this.activeAlertsBySymbol.get(sym);
    return Boolean(bucket && bucket.size > 0);
  }

  async processTick(tick: MarketTick): Promise<void> {
    const sym = tick.symbol.toUpperCase().trim();
    const ltp = tick.ltp;

    if (!Number.isFinite(ltp) || ltp <= 0) {
      return;
    }

    const bucket = this.activeAlertsBySymbol.get(sym);
    if (!bucket || bucket.size === 0) {
      return;
    }

    const alertsSnapshot = Array.from(bucket.values());
    let hasRemainingActiveAlerts = false;

    for (const alert of alertsSnapshot) {
      if (!alert.isActive() || this.triggeringAlertIds.has(alert.id)) {
        continue;
      }

      if (!alert.shouldTrigger(ltp)) {
        alert.updateLastObservedPrice(ltp);
        hasRemainingActiveAlerts = true;
        continue;
      }

      this.triggeringAlertIds.add(alert.id);
      this.removeAlert(alert.id, sym);

      try {
        const triggeredAt = new Date();
        const updatedAtomically = await this._alertRepo.markTriggeredIfActive(
          alert.id,
          ltp,
          triggeredAt
        );

        if (updatedAtomically) {
          alert.markTriggered(ltp, triggeredAt);
          await this.dispatchTriggeredNotification(alert, ltp, triggeredAt);
        }
      } catch (error) {
        this._logger.error(
          { error, alertId: alert.id, symbol: sym, ltp },
          "Failed to trigger price alert"
        );
        this.indexAlert(alert);
        hasRemainingActiveAlerts = true;
      } finally {
        this.triggeringAlertIds.delete(alert.id);
      }
    }

    if (hasRemainingActiveAlerts) {
      this.throttledPersistObservedPrice(sym, ltp);
    }
  }

  private indexAlert(alert: PriceAlert): void {
    const sym = alert.symbol.toUpperCase().trim();
    let bucket = this.activeAlertsBySymbol.get(sym);
    if (!bucket) {
      bucket = new Map<string, PriceAlert>();
      this.activeAlertsBySymbol.set(sym, bucket);
    }
    bucket.set(alert.id, alert);
  }

  private throttledPersistObservedPrice(symbol: string, ltp: number): void {
    const now = Date.now();
    const lastPersisted = this.lastPersistedAtBySymbol.get(symbol) ?? 0;
    if (now - lastPersisted < LAST_PRICE_PERSIST_INTERVAL_MS) {
      return;
    }

    this.lastPersistedAtBySymbol.set(symbol, now);
    void this._alertRepo
      .updateLastObservedPriceBySymbol(symbol, ltp)
      .catch((error: unknown) => {
        this._logger.warn(
          { error, symbol, ltp },
          "Failed to persist lastObservedPrice for active alerts"
        );
      });
  }

  private async dispatchTriggeredNotification(
    alert: PriceAlert,
    ltp: number,
    triggeredAt: Date
  ): Promise<void> {
    const conditionText = CONDITION_MESSAGE_LABELS[alert.condition];
    const noteSuffix = alert.note ? ` — ${alert.note}` : "";

    await this._notificationService.notifyUser({
      userId: alert.userId,
      type: NotificationType.PRICE_ALERT_TRIGGERED,
      severity: NotificationSeverity.INFO,
      title: `Price Alert: ${alert.symbol}`,
      message: `${alert.symbol} ${conditionText} ₹${alert.targetPrice.toFixed(2)} (LTP: ₹${ltp.toFixed(2)})${noteSuffix}`,
      metadata: {
        alertId: alert.id,
        symbol: alert.symbol,
        exchange: alert.exchange,
        condition: alert.condition,
        targetPrice: alert.targetPrice,
        triggeredPrice: ltp,
      },
      dedupKey: `price_alert:${alert.id}:${triggeredAt.getTime()}`,
    });
  }
}
