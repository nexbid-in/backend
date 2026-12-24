import { ICreateTopupOrderUseCase } from "../../interface/use-cases/wallet/ICreateTopupOrderUseCase";
import {
  CreateTopupOrderRequestDTO,
  CreateTopupOrderResponseDTO,
} from "../../dto/wallet/CreateTopupOrderDTO";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { IPaymentOrderRepository } from "../../../domain/repositories/payment/IPaymentOrderRepository";
import { IPaymentGatewayService } from "../../interface/services/IPaymentGatewayService";
import { IIdGenerator } from "../../interface/services/IIdGenerator";
import { IVirtualCurrencyRateService } from "../../interface/services/IVirtualCurrencyRateService";
import { PaymentOrder, PaymentStatus } from "../../../domain/entities/PaymentOrder";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

/**
 * Initiates a fiat wallet top-up order with the payment gateway (Razorpay),
 * calculating virtual currency conversion at configured exchange rates.
 * 
 * @throws {NOT_FOUND} If the user profile does not exist.
 * @throws {ACCOUNT_BLOCKED} If the user account is suspended.
 * @throws {WALLET_FROZEN} If the wallet account is frozen or suspended.
 */
export class CreateTopupOrderUseCase implements ICreateTopupOrderUseCase {
  constructor(
    private readonly _userRepo: IUserRepository,
    private readonly _walletRepo: IWalletRepository,
    private readonly _paymentOrderRepo: IPaymentOrderRepository,
    private readonly _paymentGateway: IPaymentGatewayService,
    private readonly _idGenerator: IIdGenerator,
    private readonly _rateService: IVirtualCurrencyRateService
  ) {}

  async execute(data: CreateTopupOrderRequestDTO): Promise<CreateTopupOrderResponseDTO> {
    const user = await this._userRepo.findById(data.userId);
    if (!user) {
      throw new AppError(ErrorCodes.NOT_FOUND);
    }

    if (user.isBlocked) {
      throw new AppError(ErrorCodes.ACCOUNT_BLOCKED);
    }

    const wallet = await this._walletRepo.findOrCreateByUserId(data.userId);
    if (!wallet.isActive()) {
      throw new AppError(ErrorCodes.WALLET_FROZEN);
    }

    const virtualCurrencyRate = await this._rateService.getCurrentRate();
    const virtualAmount = Number(
      (data.realAmount * virtualCurrencyRate).toFixed(2)
    );
    const internalOrderId = this._idGenerator.generate("TOP");

    const amountInPaise = Math.round(data.realAmount * 100);

    const gatewayOrder = await this._paymentGateway.createOrder(
      amountInPaise,
      internalOrderId
    );

    const paymentOrder = PaymentOrder.create({
      id: internalOrderId,
      userId: data.userId,
      orderId: gatewayOrder.orderId,
      realAmount: data.realAmount,
      virtualAmount,
      status: PaymentStatus.PENDING,
    });

    await this._paymentOrderRepo.save(paymentOrder);

    return {
      orderId: gatewayOrder.orderId,
      amount: gatewayOrder.amount,
      currency: gatewayOrder.currency,
      virtualAmount,
      keyId: this._paymentGateway.getKeyId(),
    };
  }
}
