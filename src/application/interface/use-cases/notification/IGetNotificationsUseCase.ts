import {
  GetNotificationsQueryDTO,
  GetNotificationsResponseDTO,
} from "../../../dto/notification/NotificationDTOs";

export interface IGetNotificationsUseCase {
  execute(
    userId: string,
    query: GetNotificationsQueryDTO
  ): Promise<GetNotificationsResponseDTO>;
}
