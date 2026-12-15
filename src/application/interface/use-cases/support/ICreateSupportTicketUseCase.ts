import {
  CreateSupportTicketRequestDTO,
  SupportTicketSummaryDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface ICreateSupportTicketUseCase {
  execute(
    userId: string,
    dto: CreateSupportTicketRequestDTO
  ): Promise<SupportTicketSummaryDTO>;
}
