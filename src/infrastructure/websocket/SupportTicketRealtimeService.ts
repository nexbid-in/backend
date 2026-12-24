import {
  ISupportTicketRealtimeService,
  SupportTicketRealtimePayload,
} from "../../application/interface/services/ISupportTicketRealtimeService";
import { NotificationWebSocketGateway } from "./NotificationWebSocketGateway";

const SUPPORT_TICKET_EVENT_TYPE = "SUPPORT_TICKET_UPDATED";

/**
 * WebSocket adapter broadcasting support ticket events over `/ws/notifications`.
 */
export class SupportTicketRealtimeService implements ISupportTicketRealtimeService {
  constructor(private readonly _wsGateway: NotificationWebSocketGateway) {}

  emitToUser(userId: string, payload: SupportTicketRealtimePayload): void {
    this._wsGateway.sendEventToUser(userId, SUPPORT_TICKET_EVENT_TYPE, payload);
  }

  emitToAdmins(payload: SupportTicketRealtimePayload): void {
    this._wsGateway.sendEventToAdmins(SUPPORT_TICKET_EVENT_TYPE, payload);
  }
}
