import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { ChannelMembershipResponseDTO } from "../../dto/community/CommunityDTOs";
import { ILeaveCommunityChannelUseCase } from "../../interface/use-cases/community/ILeaveCommunityChannelUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Removes a user's membership and read cursor from a community channel.
 */
export class LeaveCommunityChannelUseCase
  implements ILeaveCommunityChannelUseCase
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

    const { memberCount } = await this._channelRepo.leaveChannel(
      channel.id,
      userId
    );

    this._coordinator.emitChannelMembershipUpdated(
      channel.id,
      memberCount,
      userId,
      false
    );

    return {
      channelId: channel.id,
      isJoined: false,
      joinedAt: null,
      memberCount,
    };
  }
}
