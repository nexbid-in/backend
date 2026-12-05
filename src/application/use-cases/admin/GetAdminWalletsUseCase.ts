import { IAdminFundsQueryRepository } from "../../../domain/repositories/admin/IAdminFundsQueryRepository";
import {
  AdminWalletsQueryDTO,
  PaginatedAdminWalletsResponseDTO,
} from "../../dto/admin/AdminFundsDTOs";
import { IGetAdminWalletsUseCase } from "../../interface/use-cases/admin/IGetAdminWalletsUseCase";

/**
 * Retrieves paginated user wallet balances, locked margins, and lifetime spend metrics for admin oversight.
 */
export class GetAdminWalletsUseCase implements IGetAdminWalletsUseCase {
  constructor(private readonly _fundsQueryRepo: IAdminFundsQueryRepository) {}

  async execute(
    query: AdminWalletsQueryDTO
  ): Promise<PaginatedAdminWalletsResponseDTO> {
    const { data: wallets, total } = await this._fundsQueryRepo.findWallets({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
    });

    return {
      wallets,
      pagination: {
        page: query.page,
        limit: query.limit,
        totalWallets: total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }
}
