import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  JournalNoteDTO,
  UpdateJournalNoteDTO,
} from "../../dto/journal/JournalDTOs";
import { IUpdateJournalNoteUseCase } from "../../interface/use-cases/journal/IUpdateJournalNoteUseCase";
import { validateJournalLinks } from "./validateJournalLinks";

/**
 * Updates an existing trading journal note's content, linked trades, tags, mood, or rating.
 */
export class UpdateJournalNoteUseCase implements IUpdateJournalNoteUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(
    userId: string,
    noteId: string,
    input: UpdateJournalNoteDTO
  ): Promise<JournalNoteDTO> {
    const note = await this._journalRepo.findNoteByIdAndUserId(noteId, userId);
    if (!note) {
      throw new AppError(ErrorCodes.JOURNAL_NOTE_NOT_FOUND);
    }

    await validateJournalLinks(
      this._journalRepo,
      userId,
      input.tradeIds,
      input.tagIds
    );

    note.update(input);
    return await this._journalRepo.updateNote(note);
  }
}
