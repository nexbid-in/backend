import {
  AdminDashboardDTO,
  AdminDashboardRange,
} from "../../../application/dto/admin/AdminDashboardDTOs";

/**
 * Read-only query repository for aggregated Administrative Executive Control Center metrics.
 */
export interface IAdminDashboardQueryRepository {
  getDashboardSummary(range: AdminDashboardRange): Promise<AdminDashboardDTO>;
}
