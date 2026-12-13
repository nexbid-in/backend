import {
    NotificationSeverity,
    NotificationType,
} from "../../../domain/entities/notification/Notification";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { UpdateUserStatusDTO } from "../../dto/admin/UpdateUserStatusDTO";
import { INotificationService } from "../../interface/services/INotificationService";
import { IUpdateUserStatusUseCase } from "../../interface/use-cases/admin/IUpdateUserStatusUseCase";

/**
 * Toggles a user's account status between active and blocked,
 * synchronizing their wallet between `SUSPENDED` and `ACTIVE` accordingly.
 * 
 * @throws {NOT_FOUND} If user is not found.
 */
export class UpdateUserStatusUseCase implements IUpdateUserStatusUseCase {
    constructor(
        private readonly _userRepo: IUserRepository,
        private readonly _walletRepo: IWalletRepository,
        private readonly _notificationService?: INotificationService
    ) {}

    async execute(input: UpdateUserStatusDTO): Promise<void> {
        const user = await this._userRepo.findById(input.userId);

        if (!user) {
            throw new AppError(ErrorCodes.NOT_FOUND);
        }

        if (user.isBlocked) {
            user.unblock();
        } else {
            user.block();
        }

        await this._userRepo.save(user);

        const wallet = await this._walletRepo.findByUserId(user.id);
        if (wallet) {
            if (user.isBlocked) {
                wallet.suspend();
            } else {
                wallet.restoreFromSuspension();
            }
            await this._walletRepo.update(wallet);
        }

        await this._notificationService?.notifyUser({
            userId: user.id,
            type: NotificationType.ACCOUNT_STATUS_CHANGED,
            severity: user.isBlocked
                ? NotificationSeverity.CRITICAL
                : NotificationSeverity.SUCCESS,
            title: user.isBlocked ? "Account Restricted" : "Account Reactivated",
            message: user.isBlocked
                ? "Your account access has been restricted by administration."
                : "Your account has been reactivated by administration. Welcome back!",
            metadata: { isBlocked: user.isBlocked },
        });
    }
}