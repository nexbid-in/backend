import { CommunityChannelsOverviewResponseDTO } from "../../../dto/community/CommunityDTOs";

export interface IGetCommunityChannelsUseCase {
  execute(
    userId: string,
    includeArchived?: boolean
  ): Promise<CommunityChannelsOverviewResponseDTO>;
}
