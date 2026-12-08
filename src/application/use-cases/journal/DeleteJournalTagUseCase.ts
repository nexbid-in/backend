import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IDeleteJournalTagUseCase } from "../../interface/use-cases/journal/IDeleteJournalTagUseCase";

/**
 * Deletes a user's custom journal tag.
 */
export class DeleteJournalTagUseCase implements IDeleteJournalTagUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(userId: string, tagId: string): Promise<void> {
    const deleted = await this._journalRepo.deleteTag(tagId, userId);
    if (!deleted) {
      throw new AppError(ErrorCodes.JOURNAL_TAG_NOT_FOUND);
    }
  }
}
