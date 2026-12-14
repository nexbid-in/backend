import { SupportTicketSummaryDTO } from "../../../dto/support/SupportTicketDTOs";

export interface IReopenUserTicketUseCase {
  execute(userId: string, ticketId: string): Promise<SupportTicketSummaryDTO>;
}
