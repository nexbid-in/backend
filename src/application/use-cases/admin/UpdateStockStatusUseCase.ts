import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminStockItemDTO,
  UpdateStockStatusDTO,
} from "../../dto/admin/AdminStockDTOs";
import { IInstrumentStatusBroadcaster } from "../../interface/services/IInstrumentStatusBroadcaster";
import { IUpdateStockStatusUseCase } from "../../interface/use-cases/admin/IUpdateStockStatusUseCase";
import { AdminStockDTOMapper } from "../../mapper/admin/AdminStockDTOMapper";
import { StockLifecycleCleanupService } from "../../services/admin/StockLifecycleCleanupService";
import { StockPriceSnapshotService } from "../../services/admin/StockPriceSnapshotService";
import { MarketHoursService } from "../../services/trading/MarketHoursService";

/**
 * Orchestrates instrument listing (`isActive`) and trading eligibility (`isTradable`) updates.
 *
 * - Restricts `isActive` transitions to off-market hours when `enforceMarketHours` is enabled.
 * - Captures a frozen price snapshot before deactivation via `StockPriceSnapshotService`.
 * - Delegates watchlist/order/MIS cleanup to `StockLifecycleCleanupService`.
 * - Broadcasts `INSTRUMENT_STATUS` changes to connected clients after state settles.
 *
 * @throws {STOCK_NOT_FOUND} If instrument is not found.
 * @throws {STOCK_STATUS_CHANGE_NOT_ALLOWED_DURING_MARKET} If attempting to activate/deactivate during live market hours.
 * @throws {INDEX_CANNOT_BE_TRADABLE} If attempting to mark an `INDEX` instrument as tradable.
 */
export class UpdateStockStatusUseCase implements IUpdateStockStatusUseCase {
  constructor(
    private readonly _stockRepo: IStockRepository,
    private readonly _priceSnapshotService: StockPriceSnapshotService,
    private readonly _lifecycleCleanupService: StockLifecycleCleanupService,
    private readonly _statusBroadcaster: IInstrumentStatusBroadcaster,
    private readonly _enforceMarketHours: boolean
  ) {}

  async execute(dto: UpdateStockStatusDTO): Promise<AdminStockItemDTO> {
    const stock = await this._stockRepo.findById(dto.stockId);
    if (!stock) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    const isChangingActiveStatus =
      dto.isActive !== undefined && dto.isActive !== stock.isActive;
    if (isChangingActiveStatus) {
      const marketStatus = MarketHoursService.getMarketStatus(
        this._enforceMarketHours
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
        ? await this._priceSnapshotService.resolveFrozenPrice(stock.symbol)
        : undefined;

    stock.updateStatus(dto.isActive, dto.isTradable, frozenDeactivatedPrice);
    const updated = await this._stockRepo.update(stock);

    await this._lifecycleCleanupService.handleStatusTransition({
      stock: updated,
      wasActive,
      wasTradable,
    });

    // Broadcast after DB cleanup settles so clients invalidating caches see consistent state
    this._statusBroadcaster.broadcastStatusChange({
      stockId: updated.id,
      symbol: updated.symbol,
      isActive: updated.isActive,
      isTradable: updated.isTradable,
      timestamp: Date.now(),
    });

    const orderCount = await this._stockRepo.countOrdersByStockId(updated.id);

    return AdminStockDTOMapper.toItemDTO(updated, orderCount === 0);
  }
}
