import { CommunityChannel } from "../../../domain/entities/community/CommunityChannel";
import { CommunityUserModeration } from "../../../domain/entities/community/CommunityModeration";
import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { ICommunityChannelRepository } from "../../../domain/repositories/community/ICommunityChannelRepository";
import {
  CommunityMessageView,
  ICommunityMessageRepository,
} from "../../../domain/repositories/community/ICommunityMessageRepository";
import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { IMarketSymbolRegistry } from "../../interface/services/IMarketSymbolRegistry";
import { INotificationService } from "../../interface/services/INotificationService";
import { ICommunityRealtimeService } from "../../interface/services/ICommunityRealtimeService";
import { IUserRepository } from "../../../domain/repositories/user/IUserRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import {
  CommunityReactionDTO,
} from "../../dto/community/CommunityDTOs";

export const COMMUNITY_UPLOAD_FOLDER = "nexbid/community";

/**
 * Shared application coordinator encapsulating cross-cutting community rules:
 * - User access/moderation checks
 * - Cloudinary attachment validation
 * - Validated ticker symbol filtering
 * - `@mention` notification dispatch & real-time WebSocket broadcasts
 */
export class CommunityCoordinator {
  private readonly _allowedCloudinaryPrefix: string;

  constructor(
    private readonly _channelRepo: ICommunityChannelRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _userRepo: IUserRepository,
    private readonly _symbolRegistry: IMarketSymbolRegistry,
    private readonly _notificationService: INotificationService,
    private readonly _realtimeService: ICommunityRealtimeService,
    cloudinaryCloudName: string
  ) {
    this._allowedCloudinaryPrefix = `https://res.cloudinary.com/${cloudinaryCloudName}/`;
  }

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

  validateAttachmentUrls(attachmentUrls?: string[]): string[] {
    if (!attachmentUrls || attachmentUrls.length === 0) {
      return [];
    }

    const cleaned = Array.from(
      new Set(attachmentUrls.map((url) => url.trim()).filter(Boolean))
    );

    for (const url of cleaned) {
      if (
        !url.startsWith(this._allowedCloudinaryPrefix) ||
        !url.includes(`/${COMMUNITY_UPLOAD_FOLDER}/`)
      ) {
        throw new AppError(ErrorCodes.COMMUNITY_INVALID_ATTACHMENT_URL);
      }
    }

    return cleaned;
  }

  filterKnownMarketSymbols(candidates: string[]): string[] {
    if (candidates.length === 0) {
      return [];
    }

    return candidates.filter((symbol) =>
      this._symbolRegistry.hasSymbol(symbol)
    );
  }

  async filterValidMentionedUserIds(
    senderId: string,
    mentionedUserIds?: string[]
  ): Promise<string[]> {
    if (!mentionedUserIds || mentionedUserIds.length === 0) {
      return [];
    }

    const candidates = Array.from(
      new Set(
        mentionedUserIds
          .map((id) => id.trim())
          .filter((id) => id.length > 0 && id !== senderId)
      )
    ).slice(0, 10);

    if (candidates.length === 0) {
      return [];
    }

    return this._messageRepo.findActiveMemberIds(candidates);
  }

  async notifyMentionedUsers(
    channel: CommunityChannel,
    messageView: CommunityMessageView,
    senderName: string
  ): Promise<void> {
    const recipientIds = messageView.message.mentionedUserIds.filter(
      (id) => id !== messageView.message.senderId
    );
    if (recipientIds.length === 0) {
      return;
    }

    const preview =
      messageView.message.body.length > 120
        ? `${messageView.message.body.slice(0, 117)}...`
        : messageView.message.body;

    await this._notificationService.notifyUsers(
      recipientIds.map((userId) => ({
        userId,
        type: NotificationType.COMMUNITY_MENTION,
        severity: NotificationSeverity.INFO,
        title: `${senderName} mentioned you in #${channel.name}`,
        message: preview || "Shared an image in community chat",
        metadata: {
          channelId: channel.id,
          channelSlug: channel.slug,
          messageId: messageView.message.id,
          senderId: messageView.message.senderId,
        },
        dedupKey: `community_mention:${messageView.message.id}:${userId}`,
      }))
    );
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

  emitChannelUpdated(channel: CommunityChannel, actorRole: string): void {
    this._realtimeService.emitChannelUpdated(
      CommunityDTOMapper.toStandaloneChannelDTO(channel, actorRole)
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
