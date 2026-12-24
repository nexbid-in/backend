import { CommunityUserModeration } from "../../../domain/entities/community/CommunityModeration";
import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityUserModerationStatusDTO,
  ModerateCommunityUserRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IModerateCommunityUserUseCase } from "../../interface/use-cases/community/IModerateCommunityUserUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Applies community-level mute or ban actions against a user and notifies live sockets.
 */
export class ModerateCommunityUserUseCase
  implements IModerateCommunityUserUseCase
{
  constructor(
    private readonly _userRepo: IUserRepository,
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    adminId: string,
    targetUserId: string,
    payload: ModerateCommunityUserRequestDTO
  ): Promise<CommunityUserModerationStatusDTO> {
    const targetUser = await this._userRepo.findById(targetUserId);
    if (!targetUser) {
      throw new AppError(ErrorCodes.NOT_FOUND);
    }
    if (targetUser.role === "ADMIN") {
      throw new AppError(ErrorCodes.COMMUNITY_CANNOT_MODERATE_ADMIN);
    }

    const existing = await this._moderationRepo.findUserModeration(targetUserId);
    const moderation =
      existing ?? CommunityUserModeration.createDefault(targetUserId);

    moderation.applyAction(payload.action, adminId, {
      muteDurationMinutes: payload.muteDurationMinutes,
      reason: payload.reason,
    });

    const saved = await this._moderationRepo.saveUserModeration(moderation);
    this._coordinator.emitModerationUpdated(targetUserId, saved);

    return CommunityDTOMapper.toModerationStatusDTO(saved);
  }
}
