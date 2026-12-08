import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

/**
 * Verifies that all provided trade and tag IDs exist and belong to the specified user.
 */
export async function validateJournalLinks(
  journalRepo: IJournalRepository,
  userId: string,
  tradeIds?: string[],
  tagIds?: string[]
): Promise<void> {
  if (tradeIds && tradeIds.length > 0) {
    const uniqueTrades = Array.from(new Set(tradeIds));
    const validTrades = await journalRepo.validateUserTradeIds(
      userId,
      uniqueTrades
    );
    if (!validTrades) {
      throw new AppError(ErrorCodes.INVALID_JOURNAL_TRADE_LINK);
    }
  }

  if (tagIds && tagIds.length > 0) {
    const uniqueTags = Array.from(new Set(tagIds));
    const validTags = await journalRepo.validateUserTagIds(userId, uniqueTags);
    if (!validTags) {
      throw new AppError(ErrorCodes.INVALID_JOURNAL_TAG_LINK);
    }
  }
}
