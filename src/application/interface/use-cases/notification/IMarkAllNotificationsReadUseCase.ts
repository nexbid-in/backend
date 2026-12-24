import { MarkAllNotificationsReadResponseDTO } from "../../../dto/notification/NotificationDTOs";

export interface IMarkAllNotificationsReadUseCase {
  execute(userId: string): Promise<MarkAllNotificationsReadResponseDTO>;
}
