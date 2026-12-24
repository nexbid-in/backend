import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  ChannelMessagesResponseDTO,
  GetChannelMessagesQueryDTO,
} from "../../dto/community/CommunityDTOs";
import { ICommunityRealtimeService } from "../../interface/services/ICommunityRealtimeService";
import { IGetChannelMessagesUseCase } from "../../interface/use-cases/community/IGetChannelMessagesUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Retrieves cursor-paginated message history and pinned messages for a channel.
 */
export class GetChannelMessagesUseCase implements IGetChannelMessagesUseCase {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator,
    private readonly _realtimeService: ICommunityRealtimeService
  ) {}

  async execute(
    userId: string,
    channelId: string,
    query: GetChannelMessagesQueryDTO
  ): Promise<ChannelMessagesResponseDTO> {
    const { role } = await this._coordinator.assertCanAccessCommunity(userId);

    const channel = await this._channelRepo.findById(channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }

    const [membership, result] = await Promise.all([
      this._channelRepo.getMembershipSnapshot(channel.id, userId),
      this._messageRepo.findChannelMessages({
        channelId: channel.id,
        viewerId: userId,
        before: query.before,
        limit: query.limit,
      }),
    ]);

    return {
      channel: CommunityDTOMapper.toStandaloneChannelDTO(
        channel,
        role,
        membership
      ),
      messages: result.items.map((view) => CommunityDTOMapper.toMessageDTO(view)),
      pinnedMessages: result.pinnedMessages.map((view) =>
        CommunityDTOMapper.toMessageDTO(view)
      ),
      hasMore: result.hasMore,
      nextCursor: result.nextCursor,
      channelOnlineCount: this._realtimeService.getChannelOnlineCount(channel.id),
    };
  }
}
