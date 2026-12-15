import { MarkChannelReadRequestDTO } from "../../../dto/community/CommunityDTOs";

export interface IMarkChannelReadUseCase {
  execute(
    userId: string,
    channelId: string,
    payload: MarkChannelReadRequestDTO
  ): Promise<{ channelId: string; readAt: string }>;
}
