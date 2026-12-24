import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { PaymentOrder } from "../../../domain/entities/PaymentOrder";
import { IPaymentOrderRepository } from "../../../domain/repositories/payment/IPaymentOrderRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { ILogger } from "../../interface/services/ILogger";
import { INotificationService } from "../../interface/services/INotificationService";
import { IPaymentGatewayService } from "../../interface/services/IPaymentGatewayService";
import {
  IReconcilePendingOrdersUseCase,
  ReconcilePendingOrdersResult,
} from "../../interface/use-cases/wallet/IReconcilePendingOrdersUseCase";
import { WalletTopupSettlementService } from "../../services/wallet/WalletTopupSettlementService";

/**
 * Cron reconciliation use case querying the payment gateway for stale pending orders
 * older than a specified duration, settling successful transactions and failing abandoned attempts.
 */
export class ReconcilePendingOrdersUseCase
  implements IReconcilePendingOrdersUseCase
{
  constructor(
    private readonly _paymentOrderRepo: IPaymentOrderRepository,
    private readonly _walletRepo: IWalletRepository,
    private readonly _paymentGateway: IPaymentGatewayService,
    private readonly _settlementService: WalletTopupSettlementService,
    private readonly _logger: ILogger,
    private readonly _notificationService?: INotificationService
  ) {}

  async execute(olderThanMinutes = 15): Promise<ReconcilePendingOrdersResult> {
    const cutoffDate = new Date(Date.now() - olderThanMinutes * 60 * 1000);
    const staleOrders =
      await this._paymentOrderRepo.findStalePendingOrders(cutoffDate);

    let markedSuccess = 0;
    let markedFailed = 0;

    for (const order of staleOrders) {
      const outcome = await this.reconcileOrder(order);
      if (outcome === "SUCCESS") markedSuccess++;
      else if (outcome === "FAILED") markedFailed++;
    }

    return {
      totalProcessed: staleOrders.length,
      markedSuccess,
      markedFailed,
    };
  }

  private async reconcileOrder(
    order: PaymentOrder
  ): Promise<"SUCCESS" | "FAILED" | "SKIPPED"> {
    try {
      const payments = await this._paymentGateway.getOrderPayments(
        order.orderId
      );
      const capturedPayment = payments.find((p) => p.status === "captured");

      if (capturedPayment) {
        const wallet = await this._walletRepo.findByUserId(order.userId);
        if (wallet) {
          await this._settlementService.settleTopupSuccess({
            wallet,
            paymentOrder: order,
            paymentId: capturedPayment.id,
            description: `Virtual money top-up (₹${order.realAmount}) [Auto-Reconciled]`,
            metadata: {
              orderId: order.orderId,
              paymentId: capturedPayment.id,
              reconciledBy: "BACKGROUND_RECONCILIATION_CRON",
            },
          });

          await this._notificationService?.notifyUser({
            userId: order.userId,
            type: NotificationType.PAYMENT_SUCCESS,
            severity: NotificationSeverity.SUCCESS,
            title: "Wallet Top-Up Reconciled",
            message: `Your pending payment (₹${order.realAmount}) was confirmed and ₹${order.virtualAmount.toLocaleString("en-IN")} has been credited to your wallet.`,
            metadata: {
              orderId: order.orderId,
              paymentId: capturedPayment.id,
              realAmount: order.realAmount,
              virtualAmount: order.virtualAmount,
            },
            dedupKey: `pay_success:${order.orderId}`,
          });

          this._logger.info(
            { orderId: order.orderId, paymentId: capturedPayment.id },
            "Reconciled pending order to SUCCESS"
          );
          return "SUCCESS";
        }
      }

      const lastFailedPayment = payments.find((p) => p.status === "failed");
      const remark = lastFailedPayment
        ? "Gateway reported payment failure"
        : "Abandoned pending payment expired";
      order.markAsFailed(lastFailedPayment?.id, remark);
      await this._paymentOrderRepo.save(order);

      await this._notificationService?.notifyUser({
        userId: order.userId,
        type: NotificationType.PAYMENT_FAILED,
        severity: NotificationSeverity.WARNING,
        title: "Wallet Top-Up Expired / Failed",
        message: `Your pending wallet top-up order ${order.orderId} (₹${order.realAmount}) was marked failed: ${remark}.`,
        metadata: {
          orderId: order.orderId,
          paymentId: lastFailedPayment?.id ?? null,
          reason: remark,
        },
        dedupKey: `pay_fail:${order.orderId}`,
      });

      this._logger.info(
        { orderId: order.orderId, paymentId: lastFailedPayment?.id },
        "Reconciled abandoned pending order to FAILED"
      );
      return "FAILED";
    } catch (err) {
      this._logger.error(
        { orderId: order.orderId, error: err },
        "Failed to reconcile order"
      );
      return "SKIPPED";
    }
  }
}
