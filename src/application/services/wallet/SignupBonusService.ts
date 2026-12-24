import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { IWalletTransactionRepository } from "../../../domain/repositories/wallet/IWalletTransactionRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IIdGenerator } from "../../interface/services/IIdGenerator";

/**
 * Credits the welcome virtual currency bonus to a newly created user's wallet
 * and records an idempotent `BONUS` ledger transaction using a business reference ID.
 */
export class SignupBonusService {
  constructor(
    private readonly _walletRepo: IWalletRepository,
    private readonly _walletTransactionRepo: IWalletTransactionRepository,
    private readonly _idGenerator: IIdGenerator,
    private readonly _bonusAmount: number = 10000
  ) {}

  async creditSignupBonus(userId: string): Promise<void> {
    if (!userId || !userId.trim()) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (!Number.isFinite(this._bonusAmount) || this._bonusAmount <= 0) {
      return;
    }

    const alreadyCredited = await this._walletTransactionRepo.hasSignupBonus(userId);
    if (alreadyCredited) {
      return;
    }

    const referenceId = this._idGenerator.generate("BNS");

    await this._walletRepo.creditSignupBonusIfEligible({
      userId,
      amount: this._bonusAmount,
      referenceId,
      description: `Welcome signup bonus (₹${this._bonusAmount.toLocaleString("en-IN")} virtual money)`,
      metadata: {
        reason: "SIGNUP_BONUS",
        bonusAmount: this._bonusAmount,
      },
    });
  }
}
