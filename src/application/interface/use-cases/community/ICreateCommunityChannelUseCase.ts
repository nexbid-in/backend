import {
  CommunityChannelSummaryDTO,
  CreateCommunityChannelRequestDTO,
} from "../../../dto/community/CommunityDTOs";

export interface ICreateCommunityChannelUseCase {
  execute(
    adminId: string,
    payload: CreateCommunityChannelRequestDTO
  ): Promise<CommunityChannelSummaryDTO>;
}
