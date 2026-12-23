import { CommunityChannel } from "../../../domain/entities/community/CommunityChannel";
import { CommunityUserModeration } from "../../../domain/entities/community/CommunityModeration";
import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { CommunityMessageView } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { ICommunityRealtimeService } from "../../interface/services/ICommunityRealtimeService";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityReactionDTO } from "../../dto/community/CommunityDTOs";

export const COMMUNITY_UPLOAD_FOLDER = "nexbid/community";

/**
 * Shared application coordinator encapsulating cross-cutting community rules:
 * - User access/moderation checks
 * - Attachment URL prefix/folder validation
 * - Real-time WebSocket broadcasts
 */
export class CommunityCoordinator {
  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _userRepo: IUserRepository,
    private readonly _realtimeService: ICommunityRealtimeService,
    private readonly _allowedAttachmentUrlPrefix: string
  ) {}

  async ensureDefaultChannels(): Promise<void> {
    await this._channelRepo.ensureDefaultChannels();
  }

  async assertActiveUser(userId: string): Promise<{
    id: string;
    role: string;
    fullName: string;
  }> {
    const user = await this._userRepo.findById(userId);
    if (!user) {
      throw new AppError(ErrorCodes.UNAUTHORIZED);
    }
    if (user.isBlocked) {
      throw new AppError(ErrorCodes.ACCOUNT_BLOCKED);
    }

    return {
      id: user.id,
      role: user.role,
      fullName: `${user.firstName} ${user.lastName}`.trim(),
    };
  }

  async getModerationState(
    userId: string
  ): Promise<CommunityUserModeration | null> {
    return this._moderationRepo.findUserModeration(userId);
  }

  async assertCanAccessCommunity(userId: string): Promise<{
    id: string;
    role: string;
    fullName: string;
    moderation: CommunityUserModeration | null;
  }> {
    const user = await this.assertActiveUser(userId);
    const moderation = await this._moderationRepo.findUserModeration(userId);
    moderation?.assertCanAccessCommunity();
    return { ...user, moderation };
  }

  async assertCanParticipate(userId: string): Promise<{
    id: string;
    role: string;
    fullName: string;
  }> {
    const { id, role, fullName, moderation } =
      await this.assertCanAccessCommunity(userId);
    moderation?.assertCanParticipate();
    return { id, role, fullName };
  }

  async assertChannelMember(channelId: string, userId: string): Promise<void> {
    const isMember = await this._channelRepo.isUserMember(channelId, userId);
    if (!isMember) {
      throw new AppError(ErrorCodes.COMMUNITY_CHANNEL_NOT_JOINED);
    }
  }

  validateAttachmentUrls(attachmentUrls?: string[]): string[] {
    if (!attachmentUrls || attachmentUrls.length === 0) {
      return [];
    }

    const cleaned = Array.from(
      new Set(attachmentUrls.map((url) => url.trim()).filter(Boolean))
    );

    for (const url of cleaned) {
      if (
        !url.startsWith(this._allowedAttachmentUrlPrefix) ||
        !url.includes(`/${COMMUNITY_UPLOAD_FOLDER}/`)
      ) {
        throw new AppError(ErrorCodes.COMMUNITY_INVALID_ATTACHMENT_URL);
      }
    }

    return cleaned;
  }

  emitMessageCreated(
    channelId: string,
    messageView: CommunityMessageView
  ): void {
    this._realtimeService.emitMessageCreated(
      channelId,
      CommunityDTOMapper.toMessageDTO(messageView)
    );
  }

  emitMessageUpdated(
    channelId: string,
    messageView: CommunityMessageView
  ): void {
    this._realtimeService.emitMessageUpdated(
      channelId,
      CommunityDTOMapper.toMessageDTO(messageView)
    );
  }

  emitMessageDeleted(channelId: string, messageId: string): void {
    this._realtimeService.emitMessageDeleted(channelId, messageId);
  }

  emitMessagePinned(
    channelId: string,
    messageView: CommunityMessageView
  ): void {
    this._realtimeService.emitMessagePinned(
      channelId,
      CommunityDTOMapper.toMessageDTO(messageView)
    );
  }

  emitChannelUpdated(
    channel: CommunityChannel,
    actorRole: string,
    memberCount = 0
  ): void {
    this._realtimeService.emitChannelUpdated(
      CommunityDTOMapper.toStandaloneChannelDTO(channel, actorRole, {
        memberCount,
      })
    );
  }

  emitChannelMembershipUpdated(
    channelId: string,
    memberCount: number,
    userId: string,
    isJoined: boolean
  ): void {
    this._realtimeService.emitChannelMembershipUpdated(
      channelId,
      memberCount,
      userId,
      isJoined
    );
  }

  emitReactionUpdated(
    channelId: string,
    messageId: string,
    reactions: CommunityReactionDTO[]
  ): void {
    this._realtimeService.emitReactionUpdated(channelId, messageId, reactions);
  }

  emitModerationUpdated(
    userId: string,
    moderation: CommunityUserModeration
  ): void {
    this._realtimeService.emitUserModerationUpdated(
      userId,
      CommunityDTOMapper.toModerationStatusDTO(moderation)
    );
  }
}
