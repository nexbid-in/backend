import {
  AdminDashboardDTO,
  GetAdminDashboardQueryDTO,
} from "../../../dto/admin/AdminDashboardDTOs";

export interface IGetAdminDashboardUseCase {
  execute(query: GetAdminDashboardQueryDTO): Promise<AdminDashboardDTO>;
}
