import {
  CommunityReportItemDTO,
  ReviewCommunityReportRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IReviewCommunityReportUseCase {
  execute(
    adminId: string,
    reportId: string,
    payload: ReviewCommunityReportRequestDTO
  ): Promise<CommunityReportItemDTO>;
}
