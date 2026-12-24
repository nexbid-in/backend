import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import {
  GetBroadcastHistoryQueryDTO,
  GetBroadcastHistoryResponseDTO,
} from "../../dto/notification/NotificationDTOs";
import { IGetBroadcastHistoryUseCase } from "../../interface/use-cases/notification/IGetBroadcastHistoryUseCase";
import { NotificationDTOMapper } from "../../mapper/notification/NotificationDTOMapper";

/**
 * Retrieves paginated administrative system broadcast history
 * with optional severity and keyword search filtering.
 */
export class GetBroadcastHistoryUseCase implements IGetBroadcastHistoryUseCase {
  constructor(private readonly _notificationRepo: INotificationRepository) {}

  async execute(
    query: GetBroadcastHistoryQueryDTO
  ): Promise<GetBroadcastHistoryResponseDTO> {
    const result = await this._notificationRepo.findBroadcastHistory({
      page: query.page,
      limit: query.limit,
      severity: query.severity,
      search: query.search,
    });

    return {
      broadcasts: result.items.map((item) =>
        NotificationDTOMapper.fromEntity(item)
      ),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }
}
