import { IncomingMessage } from "http";
import { Duplex } from "stream";
import { RawData, WebSocket, WebSocketServer } from "ws";
import { NotificationResponseDTO } from "../../application/dto/notification/NotificationDTOs";
import { INotificationChannel } from "../../application/interface/services/INotificationChannel";
import { IAuthTokenService } from "../../application/interface/services/ITokenService";
import { logger } from "../logging/logger";

interface AuthenticatedSocket extends WebSocket {
  isAlive?: boolean;
  userId?: string;
  role?: string;
}

const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Authenticated WebSocket gateway managing `/ws/notifications` client connections.
 *
 * - Verifies JWT access tokens during the HTTP upgrade handshake before accepting connections.
 * - Tracks multiple concurrent browser tabs/sessions per user (`userId -> Set<WebSocket>`).
 * - Implements `INotificationChannel` for real-time 1-to-1 and global broadcast delivery.
 * - Maintains a 30s ping/pong heartbeat to prune stale or half-open sockets.
 */
export class NotificationWebSocketGateway implements INotificationChannel {
  private readonly wss: WebSocketServer;
  private readonly userSockets = new Map<string, Set<AuthenticatedSocket>>();
  private readonly adminSockets = new Set<AuthenticatedSocket>();
  private readonly heartbeatTimer: NodeJS.Timeout;

  constructor(private readonly _tokenService: IAuthTokenService) {
    this.wss = new WebSocketServer({ noServer: true });
    this.initialize();
    this.heartbeatTimer = setInterval(
      () => this.pruneDeadConnections(),
      HEARTBEAT_INTERVAL_MS
    );
    this.heartbeatTimer.unref();
  }

  public handleUpgrade(
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer
  ): void {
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

    this.wss.handleUpgrade(request, socket, head, (ws) => {
      this.registerConnection(ws as AuthenticatedSocket, userId, role);
    });
  }

  sendToUser(
    userId: string,
    notification: NotificationResponseDTO
  ): Promise<void> {
    const sockets = this.userSockets.get(userId);
    if (!sockets || sockets.size === 0) {
      return Promise.resolve();
    }

    const payload = JSON.stringify({
      type: "NOTIFICATION",
      data: notification,
    });

    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }

    return Promise.resolve();
  }

  broadcastToAll(notification: NotificationResponseDTO): Promise<void> {
    if (this.userSockets.size === 0) {
      return Promise.resolve();
    }

    const payload = JSON.stringify({
      type: "NOTIFICATION",
      data: notification,
    });

    for (const sockets of this.userSockets.values()) {
      for (const ws of sockets) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(payload);
        }
      }
    }

    return Promise.resolve();
  }

  public sendEventToUser(userId: string, type: string, data: unknown): void {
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

  public sendEventToAdmins(type: string, data: unknown): void {
    if (this.adminSockets.size === 0) {
      return;
    }

    const payload = JSON.stringify({ type, data });
    for (const ws of this.adminSockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  public close(): void {
    clearInterval(this.heartbeatTimer);
    this.wss.close();
  }

  private initialize(): void {
    logger.info("Notification WebSocket Gateway initialized on /ws/notifications");
  }

  private registerConnection(
    ws: AuthenticatedSocket,
    userId: string,
    role: string
  ): void {
    ws.isAlive = true;
    ws.userId = userId;
    ws.role = role;

    let sockets = this.userSockets.get(userId);
    if (!sockets) {
      sockets = new Set();
      this.userSockets.set(userId, sockets);
    }
    sockets.add(ws);

    if (role === "ADMIN") {
      this.adminSockets.add(ws);
    }

    logger.debug(
      { userId, activeTabs: sockets.size },
      "Notification WS client connected"
    );

    ws.send(
      JSON.stringify({
        type: "CONNECTED",
        data: { timestamp: Date.now() },
      })
    );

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
      logger.warn({ err, userId }, "Notification WS socket error");
      this.unregisterConnection(ws);
    });
  }

  private handleClientMessage(ws: AuthenticatedSocket, raw: RawData): void {
    try {
      const text = Buffer.isBuffer(raw)
        ? raw.toString("utf-8")
        : Array.isArray(raw)
          ? Buffer.concat(raw).toString("utf-8")
          : Buffer.from(raw).toString("utf-8");

      const parsed: unknown = JSON.parse(text);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "action" in parsed &&
        (parsed as { action: unknown }).action === "ping"
      ) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "PONG", data: { timestamp: Date.now() } }));
        }
      }
    } catch {
      // Ignore malformed client messages
    }
  }

  private unregisterConnection(ws: AuthenticatedSocket): void {
    this.adminSockets.delete(ws);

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
    // 1. Prefer HttpOnly cookie (matches REST authMiddleware)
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

    // 2. Fallback to Authorization header
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) return token;
    }

    // 3. Fallback to query param `?token=...`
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
