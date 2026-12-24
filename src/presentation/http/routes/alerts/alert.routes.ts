import { Router } from "express";
import { authMiddleware } from "../../../../di/auth/container";
import { priceAlertController } from "../../../../di/alerts/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Authenticated user price alert routes mounted at `/api/alerts`.
 */
const router = Router();

router.get(
  ApiRoutes.ALERTS.ROOT,
  authMiddleware,
  priceAlertController.getAlerts.bind(priceAlertController)
);

router.post(
  ApiRoutes.ALERTS.ROOT,
  authMiddleware,
  priceAlertController.createAlert.bind(priceAlertController)
);

router.patch(
  ApiRoutes.ALERTS.ITEM,
  authMiddleware,
  priceAlertController.updateAlert.bind(priceAlertController)
);

router.delete(
  ApiRoutes.ALERTS.ITEM,
  authMiddleware,
  priceAlertController.deleteAlert.bind(priceAlertController)
);

export default router;
