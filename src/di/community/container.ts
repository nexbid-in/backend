import { CommunityCoordinator } from "../../application/services/community/CommunityCoordinator";
import { CreateCommunityChannelUseCase } from "../../application/use-cases/community/CreateCommunityChannelUseCase";
import { DeleteCommunityMessageUseCase } from "../../application/use-cases/community/DeleteCommunityMessageUseCase";
import { EditCommunityMessageUseCase } from "../../application/use-cases/community/EditCommunityMessageUseCase";
import { GetChannelMessagesUseCase } from "../../application/use-cases/community/GetChannelMessagesUseCase";
import { GetCommunityChannelsUseCase } from "../../application/use-cases/community/GetCommunityChannelsUseCase";
import { GetCommunityReportsUseCase } from "../../application/use-cases/community/GetCommunityReportsUseCase";
import { MarkChannelReadUseCase } from "../../application/use-cases/community/MarkChannelReadUseCase";
import { ModerateCommunityUserUseCase } from "../../application/use-cases/community/ModerateCommunityUserUseCase";
import { PinCommunityMessageUseCase } from "../../application/use-cases/community/PinCommunityMessageUseCase";
import { ReportCommunityMessageUseCase } from "../../application/use-cases/community/ReportCommunityMessageUseCase";
import { ReviewCommunityReportUseCase } from "../../application/use-cases/community/ReviewCommunityReportUseCase";
import { SearchCommunityMembersUseCase } from "../../application/use-cases/community/SearchCommunityMembersUseCase";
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
import { marketSymbolRegistry } from "../market/container";
import { notificationService } from "../notification/container";
import { getUploadSignatureUseCase } from "../user/container";

/**
 * Composition root for the Community Chat & Moderation domain.
 *
 * Wires channel/message/moderation repositories, `/ws/community` WebSocket gateway,
 * Redis rate limiting, market ticker validation, mention notifications, and use cases.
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
  communityModerationRepository
);

const communityRealtimeService = new CommunityRealtimeService(
  communityWebSocketGateway
);

export const communityCoordinator = new CommunityCoordinator(
  communityChannelRepository,
  communityMessageRepository,
  communityModerationRepository,
  userRepository,
  marketSymbolRegistry,
  notificationService,
  communityRealtimeService,
  env.CLOUDINARY_CLOUD_NAME
);

const getCommunityChannelsUseCase = new GetCommunityChannelsUseCase(
  communityChannelRepository,
  communityCoordinator,
  communityRealtimeService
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
const searchCommunityMembersUseCase = new SearchCommunityMembersUseCase(
  communityMessageRepository,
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
  getChannelMessagesUseCase,
  sendCommunityMessageUseCase,
  editCommunityMessageUseCase,
  deleteCommunityMessageUseCase,
  toggleMessageReactionUseCase,
  markChannelReadUseCase,
  reportCommunityMessageUseCase,
  searchCommunityMembersUseCase,
  getUploadSignatureUseCase
);
