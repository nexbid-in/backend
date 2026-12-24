import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { PositionsValuationCalculator } from "../../../domain/services/trading/PositionsValuationCalculator";
import { GetPositionsResponseDTO } from "../../dto/trading/PositionDTOs";
import { IGetPositionsUseCase } from "../../interface/use-cases/trading/IGetPositionsUseCase";
import { PositionDTOMapper } from "../../mapper/trading/PositionDTOMapper";
import { MarketQuoteBatchService } from "../../services/market/MarketQuoteBatchService";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Retrieves the user's evaluated intraday (MIS) session positions, realized session P&L,
 * and live Mark-to-Market (MTM) metrics.
 */
export class GetPositionsUseCase implements IGetPositionsUseCase {
  constructor(
    private readonly _positionRepo: IPositionRepository,
    private readonly _tradeRepo: ITradeRepository,
    private readonly _quoteBatchService: MarketQuoteBatchService
  ) {}

  async execute(
    userId: string,
    filter: "OPEN" | "ALL" | "CLOSED" = "ALL"
  ): Promise<GetPositionsResponseDTO> {
    const startOfTodayIst = MarketHoursService.getStartOfTodayIst();
    const [allPositions, todayTrades] = await Promise.all([
      this._positionRepo.findAllPositionsByUserId(userId),
      this._tradeRepo.findByUserId(userId, { from: startOfTodayIst }),
    ]);

    const sessionPositions =
      PositionsValuationCalculator.selectSessionPositions(
        allPositions,
        startOfTodayIst
      );

    const quotesBySymbol = await this._quoteBatchService.fetchQuotes(
      sessionPositions.map((pos) => pos.symbol)
    );

    const evaluation = PositionsValuationCalculator.evaluate({
      sessionPositions,
      todayTrades,
      quotesBySymbol,
    });

    return PositionDTOMapper.toDTO(evaluation, filter);
  }
}
