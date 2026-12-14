import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  UpdateAdminWalletStatusDTO,
  UpdateAdminWalletStatusResponseDTO,
} from "../../dto/admin/AdminFundsDTOs";
import { INotificationService } from "../../interface/services/INotificationService";
import { IUpdateAdminWalletStatusUseCase } from "../../interface/use-cases/admin/IUpdateAdminWalletStatusUseCase";

/**
 * Freezes or unfreezes a user's wallet for risk and compliance enforcement.
 *
 * @throws {WALLET_NOT_FOUND} If the user does not have an initialized wallet.
 */
export class UpdateAdminWalletStatusUseCase
  implements IUpdateAdminWalletStatusUseCase
{
  constructor(
    private readonly _walletRepo: IWalletRepository,
    private readonly _notificationService?: INotificationService
  ) {}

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

    const isFrozen = dto.status === "FROZEN";
    await this._notificationService?.notifyUser({
      userId: wallet.userId,
      type: NotificationType.WALLET_STATUS_CHANGED,
      severity: isFrozen
        ? NotificationSeverity.CRITICAL
        : NotificationSeverity.SUCCESS,
      title: isFrozen ? "Wallet Frozen" : "Wallet Reactivated",
      message: isFrozen
        ? "Your wallet has been frozen by administration for compliance review. Top-ups and new orders are restricted."
        : "Your wallet has been reactivated by administration. You can now resume trading and top-ups.",
      metadata: { walletId: wallet.id, status: wallet.status },
    });

    return {
      id: wallet.id,
      userId: wallet.userId,
      status: wallet.status,
      updatedAt: wallet.updatedAt,
    };
  }
}
