import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { TicketSenderRole } from "./SupportTicket";

export interface TicketMessageProps {
  id?: string;
  ticketId: string;
  senderId?: string | null;
  senderRole: TicketSenderRole;
  body: string;
  attachmentUrls?: string[];
  createdAt?: Date;
}

const MAX_BODY_LENGTH = 4000;
const MAX_ATTACHMENTS = 3;

/**
 * Domain entity representing a single message or system event inside a support ticket thread.
 */
export class TicketMessage {
  private constructor(
    private readonly props: {
      id: string;
      ticketId: string;
      senderId: string | null;
      senderRole: TicketSenderRole;
      body: string;
      attachmentUrls: string[];
      createdAt: Date;
    }
  ) {}

  static create(props: TicketMessageProps): TicketMessage {
    const ticketId = props.ticketId?.trim() ?? "";
    const body = props.body?.trim() ?? "";
    const attachmentUrls = Array.from(
      new Set((props.attachmentUrls ?? []).map((u) => u.trim()).filter(Boolean))
    );

    if (!ticketId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (props.senderRole !== TicketSenderRole.SYSTEM && !props.senderId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (!body || body.length > MAX_BODY_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (attachmentUrls.length > MAX_ATTACHMENTS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    return new TicketMessage({
      id: props.id ?? crypto.randomUUID(),
      ticketId,
      senderId: props.senderId ?? null,
      senderRole: props.senderRole,
      body,
      attachmentUrls,
      createdAt: props.createdAt ?? new Date(),
    });
  }

  static createSystemEvent(
    ticketId: string,
    body: string,
    createdAt: Date = new Date()
  ): TicketMessage {
    return TicketMessage.create({
      ticketId,
      senderId: null,
      senderRole: TicketSenderRole.SYSTEM,
      body,
      attachmentUrls: [],
      createdAt,
    });
  }

  static reconstitute(props: Required<TicketMessageProps>): TicketMessage {
    return new TicketMessage({
      ...props,
      attachmentUrls: [...props.attachmentUrls],
    });
  }

  get id(): string { return this.props.id; }
  get ticketId(): string { return this.props.ticketId; }
  get senderId(): string | null { return this.props.senderId; }
  get senderRole(): TicketSenderRole { return this.props.senderRole; }
  get body(): string { return this.props.body; }
  get attachmentUrls(): string[] { return [...this.props.attachmentUrls]; }
  get createdAt(): Date { return this.props.createdAt; }
}
