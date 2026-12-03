import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { IWatchlistRepository } from "../../../domain/repositories/watchlist/IWatchlistRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminStockItemDTO,
  UpdateStockStatusDTO,
} from "../../dto/admin/AdminStockDTOs";
import { IInstrumentStatusBroadcaster } from "../../interface/services/IInstrumentStatusBroadcaster";
import { ILogger } from "../../interface/services/ILogger";
import {
  IMarketDepthReader,
  IMarketQuoteReader,
} from "../../interface/services/IMarketDataService";
import { IUpdateStockStatusUseCase } from "../../interface/use-cases/admin/IUpdateStockStatusUseCase";
import { ISquareOffPositionUseCase } from "../../interface/use-cases/trading/ISquareOffPositionUseCase";
import { AdminStockDTOMapper } from "../../mapper/admin/AdminStockDTOMapper";
import { MarketHoursService } from "../../services/trading/MarketHoursService";
import { OrderCancellationService } from "../../services/trading/OrderCancellationService";

/**
 * Updates an instrument's active listing and trading permissions.
 *
 * Lifecycle & safety rules:
 * - Activating or deactivating an instrument (`isActive` change) is restricted to off-market
 *   hours when `enforceMarketHours` is enabled; emergency `isTradable` toggles remain allowed 24/7.
 * - When an instrument is deactivated (`isActive: false`), all user watchlist entries for that
 *   instrument are removed while delivery (CNC) holdings remain preserved.
 * - Whenever an instrument transitions from tradable to non-tradable, all pending Limit/AMO orders
 *   are cancelled and open intraday (MIS) positions are immediately squared off.
 * 
 * @throws {STOCK_NOT_FOUND} If instrument is not found.
 * @throws {STOCK_STATUS_CHANGE_NOT_ALLOWED_DURING_MARKET} If attempting to activate/deactivate during live market hours.
 * @throws {INDEX_CANNOT_BE_TRADABLE} If attempting to mark an `INDEX` instrument as tradable.
 */
export class UpdateStockStatusUseCase implements IUpdateStockStatusUseCase {
  constructor(
    private readonly stockRepo: IStockRepository,
    private readonly orderRepo: IOrderRepository,
    private readonly positionRepo: IPositionRepository,
    private readonly watchlistRepo: IWatchlistRepository,
    private readonly orderCancellationService: OrderCancellationService,
    private readonly squareOffUseCase: ISquareOffPositionUseCase,
    private readonly statusBroadcaster: IInstrumentStatusBroadcaster,
    private readonly quoteReader: IMarketQuoteReader,
    private readonly depthReader: IMarketDepthReader,
    private readonly logger: ILogger,
    private readonly enforceMarketHours: boolean
  ) {}

  async execute(dto: UpdateStockStatusDTO): Promise<AdminStockItemDTO> {
    const stock = await this.stockRepo.findById(dto.stockId);
    if (!stock) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    const isChangingActiveStatus =
      dto.isActive !== undefined && dto.isActive !== stock.isActive;
    if (isChangingActiveStatus) {
      const marketStatus = MarketHoursService.getMarketStatus(
        this.enforceMarketHours
      );
      if (marketStatus.enforceMarketHours && marketStatus.isOpen) {
        throw new AppError(
          ErrorCodes.STOCK_STATUS_CHANGE_NOT_ALLOWED_DURING_MARKET
        );
      }
    }

    const wasActive = stock.isActive;
    const wasTradable = stock.isTradable;
    const frozenDeactivatedPrice =
      wasActive && dto.isActive === false
        ? await this.resolveFrozenDeactivationPrice(stock.symbol)
        : undefined;

    stock.updateStatus(dto.isActive, dto.isTradable, frozenDeactivatedPrice);
    const updated = await this.stockRepo.update(stock);

    if (wasActive && !updated.isActive) {
      await this.removeInstrumentFromWatchlists(updated.id, updated.symbol);
    }

    if (wasTradable && !updated.isTradable) {
      await this.cancelPendingOrdersForInstrument(
        updated.id,
        updated.symbol,
        updated.isActive
      );
      await this.squareOffOpenMisPositionsForInstrument(
        updated.id,
        updated.symbol
      );
    }

    // Broadcast after DB cleanup settles so clients invalidating caches see consistent state
    this.statusBroadcaster.broadcastStatusChange({
      stockId: updated.id,
      symbol: updated.symbol,
      isActive: updated.isActive,
      isTradable: updated.isTradable,
      timestamp: Date.now(),
    });

    const orderCount = await this.stockRepo.countOrdersByStockId(updated.id);

    return AdminStockDTOMapper.toItemDTO(updated, orderCount === 0);
  }

  private async resolveFrozenDeactivationPrice(
    symbol: string
  ): Promise<number | null> {
    try {
      const quote = await this.quoteReader.getQuote(symbol);
      if (quote?.ltp && quote.ltp > 0) {
        return quote.ltp;
      }

      const depth = await this.depthReader.getMarketDepth(symbol);
      if (depth?.ltp && depth.ltp > 0) {
        return depth.ltp;
      }
      if (depth?.close && depth.close > 0) {
        return depth.close;
      }
    } catch (err) {
      this.logger.warn(
        { err, symbol },
        "Failed to resolve live quote snapshot during instrument deactivation"
      );
    }
    return null;
  }

  private async removeInstrumentFromWatchlists(
    stockId: string,
    symbol: string
  ): Promise<void> {
    try {
      const removedCount = await this.watchlistRepo.deleteByStockId(stockId);
      if (removedCount > 0) {
        this.logger.info(
          { stockId, symbol, removedCount },
          "Removed deactivated instrument from user watchlists"
        );
      }
    } catch (err) {
      this.logger.error(
        { err, stockId, symbol },
        "Failed to remove deactivated instrument from user watchlists"
      );
    }
  }

  private async cancelPendingOrdersForInstrument(
    stockId: string,
    symbol: string,
    isActive: boolean
  ): Promise<void> {
    const pendingOrders = await this.orderRepo.findPendingOrdersByStockId(stockId);
    if (pendingOrders.length === 0) {
      return;
    }

    const reason = isActive
      ? "Instrument trading disabled by administrator."
      : "Instrument deactivated by administrator.";

    let cancelledCount = 0;
    for (const order of pendingOrders) {
      try {
        await this.orderCancellationService.cancelOrder(order, reason);
        cancelledCount++;
      } catch (err) {
        this.logger.error(
          { err, orderId: order.id, symbol },
          "Failed to auto-cancel pending order after instrument trading halt"
        );
      }
    }

    this.logger.info(
      { stockId, symbol, totalPending: pendingOrders.length, cancelledCount },
      "Processed pending order cancellations after instrument trading disablement"
    );
  }

  private async squareOffOpenMisPositionsForInstrument(
    stockId: string,
    symbol: string
  ): Promise<void> {
    const openMisPositions =
      await this.positionRepo.findOpenMisPositionsByStockId(stockId);
    if (openMisPositions.length === 0) {
      return;
    }

    let squaredOffCount = 0;
    for (const position of openMisPositions) {
      try {
        await this.squareOffUseCase.execute({
          userId: position.userId,
          positionId: position.id,
          forceImmediate: true,
        });
        squaredOffCount++;
      } catch (err) {
        this.logger.error(
          { err, positionId: position.id, userId: position.userId, symbol },
          "Failed to auto-square-off open MIS position after instrument trading halt"
        );
      }
    }

    this.logger.info(
      { stockId, symbol, totalOpenMis: openMisPositions.length, squaredOffCount },
      "Processed open MIS position square-offs after instrument trading disablement"
    );
  }
}
