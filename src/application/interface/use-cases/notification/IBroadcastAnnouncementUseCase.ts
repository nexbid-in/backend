import {
  BroadcastAnnouncementRequestDTO,
  NotificationResponseDTO,
} from "../../../dto/notification/NotificationDTOs";

export interface IBroadcastAnnouncementUseCase {
  execute(
    dto: BroadcastAnnouncementRequestDTO
  ): Promise<NotificationResponseDTO | null>;
}
