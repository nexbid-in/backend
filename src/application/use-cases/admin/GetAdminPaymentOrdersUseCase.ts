import { IAdminFundsQueryRepository } from "../../../domain/repositories/admin/IAdminFundsQueryRepository";
import {
  AdminPaymentOrdersQueryDTO,
  PaginatedAdminPaymentOrdersResponseDTO,
} from "../../dto/admin/AdminFundsDTOs";
import { IGetAdminPaymentOrdersUseCase } from "../../interface/use-cases/admin/IGetAdminPaymentOrdersUseCase";

/**
 * Retrieves paginated platform top-up payment orders filtered by status, date range, and user/order search.
 */
export class GetAdminPaymentOrdersUseCase
  implements IGetAdminPaymentOrdersUseCase
{
  constructor(private readonly _fundsQueryRepo: IAdminFundsQueryRepository) {}

  async execute(
    query: AdminPaymentOrdersQueryDTO
  ): Promise<PaginatedAdminPaymentOrdersResponseDTO> {
    const startDate = query.startDate ? new Date(query.startDate) : undefined;
    const endDate = query.endDate ? new Date(query.endDate) : undefined;

    if (endDate && query.endDate && !query.endDate.includes("T")) {
      endDate.setHours(23, 59, 59, 999);
    }

    const {
      data: payments,
      total,
      totalRevenue,
    } = await this._fundsQueryRepo.findPaymentOrders({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
      startDate,
      endDate,
    });

    return {
      payments,
      summary: {
        totalRevenue,
      },
      pagination: {
        page: query.page,
        limit: query.limit,
        totalPayments: total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }
}
