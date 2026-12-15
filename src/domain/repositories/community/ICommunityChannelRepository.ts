import { CommunityChannel } from "../../entities/community/CommunityChannel";

export interface ChannelListItemView {
  channel: CommunityChannel;
  unreadCount: number;
  lastReadAt: Date | null;
  lastMessagePreview: {
    id: string;
    body: string;
    senderName: string;
    createdAt: Date;
  } | null;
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
}
