import { Request, Response, NextFunction } from "express";
import { ICloseUserTicketUseCase } from "../../../../application/interface/use-cases/support/ICloseUserTicketUseCase";
import { ICreateSupportTicketUseCase } from "../../../../application/interface/use-cases/support/ICreateSupportTicketUseCase";
import { IGetUserTicketDetailUseCase } from "../../../../application/interface/use-cases/support/IGetUserTicketDetailUseCase";
import { IGetUserTicketsUseCase } from "../../../../application/interface/use-cases/support/IGetUserTicketsUseCase";
import { IReopenUserTicketUseCase } from "../../../../application/interface/use-cases/support/IReopenUserTicketUseCase";
import { IReplyToUserTicketUseCase } from "../../../../application/interface/use-cases/support/IReplyToUserTicketUseCase";
import { IGetUploadSignatureUseCase } from "../../../../application/interface/use-cases/user/IGetUploadSignatureUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  createTicketSchema,
  getUserTicketsQuerySchema,
  replyTicketSchema,
  ticketParamsSchema,
} from "../../validators/SupportTicketValidator";

const TICKET_UPLOAD_FOLDER = "nexbid/tickets";

/**
 * HTTP controller handling user support ticket creation, listing, conversation replies,
 * attachment upload signatures, and lifecycle actions (close/reopen).
 */
export class SupportTicketController {
  constructor(
    private readonly _createTicketUseCase: ICreateSupportTicketUseCase,
    private readonly _getUserTicketsUseCase: IGetUserTicketsUseCase,
    private readonly _getUserTicketDetailUseCase: IGetUserTicketDetailUseCase,
    private readonly _replyToUserTicketUseCase: IReplyToUserTicketUseCase,
    private readonly _closeUserTicketUseCase: ICloseUserTicketUseCase,
    private readonly _reopenUserTicketUseCase: IReopenUserTicketUseCase,
    private readonly _getUploadSignatureUseCase: IGetUploadSignatureUseCase
  ) {}

  private requireUserId(req: Request): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return userId;
  }

  async getUploadSignature(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const signature = await this._getUploadSignatureUseCase.execute(
        TICKET_UPLOAD_FOLDER
      );

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_UPLOAD_SIGNATURE_GENERATED,
        signature
      );
    } catch (error) {
      next(error);
    }
  }

  async createTicket(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const payload = createTicketSchema.parse(req.body);
      const result = await this._createTicketUseCase.execute(userId, payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.TICKET_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getTickets(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const query = getUserTicketsQuerySchema.parse(req.query);
      const result = await this._getUserTicketsUseCase.execute(userId, query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKETS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getTicketDetail(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = ticketParamsSchema.parse(req.params);
      const result = await this._getUserTicketDetailUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_DETAILS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async replyToTicket(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = ticketParamsSchema.parse(req.params);
      const payload = replyTicketSchema.parse(req.body);
      const result = await this._replyToUserTicketUseCase.execute(
        userId,
        id,
        payload
      );

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.TICKET_REPLY_SENT,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async closeTicket(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = ticketParamsSchema.parse(req.params);
      const result = await this._closeUserTicketUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_CLOSED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async reopenTicket(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = ticketParamsSchema.parse(req.params);
      const result = await this._reopenUserTicketUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_REOPENED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
