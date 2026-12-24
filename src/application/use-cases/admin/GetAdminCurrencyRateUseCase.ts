import { IVirtualCurrencyRateRepository } from "../../../domain/repositories/wallet/IVirtualCurrencyRateRepository";
import {
  AdminCurrencyRateResponseDTO,
  GetAdminCurrencyRateQueryDTO,
} from "../../dto/admin/AdminCurrencyRateDTOs";
import { IVirtualCurrencyRateService } from "../../interface/services/IVirtualCurrencyRateService";
import { IGetAdminCurrencyRateUseCase } from "../../interface/use-cases/admin/IGetAdminCurrencyRateUseCase";

/**
 * Retrieves the active virtual currency conversion rate and paginated historical changes for administrators.
 */
export class GetAdminCurrencyRateUseCase
  implements IGetAdminCurrencyRateUseCase
{
  constructor(
    private readonly _rateRepo: IVirtualCurrencyRateRepository,
    private readonly _rateService: IVirtualCurrencyRateService
  ) {}

  async execute(
    query: GetAdminCurrencyRateQueryDTO
  ): Promise<AdminCurrencyRateResponseDTO> {
    const [config, historyResult] = await Promise.all([
      this._rateRepo.getCurrentConfig(),
      this._rateRepo.getHistory({ page: query.page, limit: query.limit }),
    ]);

    const defaultRate = this._rateService.getDefaultRate();
    const currentRate = config ? config.rate : defaultRate;

    return {
      currentRate,
      defaultRate,
      isCustomized: Boolean(config),
      updatedAt: config ? config.updatedAt.toISOString() : null,
      updatedBy: config?.updatedBy ?? null,
      history: historyResult.items.map((item) => ({
        id: item.id,
        previousRate: item.previousRate,
        newRate: item.newRate,
        reason: item.reason,
        updatedBy: item.updatedBy,
        createdAt: item.createdAt.toISOString(),
      })),
      pagination: {
        page: historyResult.page,
        limit: historyResult.limit,
        total: historyResult.total,
        totalPages: historyResult.totalPages,
      },
    };
  }
}
