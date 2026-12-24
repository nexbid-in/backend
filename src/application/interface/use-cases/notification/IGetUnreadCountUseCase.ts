import { UnreadCountResponseDTO } from "../../../dto/notification/NotificationDTOs";

export interface IGetUnreadCountUseCase {
  execute(userId: string): Promise<UnreadCountResponseDTO>;
}
