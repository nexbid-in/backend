import { PriceAlert } from "../../entities/alerts/PriceAlert";

export interface PriceAlertView {
  alert: PriceAlert;
  stockName: string | null;
}

/**
 * Persistence contract for user-configured price alerts and evaluator lifecycle updates.
 */
export interface IPriceAlertRepository {
  create(alert: PriceAlert): Promise<PriceAlertView>;

  findById(id: string): Promise<PriceAlertView | null>;

  findByUser(userId: string, symbol?: string): Promise<PriceAlertView[]>;

  countActiveByUser(userId: string): Promise<number>;

  findAllActive(): Promise<PriceAlert[]>;

  update(alert: PriceAlert): Promise<PriceAlertView>;

  markTriggeredIfActive(
    id: string,
    triggeredPrice: number,
    triggeredAt: Date
  ): Promise<boolean>;

  updateLastObservedPriceBySymbol(
    symbol: string,
    lastObservedPrice: number
  ): Promise<void>;

  deleteForUser(id: string, userId: string): Promise<PriceAlert | null>;
}
