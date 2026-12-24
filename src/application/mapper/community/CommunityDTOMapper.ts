import { CommunityChannel } from "../../../domain/entities/community/CommunityChannel";
import { CommunityUserModeration } from "../../../domain/entities/community/CommunityModeration";
import { ChannelListItemView } from "../../../domain/repositories/community/ICommunityChannelRepository";
import { CommunityMessageView } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { CommunityReportView } from "../../../domain/repositories/community/ICommunityModerationRepository";
import {
  CommunityChannelSummaryDTO,
  CommunityMessageResponseDTO,
  CommunityReportItemDTO,
  CommunityUserModerationStatusDTO,
} from "../../dto/community/CommunityDTOs";

const DELETED_MESSAGE_PLACEHOLDER = "[This message was deleted]";

/**
 * Pure DTO mapper converting Community Chat domain objects and repository views into API payloads.
 */
export class CommunityDTOMapper {
  static toChannelSummaryDTO(
    view: ChannelListItemView,
    userRole: string
  ): CommunityChannelSummaryDTO {
    return {
      id: view.channel.id,
      slug: view.channel.slug,
      name: view.channel.name,
      description: view.channel.description,
      type: view.channel.type,
      isArchived: view.channel.isArchived,
      isReadOnly: view.channel.isReadOnlyForRole(userRole),
      isJoined: view.isJoined,
      joinedAt: view.joinedAt ? view.joinedAt.toISOString() : null,
      memberCount: view.memberCount,
      sortOrder: view.channel.sortOrder,
      unreadCount: view.unreadCount,
      lastReadAt: view.lastReadAt ? view.lastReadAt.toISOString() : null,
      lastMessageAt: view.channel.lastMessageAt
        ? view.channel.lastMessageAt.toISOString()
        : null,
      lastMessagePreview: view.lastMessagePreview
        ? {
            id: view.lastMessagePreview.id,
            body: view.lastMessagePreview.body,
            senderName: view.lastMessagePreview.senderName,
            createdAt: view.lastMessagePreview.createdAt.toISOString(),
          }
        : null,
    };
  }

  static toStandaloneChannelDTO(
    channel: CommunityChannel,
    userRole: string,
    membership?: {
      isJoined?: boolean;
      joinedAt?: Date | null;
      memberCount?: number;
    }
  ): CommunityChannelSummaryDTO {
    return {
      id: channel.id,
      slug: channel.slug,
      name: channel.name,
      description: channel.description,
      type: channel.type,
      isArchived: channel.isArchived,
      isReadOnly: channel.isReadOnlyForRole(userRole),
      isJoined: membership?.isJoined ?? false,
      joinedAt: membership?.joinedAt ? membership.joinedAt.toISOString() : null,
      memberCount: membership?.memberCount ?? 0,
      sortOrder: channel.sortOrder,
      unreadCount: 0,
      lastReadAt: null,
      lastMessageAt: channel.lastMessageAt
        ? channel.lastMessageAt.toISOString()
        : null,
      lastMessagePreview: null,
    };
  }

  static toModerationStatusDTO(
    moderation: CommunityUserModeration | null,
    now: Date = new Date()
  ): CommunityUserModerationStatusDTO {
    if (!moderation) {
      return {
        isMuted: false,
        mutedUntil: null,
        isBanned: false,
        reason: null,
      };
    }

    const activelyMuted = moderation.isActivelyMuted(now);
    return {
      isMuted: activelyMuted,
      mutedUntil:
        activelyMuted && moderation.mutedUntil
          ? moderation.mutedUntil.toISOString()
          : null,
      isBanned: moderation.isBanned,
      reason: moderation.reason,
    };
  }

  static toMessageDTO(view: CommunityMessageView): CommunityMessageResponseDTO {
    const isDeleted = view.message.isDeleted;

    return {
      id: view.message.id,
      channelId: view.message.channelId,
      type: view.message.type,
      body: isDeleted ? DELETED_MESSAGE_PLACEHOLDER : view.message.body,
      attachmentUrls: isDeleted ? [] : view.message.attachmentUrls,
      isPinned: isDeleted ? false : view.message.isPinned,
      isDeleted,
      editedAt: view.message.editedAt
        ? view.message.editedAt.toISOString()
        : null,
      createdAt: view.message.createdAt.toISOString(),
      sender: { ...view.sender },
      parentMessage: view.parentMessage
        ? {
            ...view.parentMessage,
            body: view.parentMessage.isDeleted
              ? DELETED_MESSAGE_PLACEHOLDER
              : view.parentMessage.body,
          }
        : null,
      reactions: isDeleted ? [] : view.reactions.map((r) => ({ ...r })),
    };
  }

  static toReportDTO(view: CommunityReportView): CommunityReportItemDTO {
    return {
      id: view.report.id,
      reason: view.report.reason,
      details: view.report.details,
      status: view.report.status,
      reviewedById: view.report.reviewedById,
      reviewedAt: view.report.reviewedAt
        ? view.report.reviewedAt.toISOString()
        : null,
      resolutionNote: view.report.resolutionNote,
      createdAt: view.report.createdAt.toISOString(),
      reporter: { ...view.reporter },
      reportedUser: {
        id: view.reportedUser.id,
        firstName: view.reportedUser.firstName,
        lastName: view.reportedUser.lastName,
        email: view.reportedUser.email,
        profileImage: view.reportedUser.profileImage,
        communityModeration: this.toModerationStatusDTO(
          view.reportedUser.communityModeration
        ),
      },
      message: {
        ...view.message,
        body: view.message.body,
        createdAt: view.message.createdAt.toISOString(),
      },
    };
  }
}
