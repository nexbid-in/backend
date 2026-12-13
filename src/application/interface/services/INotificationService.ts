import {
  NotificationMetadata,
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { NotificationResponseDTO } from "../../dto/notification/NotificationDTOs";

export interface NotifyUserInput {
  userId: string;
  type: NotificationType;
  severity?: NotificationSeverity;
  title: string;
  message: string;
  metadata?: NotificationMetadata;
  /** Optional idempotency key (e.g. `order_exec:${orderId}`) to prevent duplicate alerts. */
  dedupKey?: string;
}

export interface NotifyGlobalInput {
  type: NotificationType;
  severity?: NotificationSeverity;
  title: string;
  message: string;
  metadata?: NotificationMetadata;
  dedupKey?: string;
}

/**
 * Application-level orchestrator for persisting and delivering in-app notifications.
 */
export interface INotificationService {
  notifyUser(input: NotifyUserInput): Promise<NotificationResponseDTO | null>;
  notifyUsers(inputs: NotifyUserInput[]): Promise<void>;
  notifyAllUsers(input: NotifyGlobalInput): Promise<NotificationResponseDTO | null>;
}
