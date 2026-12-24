import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityMessageResponseDTO,
  PinCommunityMessageRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IPinCommunityMessageUseCase } from "../../interface/use-cases/community/IPinCommunityMessageUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Allows administrators to pin or unpin important community messages inside a channel.
 */
export class PinCommunityMessageUseCase implements IPinCommunityMessageUseCase {
  constructor(
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    adminId: string,
    messageId: string,
    payload: PinCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO> {
    const message = await this._messageRepo.findById(messageId);
    if (!message) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND);
    }

    message.setPinned(payload.isPinned);

    const updatedView = await this._messageRepo.update(message, adminId);
    this._coordinator.emitMessagePinned(message.channelId, updatedView);

    return CommunityDTOMapper.toMessageDTO(updatedView);
  }
}
