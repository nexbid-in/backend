import { PriceAlert } from "../../../domain/entities/alerts/PriceAlert";

/**
 * Port for the real-time in-memory price alert evaluation engine.
 */
export interface IPriceAlertEvaluator {
  start(): Promise<void>;

  registerAlert(alert: PriceAlert): Promise<void>;

  removeAlert(alertId: string, symbol: string): void;

  hasActiveAlertsForSymbol(symbol: string): boolean;
}
