import { Stock } from "../../../domain/entities/Stock";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { HoldingsValuationCalculator } from "../../../domain/services/trading/HoldingsValuationCalculator";
import { PositionsValuationCalculator } from "../../../domain/services/trading/PositionsValuationCalculator";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { DashboardOverviewResponseDTO } from "../../dto/dashboard/DashboardOverviewDTO";
import { IGetDashboardOverviewUseCase } from "../../interface/use-cases/dashboard/IGetDashboardOverviewUseCase";
import { DashboardOverviewDTOMapper } from "../../mapper/dashboard/DashboardOverviewDTOMapper";
import { MarketQuoteBatchService } from "../../services/market/MarketQuoteBatchService";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Aggregates user profile, wallet balances, active portfolio holdings,
 * intraday positions, and current market operating state into the unified trader dashboard.
 * 
 * @throws {USER_NOT_FOUND} If user profile does not exist.
 */
export class GetDashboardOverviewUseCase
  implements IGetDashboardOverviewUseCase
{
  constructor(
    private readonly _userRepo: IUserRepository,
    private readonly _walletRepo: IWalletRepository,
    private readonly _positionRepo: IPositionRepository,
    private readonly _tradeRepo: ITradeRepository,
    private readonly _stockRepo: IStockRepository,
    private readonly _quoteBatchService: MarketQuoteBatchService,
    private readonly _enforceMarketHours: boolean
  ) {}

  async execute(userId: string): Promise<DashboardOverviewResponseDTO> {
    const startOfTodayIst = MarketHoursService.getStartOfTodayIst();

    const [user, wallet, allPositions, todayTrades, allStocks] = await Promise.all([
      this._userRepo.findById(userId),
      this._walletRepo.findOrCreateByUserId(userId),
      this._positionRepo.findAllPositionsByUserId(userId),
      this._tradeRepo.findByUserId(userId, { from: startOfTodayIst }),
      this._stockRepo.findAll(),
    ]);

    const stocksBySymbol = new Map<string, Stock>();
    for (const stock of allStocks) {
      stocksBySymbol.set(stock.symbol, stock);
    }

    if (!user) {
      throw new AppError(ErrorCodes.NOT_FOUND);
    }

    if (user.isBlocked) {
      throw new AppError(ErrorCodes.ACCOUNT_BLOCKED);
    }

    const marketStatus = MarketHoursService.getMarketStatus(
      this._enforceMarketHours
    );

    const { active: activeHoldings } =
      HoldingsValuationCalculator.selectHoldings(allPositions, startOfTodayIst);
    const sessionMisPositions =
      PositionsValuationCalculator.selectSessionPositions(
        allPositions,
        startOfTodayIst
      );
    const openMisPositions = sessionMisPositions.filter((pos) => pos.isOpen());

    const quotesBySymbol = await this._quoteBatchService.fetchQuotes(
      [
        ...activeHoldings.filter(
          (pos) => stocksBySymbol.get(pos.symbol)?.isActive !== false
        ),
        ...openMisPositions,
      ].map((pos) => pos.symbol)
    );

    const holdingsEvaluation = HoldingsValuationCalculator.evaluate({
      positions: allPositions,
      quotesBySymbol,
      stocksBySymbol,
      startOfTodayIst,
      includeExited: false,
    });

    const positionsEvaluation = PositionsValuationCalculator.evaluate({
      sessionPositions: sessionMisPositions,
      todayTrades,
      quotesBySymbol,
    });

    return DashboardOverviewDTOMapper.toDTO({
      user,
      wallet,
      marketStatus,
      holdingsSummary: holdingsEvaluation.summary,
      positionsSummary: positionsEvaluation.summary,
    });
  }
}
