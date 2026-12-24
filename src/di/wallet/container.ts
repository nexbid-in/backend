import { WalletRepository } from "../../infrastructure/repositories/wallet/WalletRepository";
import { WalletTransactionRepository } from "../../infrastructure/repositories/wallet/WalletTransactionRepository";
import { PaymentOrderRepository } from "../../infrastructure/repositories/payment/PaymentOrderRepository";
import { UserRepository } from "../../infrastructure/repositories/user/UserRepository";
import { RazorpayService } from "../../infrastructure/services/payment/RazorpayService";
import { env } from "../../infrastructure/config/env";
import { logger } from "../../infrastructure/logging/logger";

import { GetWalletOverviewUseCase } from "../../application/use-cases/wallet/GetWalletOverviewUseCase";
import { GetWalletStatementUseCase } from "../../application/use-cases/wallet/GetWalletStatementUseCase";
import { CreateTopupOrderUseCase } from "../../application/use-cases/wallet/CreateTopupOrderUseCase";
import { VerifyTopupPaymentUseCase } from "../../application/use-cases/wallet/VerifyTopupPaymentUseCase";
import { FailTopupPaymentUseCase } from "../../application/use-cases/wallet/FailTopupPaymentUseCase";
import { GetTopupHistoryUseCase } from "../../application/use-cases/wallet/GetTopupHistoryUseCase";
import { ReconcilePendingOrdersUseCase } from "../../application/use-cases/wallet/ReconcilePendingOrdersUseCase";
import { PaymentReconciliationCron } from "../../infrastructure/cron/PaymentReconciliationCron";
import { WalletController } from "../../presentation/http/controllers/wallet/WalletController";

import { WalletTopupSettlementService } from "../../application/services/wallet/WalletTopupSettlementService";
import { SignupBonusService } from "../../application/services/wallet/SignupBonusService";
import { VirtualCurrencyRateService } from "../../application/services/wallet/VirtualCurrencyRateService";
import { RedisCurrencyRateCache } from "../../infrastructure/redis/RedisCurrencyRateCache";
import { VirtualCurrencyRateRepository } from "../../infrastructure/repositories/wallet/VirtualCurrencyRateRepository";
import { BusinessIdGenerator } from "../../infrastructure/services/idGenerator/BusinessIdGenerator";
import { notificationService } from "../notification/container";

/**
 * Composition root for the Wallet and Payment domain.
 *
 * Wires wallet persistence repositories, Razorpay gateway adapters, top-up settlement services,
 * background payment reconciliation cron, use cases, and `WalletController`.
 */
export const walletRepository = new WalletRepository();
const walletTransactionRepository = new WalletTransactionRepository();
export const paymentOrderRepository = new PaymentOrderRepository();
export const virtualCurrencyRateRepository = new VirtualCurrencyRateRepository();
const currencyRateCache = new RedisCurrencyRateCache();
export const virtualCurrencyRateService = new VirtualCurrencyRateService(
  virtualCurrencyRateRepository,
  currencyRateCache,
  env.VIRTUAL_CURRENCY_RATE,
  logger
);
const userRepository = new UserRepository();
const idGenerator = new BusinessIdGenerator();
export const paymentGatewayService = new RazorpayService(
  env.RAZORPAY_KEY_ID,
  env.RAZORPAY_KEY_SECRET
);

export const walletTopupSettlementService = new WalletTopupSettlementService(
  walletRepository
);

export const signupBonusService = new SignupBonusService(
  walletRepository,
  walletTransactionRepository,
  idGenerator,
  env.SIGNUP_BONUS_AMOUNT
);

const getWalletOverviewUseCase = new GetWalletOverviewUseCase(
  walletRepository,
  userRepository,
  virtualCurrencyRateService
);

const getWalletStatementUseCase = new GetWalletStatementUseCase(
  walletTransactionRepository,
  userRepository
);

const createTopupOrderUseCase = new CreateTopupOrderUseCase(
  userRepository,
  walletRepository,
  paymentOrderRepository,
  paymentGatewayService,
  idGenerator,
  virtualCurrencyRateService
);

const verifyTopupPaymentUseCase = new VerifyTopupPaymentUseCase(
  walletRepository,
  paymentOrderRepository,
  paymentGatewayService,
  walletTopupSettlementService,
  notificationService
);

const failTopupPaymentUseCase = new FailTopupPaymentUseCase(
  paymentOrderRepository,
  logger
);

const getTopupHistoryUseCase = new GetTopupHistoryUseCase(
  paymentOrderRepository,
  userRepository
);

const reconcilePendingOrdersUseCase = new ReconcilePendingOrdersUseCase(
  paymentOrderRepository,
  walletRepository,
  paymentGatewayService,
  walletTopupSettlementService,
  logger,
  notificationService
);

export const paymentReconciliationCron = new PaymentReconciliationCron(
  reconcilePendingOrdersUseCase
);

export const walletController = new WalletController(
  getWalletOverviewUseCase,
  getWalletStatementUseCase,
  createTopupOrderUseCase,
  verifyTopupPaymentUseCase,
  failTopupPaymentUseCase,
  getTopupHistoryUseCase
);



