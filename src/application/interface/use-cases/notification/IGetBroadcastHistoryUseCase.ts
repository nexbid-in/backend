import {
  GetBroadcastHistoryQueryDTO,
  GetBroadcastHistoryResponseDTO,
} from "../../../dto/notification/NotificationDTOs";

export interface IGetBroadcastHistoryUseCase {
  execute(
    query: GetBroadcastHistoryQueryDTO
  ): Promise<GetBroadcastHistoryResponseDTO>;
}
