import {
  MAX_ACTIVE_PRICE_ALERTS_PER_USER,
  PriceAlert,
} from "../../../domain/entities/alerts/PriceAlert";
import { IPriceAlertRepository } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CreatePriceAlertRequestDTO,
  PriceAlertDTO,
} from "../../dto/alerts/PriceAlertDTOs";
import { IMarketQuoteReader } from "../../interface/services/IMarketDataService";
import { IPriceAlertEvaluator } from "../../interface/services/IPriceAlertEvaluator";
import { ICreatePriceAlertUseCase } from "../../interface/use-cases/alerts/ICreatePriceAlertUseCase";
import { PriceAlertDTOMapper } from "../../mapper/alerts/PriceAlertDTOMapper";

/**
 * Validates instrument existence, enforces per-user active alert caps, seeds the
 * initial observed LTP baseline, and registers new alerts in the real-time evaluator.
 */
export class CreatePriceAlertUseCase implements ICreatePriceAlertUseCase {
  constructor(
    private readonly _alertRepo: IPriceAlertRepository,
    private readonly _stockRepo: IStockRepository,
    private readonly _quoteReader: IMarketQuoteReader,
    private readonly _evaluator: IPriceAlertEvaluator
  ) {}

  async execute(
    userId: string,
    payload: CreatePriceAlertRequestDTO
  ): Promise<{ alert: PriceAlertDTO }> {
    const normalizedSymbol = payload.symbol.toUpperCase().trim();
    const stock = await this._stockRepo.findBySymbol(normalizedSymbol);
    if (!stock || !stock.isActive) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    const activeCount = await this._alertRepo.countActiveByUser(userId);
    if (activeCount >= MAX_ACTIVE_PRICE_ALERTS_PER_USER) {
      throw new AppError(ErrorCodes.PRICE_ALERT_LIMIT_EXCEEDED);
    }

    let currentLtp: number | null = null;
    try {
      const quote = await this._quoteReader.getQuote(stock.symbol);
      currentLtp = quote?.ltp ?? null;
    } catch {
      currentLtp = null;
    }

    const alert = PriceAlert.create({
      userId,
      stockId: stock.id,
      symbol: stock.symbol,
      exchange: payload.exchange?.trim() || stock.exchange,
      condition: payload.condition,
      targetPrice: payload.targetPrice,
      note: payload.note ?? null,
      lastObservedPrice: currentLtp,
    });

    const savedView = await this._alertRepo.create(alert);
    await this._evaluator.registerAlert(savedView.alert);

    return {
      alert: PriceAlertDTOMapper.toDTO(savedView),
    };
  }
}
