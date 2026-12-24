import crypto from "crypto";
import {
  Order,
  OrderSide,
  ProductType,
} from "../../../domain/entities/trading/Order";
import { Wallet } from "../../../domain/entities/Wallet";
import { WalletTransaction } from "../../../domain/entities/WalletTransaction";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { ITradeRepository } from "../../../domain/repositories/trading/ITradeRepository";
import { Money } from "../../../domain/value-objects/Money";
import { TradeCharges } from "../../../domain/value-objects/trading/TradeCharges";
import { MarginCalculatorService } from "./MarginCalculatorService";

export interface ExecutedOrderSettlementContext {
  order: Order;
  tradeId: string;
  fillPriceMoney: Money;
  tradeValueMoney: Money;
  incrementalPnLMoney: Money;
  chargesTotal: Money;
  isClosingPosition: boolean;
  prevAvgPrice: number;
  closedQty: number;
}

type ProductSettlementHandler = (
  wallet: Wallet,
  context: ExecutedOrderSettlementContext
) => Promise<void>;

/**
 * Application service managing wallet balance updates, margin release,
 * and ledger transaction creation upon trade execution.
 */
export class OrderWalletSettlementService {
  private readonly settlementHandlers: Record<ProductType, ProductSettlementHandler>;

  constructor(
    private readonly _walletRepo: IWalletRepository,
    private readonly _marginCalculator: MarginCalculatorService,
    private readonly _tradeRepo: ITradeRepository
  ) {
    this.settlementHandlers = {
      [ProductType.CNC]: (wallet, context) => this.settleCncOrder(wallet, context),
      [ProductType.MIS]: (wallet, context) =>
        this.settleLeveragedIntradayOrder(wallet, context),
    };
  }

  async settleExecutedOrder(
    context: ExecutedOrderSettlementContext
  ): Promise<void> {
    const wallet = await this._walletRepo.findOrCreateByUserId(
      context.order.userId
    );
    const settle = this.settlementHandlers[context.order.productType];
    await settle(wallet, context);
  }

  private async settleCncOrder(
    wallet: Wallet,
    context: ExecutedOrderSettlementContext
  ): Promise<void> {
    const { order, fillPriceMoney, tradeValueMoney, chargesTotal } = context;

    if (order.side === OrderSide.BUY) {
      const totalCost = tradeValueMoney.add(chargesTotal);
      wallet.debitTradeCost(totalCost);

      const tx = WalletTransaction.create({
        id: crypto.randomUUID(),
        walletId: wallet.id,
        userId: wallet.userId,
        referenceId: order.id,
        type: "BUY",
        amount: totalCost.multiply(-1),
        balanceAfter: wallet.balance,
        description: `CNC Buy ${order.quantity} shares of ${order.symbol} @ ₹${fillPriceMoney.toString()} (Charges: ₹${chargesTotal.toString()})`,
      });
      await this._walletRepo.saveWithTransaction(wallet, tx);
      return;
    }

    const netProceeds = tradeValueMoney.subtract(chargesTotal);
    wallet.creditTradeProceeds(netProceeds);

    const tx = WalletTransaction.create({
      id: crypto.randomUUID(),
      walletId: wallet.id,
      userId: wallet.userId,
      referenceId: order.id,
      type: "SELL",
      amount: netProceeds,
      balanceAfter: wallet.balance,
      description: `CNC Sell ${order.quantity} shares of ${order.symbol} @ ₹${fillPriceMoney.toString()} (Charges: ₹${chargesTotal.toString()})`,
    });
    await this._walletRepo.saveWithTransaction(wallet, tx);
  }

  private async settleLeveragedIntradayOrder(
    wallet: Wallet,
    context: ExecutedOrderSettlementContext
  ): Promise<void> {
    const {
      order,
      tradeId,
      fillPriceMoney,
      incrementalPnLMoney,
      chargesTotal,
      isClosingPosition,
      prevAvgPrice,
      closedQty,
    } = context;

    if (isClosingPosition && closedQty > 0) {
      const marginReleased = this._marginCalculator.calculateRequiredMarginMoney(
        order.productType,
        closedQty,
        Money.of(prevAvgPrice)
      );
      const roundTripCharges = await this.computeClosedRoundTripCharges(
        order,
        tradeId,
        chargesTotal,
        closedQty
      );
      const netRealizedPnL = incrementalPnLMoney.subtract(roundTripCharges);

      wallet.settlePosition(marginReleased, netRealizedPnL);

      const excessFlipQty = order.quantity - closedQty;
      if (excessFlipQty > 0) {
        const flipMargin = this._marginCalculator.calculateRequiredMarginMoney(
          order.productType,
          excessFlipQty,
          fillPriceMoney
        );
        if (flipMargin.isPositive() && wallet.canDebit(flipMargin)) {
          wallet.blockMargin(flipMargin);
        }
      }

      const tx = WalletTransaction.create({
        id: crypto.randomUUID(),
        walletId: wallet.id,
        userId: wallet.userId,
        referenceId: order.id,
        type: order.side === OrderSide.BUY ? "BUY" : "SELL",
        amount: netRealizedPnL,
        balanceAfter: wallet.balance,
        description: `${order.productType} Square-off ${closedQty} ${order.symbol} @ ₹${fillPriceMoney.toString()} (Net Realized P&L: ₹${
          netRealizedPnL.isGreaterThanOrEqual(Money.zero()) ? "+" : ""
        }${netRealizedPnL.toString()}, Charges: ₹${roundTripCharges.toString()})`,
      });
      await this._walletRepo.saveWithTransaction(wallet, tx);
      return;
    }

    await this.reconcileOpeningBlockedMargin(wallet, order, fillPriceMoney);
  }

  private async computeClosedRoundTripCharges(
    order: Order,
    closingTradeId: string,
    fallbackExitCharges: Money,
    closedQty: number
  ): Promise<Money> {
    const misTrades = await this._tradeRepo.findByUserId(order.userId, {
      symbol: order.symbol,
      productType: ProductType.MIS,
      orderBy: "asc",
    });

    interface ChargeLot {
      remainingQty: number;
      originalQty: number;
      originalCharges: TradeCharges;
      remainingCharges: TradeCharges;
    }

    const buyQueue: ChargeLot[] = [];
    const sellQueue: ChargeLot[] = [];

    for (const trade of misTrades) {
      const isBuy = trade.side === OrderSide.BUY;
      const counterQueue = isBuy ? sellQueue : buyQueue;
      const openQueue = isBuy ? buyQueue : sellQueue;

      let qtyRemaining = trade.quantity;
      let remainingTradeCharges = trade.charges;
      let matchedChargesForThisTrade = Money.zero();

      while (qtyRemaining > 0 && counterQueue.length > 0) {
        const counterLot = counterQueue[0];
        const matchedQty = Math.min(counterLot.remainingQty, qtyRemaining);

        const counterShare = counterLot.remainingCharges.allocateShare({
          original: counterLot.originalCharges,
          matchedQty,
          remainingQty: counterLot.remainingQty,
          originalQty: counterLot.originalQty,
        });
        counterLot.remainingCharges = counterShare.remaining;

        const currentShare = remainingTradeCharges.allocateShare({
          original: trade.charges,
          matchedQty,
          remainingQty: qtyRemaining,
          originalQty: trade.quantity,
        });
        remainingTradeCharges = currentShare.remaining;

        if (trade.id === closingTradeId) {
          matchedChargesForThisTrade = matchedChargesForThisTrade
            .add(counterShare.allocated.total)
            .add(currentShare.allocated.total);
        }

        counterLot.remainingQty -= matchedQty;
        qtyRemaining -= matchedQty;

        if (counterLot.remainingQty === 0) {
          counterQueue.shift();
        }
      }

      if (trade.id === closingTradeId) {
        return matchedChargesForThisTrade;
      }

      if (qtyRemaining > 0) {
        openQueue.push({
          remainingQty: qtyRemaining,
          originalQty: trade.quantity,
          originalCharges: trade.charges,
          remainingCharges: remainingTradeCharges,
        });
      }
    }

    if (closedQty < order.quantity && order.quantity > 0) {
      return fallbackExitCharges.multiply(closedQty).divide(order.quantity);
    }
    return fallbackExitCharges;
  }

  private async reconcileOpeningBlockedMargin(
    wallet: Wallet,
    order: Order,
    fillPriceMoney: Money
  ): Promise<void> {
    const actualRequiredMargin = this._marginCalculator.calculateRequiredMarginMoney(
      order.productType,
      order.quantity,
      fillPriceMoney
    );
    const blockedMarginMoney = Money.of(order.blockedMargin);
    const diff = blockedMarginMoney.subtract(actualRequiredMargin);

    if (diff.isPositive()) {
      wallet.releaseMargin(diff);
      await this._walletRepo.update(wallet);
    } else if (diff.isNegative()) {
      const extra = diff.multiply(-1);
      if (wallet.canDebit(extra)) {
        wallet.blockMargin(extra);
        await this._walletRepo.update(wallet);
      }
    }
  }
}
