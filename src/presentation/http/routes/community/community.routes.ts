import { Router } from "express";
import { authMiddleware } from "../../../../di/auth/container";
import { communityController } from "../../../../di/community/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * User-facing community chat routes guarded by authentication.
 */
const router = Router();

router.get(
  ApiRoutes.COMMUNITY.UPLOAD_SIGNATURE,
  authMiddleware,
  communityController.getUploadSignature.bind(communityController)
);

router.get(
  ApiRoutes.COMMUNITY.CHANNELS,
  authMiddleware,
  communityController.getChannels.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.CHANNEL_JOIN,
  authMiddleware,
  communityController.joinChannel.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.CHANNEL_LEAVE,
  authMiddleware,
  communityController.leaveChannel.bind(communityController)
);

router.get(
  ApiRoutes.COMMUNITY.CHANNEL_MESSAGES,
  authMiddleware,
  communityController.getChannelMessages.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.CHANNEL_MESSAGES,
  authMiddleware,
  communityController.sendMessage.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.CHANNEL_READ,
  authMiddleware,
  communityController.markChannelRead.bind(communityController)
);

router.patch(
  ApiRoutes.COMMUNITY.MESSAGE_ITEM,
  authMiddleware,
  communityController.editMessage.bind(communityController)
);

router.delete(
  ApiRoutes.COMMUNITY.MESSAGE_ITEM,
  authMiddleware,
  communityController.deleteMessage.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.MESSAGE_REACTIONS,
  authMiddleware,
  communityController.toggleReaction.bind(communityController)
);

router.post(
  ApiRoutes.COMMUNITY.MESSAGE_REPORT,
  authMiddleware,
  communityController.reportMessage.bind(communityController)
);

export default router;
