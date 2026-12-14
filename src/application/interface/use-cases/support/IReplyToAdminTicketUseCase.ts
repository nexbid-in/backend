import {
  AdminReplyTicketRequestDTO,
  TicketMessageResponseDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface IReplyToAdminTicketUseCase {
  execute(
    adminId: string,
    ticketId: string,
    dto: AdminReplyTicketRequestDTO
  ): Promise<TicketMessageResponseDTO>;
}
