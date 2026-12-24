import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { MarkChannelReadRequestDTO } from "../../dto/community/CommunityDTOs";
import { IMarkChannelReadUseCase } from "../../interface/use-cases/community/IMarkChannelReadUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Updates the user's read-receipt cursor for a community channel.
 */
export class MarkChannelReadUseCase implements IMarkChannelReadUseCase {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    channelId: string,
    payload: MarkChannelReadRequestDTO
  ): Promise<{ channelId: string; readAt: string }> {
    await this._coordinator.assertCanAccessCommunity(userId);

    const channel = await this._channelRepo.findById(channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }
    await this._coordinator.assertChannelMember(channel.id, userId);

    const readAt = new Date();
    await this._channelRepo.markChannelRead(
      channel.id,
      userId,
      payload.lastReadMessageId ?? null,
      readAt
    );

    return {
      channelId: channel.id,
      readAt: readAt.toISOString(),
    };
  }
}
