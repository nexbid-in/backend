import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import {
  AdminTicketQueueItemDTO,
  GetAdminTicketsQueryDTO,
  PaginatedResponseDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IGetAdminTicketsUseCase } from "../../interface/use-cases/support/IGetAdminTicketsUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";

/**
 * Retrieves the filterable administrative support ticket queue.
 */
export class GetAdminTicketsUseCase implements IGetAdminTicketsUseCase {
  constructor(private readonly _ticketRepo: ISupportTicketRepository) {}

  async execute(
    query: GetAdminTicketsQueryDTO
  ): Promise<PaginatedResponseDTO<AdminTicketQueueItemDTO>> {
    const result = await this._ticketRepo.findAdminTickets({
      page: query.page,
      limit: query.limit,
      status: query.status,
      category: query.category,
      priority: query.priority,
      awaitingAdminReply: query.awaitingAdminReply,
      search: query.search,
    });

    return {
      tickets: result.items.map((item) =>
        SupportTicketDTOMapper.toAdminQueueItemDTO(item)
      ),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }
}
