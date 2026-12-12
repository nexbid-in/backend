import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IDeleteJournalNoteUseCase } from "../../interface/use-cases/journal/IDeleteJournalNoteUseCase";

/**
 * Deletes a user's trading journal note if it exists and belongs to the user.
 */
export class DeleteJournalNoteUseCase implements IDeleteJournalNoteUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(userId: string, noteId: string): Promise<void> {
    const deleted = await this._journalRepo.deleteNote(noteId, userId);
    if (!deleted) {
      throw new AppError(ErrorCodes.JOURNAL_NOTE_NOT_FOUND);
    }
  }
}
