import crypto from "crypto";
import {
  JournalTag,
  JournalTagCategory,
} from "../../../domain/entities/journal/JournalTag";
import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { JournalTagDTO } from "../../dto/journal/JournalDTOs";
import { IGetJournalTagsUseCase } from "../../interface/use-cases/journal/IGetJournalTagsUseCase";

const DEFAULT_STARTER_TAGS: Array<{
  name: string;
  category: JournalTagCategory;
  color: string;
}> = [
  { name: "Breakout", category: JournalTagCategory.STRATEGY, color: "#10B981" },
  { name: "Momentum", category: JournalTagCategory.STRATEGY, color: "#3B82F6" },
  { name: "Pullback", category: JournalTagCategory.STRATEGY, color: "#8B5CF6" },
  { name: "FOMO", category: JournalTagCategory.MISTAKE, color: "#EF4444" },
  { name: "Early Exit", category: JournalTagCategory.MISTAKE, color: "#F59E0B" },
  { name: "Overtraded", category: JournalTagCategory.MISTAKE, color: "#EC4899" },
];

/**
 * Lists the user's journal tags, seeding a starter set of strategy and mistake
 * tags on first access when the user has neither tags nor notes yet.
 */
export class GetJournalTagsUseCase implements IGetJournalTagsUseCase {
  constructor(private readonly _journalRepo: IJournalRepository) {}

  async execute(userId: string): Promise<JournalTagDTO[]> {
    let tags = await this._journalRepo.findTagsByUserId(userId);

    if (tags.length === 0) {
      const notesCount = await this._journalRepo.countNotesByUserId(userId);
      if (notesCount === 0) {
        const starterTags = DEFAULT_STARTER_TAGS.map((preset) =>
          JournalTag.create({
            id: crypto.randomUUID(),
            userId,
            name: preset.name,
            category: preset.category,
            color: preset.color,
          })
        );
        await this._journalRepo.createTagsBatch(starterTags);
        tags = await this._journalRepo.findTagsByUserId(userId);
      }
    }

    return tags.map((tag) => ({
      id: tag.id,
      name: tag.name,
      category: tag.category,
      color: tag.color,
      createdAt: tag.createdAt,
    }));
  }
}
