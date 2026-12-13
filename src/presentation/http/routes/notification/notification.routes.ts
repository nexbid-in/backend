import { Router } from "express";
import { authMiddleware } from "../../../../di/auth/container";
import { notificationController } from "../../../../di/notification/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * In-app notification routes guarded by user authentication.
 */
const router = Router();

router.get(
  ApiRoutes.NOTIFICATIONS.ROOT,
  authMiddleware,
  notificationController.getNotifications.bind(notificationController)
);

router.get(
  ApiRoutes.NOTIFICATIONS.UNREAD_COUNT,
  authMiddleware,
  notificationController.getUnreadCount.bind(notificationController)
);

router.patch(
  ApiRoutes.NOTIFICATIONS.MARK_ALL_READ,
  authMiddleware,
  notificationController.markAllAsRead.bind(notificationController)
);

router.patch(
  ApiRoutes.NOTIFICATIONS.MARK_READ,
  authMiddleware,
  notificationController.markAsRead.bind(notificationController)
);

export default router;
