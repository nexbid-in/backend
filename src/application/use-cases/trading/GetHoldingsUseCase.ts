import { Stock } from "../../../domain/entities/Stock";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { HoldingsValuationCalculator } from "../../../domain/services/trading/HoldingsValuationCalculator";
import { GetHoldingsResponseDTO } from "../../dto/trading/HoldingDTOs";
import { IGetHoldingsUseCase } from "../../interface/use-cases/trading/IGetHoldingsUseCase";
import { HoldingDTOMapper } from "../../mapper/trading/HoldingDTOMapper";
import { MarketQuoteBatchService } from "../../services/market/MarketQuoteBatchService";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Retrieves the user's delivery (CNC) equity holdings portfolio and live valuation summary,
 * combining active inventory with delivery shares liquidated today.
 *
 * Deactivated instruments (`isActive === false`) are valued at their frozen `deactivatedPrice`
 * snapshot without querying live market ticks.
 */
export class GetHoldingsUseCase implements IGetHoldingsUseCase {
  constructor(
    private readonly _positionRepo: IPositionRepository,
    private readonly _stockRepo: IStockRepository,
    private readonly _quoteBatchService: MarketQuoteBatchService
  ) {}

  async execute(userId: string): Promise<GetHoldingsResponseDTO> {
    const startOfTodayIst = MarketHoursService.getStartOfTodayIst();
    const [allPositions, allStocks] = await Promise.all([
      this._positionRepo.findAllPositionsByUserId(userId),
      this._stockRepo.findAll(),
    ]);

    const stocksBySymbol = new Map<string, Stock>();
    for (const stock of allStocks) {
      stocksBySymbol.set(stock.symbol, stock);
    }

    const { active, exitedToday } = HoldingsValuationCalculator.selectHoldings(
      allPositions,
      startOfTodayIst
    );

    const activeQuoteSymbols = [...active, ...exitedToday]
      .filter((pos) => stocksBySymbol.get(pos.symbol)?.isActive !== false)
      .map((pos) => pos.symbol);

    const quotesBySymbol =
      await this._quoteBatchService.fetchQuotes(activeQuoteSymbols);

    const evaluation = HoldingsValuationCalculator.evaluate({
      positions: allPositions,
      quotesBySymbol,
      stocksBySymbol,
      startOfTodayIst,
    });

    return HoldingDTOMapper.toDTO(evaluation);
  }
}
