import { Request, Response, NextFunction } from "express";
import { IGetAdminCurrencyRateUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminCurrencyRateUseCase";
import { IGetAdminFundsMetricsUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminFundsMetricsUseCase";
import { IGetAdminPaymentOrdersUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminPaymentOrdersUseCase";
import { IGetAdminWalletsUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminWalletsUseCase";
import { IReconcileAdminPaymentOrderUseCase } from "../../../../application/interface/use-cases/admin/IReconcileAdminPaymentOrderUseCase";
import { IUpdateAdminCurrencyRateUseCase } from "../../../../application/interface/use-cases/admin/IUpdateAdminCurrencyRateUseCase";
import { IUpdateAdminWalletStatusUseCase } from "../../../../application/interface/use-cases/admin/IUpdateAdminWalletStatusUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  getAdminCurrencyRateQuerySchema,
  getAdminPaymentsSchema,
  getAdminWalletsSchema,
  reconcilePaymentParamsSchema,
  updateAdminCurrencyRateBodySchema,
  updateWalletStatusBodySchema,
  updateWalletStatusParamsSchema,
} from "../../validators/AdminFundsValidator";

/**
 * HTTP controller handling administrative platform revenue metrics, top-up payment ledger,
 * manual Razorpay reconciliation, and wallet freeze/unfreeze controls.
 */
export class AdminFundsController {
  constructor(
    private readonly _getMetricsUseCase: IGetAdminFundsMetricsUseCase,
    private readonly _getPaymentsUseCase: IGetAdminPaymentOrdersUseCase,
    private readonly _reconcilePaymentUseCase: IReconcileAdminPaymentOrderUseCase,
    private readonly _getWalletsUseCase: IGetAdminWalletsUseCase,
    private readonly _updateWalletStatusUseCase: IUpdateAdminWalletStatusUseCase,
    private readonly _getCurrencyRateUseCase: IGetAdminCurrencyRateUseCase,
    private readonly _updateCurrencyRateUseCase: IUpdateAdminCurrencyRateUseCase
  ) {}

  async getMetrics(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await this._getMetricsUseCase.execute();
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_FUNDS_METRICS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getPaymentOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedQuery = getAdminPaymentsSchema.parse(req.query);
      const result = await this._getPaymentsUseCase.execute(validatedQuery);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_PAYMENTS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async reconcilePaymentOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { paymentOrderId } = reconcilePaymentParamsSchema.parse(req.params);
      const result = await this._reconcilePaymentUseCase.execute({
        paymentOrderId,
      });
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_PAYMENT_RECONCILED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getWallets(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedQuery = getAdminWalletsSchema.parse(req.query);
      const result = await this._getWalletsUseCase.execute(validatedQuery);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_WALLETS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateWalletStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = updateWalletStatusParamsSchema.parse(req.params);
      const { status } = updateWalletStatusBodySchema.parse(req.body);
      const result = await this._updateWalletStatusUseCase.execute({
        userId,
        status,
      });
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_WALLET_STATUS_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getCurrencyRate(req: Request, res: Response, next: NextFunction) {
    try {
      const query = getAdminCurrencyRateQuerySchema.parse(req.query);
      const result = await this._getCurrencyRateUseCase.execute(query);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_CURRENCY_RATE_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateCurrencyRate(req: Request, res: Response, next: NextFunction) {
    try {
      const adminId = req.user?.userId;
      if (!adminId) {
        throw new AppError(ErrorCodes.UNAUTHORIZED);
      }
      const payload = updateAdminCurrencyRateBodySchema.parse(req.body);
      const result = await this._updateCurrencyRateUseCase.execute(
        adminId,
        payload
      );
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_CURRENCY_RATE_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
