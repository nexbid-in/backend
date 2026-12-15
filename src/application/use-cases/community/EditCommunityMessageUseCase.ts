import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { CommunityContentParser } from "../../../domain/services/community/CommunityContentParser";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityMessageResponseDTO,
  EditCommunityMessageRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IEditCommunityMessageUseCase } from "../../interface/use-cases/community/IEditCommunityMessageUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Updates the text and extracted market tags of an existing community message owned by the caller.
 */
export class EditCommunityMessageUseCase implements IEditCommunityMessageUseCase {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    messageId: string,
    payload: EditCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO> {
    await this._coordinator.assertCanParticipate(userId);

    const message = await this._messageRepo.findById(messageId);
    if (!message) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND);
    }

    const channel = await this._channelRepo.findById(message.channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }
    if (channel.isArchived) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_ARCHIVED);
    }

    const parsedSymbols = CommunityContentParser.extractStockSymbols(
      payload.body,
      payload.mentionedSymbols
    );
    const mentionedSymbols =
      this._coordinator.filterKnownMarketSymbols(parsedSymbols);

    const mentionedUserIds = await this._coordinator.filterValidMentionedUserIds(
      userId,
      payload.mentionedUserIds
    );

    message.edit(userId, payload.body, mentionedSymbols, mentionedUserIds);

    const updatedView = await this._messageRepo.update(message, userId);
    this._coordinator.emitMessageUpdated(channel.id, updatedView);

    return CommunityDTOMapper.toMessageDTO(updatedView);
  }
}
