import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { ChannelMembershipResponseDTO } from "../../dto/community/CommunityDTOs";
import { IJoinCommunityChannelUseCase } from "../../interface/use-cases/community/IJoinCommunityChannelUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Adds a user as a member of a community channel, initializing their unread cursor at join time.
 */
export class JoinCommunityChannelUseCase
  implements IJoinCommunityChannelUseCase
{
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    channelId: string
  ): Promise<ChannelMembershipResponseDTO> {
    await this._coordinator.assertCanAccessCommunity(userId);

    const channel = await this._channelRepo.findById(channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }
    if (channel.isArchived) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_ARCHIVED);
    }

    const { joinedAt, memberCount } = await this._channelRepo.joinChannel(
      channel.id,
      userId
    );

    this._coordinator.emitChannelMembershipUpdated(
      channel.id,
      memberCount,
      userId,
      true
    );

    return {
      channelId: channel.id,
      isJoined: true,
      joinedAt: joinedAt.toISOString(),
      memberCount,
    };
  }
}
