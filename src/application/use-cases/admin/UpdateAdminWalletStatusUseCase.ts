import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  UpdateAdminWalletStatusDTO,
  UpdateAdminWalletStatusResponseDTO,
} from "../../dto/admin/AdminFundsDTOs";
import { IUpdateAdminWalletStatusUseCase } from "../../interface/use-cases/admin/IUpdateAdminWalletStatusUseCase";

/**
 * Freezes or unfreezes a user's wallet for risk and compliance enforcement.
 *
 * @throws {WALLET_NOT_FOUND} If the user does not have an initialized wallet.
 */
export class UpdateAdminWalletStatusUseCase
  implements IUpdateAdminWalletStatusUseCase
{
  constructor(private readonly _walletRepo: IWalletRepository) {}

  async execute(
    dto: UpdateAdminWalletStatusDTO
  ): Promise<UpdateAdminWalletStatusResponseDTO> {
    const wallet = await this._walletRepo.findByUserId(dto.userId);
    if (!wallet) {
      throw new AppError(ErrorCodes.WALLET_NOT_FOUND);
    }

    if (dto.status === "FROZEN") {
      wallet.freeze();
    } else {
      wallet.unfreeze();
    }

    await this._walletRepo.update(wallet);

    return {
      id: wallet.id,
      userId: wallet.userId,
      status: wallet.status,
      updatedAt: wallet.updatedAt,
    };
  }
}
