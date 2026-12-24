import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { AdminTicketDetailResponseDTO } from "../../dto/support/SupportTicketDTOs";
import { IGetAdminTicketDetailUseCase } from "../../interface/use-cases/support/IGetAdminTicketDetailUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";

/**
 * Retrieves full ticket details, thread history, user snapshot, and linked context for admins.
 */
export class GetAdminTicketDetailUseCase implements IGetAdminTicketDetailUseCase {
  constructor(private readonly _ticketRepo: ISupportTicketRepository) {}

  async execute(ticketId: string): Promise<AdminTicketDetailResponseDTO> {
    const detail = await this._ticketRepo.findDetailById(ticketId);
    if (!detail) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    return SupportTicketDTOMapper.toAdminDetailDTO(detail);
  }
}
