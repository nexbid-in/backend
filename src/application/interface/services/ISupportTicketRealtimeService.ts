import {
  TicketPriority,
  TicketSenderRole,
  TicketStatus,
} from "../../../domain/entities/support/SupportTicket";

export interface SupportTicketRealtimePayload {
  event: "CREATED" | "REPLIED" | "STATUS_UPDATED";
  ticketId: string;
  ticketNumber: string;
  status: TicketStatus;
  priority: TicketPriority;
  lastMessageBy: TicketSenderRole;
  lastMessageAt: string;
  messageId?: string;
}

/**
 * Port for pushing real-time support ticket thread and queue updates to active WebSocket clients.
 */
export interface ISupportTicketRealtimeService {
  emitToUser(userId: string, payload: SupportTicketRealtimePayload): void;
  emitToAdmins(payload: SupportTicketRealtimePayload): void;
}
