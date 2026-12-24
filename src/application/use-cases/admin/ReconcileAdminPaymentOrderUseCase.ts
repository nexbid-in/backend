import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { PaymentStatus } from "../../../domain/entities/PaymentOrder";
import { IPaymentOrderRepository } from "../../../domain/repositories/payment/IPaymentOrderRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  ReconcileAdminPaymentOrderDTO,
  ReconcileAdminPaymentOrderResponseDTO,
} from "../../dto/admin/AdminFundsDTOs";
import { ILogger } from "../../interface/services/ILogger";
import { INotificationService } from "../../interface/services/INotificationService";
import { IPaymentGatewayService } from "../../interface/services/IPaymentGatewayService";
import { IReconcileAdminPaymentOrderUseCase } from "../../interface/use-cases/admin/IReconcileAdminPaymentOrderUseCase";
import { WalletTopupSettlementService } from "../../services/wallet/WalletTopupSettlementService";

/**
 * Manually reconciles a pending payment order against the payment gateway on behalf of an administrator.
 *
 * - If already `SUCCESS`, returns `ALREADY_SETTLED` idempotently.
 * - If gateway reports a `captured` payment, settles the top-up atomically into the user's wallet.
 * - If gateway reports a `failed` payment, transitions the order to `FAILED`.
 * - Otherwise leaves the order `PENDING` and reports `STILL_PENDING`.
 *
 * @throws {PAYMENT_ORDER_NOT_FOUND} If the payment order does not exist.
 * @throws {WALLET_NOT_FOUND} If the associated user wallet is missing.
 * @throws {WALLET_FROZEN} If attempting to credit a frozen wallet.
 */
export class ReconcileAdminPaymentOrderUseCase
  implements IReconcileAdminPaymentOrderUseCase
{
  constructor(
    private readonly _paymentOrderRepo: IPaymentOrderRepository,
    private readonly _walletRepo: IWalletRepository,
    private readonly _paymentGateway: IPaymentGatewayService,
    private readonly _settlementService: WalletTopupSettlementService,
    private readonly _logger: ILogger,
    private readonly _notificationService?: INotificationService
  ) {}

  async execute(
    dto: ReconcileAdminPaymentOrderDTO
  ): Promise<ReconcileAdminPaymentOrderResponseDTO> {
    const paymentOrder =
      (await this._paymentOrderRepo.findById(dto.paymentOrderId)) ??
      (await this._paymentOrderRepo.findByOrderId(dto.paymentOrderId));

    if (!paymentOrder) {
      throw new AppError(ErrorCodes.PAYMENT_ORDER_NOT_FOUND);
    }

    if (paymentOrder.status === PaymentStatus.SUCCESS) {
      return {
        id: paymentOrder.id,
        orderId: paymentOrder.orderId,
        paymentId: paymentOrder.paymentId,
        status: paymentOrder.status,
        outcome: "ALREADY_SETTLED",
        message: "Payment order is already marked as successful and settled.",
      };
    }

    const payments = await this._paymentGateway.getOrderPayments(
      paymentOrder.orderId
    );
    const capturedPayment = payments.find((p) => p.status === "captured");

    if (capturedPayment) {
      const wallet = await this._walletRepo.findByUserId(paymentOrder.userId);
      if (!wallet) {
        throw new AppError(ErrorCodes.WALLET_NOT_FOUND);
      }

      await this._settlementService.settleTopupSuccess({
        wallet,
        paymentOrder,
        paymentId: capturedPayment.id,
        description: `Virtual money top-up (₹${paymentOrder.realAmount}) [Admin Reconciled]`,
        metadata: {
          orderId: paymentOrder.orderId,
          paymentId: capturedPayment.id,
          reconciledBy: "ADMIN_MANUAL_RECONCILIATION",
        },
      });

      await this._notificationService?.notifyUser({
        userId: paymentOrder.userId,
        type: NotificationType.PAYMENT_SUCCESS,
        severity: NotificationSeverity.SUCCESS,
        title: "Wallet Top-Up Reconciled",
        message: `Your payment (₹${paymentOrder.realAmount}) was verified and ₹${paymentOrder.virtualAmount.toLocaleString("en-IN")} has been credited to your wallet.`,
        metadata: {
          orderId: paymentOrder.orderId,
          paymentId: capturedPayment.id,
          realAmount: paymentOrder.realAmount,
          virtualAmount: paymentOrder.virtualAmount,
        },
        dedupKey: `pay_success:${paymentOrder.orderId}`,
      });

      this._logger.info(
        { orderId: paymentOrder.orderId, paymentId: capturedPayment.id },
        "Admin manually reconciled pending payment order to SUCCESS"
      );

      return {
        id: paymentOrder.id,
        orderId: paymentOrder.orderId,
        paymentId: capturedPayment.id,
        status: PaymentStatus.SUCCESS,
        outcome: "RECONCILED_SUCCESS",
        message:
          "Captured payment verified with Razorpay and credited to user wallet.",
      };
    }

    const failedPayment = payments.find((p) => p.status === "failed");
    if (failedPayment) {
      paymentOrder.markAsFailed(
        failedPayment.id,
        "Gateway reported payment failure"
      );
      await this._paymentOrderRepo.save(paymentOrder);

      await this._notificationService?.notifyUser({
        userId: paymentOrder.userId,
        type: NotificationType.PAYMENT_FAILED,
        severity: NotificationSeverity.WARNING,
        title: "Wallet Top-Up Failed",
        message: `Your payment order ${paymentOrder.orderId} (₹${paymentOrder.realAmount}) was marked failed after gateway verification.`,
        metadata: {
          orderId: paymentOrder.orderId,
          paymentId: failedPayment.id,
        },
        dedupKey: `pay_fail:${paymentOrder.orderId}`,
      });

      this._logger.info(
        { orderId: paymentOrder.orderId, paymentId: failedPayment.id },
        "Admin manually reconciled payment order to FAILED"
      );

      return {
        id: paymentOrder.id,
        orderId: paymentOrder.orderId,
        paymentId: failedPayment.id,
        status: PaymentStatus.FAILED,
        outcome: "MARKED_FAILED",
        message:
          "Gateway reported payment failure; order marked as FAILED.",
      };
    }

    return {
      id: paymentOrder.id,
      orderId: paymentOrder.orderId,
      paymentId: paymentOrder.paymentId,
      status: paymentOrder.status,
      outcome: "STILL_PENDING",
      message:
        "No captured or failed payment found on gateway yet; order remains PENDING.",
    };
  }
}
