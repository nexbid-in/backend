import {
  CommunityMessageResponseDTO,
  EditCommunityMessageRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IEditCommunityMessageUseCase {
  execute(
    userId: string,
    messageId: string,
    payload: EditCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO>;
}
