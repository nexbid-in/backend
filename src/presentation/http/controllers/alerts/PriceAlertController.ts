import { Request, Response, NextFunction } from "express";
import { ICreatePriceAlertUseCase } from "../../../../application/interface/use-cases/alerts/ICreatePriceAlertUseCase";
import { IDeletePriceAlertUseCase } from "../../../../application/interface/use-cases/alerts/IDeletePriceAlertUseCase";
import { IGetPriceAlertsUseCase } from "../../../../application/interface/use-cases/alerts/IGetPriceAlertsUseCase";
import { IUpdatePriceAlertUseCase } from "../../../../application/interface/use-cases/alerts/IUpdatePriceAlertUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  alertParamsSchema,
  createPriceAlertSchema,
  getAlertsQuerySchema,
  updatePriceAlertSchema,
} from "../../validators/PriceAlertValidator";

/**
 * HTTP controller handling user price alert CRUD endpoints under `/api/alerts`.
 */
export class PriceAlertController {
  constructor(
    private readonly _getAlertsUseCase: IGetPriceAlertsUseCase,
    private readonly _createAlertUseCase: ICreatePriceAlertUseCase,
    private readonly _updateAlertUseCase: IUpdatePriceAlertUseCase,
    private readonly _deleteAlertUseCase: IDeletePriceAlertUseCase
  ) {}

  private requireUserId(req: Request): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return userId;
  }

  async getAlerts(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const query = getAlertsQuerySchema.parse(req.query);
      const result = await this._getAlertsUseCase.execute(userId, query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.PRICE_ALERTS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async createAlert(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const payload = createPriceAlertSchema.parse(req.body);
      const result = await this._createAlertUseCase.execute(userId, payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.PRICE_ALERT_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateAlert(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { alertId } = alertParamsSchema.parse(req.params);
      const payload = updatePriceAlertSchema.parse(req.body);
      const result = await this._updateAlertUseCase.execute(
        userId,
        alertId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.PRICE_ALERT_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteAlert(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { alertId } = alertParamsSchema.parse(req.params);
      const result = await this._deleteAlertUseCase.execute(userId, alertId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.PRICE_ALERT_DELETED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
