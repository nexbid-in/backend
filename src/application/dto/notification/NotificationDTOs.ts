import {
  NotificationMetadata,
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";

export interface NotificationResponseDTO {
  id: string;
  isGlobal: boolean;
  type: NotificationType;
  severity: NotificationSeverity;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  metadata: NotificationMetadata | null;
  createdAt: string;
}

export interface GetNotificationsQueryDTO {
  page: number;
  limit: number;
  unreadOnly?: boolean;
}

export interface GetNotificationsResponseDTO {
  notifications: NotificationResponseDTO[];
  unreadCount: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UnreadCountResponseDTO {
  unreadCount: number;
}

export interface MarkAllNotificationsReadResponseDTO {
  markedCount: number;
}

export interface BroadcastAnnouncementRequestDTO {
  title: string;
  message: string;
  severity?: NotificationSeverity;
  metadata?: NotificationMetadata;
}

export interface GetBroadcastHistoryQueryDTO {
  page: number;
  limit: number;
  severity?: NotificationSeverity;
  search?: string;
}

export interface GetBroadcastHistoryResponseDTO {
  broadcasts: NotificationResponseDTO[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
