import { IncomingMessage } from "http";
import { Duplex } from "stream";
import { RawData, WebSocket, WebSocketServer } from "ws";
import { IAuthTokenService } from "../../application/interface/services/ITokenService";
import { ICommunityChannelRepository } from "../../domain/repositories/community/ICommunityChannelRepository";
import { ICommunityModerationRepository } from "../../domain/repositories/community/ICommunityModerationRepository";
import { IUserRepository } from "../../domain/repositories/user/IUserRepository";
import { logger } from "../logging/logger";

interface CommunitySocket extends WebSocket {
  isAlive?: boolean;
  userId?: string;
  role?: string;
  displayName?: string;
  channels?: Set<string>;
  joinedChannelIds?: Set<string>;
}

const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Authenticated WebSocket gateway managing `/ws/community` connections.
 *
 * - Verifies JWT access tokens and ensures the user is neither globally blocked nor community-banned.
 * - Supports multiple concurrent browser tabs per user (`userId -> Set<CommunitySocket>`).
 * - Manages channel room subscriptions (`JOIN_CHANNEL` / `LEAVE_CHANNEL`), typing events, and live presence counts.
 * - Maintains a 30s ping/pong heartbeat to prune stale sockets.
 */
export class CommunityWebSocketGateway {
  private readonly wss: WebSocketServer;
  private readonly userSockets = new Map<string, Set<CommunitySocket>>();
  private readonly channelSockets = new Map<string, Set<CommunitySocket>>();
  private readonly heartbeatTimer: NodeJS.Timeout;

  constructor(
    private readonly _tokenService: IAuthTokenService,
    private readonly _userRepo: IUserRepository,
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _channelRepo: ICommunityChannelRepository
  ) {
    this.wss = new WebSocketServer({ noServer: true });
    this.heartbeatTimer = setInterval(
      () => this.pruneDeadConnections(),
      HEARTBEAT_INTERVAL_MS
    );
    this.heartbeatTimer.unref();
    logger.info("Community WebSocket Gateway initialized on /ws/community");
  }

  public async handleUpgrade(
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer
  ): Promise<void> {
    const token = this.extractAccessToken(request);
    if (!token) {
      this.rejectUpgrade(socket, 401, "Unauthorized");
      return;
    }

    let userId: string;
    let role: string;
    try {
      const decoded = this._tokenService.verifyAccessToken(token);
      if (!decoded.userId) {
        this.rejectUpgrade(socket, 401, "Unauthorized");
        return;
      }
      userId = decoded.userId;
      role = decoded.role;
    } catch {
      this.rejectUpgrade(socket, 401, "Unauthorized");
      return;
    }

    try {
      const [user, moderation, joinedChannelIds] = await Promise.all([
        this._userRepo.findById(userId),
        this._moderationRepo.findUserModeration(userId),
        this._channelRepo.findJoinedChannelIds(userId),
      ]);

      if (!user || user.isBlocked || moderation?.isBanned) {
        this.rejectUpgrade(socket, 403, "Forbidden");
        return;
      }

      const displayName = `${user.firstName} ${user.lastName}`.trim();

      this.wss.handleUpgrade(request, socket, head, (ws) => {
        this.registerConnection(
          ws as CommunitySocket,
          userId,
          role,
          displayName,
          joinedChannelIds
        );
      });
    } catch (error) {
      logger.error({ error, userId }, "Community WS upgrade check failed");
      this.rejectUpgrade(socket, 500, "Internal Server Error");
    }
  }

  public broadcastToChannel(
    channelId: string,
    type: string,
    data: unknown
  ): void {
    const subscribers = this.channelSockets.get(channelId);
    if (!subscribers || subscribers.size === 0) {
      return;
    }

    const payload = JSON.stringify({ type, data });
    for (const ws of subscribers) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  public broadcastToAll(type: string, data: unknown): void {
    if (this.userSockets.size === 0) {
      return;
    }

    const payload = JSON.stringify({ type, data });
    for (const sockets of this.userSockets.values()) {
      for (const ws of sockets) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(payload);
        }
      }
    }
  }

  public sendToUser(userId: string, type: string, data: unknown): void {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) {
      return;
    }

    const payload = JSON.stringify({ type, data });
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  public getOnlineUsersCount(): number {
    return this.userSockets.size;
  }

  public getChannelOnlineCount(channelId: string): number {
    const subscribers = this.channelSockets.get(channelId);
    if (!subscribers || subscribers.size === 0) {
      return 0;
    }

    const uniqueMembers = new Set<string>();
    for (const ws of subscribers) {
      if (ws.userId && ws.joinedChannelIds?.has(channelId)) {
        uniqueMembers.add(ws.userId);
      }
    }
    return uniqueMembers.size;
  }

  public syncUserChannelMembership(
    userId: string,
    channelId: string,
    isJoined: boolean
  ): void {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) {
      return;
    }

    let viewingChannel = false;
    for (const ws of sockets) {
      if (!ws.joinedChannelIds) {
        ws.joinedChannelIds = new Set<string>();
      }
      if (isJoined) {
        ws.joinedChannelIds.add(channelId);
      } else {
        ws.joinedChannelIds.delete(channelId);
      }
      if (ws.channels?.has(channelId)) {
        viewingChannel = true;
      }
    }

    if (viewingChannel) {
      this.broadcastChannelPresence(channelId);
    }
  }

  public close(): void {
    clearInterval(this.heartbeatTimer);
    this.wss.close();
  }

  private registerConnection(
    ws: CommunitySocket,
    userId: string,
    role: string,
    displayName: string,
    joinedChannelIds: string[]
  ): void {
    ws.isAlive = true;
    ws.userId = userId;
    ws.role = role;
    ws.displayName = displayName;
    ws.channels = new Set<string>();
    ws.joinedChannelIds = new Set<string>(joinedChannelIds);

    let sockets = this.userSockets.get(userId);
    const isNewOnlineUser = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      this.userSockets.set(userId, sockets);
    }
    sockets.add(ws);

    ws.send(
      JSON.stringify({
        type: "CONNECTED",
        data: {
          timestamp: Date.now(),
          onlineUsersCount: this.getOnlineUsersCount(),
        },
      })
    );

    if (isNewOnlineUser) {
      this.broadcastGlobalPresence();
    }

    ws.on("pong", () => {
      ws.isAlive = true;
    });

    ws.on("message", (raw: RawData) => {
      this.handleClientMessage(ws, raw);
    });

    ws.on("close", () => {
      this.unregisterConnection(ws);
    });

    ws.on("error", (err) => {
      logger.warn({ err, userId }, "Community WS socket error");
      this.unregisterConnection(ws);
    });
  }

  private handleClientMessage(ws: CommunitySocket, raw: RawData): void {
    try {
      const text = Buffer.isBuffer(raw)
        ? raw.toString("utf-8")
        : Array.isArray(raw)
          ? Buffer.concat(raw).toString("utf-8")
          : Buffer.from(raw).toString("utf-8");

      const parsed: unknown = JSON.parse(text);
      if (typeof parsed !== "object" || parsed === null || !("action" in parsed)) {
        return;
      }

      const payload = parsed as { action: unknown; channelId?: unknown };

      if (payload.action === "ping") {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({ type: "PONG", data: { timestamp: Date.now() } })
          );
        }
        return;
      }

      if (typeof payload.channelId !== "string" || !payload.channelId.trim()) {
        return;
      }
      const channelId = payload.channelId.trim();

      if (payload.action === "JOIN_CHANNEL") {
        this.joinChannel(ws, channelId);
      } else if (payload.action === "LEAVE_CHANNEL") {
        this.leaveChannel(ws, channelId);
      } else if (
        payload.action === "TYPING_START" ||
        payload.action === "TYPING_STOP"
      ) {
        this.broadcastTyping(
          ws,
          channelId,
          payload.action === "TYPING_START"
        );
      }
    } catch {
      // Ignore malformed client payloads
    }
  }

  private joinChannel(ws: CommunitySocket, channelId: string): void {
    if (!ws.channels) {
      ws.channels = new Set<string>();
    }
    if (ws.channels.has(channelId)) {
      return;
    }

    ws.channels.add(channelId);
    let subscribers = this.channelSockets.get(channelId);
    if (!subscribers) {
      subscribers = new Set<CommunitySocket>();
      this.channelSockets.set(channelId, subscribers);
    }
    subscribers.add(ws);

    if (ws.joinedChannelIds?.has(channelId)) {
      this.broadcastChannelPresence(channelId);
    } else if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "CHANNEL_PRESENCE_UPDATE",
          data: {
            channelId,
            channelOnlineCount: this.getChannelOnlineCount(channelId),
            onlineUsersCount: this.getOnlineUsersCount(),
          },
        })
      );
    }
  }

  private leaveChannel(ws: CommunitySocket, channelId: string): void {
    ws.channels?.delete(channelId);
    const subscribers = this.channelSockets.get(channelId);
    if (!subscribers) {
      return;
    }

    subscribers.delete(ws);
    if (subscribers.size === 0) {
      this.channelSockets.delete(channelId);
    } else if (ws.joinedChannelIds?.has(channelId)) {
      this.broadcastChannelPresence(channelId);
    }
  }

  private broadcastTyping(
    senderSocket: CommunitySocket,
    channelId: string,
    isTyping: boolean
  ): void {
    const subscribers = this.channelSockets.get(channelId);
    if (
      !subscribers ||
      subscribers.size === 0 ||
      !senderSocket.userId ||
      !senderSocket.joinedChannelIds?.has(channelId)
    ) {
      return;
    }

    const payload = JSON.stringify({
      type: "TYPING",
      data: {
        channelId,
        userId: senderSocket.userId,
        displayName: senderSocket.displayName ?? "Trader",
        isTyping,
      },
    });

    for (const ws of subscribers) {
      if (ws !== senderSocket && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  private broadcastGlobalPresence(): void {
    this.broadcastToAll("PRESENCE_UPDATE", {
      onlineUsersCount: this.getOnlineUsersCount(),
    });
  }

  private broadcastChannelPresence(channelId: string): void {
    this.broadcastToChannel(channelId, "CHANNEL_PRESENCE_UPDATE", {
      channelId,
      channelOnlineCount: this.getChannelOnlineCount(channelId),
      onlineUsersCount: this.getOnlineUsersCount(),
    });
  }

  private unregisterConnection(ws: CommunitySocket): void {
    const joinedChannels = Array.from(ws.channels ?? []);
    for (const channelId of joinedChannels) {
      this.leaveChannel(ws, channelId);
    }

    const userId = ws.userId;
    if (!userId) {
      return;
    }

    const sockets = this.userSockets.get(userId);
    if (!sockets) {
      return;
    }

    sockets.delete(ws);
    if (sockets.size === 0) {
      this.userSockets.delete(userId);
      this.broadcastGlobalPresence();
    }
  }

  private pruneDeadConnections(): void {
    for (const sockets of this.userSockets.values()) {
      for (const ws of sockets) {
        if (ws.isAlive === false) {
          this.unregisterConnection(ws);
          ws.terminate();
          continue;
        }
        ws.isAlive = false;
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      }
    }
  }

  private extractAccessToken(request: IncomingMessage): string | null {
    const cookieHeader = request.headers.cookie;
    if (cookieHeader) {
      const cookies = cookieHeader.split(";");
      for (const cookie of cookies) {
        const eqIdx = cookie.indexOf("=");
        if (eqIdx === -1) continue;
        const name = cookie.slice(0, eqIdx).trim();
        if (name === "accessToken") {
          const value = cookie.slice(eqIdx + 1).trim();
          if (value) {
            return decodeURIComponent(value);
          }
        }
      }
    }

    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) return token;
    }

    if (request.url) {
      try {
        const parsedUrl = new URL(request.url, "http://localhost");
        const queryToken = parsedUrl.searchParams.get("token");
        if (queryToken) return queryToken;
      } catch {
        return null;
      }
    }

    return null;
  }

  private rejectUpgrade(
    socket: Duplex,
    statusCode: number,
    message: string
  ): void {
    socket.write(
      `HTTP/1.1 ${statusCode} ${message}\r\nConnection: close\r\n\r\n`
    );
    socket.destroy();
  }
}
