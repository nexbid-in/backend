import { CommunityChannelType } from "../../../domain/entities/community/CommunityChannel";
import { CommunityMessageType } from "../../../domain/entities/community/CommunityMessage";
import { CommunityModerationAction } from "../../../domain/entities/community/CommunityModeration";
import {
  CommunityReportReason,
  CommunityReportStatus,
} from "../../../domain/entities/community/CommunityReport";

export interface CommunityChannelSummaryDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  type: CommunityChannelType;
  isArchived: boolean;
  isReadOnly: boolean;
  isJoined: boolean;
  joinedAt: string | null;
  memberCount: number;
  sortOrder: number;
  unreadCount: number;
  lastReadAt: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: {
    id: string;
    body: string;
    senderName: string;
    createdAt: string;
  } | null;
}

export interface CommunityUserModerationStatusDTO {
  isMuted: boolean;
  mutedUntil: string | null;
  isBanned: boolean;
  reason: string | null;
}

export interface CommunityChannelsOverviewResponseDTO {
  channels: CommunityChannelSummaryDTO[];
  onlineUsersCount: number;
  moderation: CommunityUserModerationStatusDTO;
  disclaimer: string;
}

export interface CommunityReactionDTO {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface CommunityMessageResponseDTO {
  id: string;
  channelId: string;
  type: CommunityMessageType;
  body: string;
  attachmentUrls: string[];
  isPinned: boolean;
  isDeleted: boolean;
  editedAt: string | null;
  createdAt: string;
  sender: {
    id: string;
    firstName: string;
    lastName: string;
    profileImage: string | null;
    role: string;
  };
  parentMessage: {
    id: string;
    senderId: string;
    senderName: string;
    body: string;
    isDeleted: boolean;
  } | null;
  reactions: CommunityReactionDTO[];
}

export interface GetChannelMessagesQueryDTO {
  before?: string;
  limit: number;
}

export interface ChannelMessagesResponseDTO {
  channel: CommunityChannelSummaryDTO;
  messages: CommunityMessageResponseDTO[];
  pinnedMessages: CommunityMessageResponseDTO[];
  hasMore: boolean;
  nextCursor: string | null;
  channelOnlineCount: number;
}

export interface SendCommunityMessageRequestDTO {
  body?: string;
  parentMessageId?: string;
  attachmentUrls?: string[];
}

export interface EditCommunityMessageRequestDTO {
  body: string;
}

export interface ToggleMessageReactionRequestDTO {
  emoji: string;
}

export interface ToggleMessageReactionResponseDTO {
  messageId: string;
  channelId: string;
  reactions: CommunityReactionDTO[];
}

export interface MarkChannelReadRequestDTO {
  lastReadMessageId?: string;
}

export interface ChannelMembershipResponseDTO {
  channelId: string;
  isJoined: boolean;
  joinedAt: string | null;
  memberCount: number;
}

export interface ReportCommunityMessageRequestDTO {
  reason: CommunityReportReason;
  details?: string;
}

export interface CreateCommunityChannelRequestDTO {
  slug: string;
  name: string;
  description: string;
  type: CommunityChannelType;
  sortOrder?: number;
}

export interface UpdateCommunityChannelRequestDTO {
  name?: string;
  description?: string;
  type?: CommunityChannelType;
  isArchived?: boolean;
  sortOrder?: number;
}

export interface PinCommunityMessageRequestDTO {
  isPinned: boolean;
}

export interface ModerateCommunityUserRequestDTO {
  action: CommunityModerationAction;
  muteDurationMinutes?: number;
  reason?: string;
}

export interface GetCommunityReportsQueryDTO {
  page: number;
  limit: number;
  status?: CommunityReportStatus;
  reason?: CommunityReportReason;
}

export interface CommunityReportItemDTO {
  id: string;
  reason: CommunityReportReason;
  details: string | null;
  status: CommunityReportStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  reporter: {
    id: string;
    firstName: string;
    lastName: string;
  };
  reportedUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
    communityModeration: CommunityUserModerationStatusDTO;
  };
  message: {
    id: string;
    channelId: string;
    channelName: string;
    senderId: string;
    senderName: string;
    body: string;
    attachmentUrls: string[];
    isDeleted: boolean;
    createdAt: string;
  };
}

export interface PaginatedCommunityReportsResponseDTO {
  reports: CommunityReportItemDTO[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ReviewCommunityReportRequestDTO {
  status: "REVIEWED" | "DISMISSED";
  resolutionNote?: string;
  deleteMessage?: boolean;
  muteSenderMinutes?: number;
}
