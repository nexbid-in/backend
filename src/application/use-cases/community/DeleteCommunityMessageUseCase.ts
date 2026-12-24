import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { CommunityMessageResponseDTO } from "../../dto/community/CommunityDTOs";
import { IDeleteCommunityMessageUseCase } from "../../interface/use-cases/community/IDeleteCommunityMessageUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Soft-deletes a community message on behalf of its author or an administrator.
 */
export class DeleteCommunityMessageUseCase
  implements IDeleteCommunityMessageUseCase
{
  constructor(
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    actorId: string,
    actorRole: string,
    messageId: string
  ): Promise<CommunityMessageResponseDTO> {
    if (actorRole === "ADMIN") {
      await this._coordinator.assertActiveUser(actorId);
    } else {
      await this._coordinator.assertCanAccessCommunity(actorId);
    }

    const message = await this._messageRepo.findById(messageId);
    if (!message) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND);
    }

    message.softDelete(actorId, actorRole);

    const updatedView = await this._messageRepo.update(message, actorId);
    this._coordinator.emitMessageDeleted(message.channelId, message.id);

    return CommunityDTOMapper.toMessageDTO(updatedView);
  }
}
