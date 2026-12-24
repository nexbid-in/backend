import { AdminTicketDetailResponseDTO } from "../../../dto/support/SupportTicketDTOs";

export interface IGetAdminTicketDetailUseCase {
  execute(ticketId: string): Promise<AdminTicketDetailResponseDTO>;
}
