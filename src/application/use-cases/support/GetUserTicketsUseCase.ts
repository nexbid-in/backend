import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import {
  GetUserTicketsQueryDTO,
  PaginatedResponseDTO,
  SupportTicketSummaryDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IGetUserTicketsUseCase } from "../../interface/use-cases/support/IGetUserTicketsUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";

/**
 * Retrieves paginated support tickets belonging to the authenticated user.
 */
export class GetUserTicketsUseCase implements IGetUserTicketsUseCase {
  constructor(private readonly _ticketRepo: ISupportTicketRepository) {}

  async execute(
    userId: string,
    query: GetUserTicketsQueryDTO
  ): Promise<PaginatedResponseDTO<SupportTicketSummaryDTO>> {
    const result = await this._ticketRepo.findUserTickets({
      userId,
      page: query.page,
      limit: query.limit,
      status: query.status,
      category: query.category,
      search: query.search,
    });

    return {
      tickets: result.items.map((ticket) =>
        SupportTicketDTOMapper.toSummaryDTO(ticket)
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
