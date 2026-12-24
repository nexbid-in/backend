import { IVerifyTopupPaymentUseCase } from "../../interface/use-cases/wallet/IVerifyTopupPaymentUseCase";
import {
  VerifyTopupPaymentRequestDTO,
  VerifyTopupPaymentResponseDTO,
} from "../../dto/wallet/VerifyTopupPaymentDTO";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { IPaymentOrderRepository } from "../../../domain/repositories/payment/IPaymentOrderRepository";
import { IPaymentGatewayService } from "../../interface/services/IPaymentGatewayService";
import { WalletTopupSettlementService } from "../../services/wallet/WalletTopupSettlementService";
import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { PaymentStatus } from "../../../domain/entities/PaymentOrder";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { INotificationService } from "../../interface/services/INotificationService";

/**
 * Verifies gateway payment signatures and credits virtual funds to the user's wallet.
 * 
 * @remarks
 * Implements idempotent processing: if the payment order was already marked successful,
 * it returns current wallet balances without duplicating fund credits.
 * 
 * @throws {PAYMENT_ORDER_NOT_FOUND} If the referenced payment order ID is invalid.
 * @throws {UNAUTHORIZED} If the payment order belongs to a different user.
 * @throws {PAYMENT_SIGNATURE_VERIFICATION_FAILED} If the gateway cryptographic signature does not verify.
 */
export class VerifyTopupPaymentUseCase implements IVerifyTopupPaymentUseCase {
  constructor(
    private readonly _walletRepo: IWalletRepository,
    private readonly _paymentOrderRepo: IPaymentOrderRepository,
    private readonly _paymentGateway: IPaymentGatewayService,
    private readonly _settlementService: WalletTopupSettlementService,
    private readonly _notificationService?: INotificationService
  ) {}

  async execute(data: VerifyTopupPaymentRequestDTO): Promise<VerifyTopupPaymentResponseDTO> {
    const paymentOrder = await this._paymentOrderRepo.findByOrderId(data.orderId);
    if (!paymentOrder) {
      throw new AppError(ErrorCodes.PAYMENT_ORDER_NOT_FOUND);
    }

    if (paymentOrder.userId !== data.userId) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }

    const wallet = await this._walletRepo.findByUserId(data.userId);
    if (!wallet) {
      throw new AppError(ErrorCodes.WALLET_NOT_FOUND);
    }

    if (paymentOrder.status === PaymentStatus.SUCCESS) {
      return {
        success: true,
        balance: wallet.balance.toNumber(),
        virtualAmountAdded: 0,
      };
    }

    const isValid = this._paymentGateway.verifySignature(
      data.orderId,
      data.paymentId,
      data.signature
    );

    if (!isValid) {
      paymentOrder.markAsFailed();
      await this._paymentOrderRepo.save(paymentOrder);
      await this._notificationService?.notifyUser({
        userId: data.userId,
        type: NotificationType.PAYMENT_FAILED,
        severity: NotificationSeverity.WARNING,
        title: "Wallet Top-Up Failed",
        message: `Payment verification failed for order ${data.orderId} (₹${paymentOrder.realAmount}).`,
        metadata: {
          orderId: data.orderId,
          paymentId: data.paymentId,
          realAmount: paymentOrder.realAmount,
        },
        dedupKey: `pay_fail:${data.orderId}`,
      });
      throw new AppError(ErrorCodes.PAYMENT_VERIFICATION_FAILED);
    }

    await this._settlementService.settleTopupSuccess({
      wallet,
      paymentOrder,
      paymentId: data.paymentId,
      metadata: {
        orderId: data.orderId,
        paymentId: data.paymentId,
      },
    });

    await this._notificationService?.notifyUser({
      userId: data.userId,
      type: NotificationType.PAYMENT_SUCCESS,
      severity: NotificationSeverity.SUCCESS,
      title: "Wallet Credited",
      message: `₹${paymentOrder.virtualAmount.toLocaleString("en-IN")} virtual funds credited to your wallet (Paid ₹${paymentOrder.realAmount}).`,
      metadata: {
        orderId: data.orderId,
        paymentId: data.paymentId,
        realAmount: paymentOrder.realAmount,
        virtualAmount: paymentOrder.virtualAmount,
      },
      dedupKey: `pay_success:${data.orderId}`,
    });

    return {
      success: true,
      balance: wallet.balance.toNumber(),
      virtualAmountAdded: paymentOrder.virtualAmount,
    };
  }
}
