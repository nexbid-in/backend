import {
  CommunityMessageResponseDTO,
  PinCommunityMessageRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IPinCommunityMessageUseCase {
  execute(
    adminId: string,
    messageId: string,
    payload: PinCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO>;
}
