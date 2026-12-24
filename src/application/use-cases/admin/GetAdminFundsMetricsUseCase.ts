import { IAdminFundsQueryRepository } from "../../../domain/repositories/admin/IAdminFundsQueryRepository";
import { AdminFundsMetricsDTO } from "../../dto/admin/AdminFundsDTOs";
import { IGetAdminFundsMetricsUseCase } from "../../interface/use-cases/admin/IGetAdminFundsMetricsUseCase";

/**
 * Retrieves platform-wide revenue, top-up gateway conversion, and wallet liquidity metrics.
 */
export class GetAdminFundsMetricsUseCase
  implements IGetAdminFundsMetricsUseCase
{
  constructor(private readonly _fundsQueryRepo: IAdminFundsQueryRepository) {}

  async execute(): Promise<AdminFundsMetricsDTO> {
    return await this._fundsQueryRepo.getMetrics();
  }
}
