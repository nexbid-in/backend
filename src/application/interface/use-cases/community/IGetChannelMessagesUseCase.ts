import {
  ChannelMessagesResponseDTO,
  GetChannelMessagesQueryDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IGetChannelMessagesUseCase {
  execute(
    userId: string,
    channelId: string,
    query: GetChannelMessagesQueryDTO
  ): Promise<ChannelMessagesResponseDTO>;
}
