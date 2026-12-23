import { IPriceAlertRepository } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IPriceAlertEvaluator } from "../../interface/services/IPriceAlertEvaluator";
import { IDeletePriceAlertUseCase } from "../../interface/use-cases/alerts/IDeletePriceAlertUseCase";

/**
 * Deletes an owned price alert and removes it from the real-time evaluator index.
 */
export class DeletePriceAlertUseCase implements IDeletePriceAlertUseCase {
  constructor(
    private readonly _alertRepo: IPriceAlertRepository,
    private readonly _evaluator: IPriceAlertEvaluator
  ) {}

  async execute(
    userId: string,
    alertId: string
  ): Promise<{ deletedId: string }> {
    const deleted = await this._alertRepo.deleteForUser(alertId, userId);
    if (!deleted) {
      throw new AppError(ErrorCodes.PRICE_ALERT_NOT_FOUND);
    }

    this._evaluator.removeAlert(deleted.id, deleted.symbol);

    return { deletedId: deleted.id };
  }
}
