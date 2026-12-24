import {
  UpdateAdminCurrencyRateRequestDTO,
  UpdateAdminCurrencyRateResponseDTO,
} from "../../../dto/admin/AdminCurrencyRateDTOs";

export interface IUpdateAdminCurrencyRateUseCase {
  execute(
    adminId: string,
    payload: UpdateAdminCurrencyRateRequestDTO
  ): Promise<UpdateAdminCurrencyRateResponseDTO>;
}
