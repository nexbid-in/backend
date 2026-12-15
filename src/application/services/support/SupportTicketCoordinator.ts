import { SupportTicket, TicketStatus } from "../../../domain/entities/support/SupportTicket";
import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { INotificationService } from "../../interface/services/INotificationService";
import {
  ISupportTicketRealtimeService,
  SupportTicketRealtimePayload,
} from "../../interface/services/ISupportTicketRealtimeService";

/**
 * Shared application helper enforcing ticket reference/attachment validation
 * and dispatching consistent notifications and WebSocket events across ticket workflows.
 */
export class SupportTicketCoordinator {
  private readonly _allowedCloudinaryPrefix: string;

  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _notificationService: INotificationService,
    private readonly _realtimeService: ISupportTicketRealtimeService,
    cloudinaryCloudName: string
  ) {
    this._allowedCloudinaryPrefix = `https://res.cloudinary.com/${cloudinaryCloudName}/`;
  }

  async validateLinkedReferences(
    userId: string,
    relatedOrderId?: string | null,
    relatedPaymentOrderId?: string | null
  ): Promise<void> {
    if (relatedOrderId) {
      const validOrder = await this._ticketRepo.validateOrderOwnership(
        relatedOrderId,
        userId
      );
      if (!validOrder) {
        throw new AppError(ErrorCodes.INVALID_TICKET_REFERENCE_LINK);
      }
    }

    if (relatedPaymentOrderId) {
      const validPayment = await this._ticketRepo.validatePaymentOrderOwnership(
        relatedPaymentOrderId,
        userId
      );
      if (!validPayment) {
        throw new AppError(ErrorCodes.INVALID_TICKET_REFERENCE_LINK);
      }
    }
  }

  validateAttachmentUrls(attachmentUrls?: string[]): string[] {
    if (!attachmentUrls || attachmentUrls.length === 0) {
      return [];
    }

    const cleaned = Array.from(
      new Set(attachmentUrls.map((url) => url.trim()).filter(Boolean))
    );

    for (const url of cleaned) {
      if (
        !url.startsWith(this._allowedCloudinaryPrefix) ||
        !url.includes("/nexbid/tickets/")
      ) {
        throw new AppError(ErrorCodes.INVALID_TICKET_ATTACHMENT_URL);
      }
    }

    return cleaned;
  }

  emitRealtime(
    ticket: SupportTicket,
    event: SupportTicketRealtimePayload["event"],
    options?: { notifyUser?: boolean; notifyAdmins?: boolean; messageId?: string }
  ): void {
    const payload: SupportTicketRealtimePayload = {
      event,
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      status: ticket.status,
      priority: ticket.priority,
      lastMessageBy: ticket.lastMessageBy,
      lastMessageAt: ticket.lastMessageAt.toISOString(),
      ...(options?.messageId ? { messageId: options.messageId } : {}),
    };

    if (options?.notifyUser ?? true) {
      this._realtimeService.emitToUser(ticket.userId, payload);
    }

    if (options?.notifyAdmins ?? true) {
      this._realtimeService.emitToAdmins(payload);
    }
  }

  async notifyUserOnTicketCreated(ticket: SupportTicket): Promise<void> {
    await this._notificationService.notifyUser({
      userId: ticket.userId,
      type: NotificationType.TICKET_CREATED,
      severity: NotificationSeverity.INFO,
      title: `Ticket Submitted: ${ticket.ticketNumber}`,
      message: `Your support ticket "${ticket.subject}" has been received and is in our queue.`,
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
      },
      dedupKey: `ticket_created:${ticket.id}`,
    });
  }

  async notifyUserOnAdminReply(
    ticket: SupportTicket,
    statusChanged: boolean
  ): Promise<void> {
    const title =
      ticket.status === TicketStatus.RESOLVED
        ? `Ticket Resolved: ${ticket.ticketNumber}`
        : `New Support Reply: ${ticket.ticketNumber}`;

    const message = statusChanged
      ? `Support replied to "${ticket.subject}" and updated status to ${this.formatStatusLabel(ticket.status)}.`
      : `Support replied to your ticket "${ticket.subject}".`;

    await this._notificationService.notifyUser({
      userId: ticket.userId,
      type: NotificationType.TICKET_REPLIED,
      severity:
        ticket.status === TicketStatus.RESOLVED
          ? NotificationSeverity.SUCCESS
          : NotificationSeverity.INFO,
      title,
      message,
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
      },
    });
  }

  async notifyUserOnStatusChange(ticket: SupportTicket): Promise<void> {
    const severity =
      ticket.status === TicketStatus.RESOLVED
        ? NotificationSeverity.SUCCESS
        : ticket.status === TicketStatus.WAITING_ON_USER
          ? NotificationSeverity.WARNING
          : NotificationSeverity.INFO;

    await this._notificationService.notifyUser({
      userId: ticket.userId,
      type: NotificationType.TICKET_STATUS_CHANGED,
      severity,
      title: `Ticket Status Updated: ${ticket.ticketNumber}`,
      message: `Your ticket "${ticket.subject}" is now ${this.formatStatusLabel(ticket.status)}.`,
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
      },
    });
  }

  async notifyUserOnAutoClose(
    ticket: SupportTicket,
    inactivityDays: number
  ): Promise<void> {
    await this._notificationService.notifyUser({
      userId: ticket.userId,
      type: NotificationType.TICKET_STATUS_CHANGED,
      severity: NotificationSeverity.INFO,
      title: `Ticket Auto-Closed: ${ticket.ticketNumber}`,
      message: `Your resolved ticket "${ticket.subject}" was automatically closed after ${inactivityDays} days without activity.`,
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        status: ticket.status,
      },
      dedupKey: `ticket_auto_close:${ticket.id}`,
    });
  }

  formatStatusLabel(status: TicketStatus): string {
    return status.replace(/_/g, " ");
  }
}
