import {
  CommunityMessage,
  CommunityMessageType,
} from "../../../domain/entities/community/CommunityMessage";
import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityMessageResponseDTO,
  SendCommunityMessageRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IRateLimiter } from "../../interface/services/IRateLimiter";
import { ISendCommunityMessageUseCase } from "../../interface/use-cases/community/ISendCommunityMessageUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

const MESSAGE_RATE_LIMIT = 10;
const MESSAGE_RATE_WINDOW_SECONDS = 15;

/**
 * Validates participation permissions, rate limits, attachments, and parent replies
 * before persisting and broadcasting a new community message.
 */
export class SendCommunityMessageUseCase implements ISendCommunityMessageUseCase {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _rateLimiter: IRateLimiter,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    userId: string,
    channelId: string,
    payload: SendCommunityMessageRequestDTO
  ): Promise<CommunityMessageResponseDTO> {
    const { role } = await this._coordinator.assertCanParticipate(userId);

    const channel = await this._channelRepo.findById(channelId);
    if (!channel) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND);
    }

    channel.assertCanPost(role);
    await this._coordinator.assertChannelMember(channel.id, userId);

    if (role !== "ADMIN") {
      const allowed = await this._rateLimiter.incrementAndCheck(
        `community_msg:user:${userId}`,
        MESSAGE_RATE_LIMIT,
        MESSAGE_RATE_WINDOW_SECONDS
      );
      if (!allowed) {
        throw new AppError(ErrorCodes.COMMUNITY_RATE_LIMIT_EXCEEDED);
      }
    }

    if (payload.parentMessageId) {
      const validParent = await this._messageRepo.validateParentMessage(
        payload.parentMessageId,
        channel.id
      );
      if (!validParent) {
        throw new AppError(ErrorCodes.COMMUNITY_INVALID_PARENT_MESSAGE);
      }
    }

    const attachmentUrls = this._coordinator.validateAttachmentUrls(
      payload.attachmentUrls
    );
    const body = payload.body?.trim() ?? "";

    const entity = CommunityMessage.create({
      channelId: channel.id,
      senderId: userId,
      parentMessageId: payload.parentMessageId ?? null,
      type: CommunityMessageType.TEXT,
      body,
      attachmentUrls,
    });

    const savedView = await this._messageRepo.create(entity);

    this._coordinator.emitMessageCreated(channel.id, savedView);

    return CommunityDTOMapper.toMessageDTO(savedView);
  }
}
