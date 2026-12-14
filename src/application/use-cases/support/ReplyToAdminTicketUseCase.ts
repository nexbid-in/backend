import { TicketSenderRole } from "../../../domain/entities/support/SupportTicket";
import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminReplyTicketRequestDTO,
  TicketMessageResponseDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IReplyToAdminTicketUseCase } from "../../interface/use-cases/support/IReplyToAdminTicketUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

/**
 * Posts an administrative reply on a support ticket, optionally updating its status
 * and notifying the ticket owner via in-app notification and WebSocket.
 */
export class ReplyToAdminTicketUseCase implements IReplyToAdminTicketUseCase {
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _coordinator: SupportTicketCoordinator
  ) {}

  async execute(
    adminId: string,
    ticketId: string,
    dto: AdminReplyTicketRequestDTO
  ): Promise<TicketMessageResponseDTO> {
    const ticket = await this._ticketRepo.findById(ticketId);
    if (!ticket) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    const attachmentUrls = this._coordinator.validateAttachmentUrls(dto.attachmentUrls);
    const now = new Date();
    const { previousStatus, statusChanged } = ticket.applyAdminReply(
      dto.nextStatus,
      now
    );

    const message = TicketMessage.create({
      ticketId: ticket.id,
      senderId: adminId,
      senderRole: TicketSenderRole.ADMIN,
      body: dto.body,
      attachmentUrls,
      createdAt: now,
    });

    const systemMessage = statusChanged
      ? TicketMessage.createSystemEvent(
          ticket.id,
          `Status changed from ${this._coordinator.formatStatusLabel(previousStatus)} to ${this._coordinator.formatStatusLabel(ticket.status)} by support.`,
          new Date(now.getTime() + 1)
        )
      : undefined;

    const savedMessage = await this._ticketRepo.addMessageAndUpdateTicket(
      ticket,
      message,
      systemMessage
    );

    this._coordinator.emitRealtime(ticket, "REPLIED", {
      notifyUser: true,
      notifyAdmins: true,
      messageId: savedMessage.message.id,
    });

    await this._coordinator.notifyUserOnAdminReply(ticket, statusChanged);

    return SupportTicketDTOMapper.toMessageDTO(savedMessage);
  }
}
