import { SupportTicket } from "../../../domain/entities/support/SupportTicket";
import {
  AdminTicketQueueItem,
  TicketDetailView,
  TicketMessageView,
} from "../../../domain/repositories/support/ISupportTicketRepository";
import {
  AdminTicketDetailResponseDTO,
  AdminTicketQueueItemDTO,
  SupportTicketSummaryDTO,
  TicketMessageResponseDTO,
  UserTicketDetailResponseDTO,
} from "../../dto/support/SupportTicketDTOs";

/**
 * Pure DTO mapper transforming support ticket domain entities and read views into API responses.
 */
export class SupportTicketDTOMapper {
  static toSummaryDTO(ticket: SupportTicket): SupportTicketSummaryDTO {
    return {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      subject: ticket.subject,
      relatedOrderId: ticket.relatedOrderId,
      relatedPaymentOrderId: ticket.relatedPaymentOrderId,
      lastMessageAt: ticket.lastMessageAt.toISOString(),
      lastMessageBy: ticket.lastMessageBy,
      reopenCount: ticket.reopenCount,
      resolvedAt: ticket.resolvedAt ? ticket.resolvedAt.toISOString() : null,
      closedAt: ticket.closedAt ? ticket.closedAt.toISOString() : null,
      createdAt: ticket.createdAt.toISOString(),
      updatedAt: ticket.updatedAt.toISOString(),
    };
  }

  static toMessageDTO(view: TicketMessageView): TicketMessageResponseDTO {
    return {
      id: view.message.id,
      ticketId: view.message.ticketId,
      senderId: view.message.senderId,
      senderName: view.senderName,
      senderRole: view.message.senderRole,
      body: view.message.body,
      attachmentUrls: view.message.attachmentUrls,
      createdAt: view.message.createdAt.toISOString(),
    };
  }

  static toUserDetailDTO(detail: TicketDetailView): UserTicketDetailResponseDTO {
    return {
      ...this.toSummaryDTO(detail.ticket),
      messages: detail.messages.map((msg) => this.toMessageDTO(msg)),
      relatedOrder: detail.relatedOrder
        ? {
            ...detail.relatedOrder,
            createdAt: detail.relatedOrder.createdAt.toISOString(),
          }
        : null,
      relatedPaymentOrder: detail.relatedPaymentOrder
        ? {
            ...detail.relatedPaymentOrder,
            createdAt: detail.relatedPaymentOrder.createdAt.toISOString(),
          }
        : null,
    };
  }

  static toAdminQueueItemDTO(item: AdminTicketQueueItem): AdminTicketQueueItemDTO {
    return {
      ...this.toSummaryDTO(item.ticket),
      user: { ...item.user },
    };
  }

  static toAdminDetailDTO(detail: TicketDetailView): AdminTicketDetailResponseDTO {
    return {
      ...this.toUserDetailDTO(detail),
      user: { ...detail.user },
    };
  }
}
