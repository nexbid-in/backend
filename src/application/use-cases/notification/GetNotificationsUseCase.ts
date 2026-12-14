import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  GetNotificationsQueryDTO,
  GetNotificationsResponseDTO,
} from "../../dto/notification/NotificationDTOs";
import { IGetNotificationsUseCase } from "../../interface/use-cases/notification/IGetNotificationsUseCase";
import { NotificationDTOMapper } from "../../mapper/notification/NotificationDTOMapper";

/**
 * Retrieves paginated in-app notifications (private + post-registration global announcements)
 * along with the user's current unread count.
 */
export class GetNotificationsUseCase implements IGetNotificationsUseCase {
  constructor(
    private readonly _notificationRepo: INotificationRepository,
    private readonly _userRepo: IUserRepository
  ) {}

  async execute(
    userId: string,
    query: GetNotificationsQueryDTO
  ): Promise<GetNotificationsResponseDTO> {
    const user = await this._userRepo.findById(userId);
    if (!user) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }

    const result = await this._notificationRepo.findForUser({
      userId,
      userCreatedAt: user.createdAt,
      page: query.page,
      limit: query.limit,
      unreadOnly: query.unreadOnly,
    });

    return {
      notifications: result.items.map((item) => NotificationDTOMapper.toDTO(item)),
      unreadCount: result.unreadCount,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }
}
