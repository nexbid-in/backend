import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { UserTicketDetailResponseDTO } from "../../dto/support/SupportTicketDTOs";
import { IGetUserTicketDetailUseCase } from "../../interface/use-cases/support/IGetUserTicketDetailUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";

/**
 * Retrieves a user's support ticket thread and linked order/payment context, enforcing ownership.
 */
export class GetUserTicketDetailUseCase implements IGetUserTicketDetailUseCase {
  constructor(private readonly _ticketRepo: ISupportTicketRepository) {}

  async execute(
    userId: string,
    ticketId: string
  ): Promise<UserTicketDetailResponseDTO> {
    const detail = await this._ticketRepo.findDetailById(ticketId);
    if (!detail || detail.ticket.userId !== userId) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    return SupportTicketDTOMapper.toUserDetailDTO(detail);
  }
}
