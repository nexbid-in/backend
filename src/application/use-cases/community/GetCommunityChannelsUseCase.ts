import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { CommunityChannelsOverviewResponseDTO } from "../../dto/community/CommunityDTOs";
import { ICommunityRealtimeService } from "../../interface/services/ICommunityRealtimeService";
import { IGetCommunityChannelsUseCase } from "../../interface/use-cases/community/IGetCommunityChannelsUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

const COMMUNITY_DISCLAIMER =
  "Community discussions reflect trader opinions for educational purposes only and do not constitute investment advice.";

/**
 * Retrieves active (or all, for admins) community channels along with unread counts,
 * live online presence count, and the caller's moderation status.
 */
export class GetCommunityChannelsUseCase implements IGetCommunityChannelsUseCase {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _coordinator: CommunityCoordinator,
    private readonly _realtimeService: ICommunityRealtimeService
  ) {}

  async execute(
    userId: string,
    includeArchived = false
  ): Promise<CommunityChannelsOverviewResponseDTO> {
    const { role, moderation } =
      await this._coordinator.assertCanAccessCommunity(userId);

    await this._coordinator.ensureDefaultChannels();

    const showArchived = role === "ADMIN" ? includeArchived : false;
    const channelViews = await this._channelRepo.findAllForUser(
      userId,
      showArchived
    );

    return {
      channels: channelViews.map((view) =>
        CommunityDTOMapper.toChannelSummaryDTO(view, role)
      ),
      onlineUsersCount: this._realtimeService.getOnlineUsersCount(),
      moderation: CommunityDTOMapper.toModerationStatusDTO(moderation),
      disclaimer: COMMUNITY_DISCLAIMER,
    };
  }
}
