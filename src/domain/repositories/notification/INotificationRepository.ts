import {
  Notification,
  NotificationMetadata,
  NotificationSeverity,
  NotificationType,
} from "../../entities/notification/Notification";

/**
 * Unified user-facing projection resolving `isRead` and `readAt` consistently
 * across both private notifications and global broadcast announcements.
 */
export interface NotificationView {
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
  createdAt: Date;
}

export interface FindUserNotificationsParams {
  userId: string;
  userCreatedAt: Date;
  page: number;
  limit: number;
  unreadOnly?: boolean;
}

export interface NotificationListResult {
  items: NotificationView[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FindBroadcastHistoryParams {
  page: number;
  limit: number;
  severity?: NotificationSeverity;
  search?: string;
}

export interface BroadcastHistoryResult {
  items: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface INotificationRepository {
  save(notification: Notification): Promise<Notification>;
  saveMany(notifications: Notification[]): Promise<Notification[]>;
  findById(id: string): Promise<Notification | null>;
  findForUser(params: FindUserNotificationsParams): Promise<NotificationListResult>;
  findBroadcastHistory(
    params: FindBroadcastHistoryParams
  ): Promise<BroadcastHistoryResult>;
  countUnreadForUser(userId: string, userCreatedAt: Date): Promise<number>;
  markAsRead(
    notificationId: string,
    userId: string,
    userCreatedAt: Date
  ): Promise<NotificationView | null>;
  markAllAsRead(userId: string, userCreatedAt: Date): Promise<number>;
}
