import crypto from "crypto";
import { JournalTag } from "../../../domain/entities/journal/JournalTag";
import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CreateJournalTagDTO,
  JournalTagDTO,
} from "../../dto/journal/JournalDTOs";
import { ICreateJournalTagUseCase } from "../../interface/use-cases/journal/ICreateJournalTagUseCase";

/**
 * Creates a custom journal tag for categorizing strategies, mistakes, or setups.
 */
export class CreateJournalTagUseCase implements ICreateJournalTagUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(
    userId: string,
    input: CreateJournalTagDTO
  ): Promise<JournalTagDTO> {
    const existing = await this._journalRepo.findTagByName(
      userId,
      input.name.trim()
    );
    if (existing) {
      throw new AppError(ErrorCodes.JOURNAL_TAG_ALREADY_EXISTS);
    }

    const tag = JournalTag.create({
      id: crypto.randomUUID(),
      userId,
      name: input.name,
      category: input.category,
      color: input.color,
    });

    const saved = await this._journalRepo.createTag(tag);
    return {
      id: saved.id,
      name: saved.name,
      category: saved.category,
      color: saved.color,
      createdAt: saved.createdAt,
    };
  }
}
