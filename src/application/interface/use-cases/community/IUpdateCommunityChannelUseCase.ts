import {
  CommunityChannelSummaryDTO,
  UpdateCommunityChannelRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IUpdateCommunityChannelUseCase {
  execute(
    channelId: string,
    payload: UpdateCommunityChannelRequestDTO
  ): Promise<CommunityChannelSummaryDTO>;
}
