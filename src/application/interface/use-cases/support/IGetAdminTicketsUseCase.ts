import {
  AdminTicketQueueItemDTO,
  GetAdminTicketsQueryDTO,
  PaginatedResponseDTO,
} from "../../../dto/support/SupportTicketDTOs";

export interface IGetAdminTicketsUseCase {
  execute(
    query: GetAdminTicketsQueryDTO
  ): Promise<PaginatedResponseDTO<AdminTicketQueueItemDTO>>;
}
