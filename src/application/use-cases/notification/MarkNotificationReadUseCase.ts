import { INotificationRepository } from "../../../domain/repositories/notification/INotificationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { NotificationResponseDTO } from "../../dto/notification/NotificationDTOs";
import { IMarkNotificationReadUseCase } from "../../interface/use-cases/notification/IMarkNotificationReadUseCase";
import { NotificationDTOMapper } from "../../mapper/notification/NotificationDTOMapper";

/**
 * Marks a single private or global notification as read for the authenticated user.
 *
 * @throws {NOTIFICATION_NOT_FOUND} If the notification does not exist or is inaccessible to the user.
 */
export class MarkNotificationReadUseCase implements IMarkNotificationReadUseCase {
  constructor(
    private readonly _notificationRepo: INotificationRepository,
    private readonly _userRepo: IUserRepository
  ) {}

  async execute(
    userId: string,
    notificationId: string
  ): Promise<NotificationResponseDTO> {
    const user = await this._userRepo.findById(userId);
    if (!user) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }

    const updated = await this._notificationRepo.markAsRead(
      notificationId,
      userId,
      user.createdAt
    );

    if (!updated) {
      throw new AppError(ErrorCodes.NOTIFICATION_NOT_FOUND);
    }

    return NotificationDTOMapper.toDTO(updated);
  }
}
