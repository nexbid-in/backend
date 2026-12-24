import { ReportCommunityMessageRequestDTO } from "../../../dto/community/CommunityDTOs";

export interface IReportCommunityMessageUseCase {
  execute(
    reporterId: string,
    messageId: string,
    payload: ReportCommunityMessageRequestDTO
  ): Promise<{ reportId: string; status: string }>;
}
