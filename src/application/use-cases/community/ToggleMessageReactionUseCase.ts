import { isValidCommunityReactionEmoji } from "../../../domain/entities/community/CommunityMessage";
import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  ToggleMessageReactionRequestDTO,
  ToggleMessageReactionResponseDTO,
} from "../../dto/community/CommunityDTOs";
import { IToggleMessageReactionUseCase } from "../../interface/use-cases/community/IToggleMessageReactionUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Toggles an emoji reaction on an active community message and broadcasts the updated summary.
 */
export class ToggleMessageReactionUseCase
  implements IToggleMessageReactionUseCase
{
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    messageId: string,
    payload: ToggleMessageReactionRequestDTO
  ): Promise<ToggleMessageReactionResponseDTO> {
    await this._coordinator.assertCanParticipate(userId);

    const emoji = payload.emoji.trim();
    if (!isValidCommunityReactionEmoji(emoji)) {
      throw new AppError(ErrorCodes.COMMUNITY_INVALID_REACTION);
    }

    const message = await this._messageRepo.findById(messageId);
    if (!message) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND);
    }
    if (message.isDeleted) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED);
    }

    const channel = await this._channelRepo.findById(message.channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }
    if (channel.isArchived) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_ARCHIVED);
    }
    await this._coordinator.assertChannelMember(channel.id, userId);

    const { reactions, channelId } = await this._messageRepo.toggleReaction(
      message.id,
      userId,
      emoji
    );

    this._coordinator.emitReactionUpdated(channelId, message.id, reactions);

    return {
      messageId: message.id,
      channelId,
      reactions,
    };
  }
}
