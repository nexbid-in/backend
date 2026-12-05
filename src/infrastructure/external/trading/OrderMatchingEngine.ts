import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { ILogger } from "../../../application/interface/services/ILogger";
import { IMarketStreamService } from "../../../application/interface/services/IMarketDataService";
import { IOrderMatchingEngine } from "../../../application/interface/services/IOrderMatchingEngine";
import { OrderTradeExecutionService } from "../../../application/services/trading/OrderTradeExecutionService";
import { Order, OrderSide } from "../../../domain/entities/trading/Order";
import { MarketTick } from "../../../domain/entities/market/MarketTick";

/**
 * In-memory virtual order matching engine for resting limit orders.
 *
 * Maintains a live limit order book hydrated from persistent storage on startup:
 * - Listens to incoming real-time market ticks and evaluates limit price crossing triggers.
 * - Enforces best-execution price improvement:
 *   - BUY limit: fills at `min(limitPrice, tickLtp)` when `tickLtp <= limitPrice`
 *   - SELL limit: fills at `max(limitPrice, tickLtp)` when `tickLtp >= limitPrice`
 * - Employs `executingOrderIds` as an in-memory concurrency mutex to prevent double-execution
 *   races during burst tick arrivals while an asynchronous database transaction is pending.
 */
export class OrderMatchingEngine implements IOrderMatchingEngine {
  private orderBook = new Map<string, Order[]>();
  private executingOrderIds = new Set<string>();

  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _marketStream: IMarketStreamService,
    private readonly _tradeExecutionService: OrderTradeExecutionService,
    private readonly _logger: ILogger
  ) {}

  /**
   * Hydrates resting pending orders from the database, subscribes to market feeds,
   * and attaches the tick evaluation listener.
   */
  public async start(): Promise<void> {
    try {
      const pendingOrders = await this._orderRepo.findPendingOrders();
      const symbolsToSubscribe = new Set<string>();

      for (const order of pendingOrders) {
        this.addOrderToBook(order);
        symbolsToSubscribe.add(order.symbol);
      }

      this._logger.info(
        {
          pendingCount: pendingOrders.length,
          symbols: Array.from(symbolsToSubscribe),
        },
        "Virtual Order Matching Engine hydrated in-memory order book from database"
      );

      if (symbolsToSubscribe.size > 0) {
        await this._marketStream.subscribe(Array.from(symbolsToSubscribe));
      }
    } catch (err) {
      this._logger.error(
        { err },
        "Failed to hydrate order book on matching engine startup"
      );
    }

    this._marketStream.onTick((tick) => {
      void this.processTick(tick);
    });
    this._logger.info(
      {},
      "Virtual Order Matching Engine started and listening to market ticks"
    );
  }

  public addOrderToBook(order: Order): void {
    const sym = order.symbol.toUpperCase().trim();
    const existing = this.orderBook.get(sym) ?? [];
    if (!existing.some((o) => o.id === order.id)) {
      existing.push(order);
      this.orderBook.set(sym, existing);
      this._logger.info(
        { orderId: order.id, symbol: sym, price: order.price, side: order.side },
        "Added pending order to in-memory limit order book"
      );
    }
  }

  public removeOrderFromBook(orderId: string, symbol: string): void {
    const sym = symbol.toUpperCase().trim();
    const existing = this.orderBook.get(sym);
    if (!existing) return;

    const filtered = existing.filter((o) => o.id !== orderId);
    if (filtered.length > 0) {
      this.orderBook.set(sym, filtered);
    } else {
      this.orderBook.delete(sym);
    }
  }

  public async executeOrder(order: Order, fillPrice: number): Promise<Order> {
    const executedOrder = await this._tradeExecutionService.executeOrder(
      order,
      fillPrice
    );
    this.removeOrderFromBook(order.id, order.symbol);
    return executedOrder;
  }

  /**
   * Evaluates incoming price ticks against resting limit orders for the symbol.
   * Utilizes `executingOrderIds` to ensure atomicity and prevent race conditions.
   */
  public async processTick(tick: MarketTick): Promise<void> {
    const sym = tick.symbol.toUpperCase().trim();
    const orders = this.orderBook.get(sym);
    if (!orders || orders.length === 0) return;

    for (const order of [...orders]) {
      if (!order.isPending() || !order.price) continue;
      if (this.executingOrderIds.has(order.id)) continue;

      const executionPrice = this.resolveMatchedExecutionPrice(order, tick.ltp);
      if (executionPrice === null) continue;

      this.executingOrderIds.add(order.id);
      this.removeOrderFromBook(order.id, sym);

      try {
        this._logger.info(
          {
            orderId: order.id,
            symbol: sym,
            side: order.side,
            limitPrice: order.price,
            tickLtp: tick.ltp,
            executionPrice,
          },
          "Limit order condition satisfied! Executing trade"
        );
        await this.executeOrder(order, executionPrice);
      } catch (execErr) {
        this._logger.error(
          { execErr, orderId: order.id, symbol: sym },
          "Failed to execute matched limit order"
        );
        this.addOrderToBook(order);
      } finally {
        this.executingOrderIds.delete(order.id);
      }
    }
  }

  private resolveMatchedExecutionPrice(
    order: Order,
    tickLtp: number
  ): number | null {
    if (!order.price) {
      return null;
    }

    if (order.side === OrderSide.BUY && tickLtp <= order.price) {
      return Math.min(order.price, tickLtp);
    }

    if (order.side === OrderSide.SELL && tickLtp >= order.price) {
      return Math.max(order.price, tickLtp);
    }

    return null;
  }
}
