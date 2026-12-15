import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { CommunityMemberSummaryDTO } from "../../dto/community/CommunityDTOs";
import { ISearchCommunityMembersUseCase } from "../../interface/use-cases/community/ISearchCommunityMembersUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Searches active community members by name for `@mention` autocomplete without exposing private data.
 */
export class SearchCommunityMembersUseCase
  implements ISearchCommunityMembersUseCase
{
  constructor(
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    query: string,
    limit = 10
  ): Promise<CommunityMemberSummaryDTO[]> {
    await this._coordinator.assertCanAccessCommunity(userId);
    return this._messageRepo.searchMembers(query, Math.min(Math.max(limit, 1), 20));
  }
}
