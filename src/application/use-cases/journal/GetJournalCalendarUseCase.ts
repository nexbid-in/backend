import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { FifoLotMatcher } from "../../../domain/services/trading/FifoLotMatcher";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  JournalCalendarDayDTO,
  JournalCalendarQueryDTO,
  JournalCalendarResponseDTO,
} from "../../dto/journal/JournalDTOs";
import { IGetJournalCalendarUseCase } from "../../interface/use-cases/journal/IGetJournalCalendarUseCase";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Builds a calendar heatmap view combining daily FIFO-matched P&L with
 * daily trading journal note counts across the requested IST date range.
 */
export class GetJournalCalendarUseCase implements IGetJournalCalendarUseCase {
  constructor(
    private readonly _journalRepo: IJournalRepository,
    private readonly _tradeRepo: ITradeRepository,
    private readonly _positionRepo: IPositionRepository
  ) {}

  async execute(
    userId: string,
    query: JournalCalendarQueryDTO
  ): Promise<JournalCalendarResponseDTO> {
    const defaults = MarketHoursService.getDefaultIstMonthRange();
    const fromDate = query.from ?? defaults.fromDate;
    const toDate = query.to ?? defaults.toDate;

    if (fromDate > toDate) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const { start } = MarketHoursService.getIstDayBounds(fromDate);
    const { end } = MarketHoursService.getIstDayBounds(toDate);

    const [allTrades, positions, noteCountsByDate] = await Promise.all([
      this._tradeRepo.findByUserId(userId, { to: end }),
      this._positionRepo.findAllPositionsByUserId(userId),
      this._journalRepo.findNoteCountsByDate(userId, fromDate, toDate),
    ]);

    const matching = FifoLotMatcher.matchTrades({
      trades: allTrades,
      positions,
      from: start,
      to: end,
    });

    const executedCountsByDate = new Map<string, number>();
    for (const trade of allTrades) {
      if (trade.executedAt >= start && trade.executedAt <= end) {
        const dayKey = MarketHoursService.toIstDateKey(trade.executedAt);
        executedCountsByDate.set(
          dayKey,
          (executedCountsByDate.get(dayKey) ?? 0) + 1
        );
      }
    }

    const dateKeys = new Set<string>([
      ...matching.dailyPnlMap.keys(),
      ...executedCountsByDate.keys(),
      ...noteCountsByDate.keys(),
    ]);

    const days: JournalCalendarDayDTO[] = Array.from(dateKeys)
      .sort()
      .map((date) => {
        const pnlEntry = matching.dailyPnlMap.get(date);
        return {
          date,
          grossPnL: pnlEntry ? pnlEntry.gross.toNumber() : 0,
          netPnL: pnlEntry ? pnlEntry.net.toNumber() : 0,
          tradesCount: executedCountsByDate.get(date) ?? 0,
          closedTradesCount: pnlEntry ? pnlEntry.count : 0,
          notesCount: noteCountsByDate.get(date) ?? 0,
        };
      });

    return {
      from: fromDate,
      to: toDate,
      days,
    };
  }
}
