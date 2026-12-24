import { ChannelMembershipResponseDTO } from "../../../dto/community/CommunityDTOs";

export interface IJoinCommunityChannelUseCase {
  execute(
    userId: string,
    channelId: string
  ): Promise<ChannelMembershipResponseDTO>;
}
