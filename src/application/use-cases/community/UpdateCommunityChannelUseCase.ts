import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityChannelSummaryDTO,
  UpdateCommunityChannelRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IUpdateCommunityChannelUseCase } from "../../interface/use-cases/community/IUpdateCommunityChannelUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Allows administrators to rename, reconfigure, or archive community chat channels.
 */
export class UpdateCommunityChannelUseCase
  implements IUpdateCommunityChannelUseCase
{
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    channelId: string,
    payload: UpdateCommunityChannelRequestDTO
  ): Promise<CommunityChannelSummaryDTO> {
    const channel = await this._channelRepo.findById(channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }

    channel.updateDetails({
      name: payload.name,
      description: payload.description,
      type: payload.type,
      isArchived: payload.isArchived,
      sortOrder: payload.sortOrder,
    });

    const updated = await this._channelRepo.update(channel);
    const memberCount = await this._channelRepo.getChannelMemberCount(updated.id);
    this._coordinator.emitChannelUpdated(updated, "ADMIN", memberCount);

    return CommunityDTOMapper.toStandaloneChannelDTO(updated, "ADMIN", {
      memberCount,
    });
  }
}
