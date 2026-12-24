import { Order } from "../../../domain/entities/trading/Order";

/**
 * Abstraction for the in-memory trading order book and execution engine.
 * Maintains resting limit orders and executes immediate market or matched lot fills.
 */
export interface IOrderMatchingEngine {
  addOrderToBook(order: Order): void;
  removeOrderFromBook(orderId: string, symbol: string): void;
  executeOrder(order: Order, fillPrice: number): Promise<Order>;
}
