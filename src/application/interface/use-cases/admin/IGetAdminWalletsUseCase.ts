import {
  AdminWalletsQueryDTO,
  PaginatedAdminWalletsResponseDTO,
} from "../../../dto/admin/AdminFundsDTOs";

export interface IGetAdminWalletsUseCase {
  execute(
    query: AdminWalletsQueryDTO
  ): Promise<PaginatedAdminWalletsResponseDTO>;
}
