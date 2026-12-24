import crypto from "crypto";
import { JournalNote } from "../../../domain/entities/journal/JournalNote";
import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import {
  CreateJournalNoteDTO,
  JournalNoteDTO,
} from "../../dto/journal/JournalDTOs";
import { ICreateJournalNoteUseCase } from "../../interface/use-cases/journal/ICreateJournalNoteUseCase";
import { validateJournalLinks } from "./validateJournalLinks";

/**
 * Creates a new trading journal note after verifying ownership of any linked trades and tags.
 */
export class CreateJournalNoteUseCase implements ICreateJournalNoteUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(
    userId: string,
    input: CreateJournalNoteDTO
  ): Promise<JournalNoteDTO> {
    const tradeIds = Array.from(new Set(input.tradeIds ?? []));
    const tagIds = Array.from(new Set(input.tagIds ?? []));

    await validateJournalLinks(this._journalRepo, userId, tradeIds, tagIds);

    const note = JournalNote.create({
      id: crypto.randomUUID(),
      userId,
      tradeDate: input.tradeDate,
      title: input.title,
      content: input.content,
      mood: input.mood ?? null,
      rating: input.rating ?? null,
      tradeIds,
      tagIds,
    });

    return await this._journalRepo.createNote(note);
  }
}
