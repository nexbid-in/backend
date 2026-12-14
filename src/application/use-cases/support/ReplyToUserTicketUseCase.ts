import { TicketSenderRole } from "../../../domain/entities/support/SupportTicket";
import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  ReplyTicketRequestDTO,
  TicketMessageResponseDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IReplyToUserTicketUseCase } from "../../interface/use-cases/support/IReplyToUserTicketUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

/**
 * Appends a user reply to an open ticket and notifies the admin queue in real time.
 */
export class ReplyToUserTicketUseCase implements IReplyToUserTicketUseCase {
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _coordinator: SupportTicketCoordinator
  ) {}

  async execute(
    userId: string,
    ticketId: string,
    dto: ReplyTicketRequestDTO
  ): Promise<TicketMessageResponseDTO> {
    const ticket = await this._ticketRepo.findById(ticketId);
    if (!ticket || ticket.userId !== userId) {
      throw new AppError(ErrorCodes.TICKET_NOT_FOUND);
    }

    const attachmentUrls = this._coordinator.validateAttachmentUrls(dto.attachmentUrls);
    const now = new Date();
    const { previousStatus, statusChanged } = ticket.applyUserReply(now);

    const message = TicketMessage.create({
      ticketId: ticket.id,
      senderId: userId,
      senderRole: TicketSenderRole.USER,
      body: dto.body,
      attachmentUrls,
      createdAt: now,
    });

    const systemMessage = statusChanged
      ? TicketMessage.createSystemEvent(
          ticket.id,
          `Status changed from ${this._coordinator.formatStatusLabel(previousStatus)} to ${this._coordinator.formatStatusLabel(ticket.status)} after user reply.`,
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

    return SupportTicketDTOMapper.toMessageDTO(savedMessage);
  }
}
