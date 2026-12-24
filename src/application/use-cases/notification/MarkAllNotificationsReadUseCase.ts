import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { MarkAllNotificationsReadResponseDTO } from "../../dto/notification/NotificationDTOs";
import { IMarkAllNotificationsReadUseCase } from "../../interface/use-cases/notification/IMarkAllNotificationsReadUseCase";

/**
 * Marks all unread private and eligible global notifications as read for the authenticated user.
 */
export class MarkAllNotificationsReadUseCase
  implements IMarkAllNotificationsReadUseCase
{
  constructor(
    private readonly _notificationRepo: INotificationRepository,
    private readonly _userRepo: IUserRepository
  ) {}

  async execute(userId: string): Promise<MarkAllNotificationsReadResponseDTO> {
    const user = await this._userRepo.findById(userId);
    if (!user) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }

    const markedCount = await this._notificationRepo.markAllAsRead(
      userId,
      user.createdAt
    );

    return { markedCount };
  }
}
