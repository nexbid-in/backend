import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { UnreadCountResponseDTO } from "../../dto/notification/NotificationDTOs";
import { IGetUnreadCountUseCase } from "../../interface/use-cases/notification/IGetUnreadCountUseCase";

/**
 * Returns the authenticated user's total unread notification count
 * (private notifications + unread global announcements).
 */
export class GetUnreadCountUseCase implements IGetUnreadCountUseCase {
  constructor(
    private readonly _notificationRepo: INotificationRepository,
    private readonly _userRepo: IUserRepository
  ) {}

  async execute(userId: string): Promise<UnreadCountResponseDTO> {
    const user = await this._userRepo.findById(userId);
    if (!user) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }

    const unreadCount = await this._notificationRepo.countUnreadForUser(
      userId,
      user.createdAt
    );

    return { unreadCount };
  }
}
