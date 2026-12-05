import { Request, Response, NextFunction } from "express";
import { IGetAdminStocksUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminStocksUseCase";
import { ICreateStockUseCase } from "../../../../application/interface/use-cases/admin/ICreateStockUseCase";
import { IUpdateStockStatusUseCase } from "../../../../application/interface/use-cases/admin/IUpdateStockStatusUseCase";
import { IUpdateStockUseCase } from "../../../../application/interface/use-cases/admin/IUpdateStockUseCase";
import { IDeleteStockUseCase } from "../../../../application/interface/use-cases/admin/IDeleteStockUseCase";
import { IVerifyStockSymbolUseCase } from "../../../../application/interface/use-cases/admin/IVerifyStockSymbolUseCase";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  getAdminStocksSchema,
  createStockSchema,
  updateStockStatusSchema,
  updateStockSchema,
  stockIdParamSchema,
  verifyStockSchema,
} from "../../validators/AdminStockValidator";

/**
 * HTTP controller handling administrative stock catalog maintenance, status toggles, and live symbol verification.
 */
export class AdminStockController {
  constructor(
    private readonly _getAdminStocksUseCase: IGetAdminStocksUseCase,
    private readonly _createStockUseCase: ICreateStockUseCase,
    private readonly _updateStockStatusUseCase: IUpdateStockStatusUseCase,
    private readonly _updateStockUseCase: IUpdateStockUseCase,
    private readonly _deleteStockUseCase: IDeleteStockUseCase,
    private readonly _verifyStockSymbolUseCase: IVerifyStockSymbolUseCase
  ) {}

  async getStocks(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedQuery = getAdminStocksSchema.parse(req.query);
      const result = await this._getAdminStocksUseCase.execute(validatedQuery);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_STOCKS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async verifyStock(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedBody = verifyStockSchema.parse(req.body);
      const result = await this._verifyStockSymbolUseCase.execute(validatedBody);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_STOCK_VERIFIED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async createStock(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedBody = createStockSchema.parse(req.body);
      const result = await this._createStockUseCase.execute(validatedBody);
      return ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.ADMIN_STOCK_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateStockStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { stockId } = stockIdParamSchema.parse(req.params);
      const validatedBody = updateStockStatusSchema.parse(req.body);
      const result = await this._updateStockStatusUseCase.execute({
        stockId,
        ...validatedBody,
      });
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_STOCK_STATUS_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateStock(req: Request, res: Response, next: NextFunction) {
    try {
      const { stockId } = stockIdParamSchema.parse(req.params);
      const validatedBody = updateStockSchema.parse(req.body);
      const result = await this._updateStockUseCase.execute({
        stockId,
        ...validatedBody,
      });
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_STOCK_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteStock(req: Request, res: Response, next: NextFunction) {
    try {
      const { stockId } = stockIdParamSchema.parse(req.params);
      await this._deleteStockUseCase.execute({ stockId });
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_STOCK_DELETED,
        null
      );
    } catch (error) {
      next(error);
    }
  }
}
