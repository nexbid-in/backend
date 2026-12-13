import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const NotificationType = {
  ORDER_EXECUTED: "ORDER_EXECUTED",
  ORDER_REJECTED: "ORDER_REJECTED",
  ORDER_CANCELLED: "ORDER_CANCELLED",
  AMO_DISPATCHED: "AMO_DISPATCHED",
  AUTO_SQUARE_OFF: "AUTO_SQUARE_OFF",
  EOD_ORDER_EXPIRED: "EOD_ORDER_EXPIRED",
  PAYMENT_SUCCESS: "PAYMENT_SUCCESS",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  WALLET_STATUS_CHANGED: "WALLET_STATUS_CHANGED",
  ACCOUNT_STATUS_CHANGED: "ACCOUNT_STATUS_CHANGED",
  INSTRUMENT_LISTED: "INSTRUMENT_LISTED",
  INSTRUMENT_STATUS_CHANGED: "INSTRUMENT_STATUS_CHANGED",
  SYSTEM_ANNOUNCEMENT: "SYSTEM_ANNOUNCEMENT",
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];

export const NotificationSeverity = {
  INFO: "INFO",
  SUCCESS: "SUCCESS",
  WARNING: "WARNING",
  CRITICAL: "CRITICAL",
} as const;

export type NotificationSeverity =
  (typeof NotificationSeverity)[keyof typeof NotificationSeverity];

export type NotificationMetadata = Record<string, unknown>;

export interface NotificationProps {
  id?: string;
  userId?: string | null;
  isGlobal?: boolean;
  type: NotificationType;
  severity?: NotificationSeverity;
  title: string;
  message: string;
  isRead?: boolean;
  readAt?: Date | null;
  metadata?: NotificationMetadata | null;
  dedupKey?: string | null;
  createdAt?: Date;
}

/**
 * Domain entity representing an in-app notification, supporting both private
 * user-scoped alerts (`userId` set, `isGlobal = false`) and platform-wide
 * broadcast announcements (`userId = null`, `isGlobal = true`).
 */
export class Notification {
  private constructor(
    private readonly props: {
      id: string;
      userId: string | null;
      isGlobal: boolean;
      type: NotificationType;
      severity: NotificationSeverity;
      title: string;
      message: string;
      isRead: boolean;
      readAt: Date | null;
      metadata: NotificationMetadata | null;
      dedupKey: string | null;
      createdAt: Date;
    }
  ) {}

  static create(props: NotificationProps): Notification {
    const title = props.title?.trim() ?? "";
    const message = props.message?.trim() ?? "";
    const isGlobal = props.isGlobal ?? false;
    const userId = props.userId ?? null;

    if (!isGlobal && !userId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (isGlobal && userId !== null) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!title || title.length > 160) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!message || message.length > 1000) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    return new Notification({
      id: props.id ?? crypto.randomUUID(),
      userId,
      isGlobal,
      type: props.type,
      severity: props.severity ?? NotificationSeverity.INFO,
      title,
      message,
      isRead: props.isRead ?? false,
      readAt: props.readAt ?? null,
      metadata: props.metadata ?? null,
      dedupKey: props.dedupKey ?? null,
      createdAt: props.createdAt ?? new Date(),
    });
  }

  static reconstitute(props: Required<NotificationProps>): Notification {
    return new Notification({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string | null {
    return this.props.userId;
  }

  get isGlobal(): boolean {
    return this.props.isGlobal;
  }

  get type(): NotificationType {
    return this.props.type;
  }

  get severity(): NotificationSeverity {
    return this.props.severity;
  }

  get title(): string {
    return this.props.title;
  }

  get message(): string {
    return this.props.message;
  }

  get isRead(): boolean {
    return this.props.isRead;
  }

  get readAt(): Date | null {
    return this.props.readAt;
  }

  get metadata(): NotificationMetadata | null {
    return this.props.metadata;
  }

  get dedupKey(): string | null {
    return this.props.dedupKey;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  markAsRead(readAt: Date = new Date()): void {
    if (this.props.isGlobal) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!this.props.isRead) {
      this.props.isRead = true;
      this.props.readAt = readAt;
    }
  }
}
