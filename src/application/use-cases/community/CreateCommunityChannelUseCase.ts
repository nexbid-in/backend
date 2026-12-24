import { CommunityChannel } from "../../../domain/entities/community/CommunityChannel";
import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityChannelSummaryDTO,
  CreateCommunityChannelRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { ICreateCommunityChannelUseCase } from "../../interface/use-cases/community/ICreateCommunityChannelUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Allows administrators to create new community chat channels.
 */
export class CreateCommunityChannelUseCase
  implements ICreateCommunityChannelUseCase
{
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    _adminId: string,
    payload: CreateCommunityChannelRequestDTO
  ): Promise<CommunityChannelSummaryDTO> {
    const normalizedSlug = payload.slug.trim().toLowerCase();
    const existing = await this._channelRepo.findBySlug(normalizedSlug);
    if (existing) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_ALREADY_EXISTS);
    }

    const channel = CommunityChannel.create({
      slug: normalizedSlug,
      name: payload.name,
      description: payload.description,
      type: payload.type,
      sortOrder: payload.sortOrder ?? 10,
    });

    const saved = await this._channelRepo.create(channel);
    this._coordinator.emitChannelUpdated(saved, "ADMIN");

    return CommunityDTOMapper.toStandaloneChannelDTO(saved, "ADMIN");
  }
}
