import {
  SupportTicket,
  TicketPriority,
  TicketSenderRole,
} from "../../../domain/entities/support/SupportTicket";
import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CreateSupportTicketRequestDTO,
  SupportTicketSummaryDTO,
} from "../../dto/support/SupportTicketDTOs";
import { IIdGenerator } from "../../interface/services/IIdGenerator";
import { IRateLimiter } from "../../interface/services/IRateLimiter";
import { ICreateSupportTicketUseCase } from "../../interface/use-cases/support/ICreateSupportTicketUseCase";
import { SupportTicketDTOMapper } from "../../mapper/support/SupportTicketDTOMapper";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

const CREATE_TICKET_LIMIT = 5;
const CREATE_TICKET_WINDOW_SECONDS = 3600;

/**
 * Creates a new user support ticket with its initial conversation message,
 * enforcing rate limits, linked order/payment ownership, and Cloudinary attachment checks.
 */
export class CreateSupportTicketUseCase implements ICreateSupportTicketUseCase {
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _idGenerator: IIdGenerator,
    private readonly _rateLimiter: IRateLimiter,
    private readonly _coordinator: SupportTicketCoordinator
  ) {}

  async execute(
    userId: string,
    dto: CreateSupportTicketRequestDTO
  ): Promise<SupportTicketSummaryDTO> {
    const allowed = await this._rateLimiter.incrementAndCheck(
      `support_ticket_create:${userId}`,
      CREATE_TICKET_LIMIT,
      CREATE_TICKET_WINDOW_SECONDS
    );
    if (!allowed) {
      throw new AppError(ErrorCodes.TICKET_RATE_LIMIT_EXCEEDED);
    }

    await this._coordinator.validateLinkedReferences(
      userId,
      dto.relatedOrderId,
      dto.relatedPaymentOrderId
    );

    const attachmentUrls = this._coordinator.validateAttachmentUrls(dto.attachmentUrls);
    const ticketNumber = this._idGenerator.generate("TKT");

    const ticket = SupportTicket.create({
      ticketNumber,
      userId,
      category: dto.category,
      priority: dto.priority ?? TicketPriority.MEDIUM,
      subject: dto.subject,
      relatedOrderId: dto.relatedOrderId ?? null,
      relatedPaymentOrderId: dto.relatedPaymentOrderId ?? null,
    });

    const initialMessage = TicketMessage.create({
      ticketId: ticket.id,
      senderId: userId,
      senderRole: TicketSenderRole.USER,
      body: dto.description,
      attachmentUrls,
      createdAt: ticket.createdAt,
    });

    const savedTicket = await this._ticketRepo.createWithInitialMessage(
      ticket,
      initialMessage
    );

    this._coordinator.emitRealtime(savedTicket, "CREATED", {
      notifyUser: false,
      notifyAdmins: true,
      messageId: initialMessage.id,
    });

    return SupportTicketDTOMapper.toSummaryDTO(savedTicket);
  }
}
