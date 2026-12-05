import { Request, Response, NextFunction } from "express";
import { IGetAdminDashboardUseCase } from "../../../../application/interface/use-cases/admin/IGetAdminDashboardUseCase";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import { getAdminDashboardSchema } from "../../validators/AdminDashboardValidator";

/**
 * HTTP controller serving the Admin Executive Control Center overview.
 */
export class AdminDashboardController {
  constructor(
    private readonly _getDashboardUseCase: IGetAdminDashboardUseCase
  ) {}

  async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedQuery = getAdminDashboardSchema.parse(req.query);
      const result = await this._getDashboardUseCase.execute(validatedQuery);
      return ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ADMIN_DASHBOARD_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
