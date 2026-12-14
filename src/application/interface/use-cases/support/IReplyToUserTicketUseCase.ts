import {
  ReplyTicketRequestDTO,
  TicketMessageResponseDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface IReplyToUserTicketUseCase {
  execute(
    userId: string,
    ticketId: string,
    dto: ReplyTicketRequestDTO
  ): Promise<TicketMessageResponseDTO>;
}
