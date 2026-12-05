import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { DeleteStockDTO } from "../../dto/admin/AdminStockDTOs";
import { IMarketSymbolRegistry } from "../../interface/services/IMarketSymbolRegistry";
import { IDeleteStockUseCase } from "../../interface/use-cases/admin/IDeleteStockUseCase";

/**
 * Deletes an instrument from the stock directory if it has no associated trade or order history.
 * 
 * @throws {STOCK_NOT_FOUND} If instrument is not found.
 * @throws {CANNOT_DELETE_STOCK_WITH_ORDERS} If the instrument has existing order references.
 */
export class DeleteStockUseCase implements IDeleteStockUseCase {
  constructor(
    private readonly _stockRepo: IStockRepository,
    private readonly _symbolRegistry: IMarketSymbolRegistry
  ) {}

  async execute(dto: DeleteStockDTO): Promise<void> {
    const stock = await this._stockRepo.findById(dto.stockId);
    if (!stock) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    const orderCount = await this._stockRepo.countOrdersByStockId(stock.id);
    if (orderCount > 0) {
      throw new AppError(ErrorCodes.CANNOT_DELETE_STOCK_WITH_ORDERS);
    }

    await this._stockRepo.delete(stock.id);
    this._symbolRegistry.unregister(stock.symbol);
  }
}
