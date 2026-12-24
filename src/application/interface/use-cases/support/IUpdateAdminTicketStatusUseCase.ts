import {
  AdminUpdateTicketStatusRequestDTO,
  SupportTicketSummaryDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface IUpdateAdminTicketStatusUseCase {
  execute(
    ticketId: string,
    dto: AdminUpdateTicketStatusRequestDTO
  ): Promise<SupportTicketSummaryDTO>;
}
