import { Request, Response, NextFunction } from "express";
import { ICreateCommunityChannelUseCase } from "../../../../application/interface/use-cases/community/ICreateCommunityChannelUseCase";
import { IDeleteCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/IDeleteCommunityMessageUseCase";
import { IGetCommunityReportsUseCase } from "../../../../application/interface/use-cases/community/IGetCommunityReportsUseCase";
import { IModerateCommunityUserUseCase } from "../../../../application/interface/use-cases/community/IModerateCommunityUserUseCase";
import { IPinCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/IPinCommunityMessageUseCase";
import { IReviewCommunityReportUseCase } from "../../../../application/interface/use-cases/community/IReviewCommunityReportUseCase";
import { IUpdateCommunityChannelUseCase } from "../../../../application/interface/use-cases/community/IUpdateCommunityChannelUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  channelIdParamsSchema,
  createCommunityChannelSchema,
  getCommunityReportsQuerySchema,
  messageIdParamsSchema,
  moderateCommunityUserSchema,
  moderationUserParamsSchema,
  pinCommunityMessageSchema,
  reportIdParamsSchema,
  reviewCommunityReportSchema,
  updateCommunityChannelSchema,
} from "../../validators/CommunityValidator";

/**
 * HTTP controller handling administrative community chat governance:
 * channel management, message pinning/deletion, user mute/ban, and abuse report review.
 */
export class AdminCommunityController {
  constructor(
    private readonly _createChannelUseCase: ICreateCommunityChannelUseCase,
    private readonly _updateChannelUseCase: IUpdateCommunityChannelUseCase,
    private readonly _pinMessageUseCase: IPinCommunityMessageUseCase,
    private readonly _deleteMessageUseCase: IDeleteCommunityMessageUseCase,
    private readonly _moderateUserUseCase: IModerateCommunityUserUseCase,
    private readonly _getReportsUseCase: IGetCommunityReportsUseCase,
    private readonly _reviewReportUseCase: IReviewCommunityReportUseCase
  ) {}

  private requireAdminId(req: Request): string {
    const adminId = req.user?.userId;
    if (!adminId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return adminId;
  }

  async createChannel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const adminId = this.requireAdminId(req);
      const payload = createCommunityChannelSchema.parse(req.body);
      const result = await this._createChannelUseCase.execute(adminId, payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.COMMUNITY_CHANNEL_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateChannel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const payload = updateCommunityChannelSchema.parse(req.body);
      const result = await this._updateChannelUseCase.execute(
        channelId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_CHANNEL_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async pinMessage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const adminId = this.requireAdminId(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);
      const payload = pinCommunityMessageSchema.parse(req.body);
      const result = await this._pinMessageUseCase.execute(
        adminId,
        messageId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_MESSAGE_PINNED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteMessage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const adminId = this.requireAdminId(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);
      const result = await this._deleteMessageUseCase.execute(
        adminId,
        "ADMIN",
        messageId
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_MESSAGE_DELETED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async moderateUser(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const adminId = this.requireAdminId(req);
      const { userId } = moderationUserParamsSchema.parse(req.params);
      const payload = moderateCommunityUserSchema.parse(req.body);
      const result = await this._moderateUserUseCase.execute(
        adminId,
        userId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_USER_MODERATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getReports(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const query = getCommunityReportsQuerySchema.parse(req.query);
      const result = await this._getReportsUseCase.execute(query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_REPORTS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async reviewReport(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const adminId = this.requireAdminId(req);
      const { reportId } = reportIdParamsSchema.parse(req.params);
      const payload = reviewCommunityReportSchema.parse(req.body);
      const result = await this._reviewReportUseCase.execute(
        adminId,
        reportId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_REPORT_REVIEWED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
