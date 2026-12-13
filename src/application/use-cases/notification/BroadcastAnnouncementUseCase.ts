import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import {
  BroadcastAnnouncementRequestDTO,
  NotificationResponseDTO,
} from "../../dto/notification/NotificationDTOs";
import { INotificationService } from "../../interface/services/INotificationService";
import { IBroadcastAnnouncementUseCase } from "../../interface/use-cases/notification/IBroadcastAnnouncementUseCase";

/**
 * Allows administrators to publish a platform-wide system announcement
 * stored once as a global notification and broadcast live via WebSocket.
 */
export class BroadcastAnnouncementUseCase
  implements IBroadcastAnnouncementUseCase
{
  constructor(private readonly _notificationService: INotificationService) {}

  async execute(
    dto: BroadcastAnnouncementRequestDTO
  ): Promise<NotificationResponseDTO | null> {
    return await this._notificationService.notifyAllUsers({
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      severity: dto.severity ?? NotificationSeverity.INFO,
      title: dto.title,
      message: dto.message,
      metadata: dto.metadata,
    });
  }
}
