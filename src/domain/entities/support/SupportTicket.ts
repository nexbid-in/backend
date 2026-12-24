import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const TicketCategory = {
  PAYMENTS_AND_WALLET: "PAYMENTS_AND_WALLET",
  ORDERS_AND_TRADING: "ORDERS_AND_TRADING",
  PORTFOLIO_AND_CHARGES: "PORTFOLIO_AND_CHARGES",
  ACCOUNT_AND_SECURITY: "ACCOUNT_AND_SECURITY",
  BUG_OR_GENERAL: "BUG_OR_GENERAL",
} as const;

export type TicketCategory = (typeof TicketCategory)[keyof typeof TicketCategory];

export const TicketPriority = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
} as const;

export type TicketPriority = (typeof TicketPriority)[keyof typeof TicketPriority];

export const TicketStatus = {
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  WAITING_ON_USER: "WAITING_ON_USER",
  RESOLVED: "RESOLVED",
  CLOSED: "CLOSED",
} as const;

export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export const TicketSenderRole = {
  USER: "USER",
  ADMIN: "ADMIN",
  SYSTEM: "SYSTEM",
} as const;

export type TicketSenderRole = (typeof TicketSenderRole)[keyof typeof TicketSenderRole];

export interface SupportTicketProps {
  id?: string;
  ticketNumber: string;
  userId: string;
  category: TicketCategory;
  status?: TicketStatus;
  subject: string;
  relatedOrderId?: string | null;
  relatedPaymentOrderId?: string | null;
  lastMessageAt?: Date;
  lastMessageBy?: TicketSenderRole;
  reopenCount?: number;
  resolvedAt?: Date | null;
  closedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ReconstituteSupportTicketProps extends Required<SupportTicketProps> {
  priority: TicketPriority;
}

export const MAX_TICKET_REOPEN_COUNT = 3;

const CATEGORY_PRIORITY_MAP: Record<TicketCategory, TicketPriority> = {
  [TicketCategory.PAYMENTS_AND_WALLET]: TicketPriority.HIGH,
  [TicketCategory.ACCOUNT_AND_SECURITY]: TicketPriority.HIGH,
  [TicketCategory.ORDERS_AND_TRADING]: TicketPriority.MEDIUM,
  [TicketCategory.PORTFOLIO_AND_CHARGES]: TicketPriority.MEDIUM,
  [TicketCategory.BUG_OR_GENERAL]: TicketPriority.LOW,
};

const MAX_SUBJECT_LENGTH = 150;
const MIN_SUBJECT_LENGTH = 3;

/**
 * Domain aggregate root representing a user support ticket and its lifecycle state machine.
 */
export class SupportTicket {
  private constructor(
    private readonly props: {
      id: string;
      ticketNumber: string;
      userId: string;
      category: TicketCategory;
      priority: TicketPriority;
      status: TicketStatus;
      subject: string;
      relatedOrderId: string | null;
      relatedPaymentOrderId: string | null;
      lastMessageAt: Date;
      lastMessageBy: TicketSenderRole;
      reopenCount: number;
      resolvedAt: Date | null;
      closedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: SupportTicketProps): SupportTicket {
    const ticketNumber = props.ticketNumber?.trim() ?? "";
    const userId = props.userId?.trim() ?? "";
    const subject = props.subject?.trim() ?? "";

    if (!ticketNumber || !userId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (subject.length < MIN_SUBJECT_LENGTH || subject.length > MAX_SUBJECT_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const now = props.createdAt ?? new Date();

    return new SupportTicket({
      id: props.id ?? crypto.randomUUID(),
      ticketNumber,
      userId,
      category: props.category,
      priority: CATEGORY_PRIORITY_MAP[props.category],
      status: props.status ?? TicketStatus.OPEN,
      subject,
      relatedOrderId: props.relatedOrderId ?? null,
      relatedPaymentOrderId: props.relatedPaymentOrderId ?? null,
      lastMessageAt: props.lastMessageAt ?? now,
      lastMessageBy: props.lastMessageBy ?? TicketSenderRole.USER,
      reopenCount: props.reopenCount ?? 0,
      resolvedAt: props.resolvedAt ?? null,
      closedAt: props.closedAt ?? null,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
    });
  }

  static reconstitute(props: ReconstituteSupportTicketProps): SupportTicket {
    return new SupportTicket({ ...props });
  }

  /**
   * Records a user reply and automatically returns waiting/resolved tickets to active triage.
   */
  public applyUserReply(now: Date = new Date()): { previousStatus: TicketStatus; statusChanged: boolean } {
    if (this.props.status === TicketStatus.CLOSED) {
      throw new AppError(ErrorCodes.TICKET_ALREADY_CLOSED);
    }

    const previousStatus = this.props.status;
    let statusChanged = false;

    if (this.props.status === TicketStatus.WAITING_ON_USER) {
      this.props.status = TicketStatus.IN_PROGRESS;
      this.props.resolvedAt = null;
      statusChanged = true;
    } else if (this.props.status === TicketStatus.RESOLVED) {
      if (this.props.reopenCount >= MAX_TICKET_REOPEN_COUNT) {
        throw new AppError(ErrorCodes.TICKET_REOPEN_LIMIT_REACHED);
      }
      this.props.reopenCount += 1;
      this.props.status = TicketStatus.IN_PROGRESS;
      this.props.resolvedAt = null;
      statusChanged = true;
    }

    this.props.lastMessageAt = now;
    this.props.lastMessageBy = TicketSenderRole.USER;
    this.props.updatedAt = now;

    return { previousStatus, statusChanged };
  }

  /**
   * Records an administrative reply and optionally advances the ticket status.
   */
  public applyAdminReply(
    nextStatus?: TicketStatus,
    now: Date = new Date()
  ): { previousStatus: TicketStatus; statusChanged: boolean } {
    if (this.props.status === TicketStatus.CLOSED) {
      throw new AppError(ErrorCodes.TICKET_ALREADY_CLOSED);
    }

    const previousStatus = this.props.status;

    const targetStatus =
      nextStatus ??
      (this.props.status === TicketStatus.OPEN
        ? TicketStatus.IN_PROGRESS
        : this.props.status);

    if (targetStatus === TicketStatus.OPEN && previousStatus !== TicketStatus.OPEN) {
      throw new AppError(ErrorCodes.TICKET_INVALID_STATUS_TRANSITION);
    }

    const statusChanged = targetStatus !== previousStatus;

    if (statusChanged) {
      this.applyStatusTimestamps(targetStatus, now);
      this.props.status = targetStatus;
    }

    this.props.lastMessageAt = now;
    this.props.lastMessageBy = TicketSenderRole.ADMIN;
    this.props.updatedAt = now;

    return { previousStatus, statusChanged };
  }

  /**
   * Allows an administrator to transition ticket status directly.
   */
  public updateStatusByAdmin(
    targetStatus: TicketStatus,
    now: Date = new Date()
  ): { previousStatus: TicketStatus; statusChanged: boolean } {
    if (this.props.status === TicketStatus.CLOSED) {
      throw new AppError(ErrorCodes.TICKET_ALREADY_CLOSED);
    }

    const previousStatus = this.props.status;
    if (targetStatus === previousStatus) {
      return { previousStatus, statusChanged: false };
    }

    if (targetStatus === TicketStatus.OPEN) {
      throw new AppError(ErrorCodes.TICKET_INVALID_STATUS_TRANSITION);
    }

    this.applyStatusTimestamps(targetStatus, now);
    this.props.status = targetStatus;
    this.props.updatedAt = now;

    return { previousStatus, statusChanged: true };
  }

  /**
   * Closes the ticket on behalf of the owning user.
   */
  public closeByUser(now: Date = new Date()): void {
    if (this.props.status === TicketStatus.CLOSED) {
      throw new AppError(ErrorCodes.TICKET_ALREADY_CLOSED);
    }

    this.applyStatusTimestamps(TicketStatus.CLOSED, now);
    this.props.status = TicketStatus.CLOSED;
    this.props.updatedAt = now;
  }

  /**
   * Automatically closes a resolved ticket after prolonged user inactivity.
   */
  public autoClose(now: Date = new Date()): boolean {
    if (this.props.status !== TicketStatus.RESOLVED) {
      return false;
    }

    this.applyStatusTimestamps(TicketStatus.CLOSED, now);
    this.props.status = TicketStatus.CLOSED;
    this.props.updatedAt = now;
    return true;
  }

  private applyStatusTimestamps(targetStatus: TicketStatus, now: Date): void {
    if (targetStatus === TicketStatus.RESOLVED) {
      this.props.resolvedAt = now;
    } else if (targetStatus === TicketStatus.CLOSED) {
      if (!this.props.resolvedAt) {
        this.props.resolvedAt = now;
      }
      this.props.closedAt = now;
    } else {
      this.props.resolvedAt = null;
      this.props.closedAt = null;
    }
  }

  get id(): string { return this.props.id; }
  get ticketNumber(): string { return this.props.ticketNumber; }
  get userId(): string { return this.props.userId; }
  get category(): TicketCategory { return this.props.category; }
  get priority(): TicketPriority { return this.props.priority; }
  get status(): TicketStatus { return this.props.status; }
  get subject(): string { return this.props.subject; }
  get relatedOrderId(): string | null { return this.props.relatedOrderId; }
  get relatedPaymentOrderId(): string | null { return this.props.relatedPaymentOrderId; }
  get lastMessageAt(): Date { return this.props.lastMessageAt; }
  get lastMessageBy(): TicketSenderRole { return this.props.lastMessageBy; }
  get reopenCount(): number { return this.props.reopenCount; }
  get resolvedAt(): Date | null { return this.props.resolvedAt; }
  get closedAt(): Date | null { return this.props.closedAt; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
