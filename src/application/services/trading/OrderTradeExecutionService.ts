import crypto from "crypto";
import { Order } from "../../../domain/entities/trading/Order";
import { Trade } from "../../../domain/entities/trading/Trade";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { TradeChargesCalculator } from "../../../domain/services/trading/TradeChargesCalculator";
import { Money } from "../../../domain/value-objects/Money";
import { NotificationSeverity, NotificationType } from "../../../domain/entities/notification/Notification";
import { ILogger } from "../../interface/services/ILogger";
import { INotificationService } from "../../interface/services/INotificationService";
import { OrderWalletSettlementService } from "./OrderWalletSettlementService";
import { PositionFillService } from "./PositionFillService";

/**
 * Orchestrates trade execution fulfillment, calculating itemized statutory charges,
 * creating Trade fill records, and coordinating position updates and wallet settlements.
 */
export class OrderTradeExecutionService {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _tradeRepo: ITradeRepository,
    private readonly _positionFillService: PositionFillService,
    private readonly _walletSettlementService: OrderWalletSettlementService,
    private readonly _logger: ILogger,
    private readonly _notificationService?: INotificationService
  ) {}

  async executeOrder(order: Order, fillPrice: number): Promise<Order> {
    if (!order.isPending()) {
      return order;
    }

    this._logger.info(
      { orderId: order.id, symbol: order.symbol, side: order.side, fillPrice },
      "Executing matched order"
    );

    order.markExecuted(fillPrice, order.quantity);
    await this._orderRepo.update(order);

    const fillOutcome = await this._positionFillService.applyOrderFill(
      order,
      fillPrice
    );

    const fillPriceMoney = Money.of(fillPrice);
    const tradeValueMoney = fillPriceMoney.multiply(order.quantity);
    const incrementalPnLMoney = Money.of(fillOutcome.incrementalPnL);

    const charges = TradeChargesCalculator.calculate(
      order.side,
      order.productType,
      order.quantity,
      fillPriceMoney
    );

    const trade = Trade.create({
      id: crypto.randomUUID(),
      orderId: order.id,
      userId: order.userId,
      stockId: order.stockId,
      symbol: order.symbol,
      side: order.side,
      productType: order.productType,
      quantity: order.quantity,
      price: fillPriceMoney,
      tradeValue: tradeValueMoney,
      realizedPnL: incrementalPnLMoney,
      charges,
      executedAt: order.updatedAt,
    });
    await this._tradeRepo.save(trade);

    await this._walletSettlementService.settleExecutedOrder({
      order,
      tradeId: trade.id,
      fillPriceMoney,
      tradeValueMoney,
      incrementalPnLMoney,
      chargesTotal: charges.total,
      isClosingPosition: fillOutcome.isClosingPosition,
      prevAvgPrice: fillOutcome.prevAvgPrice,
      closedQty: fillOutcome.closedQty,
    });

    await this._notificationService?.notifyUser({
      userId: order.userId,
      type: NotificationType.ORDER_EXECUTED,
      severity: NotificationSeverity.SUCCESS,
      title: `Order Executed: ${order.side} ${order.symbol}`,
      message: `Your ${order.productType} ${order.orderType} ${order.side} order for ${order.quantity} shares of ${order.symbol} executed at ₹${fillPrice.toFixed(2)}.`,
      metadata: {
        orderId: order.id,
        tradeId: trade.id,
        symbol: order.symbol,
        side: order.side,
        orderType: order.orderType,
        productType: order.productType,
        quantity: order.quantity,
        fillPrice,
      },
      dedupKey: `order_exec:${order.id}`,
    });

    return order;
  }
}
