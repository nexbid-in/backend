import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminStockItemDTO,
  UpdateStockStatusDTO,
} from "../../dto/admin/AdminStockDTOs";
import { IInstrumentStatusBroadcaster } from "../../interface/services/IInstrumentStatusBroadcaster";
import { ILogger } from "../../interface/services/ILogger";
import { IUpdateStockStatusUseCase } from "../../interface/use-cases/admin/IUpdateStockStatusUseCase";
import { ISquareOffPositionUseCase } from "../../interface/use-cases/trading/ISquareOffPositionUseCase";
import { AdminStockDTOMapper } from "../../mapper/admin/AdminStockDTOMapper";
import { OrderCancellationService } from "../../services/trading/OrderCancellationService";

/**
 * Updates an instrument's active listing and trading permissions.
 *
 * Enforces coupled domain invariants on `Stock`, and whenever an instrument transitions
 * from tradable to non-tradable:
 * 1. Cancels all pending Limit/AMO orders (releasing blocked margin and clearing the matching book).
 * 2. Immediately squares off all open intraday (MIS) positions to prevent stranded leveraged margin
 *    (delivery CNC holdings remain untouched).
 * 
 * @throws {STOCK_NOT_FOUND} If instrument is not found.
 * @throws {INDEX_CANNOT_BE_TRADABLE} If attempting to mark an `INDEX` instrument as tradable.
 */
export class UpdateStockStatusUseCase implements IUpdateStockStatusUseCase {
  constructor(
    private readonly stockRepo: IStockRepository,
    private readonly orderRepo: IOrderRepository,
    private readonly positionRepo: IPositionRepository,
    private readonly orderCancellationService: OrderCancellationService,
    private readonly squareOffUseCase: ISquareOffPositionUseCase,
    private readonly statusBroadcaster: IInstrumentStatusBroadcaster,
    private readonly logger: ILogger
  ) {}

  async execute(dto: UpdateStockStatusDTO): Promise<AdminStockItemDTO> {
    const stock = await this.stockRepo.findById(dto.stockId);
    if (!stock) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    const wasTradable = stock.isTradable;
    stock.updateStatus(dto.isActive, dto.isTradable);
    const updated = await this.stockRepo.update(stock);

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
