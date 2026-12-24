import { Router } from "express";
import { portfolioController } from "../../../../di/trading/container";
import { authMiddleware } from "../../../../di/auth/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Portfolio positions, holdings, P&L statements, tradebook, and manual square-off routes guarded by authentication.
 */
const router = Router();

router.get(
  ApiRoutes.PORTFOLIO.POSITIONS,
  authMiddleware,
  portfolioController.getPositions.bind(portfolioController)
);

router.get(
  ApiRoutes.PORTFOLIO.HOLDINGS,
  authMiddleware,
  portfolioController.getHoldings.bind(portfolioController)
);

router.get(
  ApiRoutes.PORTFOLIO.PNL,
  authMiddleware,
  portfolioController.getPnlStatement.bind(portfolioController)
);

router.get(
  ApiRoutes.PORTFOLIO.TRADEBOOK,
  authMiddleware,
  portfolioController.getTradebook.bind(portfolioController)
);

router.post(
  ApiRoutes.PORTFOLIO.SQUARE_OFF,
  authMiddleware,
  portfolioController.squareOffPosition.bind(portfolioController)
);

export default router;

