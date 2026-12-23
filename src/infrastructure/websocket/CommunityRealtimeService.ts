import {
  CommunityChannelSummaryDTO,
  CommunityMessageResponseDTO,
  CommunityReactionDTO,
  CommunityUserModerationStatusDTO,
} from "../../application/dto/community/CommunityDTOs";
import { ICommunityRealtimeService } from "../../application/interface/services/ICommunityRealtimeService";
import { CommunityWebSocketGateway } from "./CommunityWebSocketGateway";

/**
 * WebSocket adapter bridging `ICommunityRealtimeService` to `CommunityWebSocketGateway`.
 */
export class CommunityRealtimeService implements ICommunityRealtimeService {
  constructor(private readonly _wsGateway: CommunityWebSocketGateway) {}

  emitMessageCreated(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void {
    this._wsGateway.broadcastToChannel(channelId, "MESSAGE_CREATED", message);
    this._wsGateway.broadcastToAll("CHANNEL_ACTIVITY", {
      channelId,
      messageId: message.id,
      senderId: message.sender.id,
      senderName: `${message.sender.firstName} ${message.sender.lastName}`.trim(),
      bodyPreview: message.body || "Shared an attachment",
      createdAt: message.createdAt,
    });
  }

  emitMessageUpdated(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void {
    this._wsGateway.broadcastToChannel(channelId, "MESSAGE_UPDATED", message);
  }

  emitMessageDeleted(channelId: string, messageId: string): void {
    this._wsGateway.broadcastToChannel(channelId, "MESSAGE_DELETED", {
      channelId,
      messageId,
    });
  }

  emitMessagePinned(
    channelId: string,
    message: CommunityMessageResponseDTO
  ): void {
    this._wsGateway.broadcastToChannel(channelId, "MESSAGE_PINNED", message);
  }

  emitReactionUpdated(
    channelId: string,
    messageId: string,
    reactions: CommunityReactionDTO[]
  ): void {
    this._wsGateway.broadcastToChannel(channelId, "REACTION_UPDATED", {
      channelId,
      messageId,
      reactions,
    });
  }

  emitChannelUpdated(channel: CommunityChannelSummaryDTO): void {
    this._wsGateway.broadcastToAll("CHANNEL_UPDATED", channel);
  }

  emitChannelMembershipUpdated(
    channelId: string,
    memberCount: number,
    userId: string,
    isJoined: boolean
  ): void {
    this._wsGateway.syncUserChannelMembership(userId, channelId, isJoined);
    this._wsGateway.broadcastToAll("CHANNEL_MEMBERSHIP_UPDATED", {
      channelId,
      memberCount,
    });
  }

  emitUserModerationUpdated(
    userId: string,
    moderation: CommunityUserModerationStatusDTO
  ): void {
    this._wsGateway.sendToUser(userId, "MODERATION_UPDATED", moderation);
  }

  getOnlineUsersCount(): number {
    return this._wsGateway.getOnlineUsersCount();
  }

  getChannelOnlineCount(channelId: string): number {
    return this._wsGateway.getChannelOnlineCount(channelId);
  }
}
