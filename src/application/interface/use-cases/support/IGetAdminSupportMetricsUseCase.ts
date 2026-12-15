import { AdminSupportMetricsResponseDTO } from "../../../dto/support/SupportTicketDTOs";

export interface IGetAdminSupportMetricsUseCase {
  execute(): Promise<AdminSupportMetricsResponseDTO>;
}
