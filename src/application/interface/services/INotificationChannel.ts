import { NotificationResponseDTO } from "../../dto/notification/NotificationDTOs";

/**
 * Strategy interface for real-time or external notification delivery channels
 * (e.g., In-App WebSocket, Email, Push).
 */
export interface INotificationChannel {
  sendToUser(userId: string, notification: NotificationResponseDTO): Promise<void>;
  broadcastToAll(notification: NotificationResponseDTO): Promise<void>;
}
