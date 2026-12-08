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

    const [allTradesUpToDay, dayTrades, positions, dayNotes] = await Promise.all([
      this._tradeRepo.findByUserId(userId, { to: end }),
      this._tradeRepo.findByUserId(userId, {
        from: start,
        to: end,
        orderBy: "desc",
      }),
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
    for (const trade of dayTrades) {
      totalCharges = totalCharges.add(trade.charges.total);
    }

    const trades = dayTrades.map((t) => ({
      id: t.id,
      orderId: t.orderId,
      symbol: t.symbol,
      side: t.side,
      productType: t.productType,
      quantity: t.quantity,
      price: t.price.toNumber(),
      tradeValue: t.tradeValue.toNumber(),
      realizedPnL: t.realizedPnL.toNumber(),
      totalCharges: t.charges.total.toNumber(),
      netPnL: t.realizedPnL.subtract(t.charges.total).toNumber(),
      executedAt: t.executedAt,
    }));

    return {
      date,
      summary: {
        grossPnL: dayEntry ? dayEntry.gross.toNumber() : 0,
        netPnL: dayEntry ? dayEntry.net.toNumber() : 0,
        totalCharges: totalCharges.toNumber(),
        tradesCount: dayTrades.length,
        notesCount: dayNotes.length,
      },
      trades,
      notes: dayNotes,
    };
  }
}
