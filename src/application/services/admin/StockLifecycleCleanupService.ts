import { Stock } from "../../../domain/entities/Stock";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { IWatchlistRepository } from "../../../domain/repositories/watchlist/IWatchlistRepository";
import { ILogger } from "../../interface/services/ILogger";
import { ISquareOffPositionUseCase } from "../../interface/use-cases/trading/ISquareOffPositionUseCase";
import { OrderCancellationService } from "../trading/OrderCancellationService";

/**
 * Executes downstream user and trading cleanup when an instrument's status transitions:
 * - Removes deactivated instruments (`isActive: false`) from all users' watchlists.
 * - Cancels pending Limit/AMO orders and immediately squares off open intraday (MIS)
 *   positions when an instrument transitions from tradable to non-tradable.
 */
export class StockLifecycleCleanupService {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _positionRepo: IPositionRepository,
    private readonly _watchlistRepo: IWatchlistRepository,
    private readonly _orderCancellationService: OrderCancellationService,
    private readonly _squareOffUseCase: ISquareOffPositionUseCase,
    private readonly _logger: ILogger
  ) {}

  async handleStatusTransition(params: {
    stock: Stock;
    wasActive: boolean;
    wasTradable: boolean;
  }): Promise<void> {
    const { stock, wasActive, wasTradable } = params;

    if (wasActive && !stock.isActive) {
      await this.removeFromWatchlists(stock.id, stock.symbol);
    }

    if (wasTradable && !stock.isTradable) {
      await this.cancelPendingOrders(stock.id, stock.symbol, stock.isActive);
      await this.squareOffOpenMisPositions(stock.id, stock.symbol);
    }
  }

  private async removeFromWatchlists(
    stockId: string,
    symbol: string
  ): Promise<void> {
    try {
      const removedCount = await this._watchlistRepo.deleteByStockId(stockId);
      if (removedCount > 0) {
        this._logger.info(
          { stockId, symbol, removedCount },
          "Removed deactivated instrument from user watchlists"
        );
      }
    } catch (err) {
      this._logger.error(
        { err, stockId, symbol },
        "Failed to remove deactivated instrument from user watchlists"
      );
    }
  }

  private async cancelPendingOrders(
    stockId: string,
    symbol: string,
    isActive: boolean
  ): Promise<void> {
    const pendingOrders =
      await this._orderRepo.findPendingOrdersByStockId(stockId);
    if (pendingOrders.length === 0) {
      return;
    }

    const reason = isActive
      ? "Instrument trading disabled by administrator."
      : "Instrument deactivated by administrator.";

    let cancelledCount = 0;
    for (const order of pendingOrders) {
      try {
        await this._orderCancellationService.cancelOrder(order, reason);
        cancelledCount++;
      } catch (err) {
        this._logger.error(
          { err, orderId: order.id, symbol },
          "Failed to auto-cancel pending order after instrument trading halt"
        );
      }
    }

    this._logger.info(
      { stockId, symbol, totalPending: pendingOrders.length, cancelledCount },
      "Processed pending order cancellations after instrument trading disablement"
    );
  }

  private async squareOffOpenMisPositions(
    stockId: string,
    symbol: string
  ): Promise<void> {
    const openMisPositions =
      await this._positionRepo.findOpenMisPositionsByStockId(stockId);
    if (openMisPositions.length === 0) {
      return;
    }

    let squaredOffCount = 0;
    for (const position of openMisPositions) {
      try {
        await this._squareOffUseCase.execute({
          userId: position.userId,
          positionId: position.id,
          forceImmediate: true,
        });
        squaredOffCount++;
      } catch (err) {
        this._logger.error(
          { err, positionId: position.id, userId: position.userId, symbol },
          "Failed to auto-square-off open MIS position after instrument trading halt"
        );
      }
    }

    this._logger.info(
      {
        stockId,
        symbol,
        totalOpenMis: openMisPositions.length,
        squaredOffCount,
      },
      "Processed open MIS position square-offs after instrument trading disablement"
    );
  }
}
