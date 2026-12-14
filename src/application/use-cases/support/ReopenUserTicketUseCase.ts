import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { SupportTicketSummaryDTO } from "../../dto/support/SupportTicketDTOs";
import { IReopenUserTicketUseCase } from "../../interface/use-cases/support/IReopenUserTicketUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

/**
 * Reopens a resolved support ticket when the user indicates the issue still persists.
 */
export class ReopenUserTicketUseCase implements IReopenUserTicketUseCase {
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _coordinator: SupportTicketCoordinator
  ) {}

  async execute(userId: string, ticketId: string): Promise<SupportTicketSummaryDTO> {
    const ticket = await this._ticketRepo.findById(ticketId);
    if (!ticket || ticket.userId !== userId) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    const now = new Date();
    ticket.reopenByUser(now);

    const systemMessage = TicketMessage.createSystemEvent(
      ticket.id,
      "Ticket reopened by user and moved to IN PROGRESS.",
      now
    );

    const updated = await this._ticketRepo.updateTicketWithSystemMessage(
      ticket,
      systemMessage
    );

    this._coordinator.emitRealtime(updated, "STATUS_UPDATED", {
      notifyUser: true,
      notifyAdmins: true,
    });

    return SupportTicketDTOMapper.toSummaryDTO(updated);
  }
}
