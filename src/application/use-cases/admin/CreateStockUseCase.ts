import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { Stock } from "../../../domain/entities/Stock";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  AdminStockItemDTO,
  CreateStockDTO,
} from "../../dto/admin/AdminStockDTOs";
import { IMarketSymbolRegistry } from "../../interface/services/IMarketSymbolRegistry";
import { INotificationService } from "../../interface/services/INotificationService";
import { ICreateStockUseCase } from "../../interface/use-cases/admin/ICreateStockUseCase";
import { AdminStockDTOMapper } from "../../mapper/admin/AdminStockDTOMapper";
import { StockFeedVerificationService } from "../../services/admin/StockFeedVerificationService";

/**
 * Creates a new tradable instrument in the directory, verifying symbol uniqueness
 * and broker feed availability.
 * 
 * @throws {STOCK_SYMBOL_ALREADY_EXISTS} If an instrument with the same ticker exists.
 * @throws {STOCK_FEED_SYMBOL_ALREADY_EXISTS} If the broker feed ticker is already bound to another instrument.
 * @throws {INVALID_BROKER_FEED_SYMBOL} If the ticker is not recognized by the live market feed.
 */
export class CreateStockUseCase implements ICreateStockUseCase {
  constructor(
    private readonly _stockRepo: IStockRepository,
    private readonly _feedVerificationService: StockFeedVerificationService,
    private readonly _symbolRegistry: IMarketSymbolRegistry,
    private readonly _notificationService?: INotificationService
  ) {}

  async execute(dto: CreateStockDTO): Promise<AdminStockItemDTO> {
    const symbol = dto.symbol.toUpperCase().trim();
    const existing = await this._stockRepo.findBySymbol(symbol);
    if (existing) {
      throw new AppError(ErrorCodes.STOCK_SYMBOL_ALREADY_EXISTS);
    }

    const feedSymbol = dto.feedSymbol?.toUpperCase().trim() || null;
    if (feedSymbol) {
      await this._feedVerificationService.assertUniqueFeedSymbol(feedSymbol);
    }

    await this._feedVerificationService.assertValidFeedSymbol(symbol, feedSymbol);

    const stock = Stock.create({
      symbol,
      name: dto.name.trim(),
      exchange: dto.exchange?.toUpperCase().trim() || "NSE",
      sector: dto.sector?.trim() || null,
      type: dto.type,
      feedSymbol,
      isActive: dto.isActive ?? true,
      isTradable: dto.isTradable,
    });

    const saved = await this._stockRepo.save(stock);

    if (saved.feedSymbol) {
      this._symbolRegistry.register(saved.symbol, saved.feedSymbol);
    }

    if (saved.isActive) {
      await this._notificationService?.notifyAllUsers({
        type: NotificationType.INSTRUMENT_LISTED,
        severity: NotificationSeverity.INFO,
        title: `New Instrument Listed: ${saved.symbol}`,
        message: `${saved.name} (${saved.symbol}) on ${saved.exchange} is now available on NexBid.`,
        metadata: {
          stockId: saved.id,
          symbol: saved.symbol,
          name: saved.name,
          exchange: saved.exchange,
          isTradable: saved.isTradable,
        },
        dedupKey: `stock_listed:${saved.id}`,
      });
    }

    return AdminStockDTOMapper.toItemDTO(saved, true);
  }
}
