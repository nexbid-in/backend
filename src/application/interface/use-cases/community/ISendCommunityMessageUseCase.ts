import {
  CommunityMessageResponseDTO,
  SendCommunityMessageRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface ISendCommunityMessageUseCase {
  execute(
    userId: string,
    channelId: string,
    payload: SendCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO>;
}
