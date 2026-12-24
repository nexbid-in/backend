import { SupportTicketCoordinator } from "../../application/services/support/SupportTicketCoordinator";
import { AutoCloseResolvedTicketsUseCase } from "../../application/use-cases/support/AutoCloseResolvedTicketsUseCase";
import { CloseUserTicketUseCase } from "../../application/use-cases/support/CloseUserTicketUseCase";
import { CreateSupportTicketUseCase } from "../../application/use-cases/support/CreateSupportTicketUseCase";
import { GetAdminSupportMetricsUseCase } from "../../application/use-cases/support/GetAdminSupportMetricsUseCase";
import { GetAdminTicketDetailUseCase } from "../../application/use-cases/support/GetAdminTicketDetailUseCase";
import { GetAdminTicketsUseCase } from "../../application/use-cases/support/GetAdminTicketsUseCase";
import { GetUserTicketDetailUseCase } from "../../application/use-cases/support/GetUserTicketDetailUseCase";
import { GetUserTicketsUseCase } from "../../application/use-cases/support/GetUserTicketsUseCase";
import { ReplyToAdminTicketUseCase } from "../../application/use-cases/support/ReplyToAdminTicketUseCase";
import { ReplyToUserTicketUseCase } from "../../application/use-cases/support/ReplyToUserTicketUseCase";
import { UpdateAdminTicketStatusUseCase } from "../../application/use-cases/support/UpdateAdminTicketStatusUseCase";
import { env } from "../../infrastructure/config/env";
import { TicketAutoCloseCron } from "../../infrastructure/cron/TicketAutoCloseCron";
import { logger } from "../../infrastructure/logging/logger";
import { RedisRateLimiter } from "../../infrastructure/redis/RedisRateLimiter";
import { SupportTicketRepository } from "../../infrastructure/repositories/support/SupportTicketRepository";
import { BusinessIdGenerator } from "../../infrastructure/services/idGenerator/BusinessIdGenerator";
import { SupportTicketRealtimeService } from "../../infrastructure/websocket/SupportTicketRealtimeService";
import { SupportTicketController } from "../../presentation/http/controllers/support/SupportTicketController";
import {
  notificationService,
  notificationWebSocketGateway,
} from "../notification/container";
import { getUploadSignatureUseCase } from "../user/container";

/**
 * Composition root for the User & Admin Support Ticket domain.
 *
 * Wires support ticket persistence, real-time WebSocket broadcasts, notification
 * integration, rate limiting, and user/admin support use cases.
 */
export const supportTicketRepository = new SupportTicketRepository();
const idGenerator = new BusinessIdGenerator();
const rateLimiter = new RedisRateLimiter();
const supportTicketRealtimeService = new SupportTicketRealtimeService(
  notificationWebSocketGateway
);

export const supportTicketCoordinator = new SupportTicketCoordinator(
  supportTicketRepository,
  notificationService,
  supportTicketRealtimeService,
  env.CLOUDINARY_CLOUD_NAME
);

const createSupportTicketUseCase = new CreateSupportTicketUseCase(
  supportTicketRepository,
  idGenerator,
  rateLimiter,
  supportTicketCoordinator
);
const getUserTicketsUseCase = new GetUserTicketsUseCase(supportTicketRepository);
const getUserTicketDetailUseCase = new GetUserTicketDetailUseCase(
  supportTicketRepository
);
const replyToUserTicketUseCase = new ReplyToUserTicketUseCase(
  supportTicketRepository,
  supportTicketCoordinator
);
const closeUserTicketUseCase = new CloseUserTicketUseCase(
  supportTicketRepository,
  supportTicketCoordinator
);

export const getAdminSupportMetricsUseCase = new GetAdminSupportMetricsUseCase(
  supportTicketRepository
);
export const getAdminTicketsUseCase = new GetAdminTicketsUseCase(
  supportTicketRepository
);
export const getAdminTicketDetailUseCase = new GetAdminTicketDetailUseCase(
  supportTicketRepository
);
export const replyToAdminTicketUseCase = new ReplyToAdminTicketUseCase(
  supportTicketRepository,
  supportTicketCoordinator
);
export const updateAdminTicketStatusUseCase = new UpdateAdminTicketStatusUseCase(
  supportTicketRepository,
  supportTicketCoordinator
);

const autoCloseResolvedTicketsUseCase = new AutoCloseResolvedTicketsUseCase(
  supportTicketRepository,
  supportTicketCoordinator,
  logger
);

export const ticketAutoCloseCron = new TicketAutoCloseCron(
  autoCloseResolvedTicketsUseCase
);

export const supportTicketController = new SupportTicketController(
  createSupportTicketUseCase,
  getUserTicketsUseCase,
  getUserTicketDetailUseCase,
  replyToUserTicketUseCase,
  closeUserTicketUseCase,
  getUploadSignatureUseCase
);
