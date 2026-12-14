import {
  GetUserTicketsQueryDTO,
  PaginatedResponseDTO,
  SupportTicketSummaryDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface IGetUserTicketsUseCase {
  execute(
    userId: string,
    query: GetUserTicketsQueryDTO
  ): Promise<PaginatedResponseDTO<SupportTicketSummaryDTO>>;
}
