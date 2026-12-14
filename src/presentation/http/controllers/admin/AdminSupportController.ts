import { Request, Response, NextFunction } from "express";
import { IGetAdminSupportMetricsUseCase } from "../../../../application/interface/use-cases/support/IGetAdminSupportMetricsUseCase";
import { IGetAdminTicketDetailUseCase } from "../../../../application/interface/use-cases/support/IGetAdminTicketDetailUseCase";
import { IGetAdminTicketsUseCase } from "../../../../application/interface/use-cases/support/IGetAdminTicketsUseCase";
import { IReplyToAdminTicketUseCase } from "../../../../application/interface/use-cases/support/IReplyToAdminTicketUseCase";
import { IUpdateAdminTicketStatusUseCase } from "../../../../application/interface/use-cases/support/IUpdateAdminTicketStatusUseCase";
import { IGetUploadSignatureUseCase } from "../../../../application/interface/use-cases/user/IGetUploadSignatureUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  adminReplyTicketSchema,
  adminUpdateTicketStatusSchema,
  getAdminTicketsQuerySchema,
  ticketParamsSchema,
} from "../../validators/SupportTicketValidator";

const TICKET_UPLOAD_FOLDER = "nexbid/tickets";

/**
 * HTTP controller handling administrative support ticket triage, queue metrics,
 * customer replies, and ticket lifecycle updates.
 */
export class AdminSupportController {
  constructor(
    private readonly _getMetricsUseCase: IGetAdminSupportMetricsUseCase,
    private readonly _getTicketsUseCase: IGetAdminTicketsUseCase,
    private readonly _getTicketDetailUseCase: IGetAdminTicketDetailUseCase,
    private readonly _replyToTicketUseCase: IReplyToAdminTicketUseCase,
    private readonly _updateTicketStatusUseCase: IUpdateAdminTicketStatusUseCase,
    private readonly _getUploadSignatureUseCase: IGetUploadSignatureUseCase
  ) {}

  private requireAdminId(req: Request): string {
    const adminId = req.user?.userId;
    if (!adminId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return adminId;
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

  async getMetrics(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await this._getMetricsUseCase.execute();

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_METRICS_RETRIEVED,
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
      const query = getAdminTicketsQuerySchema.parse(req.query);
      const result = await this._getTicketsUseCase.execute(query);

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
      const { id } = ticketParamsSchema.parse(req.params);
      const result = await this._getTicketDetailUseCase.execute(id);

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
      const adminId = this.requireAdminId(req);
      const { id } = ticketParamsSchema.parse(req.params);
      const payload = adminReplyTicketSchema.parse(req.body);
      const result = await this._replyToTicketUseCase.execute(
        adminId,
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

  async updateTicketStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = ticketParamsSchema.parse(req.params);
      const payload = adminUpdateTicketStatusSchema.parse(req.body);
      const result = await this._updateTicketStatusUseCase.execute(id, payload);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.TICKET_STATUS_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
