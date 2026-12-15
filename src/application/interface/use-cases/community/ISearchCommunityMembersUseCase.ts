import { CommunityMemberSummaryDTO } from "../../../dto/community/CommunityDTOs";

export interface ISearchCommunityMembersUseCase {
  execute(
    userId: string,
    query: string,
    limit?: number
  ): Promise<CommunityMemberSummaryDTO[]>;
}
