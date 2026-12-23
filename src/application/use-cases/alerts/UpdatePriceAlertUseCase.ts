import {
  MAX_ACTIVE_PRICE_ALERTS_PER_USER,
  PriceAlertStatus,
} from "../../../domain/entities/alerts/PriceAlert";
import { IPriceAlertRepository } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  PriceAlertDTO,
  UpdatePriceAlertRequestDTO,
} from "../../dto/alerts/PriceAlertDTOs";
import { IMarketQuoteReader } from "../../interface/services/IMarketDataService";
import { IPriceAlertEvaluator } from "../../interface/services/IPriceAlertEvaluator";
import { IUpdatePriceAlertUseCase } from "../../interface/use-cases/alerts/IUpdatePriceAlertUseCase";
import { PriceAlertDTOMapper } from "../../mapper/alerts/PriceAlertDTOMapper";

/**
 * Updates an owned price alert, re-arming its baseline and evaluator registration when active.
 */
export class UpdatePriceAlertUseCase implements IUpdatePriceAlertUseCase {
  constructor(
    private readonly _alertRepo: IPriceAlertRepository,
    private readonly _quoteReader: IMarketQuoteReader,
    private readonly _evaluator: IPriceAlertEvaluator
  ) {}

  async execute(
    userId: string,
    alertId: string,
    payload: UpdatePriceAlertRequestDTO
  ): Promise<{ alert: PriceAlertDTO }> {
    const existing = await this._alertRepo.findById(alertId);
    if (!existing || existing.alert.userId !== userId) {
      throw new AppError(ErrorCodes.PRICE_ALERT_NOT_FOUND);
    }

    const alert = existing.alert;
    const isReactivating =
      payload.status === PriceAlertStatus.ACTIVE &&
      alert.status !== PriceAlertStatus.ACTIVE;

    if (isReactivating) {
      const activeCount = await this._alertRepo.countActiveByUser(userId);
      if (activeCount >= MAX_ACTIVE_PRICE_ALERTS_PER_USER) {
        throw new AppError(ErrorCodes.PRICE_ALERT_LIMIT_EXCEEDED);
      }
    }

    const needsBaselineRefresh =
      isReactivating ||
      payload.condition !== undefined ||
      payload.targetPrice !== undefined;

    let currentLtp: number | null = alert.lastObservedPrice;
    if (needsBaselineRefresh) {
      try {
        const quote = await this._quoteReader.getQuote(alert.symbol);
        currentLtp = quote?.ltp ?? null;
      } catch {
        currentLtp = null;
      }
    }

    alert.applyUpdates(payload, currentLtp);

    const updatedView = await this._alertRepo.update(alert);
    if (updatedView.alert.isActive()) {
      await this._evaluator.registerAlert(updatedView.alert);
    } else {
      this._evaluator.removeAlert(updatedView.alert.id, updatedView.alert.symbol);
    }

    return {
      alert: PriceAlertDTOMapper.toDTO(updatedView),
    };
  }
}
