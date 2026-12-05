import { Order } from "../../../domain/entities/trading/Order";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IOrderMatchingEngine } from "../../interface/services/IOrderMatchingEngine";
import { OrderMarginService } from "./OrderMarginService";

/**
 * Application service for cancelling pending orders, removing them from
 * the matching engine order book, and releasing blocked margin collateral.
 */
export class OrderCancellationService {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _marginService: OrderMarginService,
    private readonly _matchingEngine: IOrderMatchingEngine
  ) {}

  async cancelOrder(order: Order, reason?: string): Promise<Order> {
    if (!order.canBeCancelled()) {
      throw new AppError(ErrorCodes.ORDER_CANNOT_BE_CANCELLED);
    }

    order.markCancelled(reason);
    await this._orderRepo.update(order);

    this._matchingEngine.removeOrderFromBook(order.id, order.symbol);

    if (order.blockedMargin > 0) {
      await this._marginService.releaseMargin(order.userId, order.blockedMargin);
    }

    return order;
  }
}
