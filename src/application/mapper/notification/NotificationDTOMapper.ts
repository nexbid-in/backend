import { Notification } from "../../../domain/entities/notification/Notification";
import { NotificationView } from "../../../domain/repositories/notification/INotificationRepository";
import { NotificationResponseDTO } from "../../dto/notification/NotificationDTOs";

/**
 * Maps domain `Notification` entities and `NotificationView` projections into API/WebSocket DTOs.
 */
export class NotificationDTOMapper {
  static toDTO(view: NotificationView): NotificationResponseDTO {
    return {
      id: view.id,
      isGlobal: view.isGlobal,
      type: view.type,
      severity: view.severity,
      title: view.title,
      message: view.message,
      isRead: view.isRead,
      readAt: view.readAt ? view.readAt.toISOString() : null,
      metadata: view.metadata,
      createdAt: view.createdAt.toISOString(),
    };
  }

  static fromEntity(notification: Notification): NotificationResponseDTO {
    return {
      id: notification.id,
      isGlobal: notification.isGlobal,
      type: notification.type,
      severity: notification.severity,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      readAt: notification.readAt ? notification.readAt.toISOString() : null,
      metadata: notification.metadata,
      createdAt: notification.createdAt.toISOString(),
    };
  }
}
