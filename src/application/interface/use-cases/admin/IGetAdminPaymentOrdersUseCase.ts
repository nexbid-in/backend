import {
  AdminPaymentOrdersQueryDTO,
  PaginatedAdminPaymentOrdersResponseDTO,
} from "../../../dto/admin/AdminFundsDTOs";

export interface IGetAdminPaymentOrdersUseCase {
  execute(
    query: AdminPaymentOrdersQueryDTO
  ): Promise<PaginatedAdminPaymentOrdersResponseDTO>;
}
