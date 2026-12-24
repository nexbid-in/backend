import {
  AdminCurrencyRateResponseDTO,
  GetAdminCurrencyRateQueryDTO,
} from "../../../dto/admin/AdminCurrencyRateDTOs";

export interface IGetAdminCurrencyRateUseCase {
  execute(
    query: GetAdminCurrencyRateQueryDTO
  ): Promise<AdminCurrencyRateResponseDTO>;
}
