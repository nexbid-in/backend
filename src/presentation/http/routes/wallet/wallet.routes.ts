import { Router } from "express";
import { walletController } from "../../../../di/wallet/container";
import { authMiddleware } from "../../../../di/auth/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Virtual wallet balance, statement, top-up order, and payment verification routes guarded by authentication.
 */
const router = Router();

router.get(
  ApiRoutes.WALLET.OVERVIEW,
  authMiddleware,
  walletController.getOverview.bind(walletController)
);

router.get(
  ApiRoutes.WALLET.STATEMENT,
  authMiddleware,
  walletController.getStatement.bind(walletController)
);

router.post(
  ApiRoutes.WALLET.CREATE_ORDER,
  authMiddleware,
  walletController.createTopupOrder.bind(walletController)
);

router.post(
  ApiRoutes.WALLET.VERIFY_PAYMENT,
  authMiddleware,
  walletController.verifyTopupPayment.bind(walletController)
);

router.post(
  ApiRoutes.WALLET.FAIL_PAYMENT,
  authMiddleware,
  walletController.failPayment.bind(walletController)
);

router.get(
  ApiRoutes.WALLET.TOPUP_HISTORY,
  authMiddleware,
  walletController.getTopupHistory.bind(walletController)
);

export default router;


