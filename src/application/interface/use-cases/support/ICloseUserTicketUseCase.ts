import { SupportTicketSummaryDTO } from "../../../dto/support/SupportTicketDTOs";

export interface ICloseUserTicketUseCase {
  execute(userId: string, ticketId: string): Promise<SupportTicketSummaryDTO>;
}
