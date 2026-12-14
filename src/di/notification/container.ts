import { NotificationService } from "../../application/services/notification/NotificationService";
import { BroadcastAnnouncementUseCase } from "../../application/use-cases/notification/BroadcastAnnouncementUseCase";
import { GetBroadcastHistoryUseCase } from "../../application/use-cases/notification/GetBroadcastHistoryUseCase";
import { GetNotificationsUseCase } from "../../application/use-cases/notification/GetNotificationsUseCase";
import { GetUnreadCountUseCase } from "../../application/use-cases/notification/GetUnreadCountUseCase";
import { MarkAllNotificationsReadUseCase } from "../../application/use-cases/notification/MarkAllNotificationsReadUseCase";
import { MarkNotificationReadUseCase } from "../../application/use-cases/notification/MarkNotificationReadUseCase";
import { logger } from "../../infrastructure/logging/logger";
import { RedisNotificationDeduplicator } from "../../infrastructure/redis/RedisNotificationDeduplicator";
import { NotificationRepository } from "../../infrastructure/repositories/notification/NotificationRepository";
import { UserRepository } from "../../infrastructure/repositories/user/UserRepository";
import { NotificationWebSocketGateway } from "../../infrastructure/websocket/NotificationWebSocketGateway";
import { AuthTokenService } from "../../infrastructure/services/jwt/AuthTokenService";
import { NotificationController } from "../../presentation/http/controllers/notification/NotificationController";

/**
 * Composition root for the In-App & Real-Time Notification domain.
 *
 * Wires PostgreSQL persistence, Redis idempotency deduplication, the authenticated
 * WebSocket gateway, orchestrator service, user/admin use cases, and HTTP controller.
 */
export const notificationRepository = new NotificationRepository();
const userRepository = new UserRepository();
const authTokenService = new AuthTokenService();
const notificationDeduplicator = new RedisNotificationDeduplicator();

export const notificationWebSocketGateway = new NotificationWebSocketGateway(
  authTokenService
);

export const notificationService = new NotificationService(
  notificationRepository,
  [notificationWebSocketGateway],
  notificationDeduplicator,
  logger
);

const getNotificationsUseCase = new GetNotificationsUseCase(
  notificationRepository,
  userRepository
);
const getUnreadCountUseCase = new GetUnreadCountUseCase(
  notificationRepository,
  userRepository
);
const markNotificationReadUseCase = new MarkNotificationReadUseCase(
  notificationRepository,
  userRepository
);
const markAllNotificationsReadUseCase = new MarkAllNotificationsReadUseCase(
  notificationRepository,
  userRepository
);
const broadcastAnnouncementUseCase = new BroadcastAnnouncementUseCase(
  notificationService
);
const getBroadcastHistoryUseCase = new GetBroadcastHistoryUseCase(
  notificationRepository
);

export const notificationController = new NotificationController(
  getNotificationsUseCase,
  getUnreadCountUseCase,
  markNotificationReadUseCase,
  markAllNotificationsReadUseCase,
  broadcastAnnouncementUseCase,
  getBroadcastHistoryUseCase
);
