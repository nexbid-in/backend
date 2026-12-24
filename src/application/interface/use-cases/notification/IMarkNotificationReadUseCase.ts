import { NotificationResponseDTO } from "../../../dto/notification/NotificationDTOs";

export interface IMarkNotificationReadUseCase {
  execute(userId: string, notificationId: string): Promise<NotificationResponseDTO>;
}
