import {
  GetCommunityReportsQueryDTO,
  PaginatedCommunityReportsResponseDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IGetCommunityReportsUseCase {
  execute(
    query: GetCommunityReportsQueryDTO
  ): Promise<PaginatedCommunityReportsResponseDTO>;
}
