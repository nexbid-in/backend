import { Order, OrderSide, OrderStatus, OrderType, ProductType } from "../../../domain/entities/trading/Order";
import { PositionSide } from "../../../domain/entities/trading/Position";
import { IStockRepository } from "../../../domain/repositories/stock/IStockRepository";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { PositionsValuationCalculator } from "../../../domain/services/trading/PositionsValuationCalculator";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  PositionResponseDTO,
  SquareOffPositionRequestDTO,
} from "../../dto/trading/PositionDTOs";
import { IIdGenerator } from "../../interface/services/IIdGenerator";
import { ISquareOffPositionUseCase } from "../../interface/use-cases/trading/ISquareOffPositionUseCase";
import { PositionDTOMapper } from "../../mapper/trading/PositionDTOMapper";
import { MarketHoursService } from "../../services/trading/MarketHoursService";
import { OrderExecutionService } from "../../services/trading/OrderExecutionService";
import { OrderPricingService } from "../../services/trading/OrderPricingService";

/**
 * Squares off an open position by placing an opposing market order (SELL for LONG, BUY for SHORT)
 * to close out net quantity exposure.
 *
 * For deactivated CNC holdings (`stock.isActive === false`), settles the exit immediately
 * at the frozen `stock.deactivatedPrice` snapshot regardless of market hours.
 * 
 * @throws {POSITION_NOT_FOUND} If position does not exist or belongs to another user.
 * @throws {POSITION_ALREADY_CLOSED} If net open quantity is already zero.
 * @throws {STOCK_NOT_TRADABLE} If attempting to exit an active CNC holding whose trading is halted.
 */
export class SquareOffPositionUseCase implements ISquareOffPositionUseCase {
  constructor(
    private readonly positionRepo: IPositionRepository,
    private readonly orderRepo: IOrderRepository,
    private readonly tradeRepo: ITradeRepository,
    private readonly stockRepo: IStockRepository,
    private readonly pricingService: OrderPricingService,
    private readonly executionService: OrderExecutionService,
    private readonly idGenerator: IIdGenerator,
    private readonly enforceMarketHours: boolean
  ) {}

  async execute(dto: SquareOffPositionRequestDTO): Promise<PositionResponseDTO> {
    const position = await this.positionRepo.findById(dto.positionId);
    if (!position || position.userId !== dto.userId) {
      throw new AppError(ErrorCodes.POSITION_NOT_FOUND);
    }

    if (!position.isOpen()) {
      throw new AppError(ErrorCodes.POSITION_ALREADY_CLOSED);
    }

    const stock = await this.stockRepo.findById(position.stockId);
    const isDeactivatedCncExit =
      position.productType === ProductType.CNC &&
      stock !== null &&
      !stock.isActive;

    if (
      position.productType === ProductType.CNC &&
      stock !== null &&
      stock.isActive &&
      !stock.isTradable
    ) {
      throw new AppError(ErrorCodes.STOCK_NOT_TRADABLE);
    }

    const marketStatus = MarketHoursService.getMarketStatus(
      dto.forceImmediate || isDeactivatedCncExit ? false : this.enforceMarketHours
    );
    const isAmo = marketStatus.enforceMarketHours ? !marketStatus.isOpen : false;
    const opposingSide =
      position.side === PositionSide.LONG ? OrderSide.SELL : OrderSide.BUY;

    const exitPrice = isDeactivatedCncExit
      ? stock.deactivatedPrice && stock.deactivatedPrice > 0
        ? stock.deactivatedPrice
        : position.averagePrice
      : await this.pricingService.resolveMarketPrice(
          position.symbol,
          opposingSide,
          position.averagePrice
        );

    let squareOffOrder = Order.create({
      id: this.idGenerator.generate("ORD"),
      userId: dto.userId,
      stockId: position.stockId,
      symbol: position.symbol,
      side: opposingSide,
      orderType: OrderType.MARKET,
      productType: position.productType,
      status: OrderStatus.PENDING,
      quantity: position.quantity,
      blockedMargin: 0,
      isAmo,
    });

    squareOffOrder = await this.orderRepo.save(squareOffOrder);

    await this.executionService.dispatchOrder(
      squareOffOrder,
      exitPrice,
      marketStatus
    );

    const [updatedPosition, todayTrades] = await Promise.all([
      this.positionRepo.findById(position.id),
      this.tradeRepo.findByUserId(dto.userId, {
        from: MarketHoursService.getStartOfTodayIst(),
        symbol: position.symbol,
        productType: position.productType,
      }),
    ]);

    const evaluated = PositionsValuationCalculator.evaluateSinglePosition(
      updatedPosition ?? position,
      todayTrades,
      exitPrice
    );

    return PositionDTOMapper.toItemDTO(evaluated);
  }
}
