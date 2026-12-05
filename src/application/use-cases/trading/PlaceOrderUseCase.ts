import { Order, OrderStatus, OrderType } from "../../../domain/entities/trading/Order";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { OrderResponseDTO, PlaceOrderRequestDTO } from "../../dto/trading/OrderDTOs";
import { IIdGenerator } from "../../interface/services/IIdGenerator";
import { IPlaceOrderUseCase } from "../../interface/use-cases/trading/IPlaceOrderUseCase";
import { OrderResponseMapper } from "../../mapper/trading/OrderResponseMapper";
import { MarketHoursService } from "../../services/trading/MarketHoursService";
import { OrderExecutionService } from "../../services/trading/OrderExecutionService";
import { OrderMarginService } from "../../services/trading/OrderMarginService";
import { OrderPricingService } from "../../services/trading/OrderPricingService";
import { OrderRejectionService } from "../../services/trading/OrderRejectionService";
import { TradeValidationService } from "../../services/trading/TradeValidationService";

/**
 * Orchestrates order validation, reference price resolution, wallet margin hold,
 * and dispatching to the order matching engine or limit order book.
 * 
 * @throws {STOCK_NOT_FOUND} If the instrument does not exist in the directory.
 * @throws {STOCK_NOT_TRADABLE} If the instrument is not eligible for trading (`isTradable === false`).
 * @throws {MARKET_CLOSED} If trading outside regular exchange operating hours (when enforceMarketHours is enabled).
 * @throws {MIS_NOT_ALLOWED} If placing an intraday MIS order past the 15:20 IST cutoff.
 * @throws {INSUFFICIENT_FUNDS} If user available wallet collateral is less than required margin.
 * @throws {INSUFFICIENT_HOLDINGS} If placing a CNC sell order with insufficient delivery holdings.
 */
export class PlaceOrderUseCase implements IPlaceOrderUseCase {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _stockRepo: IStockRepository,
    private readonly _validationService: TradeValidationService,
    private readonly _pricingService: OrderPricingService,
    private readonly _marginService: OrderMarginService,
    private readonly _executionService: OrderExecutionService,
    private readonly _rejectionService: OrderRejectionService,
    private readonly _idGenerator: IIdGenerator,
    private readonly _enforceMarketHours: boolean
  ) {}

  async execute(dto: PlaceOrderRequestDTO): Promise<OrderResponseDTO> {
    const cleanSymbol = dto.symbol.toUpperCase().trim();
    const marketStatus = MarketHoursService.getMarketStatus(
      this._enforceMarketHours
    );

    const stock = await this._stockRepo.findBySymbol(cleanSymbol);
    if (!stock) {
      throw new AppError(ErrorCodes.STOCK_NOT_FOUND);
    }

    let order: Order | null = null;
    let blockedMargin = 0;

    try {
      await this._validationService.validateOrderPlacement(
        dto,
        cleanSymbol,
        marketStatus,
        stock
      );

      const referencePrice = await this._pricingService.resolveReferencePrice(
        dto,
        cleanSymbol
      );

      blockedMargin = await this._marginService.validateAndHoldMargin(
        dto,
        cleanSymbol,
        referencePrice
      );

      order = Order.create({
        id: this._idGenerator.generate("ORD"),
        userId: dto.userId,
        stockId: stock.id,
        symbol: cleanSymbol,
        side: dto.side,
        orderType: dto.orderType,
        productType: dto.productType,
        status: OrderStatus.PENDING,
        quantity: dto.quantity,
        price: dto.orderType === OrderType.LIMIT ? dto.price : null,
        triggerPrice: dto.triggerPrice ?? null,
        blockedMargin,
        isAmo: dto.isAmo ?? false,
      });

      order = await this._orderRepo.save(order);

      order = await this._executionService.dispatchOrder(
        order,
        referencePrice,
        marketStatus
      );

      return OrderResponseMapper.toDTO(order);
    } catch (err: unknown) {
      await this._rejectionService.handlePlacementFailure({
        dto,
        stockId: stock.id,
        cleanSymbol,
        existingOrder: order,
        blockedMargin,
        error: err,
      });

      throw err;
    }
  }
}
