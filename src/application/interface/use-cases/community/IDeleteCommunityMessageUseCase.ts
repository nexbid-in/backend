import { CommunityMessageResponseDTO } from "../../../dto/community/CommunityDTOs";

export interface IDeleteCommunityMessageUseCase {
  execute(
    actorId: string,
    actorRole: string,
    messageId: string
  ): Promise<CommunityMessageResponseDTO>;
}
