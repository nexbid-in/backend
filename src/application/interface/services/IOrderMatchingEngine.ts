import { Order } from "../../../domain/entities/trading/Order";

export interface IOrderMatchingEngine {
  addOrderToBook(order: Order): void;
  removeOrderFromBook(orderId: string, symbol: string): void;
  executeOrder(order: Order, fillPrice: number): Promise<Order>;
}
