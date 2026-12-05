import crypto from "crypto";
import { Order, OrderSide } from "../../../domain/entities/trading/Order";
import { Position, PositionSide } from "../../../domain/entities/trading/Position";
import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { MarginCalculatorService } from "./MarginCalculatorService";
import { MarketHoursService } from "./MarketHoursService";

export interface PositionFillResult {
  isClosingPosition: boolean;
  prevAvgPrice: number;
  closedQty: number;
  incrementalPnL: number;
}

/**
 * Application service for updating position lot quantities, weighted average prices,
 * and realized P&L when an order execution fill occurs.
 */
export class PositionFillService {
  constructor(
    private readonly _positionRepo: IPositionRepository,
    private readonly _marginCalculator: MarginCalculatorService
  ) {}

  async applyOrderFill(
    order: Order,
    fillPrice: number
  ): Promise<PositionFillResult> {
    let position = await this._positionRepo.findByUserAndSymbol(
      order.userId,
      order.symbol,
      order.productType
    );

    const isNewPosition = !position;

    if (!position) {
      position = Position.create({
        id: crypto.randomUUID(),
        userId: order.userId,
        stockId: order.stockId,
        symbol: order.symbol,
        productType: order.productType,
      });
    } else if (
      !position.isOpen() &&
      position.updatedAt < MarketHoursService.getStartOfTodayIst()
    ) {
      position.resetSessionCounters();
    }

    const isClosingPosition =
      (position.side === PositionSide.LONG && order.side === OrderSide.SELL) ||
      (position.side === PositionSide.SHORT && order.side === OrderSide.BUY);

    const prevAvgPrice = position.averagePrice;
    const closedQty = isClosingPosition
      ? Math.min(position.quantity, order.quantity)
      : 0;
    const incrementalPnL = position.applyFill(
      order.side,
      order.quantity,
      fillPrice
    );

    if (this._marginCalculator.getLeverage(order.productType) > 1) {
      const remainingMargin = position.isOpen()
        ? this._marginCalculator.calculateRequiredMargin(
            order.productType,
            position.quantity,
            position.averagePrice
          )
        : 0;
      position.updateBlockedMargin(remainingMargin);
    }

    if (isNewPosition) {
      await this._positionRepo.save(position);
    } else {
      await this._positionRepo.update(position);
    }

    return {
      isClosingPosition,
      prevAvgPrice,
      closedQty,
      incrementalPnL,
    };
  }
}
