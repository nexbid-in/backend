import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import {
  GetCommunityReportsQueryDTO,
  PaginatedCommunityReportsResponseDTO,
} from "../../dto/community/CommunityDTOs";
import { IGetCommunityReportsUseCase } from "../../interface/use-cases/community/IGetCommunityReportsUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";

/**
 * Retrieves paginated community abuse reports for administrative moderation review.
 */
export class GetCommunityReportsUseCase implements IGetCommunityReportsUseCase {
  constructor(private readonly _moderationRepo: ICommunityModerationRepository) {}

  async execute(
    query: GetCommunityReportsQueryDTO
  ): Promise<PaginatedCommunityReportsResponseDTO> {
    const result = await this._moderationRepo.findReports({
      page: query.page,
      limit: query.limit,
      status: query.status,
      reason: query.reason,
    });

    return {
      reports: result.items.map((item) => CommunityDTOMapper.toReportDTO(item)),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }
}
