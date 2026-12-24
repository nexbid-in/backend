import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import {
  normalizeRateChangeReason,
  normalizeVirtualCurrencyRate,
} from "../../../domain/entities/wallet/VirtualCurrencyRate";
import { IVirtualCurrencyRateRepository } from "../../../domain/repositories/wallet/IVirtualCurrencyRateRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  UpdateAdminCurrencyRateRequestDTO,
  UpdateAdminCurrencyRateResponseDTO,
} from "../../dto/admin/AdminCurrencyRateDTOs";
import { INotificationService } from "../../interface/services/INotificationService";
import { IVirtualCurrencyRateService } from "../../interface/services/IVirtualCurrencyRateService";
import { IUpdateAdminCurrencyRateUseCase } from "../../interface/use-cases/admin/IUpdateAdminCurrencyRateUseCase";

/**
 * Updates the dynamic virtual currency conversion rate, records an audit history entry,
 * refreshes the live cache immediately, and broadcasts a global user notification.
 */
export class UpdateAdminCurrencyRateUseCase
  implements IUpdateAdminCurrencyRateUseCase
{
  constructor(
    private readonly _rateRepo: IVirtualCurrencyRateRepository,
    private readonly _rateService: IVirtualCurrencyRateService,
    private readonly _notificationService: INotificationService
  ) {}

  async execute(
    adminId: string,
    payload: UpdateAdminCurrencyRateRequestDTO
  ): Promise<UpdateAdminCurrencyRateResponseDTO> {
    const newRate = normalizeVirtualCurrencyRate(payload.rate);
    const reason = normalizeRateChangeReason(payload.reason);

    const existingConfig = await this._rateRepo.getCurrentConfig();
    const defaultRate = this._rateService.getDefaultRate();
    const previousRate = existingConfig ? existingConfig.rate : defaultRate;

    if (newRate === previousRate) {
      throw new AppError(ErrorCodes.CURRENCY_RATE_UNCHANGED);
    }

    const { config, historyEntry } =
      await this._rateRepo.updateRateWithHistory({
        previousRate,
        newRate,
        reason,
        updatedById: adminId,
      });

    await this._rateService.setCachedRate(config.rate);

    const isBetterOffer = config.rate > previousRate;
    const reasonSuffix = reason ? ` — ${reason}` : "";

    await this._notificationService.notifyAllUsers({
      type: NotificationType.CURRENCY_RATE_UPDATED,
      severity: isBetterOffer
        ? NotificationSeverity.SUCCESS
        : NotificationSeverity.INFO,
      title: isBetterOffer
        ? "Virtual Currency Offer Rate Live!"
        : "Virtual Currency Rate Updated",
      message: isBetterOffer
        ? `1 INR now gives ${config.rate} virtual credits (up from ${previousRate})${reasonSuffix}.`
        : `Conversion rate updated: 1 INR now equals ${config.rate} virtual credits (was ${previousRate})${reasonSuffix}.`,
      metadata: {
        previousRate,
        newRate: config.rate,
        reason,
        historyId: historyEntry.id,
      },
      dedupKey: `currency_rate_updated:${historyEntry.id}`,
    });

    return {
      currentRate: config.rate,
      defaultRate,
      isCustomized: true,
      updatedAt: config.updatedAt.toISOString(),
      updatedBy: config.updatedBy,
      historyEntry: {
        id: historyEntry.id,
        previousRate: historyEntry.previousRate,
        newRate: historyEntry.newRate,
        reason: historyEntry.reason,
        updatedBy: historyEntry.updatedBy,
        createdAt: historyEntry.createdAt.toISOString(),
      },
    };
  }
}
