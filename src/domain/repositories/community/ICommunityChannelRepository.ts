import { CommunityChannel } from "../../entities/community/CommunityChannel";

export interface ChannelListItemView {
  channel: CommunityChannel;
  isJoined: boolean;
  joinedAt: Date | null;
  memberCount: number;
  unreadCount: number;
  lastReadAt: Date | null;
  lastMessagePreview: {
    id: string;
    body: string;
    senderName: string;
    createdAt: Date;
  } | null;
}

export interface ChannelMembershipSnapshot {
  isJoined: boolean;
  joinedAt: Date | null;
  memberCount: number;
}

/**
 * Persistence contract for community chat channels and per-user read cursors.
 */
export interface ICommunityChannelRepository {
  ensureDefaultChannels(): Promise<void>;

  findAllForUser(
    userId: string,
    includeArchived?: boolean
  ): Promise<ChannelListItemView[]>;

  findById(id: string): Promise<CommunityChannel | null>;

  findBySlug(slug: string): Promise<CommunityChannel | null>;

  create(channel: CommunityChannel): Promise<CommunityChannel>;

  update(channel: CommunityChannel): Promise<CommunityChannel>;

  markChannelRead(
    channelId: string,
    userId: string,
    lastReadMessageId?: string | null,
    readAt?: Date
  ): Promise<void>;

  isUserMember(channelId: string, userId: string): Promise<boolean>;

  findJoinedChannelIds(userId: string): Promise<string[]>;

  getMembershipSnapshot(
    channelId: string,
    userId: string
  ): Promise<ChannelMembershipSnapshot>;

  getChannelMemberCount(channelId: string): Promise<number>;

  joinChannel(
    channelId: string,
    userId: string,
    joinedAt?: Date
  ): Promise<{ joinedAt: Date; memberCount: number }>;

  leaveChannel(
    channelId: string,
    userId: string
  ): Promise<{ memberCount: number }>;
}
