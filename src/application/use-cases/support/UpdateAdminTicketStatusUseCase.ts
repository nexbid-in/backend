import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminUpdateTicketStatusRequestDTO,
  SupportTicketSummaryDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IUpdateAdminTicketStatusUseCase } from "../../interface/use-cases/support/IUpdateAdminTicketStatusUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

/**
 * Updates support ticket status and/or priority on behalf of an administrator,
 * recording a system timeline entry and notifying the user on status changes.
 */
export class UpdateAdminTicketStatusUseCase implements IUpdateAdminTicketStatusUseCase {
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _coordinator: SupportTicketCoordinator
  ) {}

  async execute(
    ticketId: string,
    dto: AdminUpdateTicketStatusRequestDTO
  ): Promise<SupportTicketSummaryDTO> {
    const ticket = await this._ticketRepo.findById(ticketId);
    if (!ticket) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    const now = new Date();
    const { previousStatus, statusChanged, priorityChanged } = ticket.updateByAdmin(
      {
        status: dto.status,
        priority: dto.priority,
      },
      now
    );

    if (!statusChanged && !priorityChanged) {
      return SupportTicketDTOMapper.toSummaryDTO(ticket);
    }

    const changeParts: string[] = [];
    if (statusChanged) {
      changeParts.push(
        `status changed from ${this._coordinator.formatStatusLabel(previousStatus)} to ${this._coordinator.formatStatusLabel(ticket.status)}`
      );
    }
    if (priorityChanged) {
      changeParts.push(`priority set to ${ticket.priority}`);
    }

    const systemMessage = TicketMessage.createSystemEvent(
      ticket.id,
      `Ticket ${changeParts.join(" and ")} by support.`,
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

    if (statusChanged) {
      await this._coordinator.notifyUserOnStatusChange(updated);
    }

    return SupportTicketDTOMapper.toSummaryDTO(updated);
  }
}
