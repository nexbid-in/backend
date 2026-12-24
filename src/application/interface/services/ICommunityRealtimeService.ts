import {
  CommunityChannelSummaryDTO,
  CommunityMessageResponseDTO,
  CommunityReactionDTO,
  CommunityUserModerationStatusDTO,
} from "../../dto/community/CommunityDTOs";

/**
 * Outbound real-time port for broadcasting community chat events over WebSockets.
 */
export interface ICommunityRealtimeService {
  emitMessageCreated(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void;

  emitMessageUpdated(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void;

  emitMessageDeleted(channelId: string, messageId: string): void;

  emitMessagePinned(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void;

  emitReactionUpdated(
    channelId: string,
    messageId: string,
    reactions: CommunityReactionDTO[]
  ): void;

  emitChannelUpdated(channel: CommunityChannelSummaryDTO): void;

  emitChannelMembershipUpdated(
    channelId: string,
    memberCount: number,
    userId: string,
    isJoined: boolean
  ): void;

  emitUserModerationUpdated(
    userId: string,
    moderation: CommunityUserModerationStatusDTO
  ): void;

  getOnlineUsersCount(): number;

  getChannelOnlineCount(channelId: string): number;
}
