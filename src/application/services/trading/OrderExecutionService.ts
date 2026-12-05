import { Order, OrderType } from "../../../domain/entities/trading/Order";
import { IMarketStreamService } from "../../interface/services/IMarketDataService";
import { IOrderMatchingEngine } from "../../interface/services/IOrderMatchingEngine";
import { MarketStatusInfo } from "./MarketHoursService";

/**
 * Dispatches validated orders for immediate matching engine fulfillment or resting order-book placement.
 */
export class OrderExecutionService {
  constructor(
    private readonly _matchingEngine: IOrderMatchingEngine,
    private readonly _marketStream: IMarketStreamService
  ) {}

  async dispatchOrder(
    order: Order,
    referencePrice: number,
    marketStatus: MarketStatusInfo
  ): Promise<Order> {
    const canExecuteImmediately =
      order.orderType === OrderType.MARKET &&
      !order.isAmo &&
      (!marketStatus.enforceMarketHours || marketStatus.isOpen);

    if (canExecuteImmediately) {
      return await this._matchingEngine.executeOrder(order, referencePrice);
    }

    this._matchingEngine.addOrderToBook(order);
    await this._marketStream.subscribe([order.symbol]);
    return order;
  }
}
