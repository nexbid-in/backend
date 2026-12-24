import { Request, Response, NextFunction } from "express";
import { COMMUNITY_UPLOAD_FOLDER } from "../../../../application/services/community/CommunityCoordinator";
import { IDeleteCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/IDeleteCommunityMessageUseCase";
import { IEditCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/IEditCommunityMessageUseCase";
import { IGetChannelMessagesUseCase } from "../../../../application/interface/use-cases/community/IGetChannelMessagesUseCase";
import { IGetCommunityChannelsUseCase } from "../../../../application/interface/use-cases/community/IGetCommunityChannelsUseCase";
import { IJoinCommunityChannelUseCase } from "../../../../application/interface/use-cases/community/IJoinCommunityChannelUseCase";
import { ILeaveCommunityChannelUseCase } from "../../../../application/interface/use-cases/community/ILeaveCommunityChannelUseCase";
import { IMarkChannelReadUseCase } from "../../../../application/interface/use-cases/community/IMarkChannelReadUseCase";
import { IReportCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/IReportCommunityMessageUseCase";
import { ISendCommunityMessageUseCase } from "../../../../application/interface/use-cases/community/ISendCommunityMessageUseCase";
import { IToggleMessageReactionUseCase } from "../../../../application/interface/use-cases/community/IToggleMessageReactionUseCase";
import { IGetUploadSignatureUseCase } from "../../../../application/interface/use-cases/user/IGetUploadSignatureUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  channelIdParamsSchema,
  editCommunityMessageSchema,
  getChannelMessagesQuerySchema,
  getChannelsQuerySchema,
  markChannelReadSchema,
  messageIdParamsSchema,
  reportMessageSchema,
  sendCommunityMessageSchema,
  toggleReactionSchema,
} from "../../validators/CommunityValidator";

/**
 * HTTP controller handling user-facing community chat operations:
 * channels, message history, posting, editing, deleting, reactions,
 * read-receipts, reporting, and upload signatures.
 */
export class CommunityController {
  constructor(
    private readonly _getChannelsUseCase: IGetCommunityChannelsUseCase,
    private readonly _joinChannelUseCase: IJoinCommunityChannelUseCase,
    private readonly _leaveChannelUseCase: ILeaveCommunityChannelUseCase,
    private readonly _getChannelMessagesUseCase: IGetChannelMessagesUseCase,
    private readonly _sendMessageUseCase: ISendCommunityMessageUseCase,
    private readonly _editMessageUseCase: IEditCommunityMessageUseCase,
    private readonly _deleteMessageUseCase: IDeleteCommunityMessageUseCase,
    private readonly _toggleReactionUseCase: IToggleMessageReactionUseCase,
    private readonly _markChannelReadUseCase: IMarkChannelReadUseCase,
    private readonly _reportMessageUseCase: IReportCommunityMessageUseCase,
    private readonly _getUploadSignatureUseCase: IGetUploadSignatureUseCase
  ) {}

  private requireAuth(req: Request): { userId: string; role: string } {
    const userId = req.user?.userId;
    const role = req.user?.role;
    if (!userId || !role) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return { userId, role };
  }

  async getUploadSignature(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const signature = await this._getUploadSignatureUseCase.execute(
        COMMUNITY_UPLOAD_FOLDER
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_UPLOAD_SIGNATURE_GENERATED,
        signature
      );
    } catch (error) {
      next(error);
    }
  }

  async getChannels(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { includeArchived } = getChannelsQuerySchema.parse(req.query);
      const result = await this._getChannelsUseCase.execute(
        userId,
        includeArchived
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_CHANNELS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async joinChannel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const result = await this._joinChannelUseCase.execute(userId, channelId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_CHANNEL_JOINED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async leaveChannel(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const result = await this._leaveChannelUseCase.execute(userId, channelId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_CHANNEL_LEFT,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getChannelMessages(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const query = getChannelMessagesQuerySchema.parse(req.query);

      const result = await this._getChannelMessagesUseCase.execute(
        userId,
        channelId,
        query
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_MESSAGES_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async sendMessage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const payload = sendCommunityMessageSchema.parse(req.body);

      const result = await this._sendMessageUseCase.execute(
        userId,
        channelId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.COMMUNITY_MESSAGE_SENT,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async editMessage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);
      const payload = editCommunityMessageSchema.parse(req.body);

      const result = await this._editMessageUseCase.execute(
        userId,
        messageId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_MESSAGE_UPDATED,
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
      const { userId, role } = this.requireAuth(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);

      const result = await this._deleteMessageUseCase.execute(
        userId,
        role,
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

  async toggleReaction(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);
      const payload = toggleReactionSchema.parse(req.body);

      const result = await this._toggleReactionUseCase.execute(
        userId,
        messageId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_REACTION_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async markChannelRead(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { channelId } = channelIdParamsSchema.parse(req.params);
      const payload = markChannelReadSchema.parse(req.body ?? {});

      const result = await this._markChannelReadUseCase.execute(
        userId,
        channelId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.COMMUNITY_CHANNEL_MARKED_READ,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async reportMessage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { userId } = this.requireAuth(req);
      const { messageId } = messageIdParamsSchema.parse(req.params);
      const payload = reportMessageSchema.parse(req.body);

      const result = await this._reportMessageUseCase.execute(
        userId,
        messageId,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.COMMUNITY_MESSAGE_REPORTED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
