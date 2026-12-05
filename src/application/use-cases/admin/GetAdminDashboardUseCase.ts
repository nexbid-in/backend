import { IAdminDashboardQueryRepository } from "../../../domain/repositories/admin/IAdminDashboardQueryRepository";
import {
  AdminDashboardDTO,
  GetAdminDashboardQueryDTO,
} from "../../dto/admin/AdminDashboardDTOs";
import { IGetAdminDashboardUseCase } from "../../interface/use-cases/admin/IGetAdminDashboardUseCase";

/**
 * Retrieves aggregated platform metrics, time-series trends, operational alerts,
 * top concentrated symbols, and live recent activity for the Admin Executive Control Center.
 */
export class GetAdminDashboardUseCase implements IGetAdminDashboardUseCase {
  constructor(
    private readonly _dashboardQueryRepo: IAdminDashboardQueryRepository
  ) {}

  async execute(query: GetAdminDashboardQueryDTO): Promise<AdminDashboardDTO> {
    return await this._dashboardQueryRepo.getDashboardSummary(query.range);
  }
}
