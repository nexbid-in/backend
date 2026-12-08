import { IJournalRepository } from "../../../domain/repositories/journal/IJournalRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { FifoLotMatcher } from "../../../domain/services/trading/FifoLotMatcher";
import { Money } from "../../../domain/value-objects/Money";
import { JournalDayDetailResponseDTO } from "../../dto/journal/JournalDTOs";
import { IGetJournalDayDetailUseCase } from "../../interface/use-cases/journal/IGetJournalDayDetailUseCase";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Retrieves a single trading day's P&L summary, executed trades eligible for linking,
 * and all journal notes recorded for that date.
 */
export class GetJournalDayDetailUseCase implements IGetJournalDayDetailUseCase {
  constructor(
    private readonly _journalRepo: IJournalRepository,
    private readonly _tradeRepo: ITradeRepository,
    private readonly _positionRepo: IPositionRepository
  ) {}

  async execute(userId: string, date: string): Promise<JournalDayDetailResponseDTO> {
    const { start, end } = MarketHoursService.getIstDayBounds(date);

    const [allTradesUpToDay, trades, positions, dayNotes] = await Promise.all([
      this._tradeRepo.findByUserId(userId, { to: end }),
      this._journalRepo.findDayTrades(userId, start, end),
      this._positionRepo.findAllPositionsByUserId(userId),
      this._journalRepo.findNotesByDate(userId, date),
    ]);

    const matching = FifoLotMatcher.matchTrades({
      trades: allTradesUpToDay,
      positions,
      from: start,
      to: end,
    });

    const dayEntry = matching.dailyPnlMap.get(date);
    let totalCharges = Money.zero();
    for (const trade of allTradesUpToDay) {
      if (trade.executedAt >= start && trade.executedAt <= end) {
        totalCharges = totalCharges.add(trade.charges.total);
      }
    }

    return {
      date,
      summary: {
        grossPnL: dayEntry ? dayEntry.gross.toNumber() : 0,
        netPnL: dayEntry ? dayEntry.net.toNumber() : 0,
        totalCharges: totalCharges.toNumber(),
        tradesCount: trades.length,
        notesCount: dayNotes.length,
      },
      trades,
      notes: dayNotes,
    };
  }
}
