import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminStockItemDTO,
  UpdateStockStatusDTO,
} from "../../dto/admin/AdminStockDTOs";
import { ILogger } from "../../interface/services/ILogger";
import { IUpdateStockStatusUseCase } from "../../interface/use-cases/admin/IUpdateStockStatusUseCase";
import { AdminStockDTOMapper } from "../../mapper/admin/AdminStockDTOMapper";
import { OrderCancellationService } from "../../services/trading/OrderCancellationService";

/**
 * Updates an instrument's active listing and trading permissions.
 *
 * Enforces coupled domain invariants on `Stock` and automatically cancels
 * all pending Limit/AMO orders (releasing blocked margin and clearing the matching book)
 * whenever an instrument transitions from tradable to non-tradable.
 * 
 * @throws {STOCK_NOT_FOUND} If instrument is not found.
 * @throws {INDEX_CANNOT_BE_TRADABLE} If attempting to mark an `INDEX` instrument as tradable.
 */
export class UpdateStockStatusUseCase implements IUpdateStockStatusUseCase {
  constructor(
    private readonly stockRepo: IStockRepository,
    private readonly orderRepo: IOrderRepository,
    private readonly orderCancellationService: OrderCancellationService,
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
    }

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
}
