import { AdminFundsMetricsDTO } from "../../../dto/admin/AdminFundsDTOs";

export interface IGetAdminFundsMetricsUseCase {
  execute(): Promise<AdminFundsMetricsDTO>;
}
