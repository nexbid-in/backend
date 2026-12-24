import {
  ToggleMessageReactionRequestDTO,
  ToggleMessageReactionResponseDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IToggleMessageReactionUseCase {
  execute(
    userId: string,
    messageId: string,
    payload: ToggleMessageReactionRequestDTO
  ): Promise<ToggleMessageReactionResponseDTO>;
}
