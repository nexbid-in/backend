import { Order, OrderStatus } from "../../entities/trading/Order";

export interface IOrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<Order>;
  update(order: Order): Promise<Order>;
  findPendingOrders(): Promise<Order[]>;
  /**
   * Retrieves all pending orders (Limit and AMO) associated with a specific instrument,
   * used to automatically cancel open orders when trading is disabled for that instrument.
   */
  findPendingOrdersByStockId(stockId: string): Promise<Order[]>;
  /**
   * Retrieves pending After Market Orders (AMO) placed outside regular exchange hours,
   * eligible for submission to the matching book upon morning market open.
   */
  findPendingAmoOrders(): Promise<Order[]>;

  /**
   * Retrieves active Day orders pending cancellation at the close of the current trading session.
   */
  findPendingDayOrders(beforeDate?: Date): Promise<Order[]>;
  findByUserId(userId: string, status?: OrderStatus, sessionStart?: Date): Promise<Order[]>;
}
