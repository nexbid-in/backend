import { CommunityCoordinator } from "../../application/services/community/CommunityCoordinator";
import { CreateCommunityChannelUseCase } from "../../application/use-cases/community/CreateCommunityChannelUseCase";
import { DeleteCommunityMessageUseCase } from "../../application/use-cases/community/DeleteCommunityMessageUseCase";
import { EditCommunityMessageUseCase } from "../../application/use-cases/community/EditCommunityMessageUseCase";
import { GetChannelMessagesUseCase } from "../../application/use-cases/community/GetChannelMessagesUseCase";
import { GetCommunityChannelsUseCase } from "../../application/use-cases/community/GetCommunityChannelsUseCase";
import { GetCommunityReportsUseCase } from "../../application/use-cases/community/GetCommunityReportsUseCase";
import { JoinCommunityChannelUseCase } from "../../application/use-cases/community/JoinCommunityChannelUseCase";
import { LeaveCommunityChannelUseCase } from "../../application/use-cases/community/LeaveCommunityChannelUseCase";
import { MarkChannelReadUseCase } from "../../application/use-cases/community/MarkChannelReadUseCase";
import { ModerateCommunityUserUseCase } from "../../application/use-cases/community/ModerateCommunityUserUseCase";
import { PinCommunityMessageUseCase } from "../../application/use-cases/community/PinCommunityMessageUseCase";
import { ReportCommunityMessageUseCase } from "../../application/use-cases/community/ReportCommunityMessageUseCase";
import { ReviewCommunityReportUseCase } from "../../application/use-cases/community/ReviewCommunityReportUseCase";
import { SendCommunityMessageUseCase } from "../../application/use-cases/community/SendCommunityMessageUseCase";
import { ToggleMessageReactionUseCase } from "../../application/use-cases/community/ToggleMessageReactionUseCase";
import { UpdateCommunityChannelUseCase } from "../../application/use-cases/community/UpdateCommunityChannelUseCase";
import { env } from "../../infrastructure/config/env";
import { RedisRateLimiter } from "../../infrastructure/redis/RedisRateLimiter";
import { CommunityChannelRepository } from "../../infrastructure/repositories/community/CommunityChannelRepository";
import { CommunityMessageRepository } from "../../infrastructure/repositories/community/CommunityMessageRepository";
import { CommunityModerationRepository } from "../../infrastructure/repositories/community/CommunityModerationRepository";
import { UserRepository } from "../../infrastructure/repositories/user/UserRepository";
import { AuthTokenService } from "../../infrastructure/services/jwt/AuthTokenService";
import { CommunityRealtimeService } from "../../infrastructure/websocket/CommunityRealtimeService";
import { CommunityWebSocketGateway } from "../../infrastructure/websocket/CommunityWebSocketGateway";
import { CommunityController } from "../../presentation/http/controllers/community/CommunityController";
import { getUploadSignatureUseCase } from "../user/container";

/**
 * Composition root for the Community Chat & Moderation domain.
 *
 * Wires channel/message/moderation repositories, `/ws/community` WebSocket gateway,
 * Redis rate limiting, and use cases.
 */
const userRepository = new UserRepository();
const authTokenService = new AuthTokenService();
const rateLimiter = new RedisRateLimiter();

export const communityChannelRepository = new CommunityChannelRepository();
export const communityMessageRepository = new CommunityMessageRepository();
export const communityModerationRepository = new CommunityModerationRepository();

export const communityWebSocketGateway = new CommunityWebSocketGateway(
  authTokenService,
  userRepository,
  communityModerationRepository,
  communityChannelRepository
);

const communityRealtimeService = new CommunityRealtimeService(
  communityWebSocketGateway
);

export const communityCoordinator = new CommunityCoordinator(
  communityChannelRepository,
  communityModerationRepository,
  userRepository,
  communityRealtimeService,
  `${env.CLOUDINARY_BASE_URL.replace(/\/+$/, "")}/${env.CLOUDINARY_CLOUD_NAME}/`
);

const getCommunityChannelsUseCase = new GetCommunityChannelsUseCase(
  communityChannelRepository,
  communityCoordinator,
  communityRealtimeService
);
const joinCommunityChannelUseCase = new JoinCommunityChannelUseCase(
  communityChannelRepository,
  communityCoordinator
);
const leaveCommunityChannelUseCase = new LeaveCommunityChannelUseCase(
  communityChannelRepository,
  communityCoordinator
);
const getChannelMessagesUseCase = new GetChannelMessagesUseCase(
  communityChannelRepository,
  communityMessageRepository,
  communityCoordinator,
  communityRealtimeService
);
const sendCommunityMessageUseCase = new SendCommunityMessageUseCase(
  communityChannelRepository,
  communityMessageRepository,
  rateLimiter,
  communityCoordinator
);
const editCommunityMessageUseCase = new EditCommunityMessageUseCase(
  communityChannelRepository,
  communityMessageRepository,
  communityCoordinator
);
export const deleteCommunityMessageUseCase = new DeleteCommunityMessageUseCase(
  communityMessageRepository,
  communityCoordinator
);
const toggleMessageReactionUseCase = new ToggleMessageReactionUseCase(
  communityChannelRepository,
  communityMessageRepository,
  communityCoordinator
);
const markChannelReadUseCase = new MarkChannelReadUseCase(
  communityChannelRepository,
  communityCoordinator
);
const reportCommunityMessageUseCase = new ReportCommunityMessageUseCase(
  communityMessageRepository,
  communityModerationRepository,
  rateLimiter,
  communityCoordinator
);

export const createCommunityChannelUseCase = new CreateCommunityChannelUseCase(
  communityChannelRepository,
  communityCoordinator
);
export const updateCommunityChannelUseCase = new UpdateCommunityChannelUseCase(
  communityChannelRepository,
  communityCoordinator
);
export const pinCommunityMessageUseCase = new PinCommunityMessageUseCase(
  communityMessageRepository,
  communityCoordinator
);
export const moderateCommunityUserUseCase = new ModerateCommunityUserUseCase(
  userRepository,
  communityModerationRepository,
  communityCoordinator
);
export const getCommunityReportsUseCase = new GetCommunityReportsUseCase(
  communityModerationRepository
);
export const reviewCommunityReportUseCase = new ReviewCommunityReportUseCase(
  communityModerationRepository,
  communityMessageRepository,
  communityCoordinator
);

export const communityController = new CommunityController(
  getCommunityChannelsUseCase,
  joinCommunityChannelUseCase,
  leaveCommunityChannelUseCase,
  getChannelMessagesUseCase,
  sendCommunityMessageUseCase,
  editCommunityMessageUseCase,
  deleteCommunityMessageUseCase,
  toggleMessageReactionUseCase,
  markChannelReadUseCase,
  reportCommunityMessageUseCase,
  getUploadSignatureUseCase
);
