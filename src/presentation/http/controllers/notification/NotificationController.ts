import { Request, Response, NextFunction } from "express";
import { IBroadcastAnnouncementUseCase } from "../../../../application/interface/use-cases/notification/IBroadcastAnnouncementUseCase";
import { IGetBroadcastHistoryUseCase } from "../../../../application/interface/use-cases/notification/IGetBroadcastHistoryUseCase";
import { IGetNotificationsUseCase } from "../../../../application/interface/use-cases/notification/IGetNotificationsUseCase";
import { IGetUnreadCountUseCase } from "../../../../application/interface/use-cases/notification/IGetUnreadCountUseCase";
import { IMarkAllNotificationsReadUseCase } from "../../../../application/interface/use-cases/notification/IMarkAllNotificationsReadUseCase";
import { IMarkNotificationReadUseCase } from "../../../../application/interface/use-cases/notification/IMarkNotificationReadUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  broadcastAnnouncementSchema,
  getBroadcastHistoryQuerySchema,
  getNotificationsQuerySchema,
  notificationParamsSchema,
} from "../../validators/NotificationValidator";

/**
 * HTTP controller handling user in-app notification retrieval, unread counts,
 * read-receipt updates, and administrative global announcements.
 */
export class NotificationController {
  constructor(
    private readonly _getNotificationsUseCase: IGetNotificationsUseCase,
    private readonly _getUnreadCountUseCase: IGetUnreadCountUseCase,
    private readonly _markNotificationReadUseCase: IMarkNotificationReadUseCase,
    private readonly _markAllNotificationsReadUseCase: IMarkAllNotificationsReadUseCase,
    private readonly _broadcastAnnouncementUseCase: IBroadcastAnnouncementUseCase,
    private readonly _getBroadcastHistoryUseCase: IGetBroadcastHistoryUseCase
  ) {}

  private requireUserId(req: Request): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return userId;
  }

  async getNotifications(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const query = getNotificationsQuerySchema.parse(req.query);
      const result = await this._getNotificationsUseCase.execute(userId, query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.NOTIFICATIONS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getUnreadCount(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const result = await this._getUnreadCountUseCase.execute(userId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.NOTIFICATION_UNREAD_COUNT_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = notificationParamsSchema.parse(req.params);
      const result = await this._markNotificationReadUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.NOTIFICATION_MARKED_READ,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async markAllAsRead(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const result = await this._markAllNotificationsReadUseCase.execute(userId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.ALL_NOTIFICATIONS_MARKED_READ,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async broadcastAnnouncement(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const payload = broadcastAnnouncementSchema.parse(req.body);
      const result = await this._broadcastAnnouncementUseCase.execute(payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.NOTIFICATION_BROADCAST_SENT,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getBroadcastHistory(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const query = getBroadcastHistoryQuerySchema.parse(req.query);
      const result = await this._getBroadcastHistoryUseCase.execute(query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.NOTIFICATION_BROADCAST_HISTORY_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
