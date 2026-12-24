import {
  UpdateAdminWalletStatusDTO,
  UpdateAdminWalletStatusResponseDTO,
} from "../../../dto/admin/AdminFundsDTOs";

export interface IUpdateAdminWalletStatusUseCase {
  execute(
    dto: UpdateAdminWalletStatusDTO
  ): Promise<UpdateAdminWalletStatusResponseDTO>;
}
