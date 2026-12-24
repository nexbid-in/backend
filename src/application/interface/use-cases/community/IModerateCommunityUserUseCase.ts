import {
  CommunityUserModerationStatusDTO,
  ModerateCommunityUserRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface IModerateCommunityUserUseCase {
  execute(
    adminId: string,
    targetUserId: string,
    payload: ModerateCommunityUserRequestDTO
  ): Promise<CommunityUserModerationStatusDTO>;
}
