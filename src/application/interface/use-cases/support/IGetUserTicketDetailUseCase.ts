import { UserTicketDetailResponseDTO } from "../../../dto/support/SupportTicketDTOs";

export interface IGetUserTicketDetailUseCase {
  execute(userId: string, ticketId: string): Promise<UserTicketDetailResponseDTO>;
}
