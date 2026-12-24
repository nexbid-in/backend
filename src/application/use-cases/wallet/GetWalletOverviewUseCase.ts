import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  GetWalletOverviewRequestDTO,
  GetWalletOverviewResponseDTO,
} from "../../dto/wallet/GetWalletOverviewDTO";
import { IVirtualCurrencyRateService } from "../../interface/services/IVirtualCurrencyRateService";
import { IGetWalletOverviewUseCase } from "../../interface/use-cases/wallet/IGetWalletOverviewUseCase";

export class GetWalletOverviewUseCase implements IGetWalletOverviewUseCase {
  constructor(
    private readonly _walletRepo: IWalletRepository,
    private readonly _userRepo: IUserRepository,
    private readonly _rateService: IVirtualCurrencyRateService
  ) {}

  async execute(data: GetWalletOverviewRequestDTO): Promise<GetWalletOverviewResponseDTO> {
    const user = await this._userRepo.findById(data.userId);

    if (!user) {
      throw new AppError(ErrorCodes.NOT_FOUND);
    }

    if (user.isBlocked) {
      throw new AppError(ErrorCodes.ACCOUNT_BLOCKED);
    }

    const [wallet, rate] = await Promise.all([
      this._walletRepo.findOrCreateByUserId(data.userId),
      this._rateService.getCurrentRate(),
    ]);

    return {
      balance: wallet.balance.toNumber(),
      availableMargin: wallet.availableMargin.toNumber(),
      usedMargin: wallet.usedMargin.toNumber(),
      totalVirtualMoneyBought: wallet.totalVirtualBought.toNumber(),
      totalRealMoneyUsed: wallet.totalRealSpent.toNumber(),
      tradingStatus: wallet.status,
      exchangeRate: {
        real: 1,
        virtual: rate,
        ratio: rate,
      },
    };
  }
}
