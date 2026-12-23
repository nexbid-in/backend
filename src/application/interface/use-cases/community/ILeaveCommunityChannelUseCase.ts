import { ChannelMembershipResponseDTO } from "../../../dto/community/CommunityDTOs";

export interface ILeaveCommunityChannelUseCase {
  execute(
    userId: string,
    channelId: string
  ): Promise<ChannelMembershipResponseDTO>;
}
