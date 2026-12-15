import { CommunityMessage } from "../../entities/community/CommunityMessage";

export interface CommunitySenderSnapshot {
  id: string;
  firstName: string;
  lastName: string;
  profileImage: string | null;
  role: string;
}

export interface CommunityParentSnippet {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  isDeleted: boolean;
}

export interface CommunityReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface CommunityMessageView {
  message: CommunityMessage;
  sender: CommunitySenderSnapshot;
  parentMessage: CommunityParentSnippet | null;
  reactions: CommunityReactionSummary[];
}

export interface MessageHistoryQueryOptions {
  channelId: string;
  viewerId: string;
  before?: string;
  limit: number;
}

export interface PaginatedMessagesResult {
  items: CommunityMessageView[];
  pinnedMessages: CommunityMessageView[];
  hasMore: boolean;
  nextCursor: string | null;
}

/**
 * Persistence contract for community chat messages, threading, reactions, and pins.
 */
export interface ICommunityMessageRepository {
  create(message: CommunityMessage): Promise<CommunityMessageView>;

  findById(id: string): Promise<CommunityMessage | null>;

  findViewById(
    id: string,
    viewerId: string
  ): Promise<CommunityMessageView | null>;

  findChannelMessages(
    options: MessageHistoryQueryOptions
  ): Promise<PaginatedMessagesResult>;

  update(
    message: CommunityMessage,
    viewerId: string
  ): Promise<CommunityMessageView>;

  toggleReaction(
    messageId: string,
    userId: string,
    emoji: string
  ): Promise<{ reactions: CommunityReactionSummary[]; channelId: string }>;

  validateParentMessage(
    parentMessageId: string,
    channelId: string
  ): Promise<boolean>;

  findActiveMemberIds(userIds: string[]): Promise<string[]>;

  searchMembers(
    query: string,
    limit: number
  ): Promise<CommunitySenderSnapshot[]>;
}
