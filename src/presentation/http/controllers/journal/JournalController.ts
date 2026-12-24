import { Request, Response, NextFunction } from "express";
import { IGetJournalCalendarUseCase } from "../../../../application/interface/use-cases/journal/IGetJournalCalendarUseCase";
import { IGetJournalDayDetailUseCase } from "../../../../application/interface/use-cases/journal/IGetJournalDayDetailUseCase";
import { ICreateJournalNoteUseCase } from "../../../../application/interface/use-cases/journal/ICreateJournalNoteUseCase";
import { IUpdateJournalNoteUseCase } from "../../../../application/interface/use-cases/journal/IUpdateJournalNoteUseCase";
import { IDeleteJournalNoteUseCase } from "../../../../application/interface/use-cases/journal/IDeleteJournalNoteUseCase";
import { IGetJournalTagsUseCase } from "../../../../application/interface/use-cases/journal/IGetJournalTagsUseCase";
import { ICreateJournalTagUseCase } from "../../../../application/interface/use-cases/journal/ICreateJournalTagUseCase";
import { IDeleteJournalTagUseCase } from "../../../../application/interface/use-cases/journal/IDeleteJournalTagUseCase";
import { AppError } from "../../../../shared/errors/AppError";
import { ErrorCodes } from "../../../../shared/errors/ErrorCodes";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  createJournalNoteSchema,
  createJournalTagSchema,
  journalCalendarQuerySchema,
  journalDayParamsSchema,
  journalNoteParamsSchema,
  journalTagParamsSchema,
  updateJournalNoteSchema,
} from "../../validators/JournalValidator";

/**
 * HTTP controller handling user trading journal calendar views, daily trade/note details,
 * note CRUD, and custom strategy/mistake tags.
 */
export class JournalController {
  constructor(
    private readonly _getCalendarUseCase: IGetJournalCalendarUseCase,
    private readonly _getDayDetailUseCase: IGetJournalDayDetailUseCase,
    private readonly _createNoteUseCase: ICreateJournalNoteUseCase,
    private readonly _updateNoteUseCase: IUpdateJournalNoteUseCase,
    private readonly _deleteNoteUseCase: IDeleteJournalNoteUseCase,
    private readonly _getTagsUseCase: IGetJournalTagsUseCase,
    private readonly _createTagUseCase: ICreateJournalTagUseCase,
    private readonly _deleteTagUseCase: IDeleteJournalTagUseCase
  ) {}

  private requireUserId(req: Request): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    return userId;
  }

  async getCalendar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const query = journalCalendarQuerySchema.parse(req.query);
      const result = await this._getCalendarUseCase.execute(userId, query);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_CALENDAR_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async getDayDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { date } = journalDayParamsSchema.parse(req.params);
      const result = await this._getDayDetailUseCase.execute(userId, date);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_DAY_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async createNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const payload = createJournalNoteSchema.parse(req.body);
      const result = await this._createNoteUseCase.execute(userId, payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.JOURNAL_NOTE_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async updateNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = journalNoteParamsSchema.parse(req.params);
      const payload = updateJournalNoteSchema.parse(req.body);
      const result = await this._updateNoteUseCase.execute(userId, id, payload);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_NOTE_UPDATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteNote(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = journalNoteParamsSchema.parse(req.params);
      await this._deleteNoteUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_NOTE_DELETED
      );
    } catch (error) {
      next(error);
    }
  }

  async getTags(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const result = await this._getTagsUseCase.execute(userId);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_TAGS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async createTag(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const payload = createJournalTagSchema.parse(req.body);
      const result = await this._createTagUseCase.execute(userId, payload);

      ApiResponse.success(
        res,
        HttpStatus.CREATED,
        SuccessMessages.JOURNAL_TAG_CREATED,
        result
      );
    } catch (error) {
      next(error);
    }
  }

  async deleteTag(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.requireUserId(req);
      const { id } = journalTagParamsSchema.parse(req.params);
      await this._deleteTagUseCase.execute(userId, id);

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.JOURNAL_TAG_DELETED
      );
    } catch (error) {
      next(error);
    }
  }
}
