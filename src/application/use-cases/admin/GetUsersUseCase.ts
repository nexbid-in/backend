import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { GetUsersQueryDTO, PaginatedUsersResponseDTO } from "../../dto/admin/GetUsersDTO";
import { IGetUsersUseCase } from "../../interface/use-cases/admin/IGetUsersUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";

export class GetUsersUseCase implements IGetUsersUseCase {
    constructor(
        private readonly _userRepo: IUserRepository,
        private readonly _moderationRepo: ICommunityModerationRepository
    ) {}

    async execute(query: GetUsersQueryDTO): Promise<PaginatedUsersResponseDTO> {
        const { data: users, total } = await this._userRepo.findManyWithFilters({
            page: query.page,
            limit: query.limit,
            search: query.search,
            status: query.status,
        });

        const moderations =
            users.length > 0
                ? await this._moderationRepo.findUserModerationsByUserIds(
                      users.map((u) => u.id)
                  )
                : [];
        const moderationMap = new Map(moderations.map((m) => [m.userId, m]));

        const userList = users.map((user) => ({
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email.getValue(),
            profileImage: user.profileImage,
            isBlocked: user.isBlocked,
            createdAt: user.createdAt,
            lastActiveAt: user.lastActiveAt,
            communityModeration: CommunityDTOMapper.toModerationStatusDTO(
                moderationMap.get(user.id) ?? null
            ),
        }));

        return {
            users: userList,
            pagination: {
                page: query.page,
                limit: query.limit,
                totalUsers: total,
                totalPages: Math.ceil(total / query.limit),
            }
        }
    }
}